import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Inventory Service
// (Overview, List, Imports, Adjustments, Stock Movements)
// ═══════════════════════════════════════════════════════════


/**
 * getInventoryOverview — Tổng quan kho hàng (for dashboard)
 */
export async function getInventoryOverview() {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, current_stock, min_stock, cost_price, sale_price, sold_count, category_id, categories(name)')
    .eq('is_active', true);

  if (error) return { success: false, status: 500, message: error.message };

  const stats = {
    total_sku: products.length,
    total_units: products.reduce((s, p) => s + (p.current_stock || 0), 0),
    total_stock_value: products.reduce((s, p) => s + (p.current_stock * p.cost_price), 0),
    total_sale_value: products.reduce((s, p) => s + (p.current_stock * p.sale_price), 0),
    low_stock_count: products.filter(p => p.current_stock > 0 && p.current_stock <= p.min_stock).length,
    out_of_stock: products.filter(p => p.current_stock === 0).length,
    in_stock: products.filter(p => p.current_stock > p.min_stock).length,
    total_sold: products.reduce((s, p) => s + (p.sold_count || 0), 0),
  };

  // Group by category
  const catMap = {};
  for (const p of products) {
    const catName = p.categories?.name || 'Chưa phân loại';
    if (!catMap[catName]) catMap[catName] = { category_name: catName, sku_count: 0, total_units: 0, total_value: 0 };
    catMap[catName].sku_count += 1;
    catMap[catName].total_units += p.current_stock || 0;
    catMap[catName].total_value += p.current_stock * p.cost_price;
  }
  stats.by_category = Object.values(catMap).sort((a, b) => b.total_value - a.total_value);

  return { success: true, data: stats };
}


/**
 * getInventoryList — Danh sách tồn kho (phân trang + lọc)
 */
export async function getInventoryList(filters = {}) {
  const {
    search,
    category_id,
    stock_status,  // 'all'|'in_stock'|'low_stock'|'out_of_stock'
    sort_by = 'current_stock',
    sort_dir = 'asc',
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('products')
    .select('id, name, sku, image_url, current_stock, min_stock, cost_price, sale_price, sold_count, unit, categories(id, name, icon)', { count: 'exact' })
    .eq('is_active', true);

  if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
  if (category_id) query = query.eq('category_id', category_id);

  if (stock_status === 'out_of_stock') query = query.eq('current_stock', 0);
  else if (stock_status === 'in_stock') query = query.gt('current_stock', 0);

  const ascending = sort_dir === 'asc';
  query = query.order(sort_by, { ascending });

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data: products, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  let enriched = (products || []).map(p => ({
    ...p,
    category_name: p.categories?.name || null,
    category_icon: p.categories?.icon || null,
    stock_value: p.current_stock * p.cost_price,
    stock_status:
      p.current_stock === 0          ? 'out_of_stock' :
      p.current_stock <= p.min_stock ? 'low_stock' :
      'in_stock',
  }));

  // Post-filter low_stock
  if (stock_status === 'low_stock') {
    enriched = enriched.filter(p => p.current_stock > 0 && p.current_stock <= p.min_stock);
  }

  return {
    success: true,
    data: enriched,
    pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit) },
  };
}


// ═══════════════════════════════════════════════════════════
// STOCK IMPORTS
// ═══════════════════════════════════════════════════════════

/**
 * createStockImport — Tạo phiếu nhập kho
 */
