import supabase from '../lib/supabaseClient.js';

// ============================================================
// GET NOTIFICATIONS (with filters + pagination)
// ============================================================
export async function getNotifications(userRole = 'ADMIN', filters = {}) {
  const {
    is_read,
    type,
    severity,
    limit = 20,
  } = filters;

  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('target_role', userRole)
    .eq('is_dismissed', false)
    .order('created_at', { ascending: false })
    .limit(Math.min(limit, 50));

  if (typeof is_read === 'boolean') query = query.eq('is_read', is_read);
  if (type) query = query.eq('type', type);
  if (severity) query = query.eq('severity', severity);

  const { data, count, error } = await query;
  if (error) throw error;

  // Sort: critical first, then warning, then info/success
  const severityOrder = { critical: 0, warning: 1, info: 2, success: 3 };
  const sorted = (data || []).sort((a, b) => {
    const sa = severityOrder[a.severity] ?? 9;
    const sb = severityOrder[b.severity] ?? 9;
    if (sa !== sb) return sa - sb;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Get unread count
  const { count: unread_count } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('target_role', userRole)
    .eq('is_read', false)
    .eq('is_dismissed', false);

  return {
    notifications: sorted,
    total: count || 0,
    unread_count: unread_count || 0,
  };
}

// ============================================================
// GET UNREAD COUNT
// ============================================================
export async function getUnreadCount(userRole = 'ADMIN') {
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('target_role', userRole)
    .eq('is_read', false)
    .eq('is_dismissed', false);

  if (error) throw error;
  return count || 0;
}

// ============================================================
// MARK AS READ (single)
// ============================================================
export async function markAsRead(notificationId) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) throw error;
  return true;
}

// ============================================================
// MARK ALL AS READ
// ============================================================
export async function markAllAsRead(userRole = 'ADMIN') {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('target_role', userRole)
    .eq('is_read', false);

  if (error) throw error;
  return true;
}

// ============================================================
// DISMISS NOTIFICATION
// ============================================================
export async function dismissNotification(notificationId) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_dismissed: true })
    .eq('id', notificationId);

  if (error) throw error;
  return true;
}

// ============================================================
// GET ALERT SUMMARY (for dashboard bell icon / overview)
// ============================================================
export async function getAlertSummary(userRole = 'ADMIN') {
  const { data, error } = await supabase
    .from('notifications')
    .select('type, severity, created_at')
    .eq('target_role', userRole)
    .eq('is_dismissed', false)
    .eq('is_read', false)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const notifications = data || [];

  const critical_count = notifications.filter(n => n.severity === 'critical').length;
  const warning_count = notifications.filter(n => n.severity === 'warning').length;

  // Group by type
  const typeMap = {};
  notifications.forEach(n => {
    if (!typeMap[n.type]) {
      typeMap[n.type] = { type: n.type, count: 0, latest_at: n.created_at };
    }
    typeMap[n.type].count++;
    if (new Date(n.created_at) > new Date(typeMap[n.type].latest_at)) {
      typeMap[n.type].latest_at = n.created_at;
    }
  });

  return {
    total_unread: notifications.length,
    critical_count,
    warning_count,
    by_type: Object.values(typeMap).sort((a, b) => b.count - a.count),
  };
}

// ============================================================
// ALERT CONFIG MANAGEMENT
// ============================================================
export async function getAlertConfigs() {
  const { data, error } = await supabase
    .from('alert_configs')
    .select('*')
    .order('type');

  if (error) throw error;
  return data || [];
}

export async function updateAlertConfig(type, config, userId) {
  const { data, error } = await supabase
    .from('alert_configs')
    .update({
      is_enabled: config.is_enabled,
      threshold: config.threshold,
      threshold2: config.threshold2,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq('type', type)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// MANUAL TRIGGER (Admin only)
// ============================================================
export async function runAlertChecks() {
  const { error } = await supabase.rpc('run_all_alert_checks');
  if (error) throw error;
  return { success: true, message: 'Đã chạy kiểm tra cảnh báo thành công' };
}

// ============================================================
// REALTIME SUBSCRIPTION
// ============================================================
export function subscribeToNotifications(userRole = 'ADMIN', onNewNotification) {
  const channel = supabase
    .channel('notifications-realtime')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `target_role=eq.${userRole}`,
      },
      (payload) => {
        if (onNewNotification) {
          onNewNotification(payload.new);
        }
      }
    )
    .subscribe();

  // Return unsubscribe function
  return () => {
    supabase.removeChannel(channel);
  };
}

// ============================================================
// NOTIFICATION TYPE LABELS (Vietnamese)
// ============================================================
export const NOTIFICATION_TYPE_LABELS = {
  low_stock:    { label: 'Tồn kho thấp',         icon: '📦', color: 'warning' },
  vip_inactive: { label: 'Khách VIP lâu không mua', icon: '💎', color: 'info' },
  debt_overdue: { label: 'Công nợ quá hạn',       icon: '💰', color: 'critical' },
  new_order:    { label: 'Đơn hàng mới',          icon: '🛒', color: 'success' },
  price_margin: { label: 'Margin thấp',           icon: '📉', color: 'warning' },
  birthday:     { label: 'Sinh nhật khách hàng',   icon: '🎂', color: 'info' },
};

export const SEVERITY_CONFIG = {
  critical: { label: 'Nghiêm trọng', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  warning:  { label: 'Cảnh báo',     color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  info:     { label: 'Thông tin',     color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  success:  { label: 'Thành công',    color: 'bg-green-500/20 text-green-400 border-green-500/30' },
};
