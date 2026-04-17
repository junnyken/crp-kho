import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Supplier Service (CRUD + Profile + Stats)
// ═══════════════════════════════════════════════════════════


/**
 * getSuppliers — Danh sách nhà cung cấp
 */
export async function getSuppliers(filters = {}) {
  const {
    search,
    is_active = true,
    sort_by = 'name',
    sort_dir = 'asc',
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('suppliers')
    .select('*', { count: 'exact' });

  if (search) {
    query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%,contact_name.ilike.%${search}%`);
  }
  if (is_active != null) query = query.eq('is_active', is_active);

  const ascending = sort_dir === 'asc';
  query = query.order(sort_by, { ascending });

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data: suppliers, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  // Enrich with import stats
  if (suppliers?.length) {
    const supplierIds = suppliers.map(s => s.id);

    const { data: importData } = await supabase
      .from('stock_imports')
      .select('supplier_id, created_at')
      .in('supplier_id', supplierIds)
      .eq('status', 'Hoàn thành')
      .order('created_at', { ascending: false });

    const statsMap = {};
    for (const imp of importData || []) {
      if (!statsMap[imp.supplier_id]) {
        statsMap[imp.supplier_id] = { import_count: 0, last_import_at: imp.created_at };
      }
      statsMap[imp.supplier_id].import_count += 1;
    }

    for (const s of suppliers) {
      const st = statsMap[s.id] || {};
      s.import_count = st.import_count || 0;
      s.last_import_at = st.last_import_at || null;
    }
  }

  return {
    success: true,
    data: suppliers || [],
    pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit) },
  };
}


/**
 * getSupplierById — Hồ sơ NCC đầy đủ
 */
export async function getSupplierById(supplierId) {
  const { data: supplier, error } = await supabase
    .from('suppliers')
    .select('*')
    .eq('id', supplierId)
    .single();

  if (error || !supplier) {
    return { success: false, status: 404, message: 'Không tìm thấy nhà cung cấp' };
  }

  // Import history (last 10)
  const { data: imports } = await supabase
    .from('stock_imports')
    .select('id, code, total_cost, status, payment_status, paid_amount, created_at')
    .eq('supplier_id', supplierId)
    .order('created_at', { ascending: false })
    .limit(10);

  // Top products imported from this supplier
  const { data: topProducts } = await supabase
    .from('stock_import_items')
    .select('product_id, quantity, cost_price, stock_imports!inner(supplier_id), products(id, name, sku, image_url)')
    .eq('stock_imports.supplier_id', supplierId);

  // Aggregate top products
  const productMap = {};
  for (const item of topProducts || []) {
    if (!item.products) continue;
    const pid = item.product_id;
    if (!productMap[pid]) {
      productMap[pid] = {
        product_id: pid,
        product_name: item.products.name,
        product_sku: item.products.sku,
        product_image: item.products.image_url,
        total_quantity: 0,
        total_value: 0,
        import_count: 0,
      };
    }
    productMap[pid].total_quantity += item.quantity;
    productMap[pid].total_value += item.quantity * item.cost_price;
    productMap[pid].import_count += 1;
  }
  const topProductsList = Object.values(productMap)
    .sort((a, b) => b.total_value - a.total_value)
    .slice(0, 5);

  // Stats
  const totalImports = (imports || []).length;
  const pendingPayment = (imports || [])
    .filter(i => i.payment_status !== 'Đã thanh toán' && i.status !== 'Đã huỷ')
    .reduce((s, i) => s + (i.total_cost - (i.paid_amount || 0)), 0);

  return {
    success: true,
    data: {
      ...supplier,
      import_history: imports || [],
      top_products: topProductsList,
      stats: {
        total_imports: totalImports,
        total_purchased: supplier.total_purchased || 0,
        avg_import_value: totalImports > 0 ? Math.round((supplier.total_purchased || 0) / totalImports) : 0,
        last_import_at: imports?.[0]?.created_at || null,
        pending_payment: pendingPayment,
      },
    },
  };
}


/**
 * createSupplier — Tạo NCC mới
 */
export async function createSupplier(data) {
  const {
    name, phone, email, address, contact_name,
    tax_code, bank_account, bank_name, payment_terms, note,
  } = data;

  if (!name?.trim()) return { success: false, status: 400, message: 'Tên nhà cung cấp là bắt buộc' };

  // Check phone unique if provided
  if (phone) {
    const { data: existing } = await supabase
      .from('suppliers')
      .select('id, name')
      .eq('phone', phone)
      .single();

    if (existing) {
      return { success: false, status: 409, message: `SĐT đã dùng cho NCC: ${existing.name}` };
    }
  }

  const { data: supplier, error } = await supabase
    .from('suppliers')
    .insert({
      name: name.trim(),
      phone: phone || null,
      email: email || null,
      address: address || null,
      contact_name: contact_name || null,
      tax_code: tax_code || null,
      bank_account: bank_account || null,
      bank_name: bank_name || null,
      payment_terms: payment_terms || null,
      note: note || null,
    })
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: supplier };
}


/**
 * updateSupplier — Cập nhật NCC
 */
export async function updateSupplier(supplierId, data) {
  const fields = ['name', 'phone', 'email', 'address', 'contact_name',
    'tax_code', 'bank_account', 'bank_name', 'payment_terms', 'note'];

  const updateData = {};
  for (const f of fields) {
    if (data[f] !== undefined) updateData[f] = data[f] || null;
  }

  // Phone unique check (exclude self)
  if (data.phone) {
    const { data: existing } = await supabase
      .from('suppliers')
      .select('id, name')
      .eq('phone', data.phone)
      .neq('id', supplierId)
      .single();

    if (existing) {
      return { success: false, status: 409, message: `SĐT đã dùng cho NCC: ${existing.name}` };
    }
  }

  const { data: supplier, error } = await supabase
    .from('suppliers')
    .update({ ...updateData, updated_at: new Date().toISOString() })
    .eq('id', supplierId)
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };
  if (!supplier) return { success: false, status: 404, message: 'Không tìm thấy NCC' };

  return { success: true, data: supplier };
}


/**
 * deleteSupplier — Xoá hoặc ẩn NCC
 */
export async function deleteSupplier(supplierId) {
  // Check if has imports
  const { count } = await supabase
    .from('stock_imports')
    .select('id', { count: 'exact', head: true })
    .eq('supplier_id', supplierId);

  if (count > 0) {
    // Soft delete
    const { error } = await supabase
      .from('suppliers')
      .update({ is_active: false })
      .eq('id', supplierId);

    if (error) return { success: false, status: 500, message: error.message };

    return { success: true, message: 'NCC đã được ẩn (có phiếu nhập liên quan)' };
  }

  // Hard delete
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', supplierId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá nhà cung cấp' };
}


/**
 * getSupplierStats — Thống kê tổng quan NCC (for dashboard)
 */
export async function getSupplierStats() {
  const { data: suppliers, error } = await supabase
    .from('suppliers')
    .select('id, name, total_purchased, is_active')
    .eq('is_active', true);

  if (error) return { success: false, status: 500, message: error.message };

  // Get pending payments
  const { data: pendingImports } = await supabase
    .from('stock_imports')
    .select('supplier_id, total_cost, paid_amount')
    .neq('payment_status', 'Đã thanh toán')
    .neq('status', 'Đã huỷ');

  const pendingMap = {};
  for (const imp of pendingImports || []) {
    pendingMap[imp.supplier_id] = (pendingMap[imp.supplier_id] || 0) + (imp.total_cost - (imp.paid_amount || 0));
  }

  const stats = {
    total_suppliers: suppliers.length,
    total_purchased: suppliers.reduce((s, sup) => s + (sup.total_purchased || 0), 0),
    total_pending: Object.values(pendingMap).reduce((s, v) => s + v, 0),
    suppliers_with_debt: Object.keys(pendingMap).length,
    top_suppliers: [...suppliers]
      .sort((a, b) => (b.total_purchased || 0) - (a.total_purchased || 0))
      .slice(0, 5)
      .map(s => ({
        id: s.id, name: s.name,
        total_purchased: s.total_purchased,
        pending: pendingMap[s.id] || 0,
      })),
  };

  return { success: true, data: stats };
}
