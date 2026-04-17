import supabase from '../lib/supabaseClient.js';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const uploadMultipleImages = async (files, productId) => {
  if (!files || files.length === 0) return [];
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    console.warn("Thiếu cấu hình Cloudinary!");
    return [];
  }

  const uploadedUrls = [];
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    // tuỳ chọn thêm folder hoặc tag, Cloudinary preset thường xử lý r

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.secure_url) {
        uploadedUrls.push({ url: data.secure_url, public_id: data.public_id });
      }
    } catch (err) {
      console.error('Lỗi upload ảnh Cloudinary:', err);
    }
  }
  return uploadedUrls;
};

const deleteProductImage = async (publicId) => {
  // Xóa ảnh Cloudinary qua API cần API Secret (không an toàn trên client).
  // Tạm thời bỏ qua việc xóa thực tế trên cdn, chỉ xóa link trong database
  return { result: 'skipped' };
};

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Product Service (Complete CRUD + Variants + Stock History)
// ═══════════════════════════════════════════════════════════


/**
 * getProducts — Danh sách sản phẩm (phân trang + lọc + sắp xếp)
 */
export async function getProducts(filters = {}) {
  const {
    search,
    category_id,
    min_price,
    max_price,
    stock_status,   // 'all'|'in_stock'|'low_stock'|'out_of_stock'
    tags,            // string[]
    is_active = true,
    sort_by = 'created_at',
    sort_dir = 'desc',
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('products')
    .select('*, categories(id, name, icon)', { count: 'exact' });

  // Filters — Tìm kiếm gần đúng (fuzzy search)
  if (search) {
    const searchTokens = search.trim().split(/\s+/).filter(Boolean);
    if (searchTokens.length === 1) {
      // Một từ: tìm trong tên, SKU, barcode, brand
      const t = searchTokens[0].replace(/[,%"']/g, '');
      if (t) {
        query = query.or(`name.ilike.%${t}%,sku.ilike.%${t}%,barcode.ilike.%${t}%,brand.ilike.%${t}%`);
      }
    } else {
      // Nhiều từ: MỖI từ phải xuất hiện trong tên sản phẩm (AND)
      for (const token of searchTokens) {
        const clean = token.replace(/[,%"']/g, '');
        if (clean) {
          query = query.ilike('name', `%${clean}%`);
        }
      }
    }
  }
  if (category_id)      query = query.eq('category_id', category_id);
  if (min_price != null) query = query.gte('sale_price', min_price);
  if (max_price != null) query = query.lte('sale_price', max_price);
  if (is_active != null) query = query.eq('is_active', is_active);

  // Stock status filter
  if (stock_status === 'out_of_stock') {
    query = query.eq('current_stock', 0);
  } else if (stock_status === 'low_stock') {
    query = query.gt('current_stock', 0).lte('current_stock', supabase.rpc ? 5 : 5);
    // Note: ideally filter current_stock <= min_stock, handled post-query
  } else if (stock_status === 'in_stock') {
    query = query.gt('current_stock', 0);
  }

  // Tags filter (PostgreSQL array overlap)
  if (tags?.length) {
    query = query.overlaps('tags', tags);
  }

  // Sort
  const ascending = sort_dir === 'asc';
  query = query.order(sort_by, { ascending });

  // Pagination
  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data: products, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  // Enrich each product with computed fields
  const enriched = (products || []).map(p => ({
    ...p,
    category_name: p.categories?.name || null,
    category_icon: p.categories?.icon || null,
    stock_status:
      p.current_stock === 0        ? 'out_of_stock' :
      p.current_stock <= p.min_stock ? 'low_stock' :
      'in_stock',
    margin_percent: p.sale_price > 0
      ? Math.round(((p.sale_price - p.cost_price) / p.sale_price) * 1000) / 10
      : 0,
  }));

  // Post-filter low_stock accurately (current_stock <= min_stock)
  let finalProducts = enriched;
  if (stock_status === 'low_stock') {
    finalProducts = enriched.filter(p => p.current_stock > 0 && p.current_stock <= p.min_stock);
  }

  return {
    success: true,
    data: finalProducts,
    pagination: {
      page, limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  };
}


/**
 * getProductById — Chi tiết sản phẩm (via RPC)
 */
export async function getProductById(productId) {
  const { data, error } = await supabase.rpc('get_product_detail', {
    p_product_id: productId,
  });

  if (error) return { success: false, status: 500, message: error.message };
  if (!data) return { success: false, status: 404, message: 'Không tìm thấy sản phẩm' };

  return { success: true, data };
}


/**
 * createProduct — Tạo sản phẩm mới (with optional images + variants)
 */
export async function createProduct(data, imageFiles = []) {
  const {
    name, category_id, description,
    cost_price, sale_price,
    current_stock = 0, min_stock = 5,
    unit = 'gói', brand, origin, weight,
    tags = [],
    variants = [],
    // TapHoa Pro grocery fields
    barcode, storage_location,
    unit_box, qty_per_box, unit_pack, qty_per_pack, unit_single,
    cost_box, price_box, price_pack, price_single,
  } = data;

  // Validate required
  if (!name?.trim()) return { success: false, status: 400, message: 'Tên hàng hoá là bắt buộc' };
  if (!sale_price || sale_price <= 0) return { success: false, status: 400, message: 'Giá bán phải > 0' };

  // Margin warning
  const marginWarning = sale_price < cost_price ? 'Giá bán thấp hơn giá nhập!' :
    cost_price && ((sale_price - cost_price) / sale_price) < 0.1 ? 'Biên lợi nhuận < 10%' : null;

  // Auto-generate SKU
  let sku = data.sku;
  if (!sku && category_id) {
    const { data: catData } = await supabase
      .from('categories')
      .select('name')
      .eq('id', category_id)
      .single();

    if (catData) {
      const { data: skuResult } = await supabase.rpc('generate_sku', {
        category_name: catData.name,
      });
      sku = skuResult;
    }
  }
  if (!sku) sku = `SP-${Date.now().toString(36).toUpperCase()}`;

  // Insert product
  const { data: product, error } = await supabase
    .from('products')
    .insert({
      name: name.trim(),
      sku,
      category_id: category_id || null,
      description: description || null,
      cost_price: cost_price || 0,
      sale_price,
      current_stock,
      min_stock,
      unit,
      brand: brand || null,
      origin: origin || null,
      weight: weight || null,
      tags,
      is_active: true,
      // TapHoa Pro grocery fields
      barcode: barcode || null,
      storage_location: storage_location || null,
      unit_box: unit_box || null,
      qty_per_box: qty_per_box || 1,
      unit_pack: unit_pack || null,
      qty_per_pack: qty_per_pack || 1,
      unit_single: unit_single || null,
      cost_box: cost_box || 0,
      price_box: price_box || 0,
      price_pack: price_pack || 0,
      price_single: price_single || 0,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') return { success: false, status: 409, message: 'SKU đã tồn tại' };
    return { success: false, status: 500, message: error.message };
  }

  // Save images — ImageUploadZone converts to base64 data URLs directly
  // imageFiles = ImageFile[] with .url already set (base64 or external link)
  if (imageFiles.length > 0) {
    try {
      const imageUrls = imageFiles.filter(f => f.url).map(f => f.url);
      if (imageUrls.length > 0) {
        await supabase
          .from('products')
          .update({ image_url: imageUrls[0] })
          .eq('id', product.id);
        product.image_url = imageUrls[0];
      }
    } catch (uploadErr) {
      console.error('Image save failed:', uploadErr.message);
    }
  }

  // Insert variants
  if (variants.length > 0) {
    const variantRows = variants.map(v => ({
      product_id: product.id,
      name: v.name,
      sku_suffix: v.sku_suffix || null,
      cost_price: v.cost_price || null,
      sale_price: v.sale_price || null,
      stock: v.stock || 0,
    }));
    await supabase.from('product_variants').insert(variantRows);
  }

  return {
    success: true,
    data: product,
    warning: marginWarning,
  };
}


/**
 * updateProduct — Cập nhật sản phẩm (with image add/remove)
 */
export async function updateProduct(productId, data, newImageFiles = [], deletedImagePublicIds = []) {
  // Build update payload (only changed fields)
  const updateData = {};
  const fields = ['name', 'category_id', 'description', 'cost_price', 'sale_price',
    'current_stock', 'min_stock', 'unit', 'brand', 'origin', 'weight', 'tags', 'is_active',
    'barcode', 'storage_location', 'unit_box', 'qty_per_box', 'unit_pack', 'qty_per_pack',
    'unit_single', 'cost_box', 'price_box', 'price_pack', 'price_single'];

  for (const f of fields) {
    if (data[f] !== undefined) updateData[f] = data[f];
  }

  // Validate SKU unique if changed
  if (data.sku) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('sku', data.sku)
      .neq('id', productId)
      .single();

    if (existing) return { success: false, status: 409, message: 'SKU đã tồn tại' };
    updateData.sku = data.sku;
  }

  // Handle image deletions
  if (deletedImagePublicIds.length > 0) {
    for (const pubId of deletedImagePublicIds) {
      await deleteProductImage(pubId);
    }
    // Remove deleted URLs from images array
    const { data: current } = await supabase
      .from('products')
      .select('images')
      .eq('id', productId)
      .single();

    if (current?.images) {
      // Filter out URLs containing the deleted public_ids
      const remaining = current.images.filter(url =>
        !deletedImagePublicIds.some(pubId => url.includes(pubId.replace('stockmate/products/', '')))
      );
      updateData.images = remaining;
      updateData.image_url = remaining[0] || null;
    }
  }

  // Handle images — ImageUploadZone provides ImageFile[] with .url already set
  if (newImageFiles && Array.isArray(newImageFiles)) {
    const imageUrls = newImageFiles.filter(f => f.url).map(f => f.url);
    if (imageUrls.length > 0) {
      updateData.image_url = imageUrls[0];
    } else if (newImageFiles.length === 0) {
      // User removed all images
      updateData.image_url = null;
    }
  }

  // Update product
  const { data: product, error } = await supabase
    .from('products')
    .update(updateData)
    .eq('id', productId)
    .select('*, categories(id, name, icon)')
    .single();

  if (error) return { success: false, status: 500, message: error.message };
  if (!product) return { success: false, status: 404, message: 'Không tìm thấy sản phẩm' };

  return { success: true, data: product };
}


/**
 * deleteProduct — Xoá hoặc ẩn sản phẩm
 */
export async function deleteProduct(productId) {
  // Check if product has order_items
  const { count } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', productId);

  if (count > 0) {
    // Soft delete — hide product
    const { error } = await supabase
      .from('products')
      .update({ is_active: false })
      .eq('id', productId);

    if (error) return { success: false, status: 500, message: error.message };

    return { success: true, message: 'Sản phẩm đã được ẩn (có đơn hàng liên quan)' };
  }

  // Hard delete — also clean up Cloudinary images
  const { data: product } = await supabase
    .from('products')
    .select('images')
    .eq('id', productId)
    .single();

  if (product?.images?.length) {
    for (const url of product.images) {
      // Extract public_id from URL
      const match = url.match(/stockmate\/products\/[^.]+/);
      if (match) await deleteProductImage(match[0]);
    }
  }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá sản phẩm vĩnh viễn' };
}


// ═══════════════════════════════════════════════════════════
// CATEGORIES
// ═══════════════════════════════════════════════════════════

/**
 * getCategories — Danh sách danh mục + số lượng sản phẩm
 */
export async function getCategories() {
  const { data: categories, error } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (error) return { success: false, status: 500, message: error.message };

  // Count products per category
  if (categories?.length) {
    const { data: counts } = await supabase
      .from('products')
      .select('category_id')
      .eq('is_active', true);

    const countMap = {};
    for (const row of counts || []) {
      countMap[row.category_id] = (countMap[row.category_id] || 0) + 1;
    }

    for (const cat of categories) {
      cat.product_count = countMap[cat.id] || 0;
    }
  }

  return { success: true, data: categories || [] };
}


/**
 * createCategory — Tạo danh mục mới
 */
export async function createCategory(data) {
  const { name, icon } = data;
  if (!name?.trim()) return { success: false, status: 400, message: 'Tên danh mục là bắt buộc' };

  const { data: category, error } = await supabase
    .from('categories')
    .insert({ name: name.trim(), icon: icon || null })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') return { success: false, status: 409, message: 'Danh mục đã tồn tại' };
    return { success: false, status: 500, message: error.message };
  }

  return { success: true, data: category };
}


/**
 * updateCategory — Cập nhật danh mục
 */
export async function updateCategory(categoryId, data) {
  const { name, icon } = data;
  const updateData = {};
  if (name !== undefined) updateData.name = name.trim();
  if (icon !== undefined) updateData.icon = icon;

  const { data: category, error } = await supabase
    .from('categories')
    .update(updateData)
    .eq('id', categoryId)
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: category };
}


/**
 * deleteCategory — Xoá danh mục (chỉ nếu không có sản phẩm)
 */
export async function deleteCategory(categoryId) {
  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', categoryId)
    .eq('is_active', true);

  if (count > 0) {
    return {
      success: false, status: 409,
      message: `Danh mục đang có ${count} sản phẩm, không thể xoá`,
      product_count: count,
    };
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá danh mục' };
}


// ═══════════════════════════════════════════════════════════
// VARIANTS
// ═══════════════════════════════════════════════════════════

/**
 * getProductVariants — Lấy variants của sản phẩm
 */
export async function getProductVariants(productId) {
  const { data, error } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', productId)
    .order('name');

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: data || [] };
}


/**
 * upsertVariants — Sync biến thể (replace all for a product)
 */
export async function upsertVariants(productId, variants = []) {
  // Delete existing
  await supabase
    .from('product_variants')
    .delete()
    .eq('product_id', productId);

  if (variants.length === 0) return { success: true, data: [] };

  const rows = variants.map(v => ({
    product_id: productId,
    name: v.name,
    sku_suffix: v.sku_suffix || null,
    cost_price: v.cost_price || null,
    sale_price: v.sale_price || null,
    stock: v.stock || 0,
    is_active: v.is_active !== false,
  }));

  const { data, error } = await supabase
    .from('product_variants')
    .insert(rows)
    .select();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data };
}


// ═══════════════════════════════════════════════════════════
// STOCK HISTORY
// ═══════════════════════════════════════════════════════════

/**
 * getProductStockHistory — Lịch sử nhập/xuất kho
 */
export async function getProductStockHistory(productId) {
  const history = [];

  // Source 1: Imports
  const { data: imports } = await supabase
    .from('stock_import_items')
    .select(`
      id, quantity, cost_price, subtotal,
      stock_imports(id, import_date, status, note, suppliers(name))
    `)
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(20);

  for (const imp of imports || []) {
    history.push({
      type: 'import',
      quantity: imp.quantity,
      price: imp.cost_price,
      date: imp.stock_imports?.import_date,
      reference: imp.stock_imports?.note || 'Nhập kho',
      supplier: imp.stock_imports?.suppliers?.name || null,
    });
  }

  // Source 2: Sales (completed orders)
  const { data: sales } = await supabase
    .from('order_items')
    .select(`
      id, quantity, sale_price, total,
      orders(id, code, status, created_at, customers(full_name))
    `)
    .eq('product_id', productId)
    .eq('orders.status', 'Hoàn thành')
    .order('created_at', { ascending: false })
    .limit(20);

  for (const sale of sales || []) {
    if (!sale.orders) continue;
    history.push({
      type: 'sale',
      quantity: -sale.quantity,
      price: sale.sale_price,
      date: sale.orders.created_at,
      reference: sale.orders.code || sale.orders.id.substring(0, 8),
      customer: sale.orders.customers?.full_name || 'Khách vãng lai',
    });
  }

  // Sort by date DESC
  history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { success: true, data: history.slice(0, 30) };
}


/**
 * getInventoryStats — Thống kê tổng quan kho
 */
export async function getInventoryStats() {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, current_stock, min_stock, cost_price, sale_price, sold_count, is_active')
    .eq('is_active', true);

  if (error) return { success: false, status: 500, message: error.message };

  const stats = {
    total_products: products.length,
    total_stock_value: products.reduce((s, p) => s + (p.current_stock * p.cost_price), 0),
    total_sale_value: products.reduce((s, p) => s + (p.current_stock * p.sale_price), 0),
    out_of_stock: products.filter(p => p.current_stock === 0).length,
    low_stock: products.filter(p => p.current_stock > 0 && p.current_stock <= p.min_stock).length,
    in_stock: products.filter(p => p.current_stock > p.min_stock).length,
    total_sold: products.reduce((s, p) => s + (p.sold_count || 0), 0),
  };

  return { success: true, data: stats };
}
