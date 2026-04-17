import * as XLSX from 'xlsx';
import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Import Service (Products & Customers)
// ═══════════════════════════════════════════════════════════

// ─── File Parsing ─────────────────────────────────────────

/**
 * parseFile — Read Excel/CSV file and return headers + rows
 */
export async function parseFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(ws, { defval: '' });
  const headers = data.length > 0 ? Object.keys(data[0]) : [];
  return { headers, rows: data, sheetName: wb.SheetNames[0] };
}

/**
 * detectFormat — Check if file is WooCommerce export
 */
export function detectFormat(headers) {
  const hLower = headers.map(h => String(h).toLowerCase().trim());
  const hasWooKeys = hLower.includes('sku') && (hLower.includes('loại') || hLower.includes('type'));
  if (hasWooKeys) return 'woocommerce';
  return 'custom';
}

// ─── Column Mapping ───────────────────────────────────────

const PRODUCT_FIELD_MAP_WOO = {
  'sku': 'sku',
  'tên': 'name',
  'name': 'name',
  'danh mục': 'category_name',
  'categories': 'category_name',
  'thương hiệu': 'brand',
  'brand': 'brand',
  'mô tả ngắn': 'description',
  'short description': 'description',
  'mô tả': 'description_long',
  'description': 'description_long',
  'tồn kho': 'current_stock',
  'stock': 'current_stock',
  'giá vốn': 'cost_price',
  'regular price': 'cost_price',
  'giá bán': 'sale_price',
  'sale price': 'sale_price',
  'price': 'sale_price',
  'đơn vị': 'unit',
  'hình ảnh': 'images',
  'images': 'images',
  'loại': '_type',
  'type': '_type',
  'id': 'external_ref',
};

const PRODUCT_FIELD_MAP_CUSTOM = { ...PRODUCT_FIELD_MAP_WOO };

const CUSTOMER_FIELD_MAP = {
  'tên': 'full_name',
  'họ tên': 'full_name',
  'họ và tên': 'full_name',
  'name': 'full_name',
  'full_name': 'full_name',
  'sđt': 'phone',
  'số điện thoại': 'phone',
  'phone': 'phone',
  'điện thoại': 'phone',
  'email': 'email',
  'địa chỉ': 'address',
  'address': 'address',
  'nguồn': 'source',
  'source': 'source',
  'ghi chú': 'note',
  'note': 'note',
};

/**
 * autoMapColumns — Return mapping { fileColumn → appField }
 */
export function autoMapColumns(headers, format, type = 'products') {
  const fieldMap = type === 'customers'
    ? CUSTOMER_FIELD_MAP
    : (format === 'woocommerce' ? PRODUCT_FIELD_MAP_WOO : PRODUCT_FIELD_MAP_CUSTOM);

  const mapping = {};
  for (const h of headers) {
    const key = String(h).toLowerCase().trim();
    if (fieldMap[key]) {
      mapping[h] = fieldMap[key];
    }
  }
  return mapping;
}

/**
 * Get available app fields for manual mapping
 */
export function getProductFields() {
  return [
    { value: '', label: '— Bỏ qua —' },
    { value: 'sku', label: 'SKU' },
    { value: 'name', label: 'Tên sản phẩm' },
    { value: 'category_name', label: 'Danh mục' },
    { value: 'brand', label: 'Thương hiệu' },
    { value: 'description', label: 'Mô tả ngắn' },
    { value: 'current_stock', label: 'Tồn kho' },
    { value: 'cost_price', label: 'Giá vốn' },
    { value: 'sale_price', label: 'Giá bán' },
    { value: 'unit', label: 'Đơn vị' },
    { value: 'images', label: 'Hình ảnh' },
  ];
}

export function getCustomerFields() {
  return [
    { value: '', label: '— Bỏ qua —' },
    { value: 'full_name', label: 'Tên khách hàng' },
    { value: 'phone', label: 'Số điện thoại' },
    { value: 'email', label: 'Email' },
    { value: 'address', label: 'Địa chỉ' },
    { value: 'source', label: 'Nguồn' },
    { value: 'note', label: 'Ghi chú' },
  ];
}

// ─── Image URL Parsing ────────────────────────────────────

export function parseImageUrls(imageCell) {
  if (!imageCell) return [];
  const urls = String(imageCell)
    .split(/,\s*/)
    .map(u => u.trim())
    .filter(u => u.startsWith('http'));
  return urls.slice(0, 5);
}

// ─── Source Mapping ───────────────────────────────────────

function mapSource(raw) {
  if (!raw) return 'Trực tiếp';
  const s = String(raw).trim().toLowerCase();
  if (s.includes('facebook') || s === 'fb') return 'Facebook';
  if (s.includes('zalo')) return 'Zalo';
  if (s.includes('website') || s.includes('web')) return 'Website';
  if (s.includes('giới thiệu') || s.includes('referral')) return 'Giới thiệu';
  return 'Trực tiếp';
}

