import supabase from '../lib/supabaseClient.js';

// ============================================================
// GET USERS (with order stats)
// ============================================================
export async function getUsers(filters = {}) {
  const { role, is_active, search } = filters;

  let query = supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });

  if (role) query = query.eq('role', role);
  if (typeof is_active === 'boolean') query = query.eq('is_active', is_active);
  if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// ============================================================
// CREATE USER
// ============================================================
export async function createUser(userData) {
  const { full_name, email, role = 'SALES', avatar_url } = userData;

  // Create auth user via Supabase Admin API
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password: 'StockMate@123',
    email_confirm: true,
    user_metadata: { full_name, role },
  });
  if (authError) throw authError;

  // Insert into users table
  const { data, error } = await supabase
    .from('users')
    .insert({
      id: authData.user.id,
      full_name,
      email,
      role,
      avatar_url: avatar_url || null,
    })
    .select()
    .single();

  if (error) throw error;
  return { ...data, temporary_password: 'StockMate@123' };
}

// ============================================================
// UPDATE USER
// ============================================================
export async function updateUser(userId, updates) {
  const { full_name, role, avatar_url, is_active } = updates;
  const updateData = {};

  if (full_name !== undefined) updateData.full_name = full_name;
  if (role !== undefined) updateData.role = role;
  if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
  if (is_active !== undefined) updateData.is_active = is_active;

  const { data, error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// TOGGLE USER ACTIVE
// ============================================================
export async function toggleUserActive(userId, currentUserId) {
  if (userId === currentUserId) {
    throw new Error('Không thể tắt tài khoản của chính mình');
  }

  const { data: user } = await supabase.from('users').select('is_active').eq('id', userId).single();
  if (!user) throw new Error('Không tìm thấy người dùng');

  const { data, error } = await supabase
    .from('users')
    .update({ is_active: !user.is_active })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// RESET PASSWORD (Admin only)
// ============================================================
export async function resetPassword(userId) {
  const defaultPassword = 'StockMate@123';

  const { error } = await supabase.auth.admin.updateUserById(userId, {
    password: defaultPassword,
  });
  if (error) throw error;

  return { success: true, temporary_password: defaultPassword };
}

// ============================================================
// CHANGE PASSWORD (any user)
// ============================================================
export async function changePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
  return { success: true };
}
