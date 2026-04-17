import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Customer Service (Complete CRUD + Notes + Tags + Debt)
// ═══════════════════════════════════════════════════════════

/**
 * getCustomers — Danh sách khách hàng (phân trang + lọc + sắp xếp)
 */
export async function getCustomers(filters = {}) {
  const {
    search,
    rank,
    tag_id,
    source,
    has_debt,
    inactive_days,
    province,
    sort_by = 'created_at',
    sort_dir = 'desc',
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('customers')
    .select('*', { count: 'exact' });

  // Apply filters
  if (search) {
    query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%`);
  }
  if (rank)     query = query.eq('rank', rank);
  if (source)   query = query.eq('source', source);
  if (province) query = query.eq('province', province);

  // Inactive days: customers who haven't ordered in N days
  if (inactive_days) {
    const cutoff = new Date(Date.now() - inactive_days * 86400000).toISOString();
    query = query.or(`last_order_at.is.null,last_order_at.lt.${cutoff}`);
  }

  // Sort
  const ascending = sort_dir === 'asc';
  query = query.order(sort_by, { ascending });

  // Pagination
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.range(from, to);

  const { data: customers, count, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  // Enrich each customer with tags + debt from separate queries
  if (customers?.length) {
    const custIds = customers.map(c => c.id);

    // Fetch tags
    const { data: tagMaps } = await supabase
      .from('customer_tag_map')
      .select('customer_id, customer_tags(id, name, color)')
      .in('customer_id', custIds);

    // Fetch debts
    const { data: debtRows } = await supabase
      .from('orders')
      .select('customer_id, debt_amount')
      .in('customer_id', custIds)
      .neq('payment_status', 'Đã thanh toán')
      .neq('status', 'Đã huỷ');

    // Build lookup maps
    const tagMap = {};
    for (const tm of tagMaps || []) {
      if (!tagMap[tm.customer_id]) tagMap[tm.customer_id] = [];
      if (tm.customer_tags) tagMap[tm.customer_id].push(tm.customer_tags);
    }

    const debtMap = {};
    for (const dr of debtRows || []) {
      debtMap[dr.customer_id] = (debtMap[dr.customer_id] || 0) + (dr.debt_amount || 0);
    }

    // Enrich
    for (const c of customers) {
      c.tags = tagMap[c.id] || [];
      c.total_debt = debtMap[c.id] || 0;
    }

    // Post-filter: has_debt (can't filter in Supabase directly)
    if (has_debt === true) {
      const filtered = customers.filter(c => c.total_debt > 0);
      return {
        success: true,
        data: filtered,
        pagination: { page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) },
      };
    }

    // Post-filter: tag_id
    if (tag_id) {
      const filtered = customers.filter(c => c.tags?.some(t => t.id === tag_id));
      return {
        success: true,
        data: filtered,
        pagination: { page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) },
      };
    }
  }

  return {
    success: true,
    data: customers || [],
    pagination: {
      page, limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  };
}


/**
 * getCustomerById — Lấy hồ sơ khách hàng đầy đủ
 * Uses RPC get_customer_profile for optimal single-query fetch
 */
export async function getCustomerById(customerId) {
  const { data, error } = await supabase.rpc('get_customer_profile', {
    p_customer_id: customerId,
  });

  if (error) return { success: false, status: 500, message: error.message };
  if (!data) return { success: false, status: 404, message: 'Không tìm thấy khách hàng' };

  return { success: true, data };
}


/**
 * createCustomer — Tạo khách hàng mới (full form)
 */
export async function createCustomer(data) {
  const {
    full_name, phone, email, address, social_link,
    source = 'Trực tiếp', gender, birthday, province, note,
    tags = [],
  } = data;

  // Validate required
  if (!full_name?.trim()) {
    return { success: false, status: 400, message: 'Tên khách hàng là bắt buộc' };
  }

  // Check phone uniqueness
  if (phone) {
    const { data: existing } = await supabase
      .from('customers')
      .select('id, full_name, phone')
      .eq('phone', phone)
      .single();

    if (existing) {
      return {
        success: false, status: 409,
        message: 'Số điện thoại đã tồn tại',
        existing_customer: existing,
      };
    }
  }

  const { data: customer, error } = await supabase
    .from('customers')
    .insert({
      full_name: full_name.trim(),
      phone: phone || null,
      email: email || null,
      address: address || null,
      social_link: social_link || null,
      source,
      gender: gender || null,
      birthday: birthday || null,
      province: province || null,
      note: note || null,
    })
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  // Save tags (if any)
  if (tags.length > 0 && customer) {
    try {
      for (const tagName of tags) {
        // Find or create tag
        let tagId;
        const { data: existing } = await supabase
          .from('customer_tags')
          .select('id')
          .eq('name', tagName)
          .single();

        if (existing) {
          tagId = existing.id;
        } else {
          const { data: created } = await supabase
            .from('customer_tags')
            .insert({ name: tagName, color: '#C8E600' })
            .select('id')
            .single();
          tagId = created?.id;
        }

        if (tagId) {
          await supabase.from('customer_tag_map').insert({
            customer_id: customer.id,
            tag_id: tagId,
          });
        }
      }
    } catch (tagErr) {
      console.error('Tag save error (non-fatal):', tagErr);
    }
  }

  return { success: true, data: customer };
}


/**
 * quickCreateCustomer — Tạo nhanh (lead capture từ Zalo/Facebook)
 */
export async function quickCreateCustomer(data) {
  const { full_name, phone, social_link, source = 'Trực tiếp' } = data;

  if (!full_name?.trim()) {
    return { success: false, status: 400, message: 'Tên khách hàng là bắt buộc' };
  }

  // Check phone if provided
  if (phone) {
    const { data: existing } = await supabase
      .from('customers')
      .select('id, full_name, phone, rank')
      .eq('phone', phone)
      .single();

    if (existing) {
      return {
        success: false, status: 409,
        message: 'Số điện thoại đã tồn tại',
        existing_customer: existing,
      };
    }
  }

  const { data: customer, error } = await supabase
    .from('customers')
    .insert({
      full_name: full_name.trim(),
      phone: phone || null,
      social_link: social_link || null,
      source,
    })
    .select('id, full_name, phone, rank, created_at')
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: customer };
}


/**
 * updateCustomer — Cập nhật thông tin khách hàng
 */
export async function updateCustomer(customerId, data) {
  const {
    full_name, phone, email, address, social_link,
    source, gender, birthday, province,
  } = data;

  // Validate phone unique (exclude self)
  if (phone) {
    const { data: existing } = await supabase
      .from('customers')
      .select('id, full_name, phone')
      .eq('phone', phone)
      .neq('id', customerId)
      .single();

    if (existing) {
      return {
        success: false, status: 409,
        message: 'Số điện thoại đã được sử dụng bởi khách hàng khác',
        existing_customer: existing,
      };
    }
  }

  const updateData = {};
  if (full_name !== undefined) updateData.full_name = full_name.trim();
  if (phone !== undefined)     updateData.phone = phone || null;
  if (email !== undefined)     updateData.email = email || null;
  if (address !== undefined)   updateData.address = address || null;
  if (social_link !== undefined) updateData.social_link = social_link || null;
  if (source !== undefined)    updateData.source = source;
  if (gender !== undefined)    updateData.gender = gender || null;
  if (birthday !== undefined)  updateData.birthday = birthday || null;
  if (province !== undefined)  updateData.province = province || null;

  const { data: customer, error } = await supabase
    .from('customers')
    .update(updateData)
    .eq('id', customerId)
    .select()
    .single();

  if (error) return { success: false, status: 500, message: error.message };
  if (!customer) return { success: false, status: 404, message: 'Không tìm thấy khách hàng' };

  return { success: true, data: customer };
}


/**
 * deleteCustomer — Xoá khách hàng (chỉ nếu không có đơn hàng)
 */
export async function deleteCustomer(customerId) {
  // Check if customer has orders
  const { count } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', customerId);

  if (count > 0) {
    return {
      success: false, status: 409,
      message: 'Không thể xoá khách hàng đã có đơn hàng',
      order_count: count,
    };
  }

  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', customerId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá khách hàng' };
}


// ═══════════════════════════════════════════════════════════
// NOTES
// ═══════════════════════════════════════════════════════════

/**
 * addCustomerNote — Thêm ghi chú nội bộ
 */
export async function addCustomerNote(customerId, content, userId) {
  if (!content?.trim()) {
    return { success: false, status: 400, message: 'Nội dung ghi chú không được để trống' };
  }

  const { data: note, error } = await supabase
    .from('customer_notes')
    .insert({
      customer_id: customerId,
      content: content.trim(),
      created_by: userId,
    })
    .select(`
      *,
      users:created_by(full_name)
    `)
    .single();

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: note };
}


/**
 * deleteCustomerNote — Xoá ghi chú (chỉ author hoặc Admin)
 */
export async function deleteCustomerNote(noteId, userId, userRole) {
  const { data: note, error: fetchErr } = await supabase
    .from('customer_notes')
    .select('id, created_by')
    .eq('id', noteId)
    .single();

  if (fetchErr || !note) {
    return { success: false, status: 404, message: 'Không tìm thấy ghi chú' };
  }

  // Only note owner or Admin can delete
  if (note.created_by !== userId && userRole !== 'ADMIN') {
    return { success: false, status: 403, message: 'Không có quyền xoá ghi chú này' };
  }

  const { error } = await supabase
    .from('customer_notes')
    .delete()
    .eq('id', noteId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá ghi chú' };
}


// ═══════════════════════════════════════════════════════════
// TAGS
// ═══════════════════════════════════════════════════════════

/**
 * updateCustomerTags — Cập nhật tags cho khách hàng (replace all)
 */
export async function updateCustomerTags(customerId, tagIds = []) {
  // Delete all existing
  await supabase
    .from('customer_tag_map')
    .delete()
    .eq('customer_id', customerId);

  // Insert new
  if (tagIds.length > 0) {
    const rows = tagIds.map(tagId => ({ customer_id: customerId, tag_id: tagId }));
    const { error } = await supabase
      .from('customer_tag_map')
      .insert(rows);

    if (error) return { success: false, status: 500, message: error.message };
  }

  // Return updated tags
  const { data: tags } = await supabase
    .from('customer_tag_map')
    .select('customer_tags(id, name, color)')
    .eq('customer_id', customerId);

  return {
    success: true,
    data: tags?.map(t => t.customer_tags).filter(Boolean) || [],
  };
}


/**
 * getAllTags — Lấy tất cả tags
 */
export async function getAllTags() {
  const { data, error } = await supabase
    .from('customer_tags')
    .select('*')
    .order('name');

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data: data || [] };
}


/**
 * createTag — Tạo tag mới (Admin only)
 */
export async function createTag(name, color = '#C8E600') {
  if (!name?.trim()) {
    return { success: false, status: 400, message: 'Tên tag không được để trống' };
  }

  const { data: tag, error } = await supabase
    .from('customer_tags')
    .insert({ name: name.trim(), color })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') { // unique violation
      return { success: false, status: 409, message: 'Tag đã tồn tại' };
    }
    return { success: false, status: 500, message: error.message };
  }

  return { success: true, data: tag };
}


/**
 * deleteTag — Xoá tag (Admin only)
 */
export async function deleteTag(tagId) {
  const { error } = await supabase
    .from('customer_tags')
    .delete()
    .eq('id', tagId);

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, message: 'Đã xoá tag' };
}


// ═══════════════════════════════════════════════════════════
// DEBT & REPORTS
// ═══════════════════════════════════════════════════════════

/**
 * getCustomerDebtList — Danh sách khách hàng còn nợ
 */
export async function getCustomerDebtList() {
  // Get all orders with debt
  const { data: debtOrders, error } = await supabase
    .from('orders')
    .select('customer_id, debt_amount, customers(id, full_name, phone, rank, last_order_at)')
    .neq('payment_status', 'Đã thanh toán')
    .neq('status', 'Đã huỷ')
    .gt('debt_amount', 0);

  if (error) return { success: false, status: 500, message: error.message };

  // Aggregate by customer
  const debtMap = {};
  for (const row of debtOrders || []) {
    if (!row.customer_id || !row.customers) continue;
    if (!debtMap[row.customer_id]) {
      debtMap[row.customer_id] = {
        ...row.customers,
        total_debt: 0,
        debt_orders: 0,
      };
    }
    debtMap[row.customer_id].total_debt += row.debt_amount || 0;
    debtMap[row.customer_id].debt_orders += 1;
  }

  // Sort by total_debt DESC
  const list = Object.values(debtMap).sort((a, b) => b.total_debt - a.total_debt);

  return { success: true, data: list };
}


/**
 * getCustomerStats — Thống kê tổng quan khách hàng (for dashboard)
 */
export async function getCustomerStats() {
  const { data: customers, error } = await supabase
    .from('customers')
    .select('id, rank, total_spent, order_count, last_order_at, created_at');

  if (error) return { success: false, status: 500, message: error.message };

  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 86400000;

  const stats = {
    total: customers.length,
    by_rank: {
      'Đồng': customers.filter(c => c.rank === 'Đồng').length,
      'Bạc': customers.filter(c => c.rank === 'Bạc').length,
      'Vàng': customers.filter(c => c.rank === 'Vàng').length,
      'Kim cương': customers.filter(c => c.rank === 'Kim cương').length,
    },
    new_this_month: customers.filter(c => new Date(c.created_at).getTime() > thirtyDaysAgo).length,
    inactive_30d: customers.filter(c =>
      !c.last_order_at || new Date(c.last_order_at).getTime() < thirtyDaysAgo
    ).length,
    total_revenue: customers.reduce((s, c) => s + (c.total_spent || 0), 0),
    avg_spent: customers.length > 0
      ? Math.round(customers.reduce((s, c) => s + (c.total_spent || 0), 0) / customers.length)
      : 0,
  };

  return { success: true, data: stats };
}