// ─── Row Transformation ──────────────────────────────────

export function transformRow(row, mapping) {
  const result = {};
  for (const [fileCol, appField] of Object.entries(mapping)) {
    if (appField && row[fileCol] !== undefined) {
      result[appField] = row[fileCol];
    }
  }
  return result;
}

// ─── Validation ───────────────────────────────────────────

export function validateProductRow(mapped, existingSkus = new Set()) {
  const errors = [];
  const sku = String(mapped.sku || '').trim().toUpperCase();
  const name = String(mapped.name || '').trim();

  if (!name) errors.push('Tên sản phẩm trống');
  if (!sku) errors.push('SKU trống');

  let status = 'new';
  if (sku && existingSkus.has(sku)) status = 'update';
  if (errors.length > 0) status = 'error';

  return { valid: errors.length === 0, errors, status, sku };
}

export function validateCustomerRow(mapped, existingPhones = new Set()) {
  const errors = [];
  const name = String(mapped.full_name || '').trim();
  const phone = String(mapped.phone || '').trim();

  if (!name) errors.push('Tên khách hàng trống');

  let status = 'new';
  if (phone && existingPhones.has(phone)) status = 'update';
  if (errors.length > 0) status = 'error';

  return { valid: errors.length === 0, errors, status };
}

// ─── Category Helper ──────────────────────────────────────

async function findOrCreateCategory(name) {
  if (!name) return null;
  const trimmed = String(name).trim();
  if (!trimmed) return null;

  // Try find existing
  const { data: existing } = await supabase
    .from('categories')
    .select('id')
    .ilike('name', trimmed)
    .single();

  if (existing) return existing.id;

  // Create new
  const { data: created, error } = await supabase
    .from('categories')
    .insert({ name: trimmed })
    .select('id')
    .single();

  if (error) {
    console.warn('Category creation failed:', error.message);
    return null;
  }
  return created.id;
}

// ─── Product Import ──────────────────────────────────────

export async function importProducts(rows, mapping, options = {}, onProgress) {
  const {
    skipErrors = true,
    updateExisting = true,
    importImages = false,
    createCategories = true,
  } = options;

  // 1. Transform all rows
  const mapped = rows.map(r => transformRow(r, mapping));

  // 2. Get existing SKUs
  const skus = mapped.map(m => String(m.sku || '').trim().toUpperCase()).filter(Boolean);
  const { data: existingProducts } = await supabase
    .from('products')
    .select('id, sku')
    .in('sku', skus.length > 0 ? skus : ['__NONE__']);

  const existingSkuMap = new Map();
  for (const p of existingProducts || []) {
    existingSkuMap.set(p.sku, p.id);
  }

  // 3. Category cache
  const categoryCache = new Map();

  const results = { inserted: 0, updated: 0, skipped: 0, errors: [], logs: [] };
  const BATCH_SIZE = 50;

  for (let i = 0; i < mapped.length; i++) {
    const m = mapped[i];
    const idx = i + 1;
    const sku = String(m.sku || '').trim().toUpperCase();
    const name = String(m.name || '').trim();

    // Validate
    if (!name || !sku) {
      if (skipErrors) {
        results.skipped++;
        results.logs.push({ idx, name: name || sku || '?', status: 'error', message: 'Thiếu SKU hoặc Tên' });
        onProgress?.({ current: idx, total: mapped.length, ...results });
        continue;
      } else {
        results.errors.push({ idx, message: `Dòng ${idx}: Thiếu SKU hoặc Tên` });
        onProgress?.({ current: idx, total: mapped.length, ...results });
        continue;
      }
    }

    // Resolve category
    let category_id = null;
    if (m.category_name) {
      const catName = String(m.category_name).trim();
      if (categoryCache.has(catName)) {
        category_id = categoryCache.get(catName);
      } else if (createCategories) {
        category_id = await findOrCreateCategory(catName);
        categoryCache.set(catName, category_id);
      }
    }

    // Parse images
    const images = importImages ? parseImageUrls(m.images) : [];

    // Build product data
    const productData = {
      name,
      sku,
      category_id,
      description: m.description || null,
      brand: m.brand || null,
      cost_price: parseInt(m.cost_price) || 0,
      sale_price: parseInt(m.sale_price) || 0,
      current_stock: parseInt(m.current_stock) || 0,
      min_stock: 5,
      unit: m.unit || 'cái',
      is_active: true,
    };

    if (images.length > 0) {
      productData.images = images;
      productData.image_url = images[0];
    }

    try {
      const existingId = existingSkuMap.get(sku);

      if (existingId) {
        if (updateExisting) {
          const { error } = await supabase
            .from('products')
            .update(productData)
            .eq('id', existingId);

          if (error) throw error;
          results.updated++;
          results.logs.push({ idx, name, status: 'updated', message: 'Cập nhật' });
        } else {
          results.skipped++;
          results.logs.push({ idx, name, status: 'skipped', message: 'Trùng SKU, bỏ qua' });
        }
      } else {
        const { data: newP, error } = await supabase
          .from('products')
          .insert(productData)
          .select('id, sku')
          .single();

        if (error) {
          if (error.code === '23505') {
            // Duplicate SKU race condition
            results.skipped++;
            results.logs.push({ idx, name, status: 'skipped', message: 'SKU đã tồn tại' });
          } else {
            throw error;
          }
        } else {
          existingSkuMap.set(sku, newP.id);
          results.inserted++;
          results.logs.push({ idx, name, status: 'inserted', message: 'Thêm mới' });
        }
      }
    } catch (err) {
      results.errors.push({ idx, message: `${name}: ${err.message}` });
      results.logs.push({ idx, name, status: 'error', message: err.message });
    }

    onProgress?.({ current: idx, total: mapped.length, ...results });

    // Small delay every BATCH_SIZE rows to avoid overwhelming
    if (idx % BATCH_SIZE === 0) {
      await new Promise(r => setTimeout(r, 100));
    }
  }

  return results;
}