export async function createStockImport(data) {
  const {
    supplier_id,
    note,
    expected_date,
    payment_status = 'Chưa thanh toán',
    paid_amount = 0,
    imported_by,
    items = [],
  } = data;

  if (!items.length) return { success: false, status: 400, message: 'Cần ít nhất 1 sản phẩm' };

  // Validate items
  for (const item of items) {
    if (!item.product_id) return { success: false, status: 400, message: 'Thiếu product_id' };
    if (!item.quantity || item.quantity <= 0) return { success: false, status: 400, message: 'Số lượng phải > 0' };
    if (!item.cost_price || item.cost_price <= 0) return { success: false, status: 400, message: 'Giá vốn phải > 0' };
  }

  const total_cost = items.reduce((s, i) => s + (i.quantity * i.cost_price), 0);

  // Insert import record
  const { data: importRecord, error: impErr } = await supabase
    .from('stock_imports')
    .insert({
      supplier_id: supplier_id || null,
      total_cost,
      note: note || null,
      expected_date: expected_date || null,
      status: 'Hoàn thành',
      payment_status,
      paid_amount,
      imported_by: imported_by || null,
    })
    .select('*, suppliers(id, name)')
    .single();

  if (impErr) return { success: false, status: 500, message: impErr.message };

  // Insert items (triggers auto: +current_stock, +stock_movements)
  const itemRows = items.map(i => ({
    import_id: importRecord.id,
    product_id: i.product_id,
    quantity: i.quantity,
    cost_price: i.cost_price,
    subtotal: i.quantity * i.cost_price,
  }));

  const { error: itemErr } = await supabase
    .from('stock_import_items')
    .insert(itemRows);

  if (itemErr) return { success: false, status: 500, message: itemErr.message };

  // Update latest cost_price on each product
  for (const item of items) {
    await supabase
      .from('products')
      .update({ cost_price: item.cost_price })
      .eq('id', item.product_id);
  }

  return { success: true, data: { ...importRecord, items: itemRows } };
}


/**
 * getStockImports — Danh sách phiếu nhập (phân trang)
 */
export async function getStockImports(filters = {}) {
  const {
    supplier_id,
    status,
    payment_status,
    date_from,
    date_to,
    search,
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('stock_imports')
    .select('*, suppliers(id, name), users:imported_by(full_name)', { count: 'exact' });

  if (supplier_id)     query = query.eq('supplier_id', supplier_id);
  if (status)          query = query.eq('status', status);
  if (payment_status)  query = query.eq('payment_status', payment_status);
  if (date_from)       query = query.gte('created_at', date_from);
  if (date_to)         query = query.lte('created_at', date_to);
  if (search)          query = query.or(`code.ilike.%${search}%`);

  query = query.order('created_at', { ascending: false });

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data: imports, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  // Enrich with item count
  if (imports?.length) {
    const importIds = imports.map(i => i.id);
    const { data: itemCounts } = await supabase
      .from('stock_import_items')
      .select('import_id')
      .in('import_id', importIds);

    const countMap = {};
    for (const ic of itemCounts || []) {
      countMap[ic.import_id] = (countMap[ic.import_id] || 0) + 1;
    }
    for (const imp of imports) {
      imp.item_count = countMap[imp.id] || 0;
      imp.supplier_name = imp.suppliers?.name || null;
      imp.staff_name = imp.users?.full_name || null;
    }
  }

  return {
    success: true,
    data: imports || [],
    pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit) },
  };
}


/**
 * getStockImportById — Chi tiết phiếu nhập
 */
export async function getStockImportById(importId) {
  const { data: imp, error } = await supabase
    .from('stock_imports')
    .select('*, suppliers(id, name, phone, address), users:imported_by(full_name)')
    .eq('id', importId)
    .single();

  if (error || !imp) return { success: false, status: 404, message: 'Không tìm thấy phiếu nhập' };

  // Get items with product details
  const { data: items } = await supabase
    .from('stock_import_items')
    .select('*, products(id, name, sku, image_url, unit)')
    .eq('import_id', importId);

  return {
    success: true,
    data: {
      ...imp,
      supplier_name: imp.suppliers?.name || null,
      staff_name: imp.users?.full_name || null,
      items: (items || []).map(i => ({
        ...i,
        product_name: i.products?.name || null,
        product_sku: i.products?.sku || null,
        product_image: i.products?.image_url || null,
        product_unit: i.products?.unit || 'cái',
      })),
    },
  };
}


/**
 * updateImportPayment — Cập nhật thanh toán phiếu nhập
 */
export async function updateImportPayment(importId, paidAmount) {
  const { data: imp } = await supabase
    .from('stock_imports')
    .select('total_cost')
    .eq('id', importId)
    .single();

  if (!imp) return { success: false, status: 404, message: 'Không tìm thấy phiếu nhập' };

  const paymentStatus =
    paidAmount >= imp.total_cost ? 'Đã thanh toán' :
    paidAmount > 0               ? 'Thanh toán một phần' :
    'Chưa thanh toán';

  const { data: updated, error } = await supabase
    .from('stock_imports')
    .update({ paid_amount: paidAmount, payment_status: paymentStatus })
    .eq('id', importId)
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: updated };
}


