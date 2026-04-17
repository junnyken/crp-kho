import supabase from '../lib/supabaseClient.js';

// ============================================================
// GET SETTINGS
// ============================================================
export async function getSettings(group) {
  let query = supabase
    .from('app_settings')
    .select('*')
    .order('group_name')
    .order('key');

  if (group) query = query.eq('group_name', group);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// ============================================================
// UPDATE SETTINGS (batch)
// ============================================================
export async function updateSettings(updates) {
  // updates: [{ key, value }]
  const promises = updates.map(({ key, value }) =>
    supabase
      .from('app_settings')
      .update({ value: String(value) })
      .eq('key', key)
  );

  const results = await Promise.all(promises);
  const errors = results.filter(r => r.error);
  if (errors.length > 0) throw errors[0].error;

  return { success: true, updated: updates.length };
}

// ============================================================
// GET SETTING VALUE (single key, typed)
// ============================================================
export async function getSettingValue(key) {
  const { data, error } = await supabase
    .from('app_settings')
    .select('value, type')
    .eq('key', key)
    .single();

  if (error) throw error;
  if (!data) return null;

  switch (data.type) {
    case 'boolean': return data.value === 'true';
    case 'number':  return Number(data.value);
    default:        return data.value;
  }
}

// ============================================================
// SETTINGS GROUPS (Vietnamese labels)
// ============================================================
export const SETTING_GROUPS = {
  general: { label: 'Thông tin chung', icon: 'Settings' },
  invoice: { label: 'Hóa đơn', icon: 'FileText' },
  alerts:  { label: 'Cảnh báo', icon: 'Bell' },
};