// ─── Customer Import ─────────────────────────────────────

export async function importCustomers(rows, mapping, options = {}, onProgress) {
  const { skipErrors = true, updateExisting = true } = options;

  const mapped = rows.map(r => transformRow(r, mapping));

  // Get existing phones
  const phones = mapped
    .map(m => String(m.phone || '').trim())
    .filter(Boolean);

  const { data: existingCustomers } = await supabase
    .from('customers')
    .select('id, phone')
    .in('phone', phones.length > 0 ? phones : ['__NONE__']);

  const existingPhoneMap = new Map();
  for (const c of existingCustomers || []) {
    if (c.phone) existingPhoneMap.set(c.phone, c.id);
  }

  const results = { inserted: 0, updated: 0, skipped: 0, errors: [], logs: [] };
  const BATCH_SIZE = 100;

  for (let i = 0; i < mapped.length; i++) {
    const m = mapped[i];
    const idx = i + 1;
    const name = String(m.full_name || '').trim();
    const phone = String(m.phone || '').trim() || null;

    if (!name) {
      if (skipErrors) {
        results.skipped++;
        results.logs.push({ idx, name: phone || '?', status: 'error', message: 'Tên trống' });
        onProgress?.({ current: idx, total: mapped.length, ...results });
        continue;
      }
    }

    const customerData = {
      full_name: name,
      phone,
      email: String(m.email || '').trim() || null,
      address: String(m.address || '').trim() || null,
      source: mapSource(m.source),
      note: String(m.note || '').trim() || null,
      rank: 'Đồng',
      total_spent: 0,
      order_count: 0,
    };

    try {
      const existingId = phone ? existingPhoneMap.get(phone) : null;

      if (existingId) {
        if (updateExisting) {
          const { full_name, email, address, note, source } = customerData;
          const { error } = await supabase
            .from('customers')
            .update({ full_name, email, address, note, source })
            .eq('id', existingId);

          if (error) throw error;
          results.updated++;
          results.logs.push({ idx, name, status: 'updated', message: 'Cập nhật' });
        } else {
          results.skipped++;
          results.logs.push({ idx, name, status: 'skipped', message: 'SĐT trùng, bỏ qua' });
        }
      } else {
        const { data: newC, error } = await supabase
          .from('customers')
          .insert(customerData)
          .select('id, phone')
          .single();

        if (error) {
          if (error.code === '23505') {
            results.skipped++;
            results.logs.push({ idx, name, status: 'skipped', message: 'SĐT đã tồn tại' });
          } else {
            throw error;
          }
        } else {
          if (newC.phone) existingPhoneMap.set(newC.phone, newC.id);
          results.inserted++;
          results.logs.push({ idx, name, status: 'inserted', message: 'Thêm mới' });
        }
      }
    } catch (err) {
      results.errors.push({ idx, message: `${name}: ${err.message}` });
      results.logs.push({ idx, name, status: 'error', message: err.message });
    }

    onProgress?.({ current: idx, total: mapped.length, ...results });

    if (idx % BATCH_SIZE === 0) {
      await new Promise(r => setTimeout(r, 100));
    }
  }

  return results;
}

// ─── Template Generation ─────────────────────────────────