// ═══════════════════════════════════════════════════════════
// STOCK ADJUSTMENTS
// ═══════════════════════════════════════════════════════════

/**
 * createStockAdjustment — Điều chỉnh kho thủ công
 */
export async function createStockAdjustment(data) {
  const { product_id, type, quantity, reason, created_by } = data;

  if (!product_id) return { success: false, status: 400, message: 'Thiếu sản phẩm' };
  if (!quantity || quantity <= 0) return { success: false, status: 400, message: 'Số lượng phải > 0' };
  if (!reason?.trim()) return { success: false, status: 400, message: 'Lý do điều chỉnh là bắt buộc' };

  // Get current stock
  const { data: product } = await supabase
    .from('products')
    .select('current_stock, cost_price')
    .eq('id', product_id)
    .single();

  if (!product) return { success: false, status: 404, message: 'Không tìm thấy sản phẩm' };

  const stockBefore = product.current_stock;
  let stockAfter;
  let movementType;

  if (type === 'add' || type === 'return') {
    stockAfter = stockBefore + quantity;
    movementType = type === 'add' ? 'adjust_add' : 'return';
  } else {
    stockAfter = stockBefore - quantity;
    movementType = type === 'damage' ? 'damage' : 'adjust_sub';
    if (stockAfter < 0) {
      return { success: false, status: 400, message: `Không đủ tồn kho (hiện có: ${stockBefore})` };
    }
  }

  // Update product stock
  const { error: updateErr } = await supabase
    .from('products')
    .update({ current_stock: stockAfter })
    .eq('id', product_id);

  if (updateErr) return { success: false, status: 500, message: updateErr.message };

  // Insert adjustment record
  const { data: adjustment, error: adjErr } = await supabase
    .from('stock_adjustments')
    .insert({
      product_id, type, quantity,
      reason: reason.trim(),
      created_by: created_by || null,
    })
    .select()
    .single();

  if (adjErr) return { success: false, status: 500, message: adjErr.message };

  // Insert stock movement
  const { error: mvErr } = await supabase
    .from('stock_movements')
    .insert({
      product_id,
      type: movementType,
      quantity,
      stock_before: stockBefore,
      stock_after: stockAfter,
      unit_price: product.cost_price,
      reference_id: adjustment.id,
      note: reason.trim(),
      created_by: created_by || null,
    });

  if (mvErr) console.error('Movement log error:', mvErr.message);

  return {
    success: true,
    data: { ...adjustment, stock_before: stockBefore, stock_after: stockAfter },
  };
}


// ═══════════════════════════════════════════════════════════
// STOCK MOVEMENTS
// ═══════════════════════════════════════════════════════════

/**
 * getStockMovements — Lịch sử biến động kho
 */
export async function getStockMovements(filters = {}) {
  const {
    product_id,
    types,        // string[]
    date_from,
    date_to,
    page = 1,
    limit = 30,
  } = filters;

  let query = supabase
    .from('stock_movements')
    .select('*, products(id, name, sku, image_url), users:created_by(full_name)', { count: 'exact' });

  if (product_id) query = query.eq('product_id', product_id);
  if (types?.length) query = query.in('type', types);
  if (date_from) query = query.gte('created_at', date_from);
  if (date_to)   query = query.lte('created_at', date_to);

  query = query.order('created_at', { ascending: false });

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data: movements, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  const enriched = (movements || []).map(m => ({
    ...m,
    product_name: m.products?.name || null,
    product_sku: m.products?.sku || null,
    product_image: m.products?.image_url || null,
    staff_name: m.users?.full_name || null,
    type_label: {
      import: 'Nhập kho',
      sale: 'Bán hàng',
      adjust_add: 'Điều chỉnh tăng',
      adjust_sub: 'Điều chỉnh giảm',
      return: 'Trả hàng',
      damage: 'Hàng hỏng/mất',
    }[m.type] || m.type,
    is_inbound: ['import', 'adjust_add', 'return'].includes(m.type),
  }));

  return {
    success: true,
    data: enriched,
    pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit) },
  };
}