export function generateProductTemplate() {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Data
  const dataRows = [
    { SKU: 'NTH-0001', 'Tên': 'Bản lề giảm chấn inox 304', 'Danh mục': 'Phụ kiện nội thất', 'Thương hiệu': 'Ivan', 'Mô tả ngắn': 'Bản lề chất lượng cao', 'Tồn kho': 50, 'Giá vốn': 85000, 'Giá bán': 120000, 'Đơn vị': 'cái', 'Hình ảnh': 'https://example.com/image1.jpg' },
    { SKU: 'NTH-0002', 'Tên': 'Tay nắm tủ mạ vàng', 'Danh mục': 'Phụ kiện nội thất', 'Thương hiệu': 'Hafele', 'Mô tả ngắn': 'Tay nắm cao cấp mạ vàng', 'Tồn kho': 30, 'Giá vốn': 65000, 'Giá bán': 95000, 'Đơn vị': 'cái', 'Hình ảnh': 'https://example.com/image2.jpg' },
    { SKU: 'NTH-0003', 'Tên': 'Ray trượt giảm chấn 450mm', 'Danh mục': 'Phụ kiện ngăn kéo', 'Thương hiệu': 'Blum', 'Mô tả ngắn': 'Ray trượt êm ái', 'Tồn kho': 25, 'Giá vốn': 120000, 'Giá bán': 180000, 'Đơn vị': 'bộ', 'Hình ảnh': 'https://example.com/image3.jpg' },
  ];
  const ws1 = XLSX.utils.json_to_sheet(dataRows);

  // Set column widths
  ws1['!cols'] = [
    { wch: 12 }, { wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 25 },
    { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Dữ liệu');

  // Sheet 2: Instructions
  const instructions = [
    ['HƯỚNG DẪN NHẬP SẢN PHẨM'],
    [''],
    ['1. Điền thông tin sản phẩm vào sheet "Dữ liệu"'],
    ['2. SKU và Tên sản phẩm là bắt buộc'],
    ['3. Nếu SKU trùng với sản phẩm đã có, hệ thống sẽ cập nhật đè'],
    ['4. Danh mục sẽ tự động tạo nếu chưa tồn tại'],
    ['5. Hình ảnh: nhập URL, nhiều ảnh cách nhau bởi dấu phẩy (tối đa 5)'],
    ['6. Giá vốn, Giá bán: nhập số không có dấu chấm (VD: 85000)'],
    ['7. Đơn vị mặc định: "cái"'],
    [''],
    ['Định dạng hỗ trợ: .xlsx, .xls, .csv'],
    ['Kích thước tối đa: 10MB'],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(instructions);
  ws2['!cols'] = [{ wch: 60 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Hướng dẫn');

  // Download
  XLSX.writeFile(wb, 'MauNhapSanPham.xlsx');
}

export function generateCustomerTemplate() {
  const wb = XLSX.utils.book_new();

  const dataRows = [
    { 'Tên': 'Nguyễn Văn A', 'SĐT': '0909123456', 'Email': 'a@example.com', 'Địa chỉ': '123 Trần Hưng Đạo, Q.1, TP.HCM', 'Nguồn': 'Facebook', 'Ghi chú': 'Khách quen' },
    { 'Tên': 'Trần Thị B', 'SĐT': '0912345678', 'Email': 'b@example.com', 'Địa chỉ': '45 Lý Thường Kiệt, Q.10, TP.HCM', 'Nguồn': 'Zalo', 'Ghi chú': '' },
    { 'Tên': 'Lê Hoàng C', 'SĐT': '0987654321', 'Email': '', 'Địa chỉ': '78 Nguyễn Huệ, Q.1, TP.HCM', 'Nguồn': 'Trực tiếp', 'Ghi chú': 'Mua sỉ' },
  ];
  const ws1 = XLSX.utils.json_to_sheet(dataRows);
  ws1['!cols'] = [
    { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 35 }, { wch: 12 }, { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Dữ liệu');

  const instructions = [
    ['HƯỚNG DẪN NHẬP KHÁCH HÀNG'],
    [''],
    ['1. Điền thông tin khách hàng vào sheet "Dữ liệu"'],
    ['2. Tên khách hàng là bắt buộc'],
    ['3. SĐT dùng để phát hiện trùng — nếu trùng sẽ cập nhật đè'],
    ['4. Nguồn hợp lệ: Trực tiếp / Facebook / Zalo / Website / Giới thiệu'],
    ['5. Nếu nguồn để trống hoặc không khớp, mặc định sẽ là "Trực tiếp"'],
    ['6. Hạng mặc định: Đồng (sẽ tự nâng hạng khi có đơn hàng)'],
    [''],
    ['Định dạng hỗ trợ: .xlsx, .xls, .csv'],
    ['Kích thước tối đa: 10MB'],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(instructions);
  ws2['!cols'] = [{ wch: 60 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Hướng dẫn');

  XLSX.writeFile(wb, 'MauNhapKhachHang.xlsx');
}
