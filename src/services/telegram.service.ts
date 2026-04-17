// ═══════════════════════════════════════════════════════════
// TapHoa Pro — Telegram Notification Service
// ═══════════════════════════════════════════════════════════

const BOT_TOKEN = '8774453882:AAH6Qgvsi79sY8wTOAgnd1y1lo0V2U1jHsk';
const CHAT_ID = '1749745981';
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

/**
 * Test Telegram connection (used by NotificationSettingsPage)
 */
export async function testTelegramConnection(token?: string, chatId?: string): Promise<{ success: boolean; message?: string }> {
  const t = token || BOT_TOKEN;
  const c = chatId || CHAT_ID;
  try {
    const res = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: c,
        text: '✅ TapHoa Pro — Kết nối Telegram thành công!',
        parse_mode: 'Markdown',
      }),
    });
    const data = await res.json();
    if (!data.ok) return { success: false, message: data.description };
    return { success: true, message: 'Kết nối thành công!' };
  } catch (error: any) {
    return { success: false, message: error?.message || 'Lỗi kết nối' };
  }
}

/**
 * Send a message to Telegram
 */
export async function sendTelegramAlert(message: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: message,
        parse_mode: 'Markdown',
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      console.error('Telegram error:', data.description);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Telegram send failed:', error);
    return false;
  }
}

/**
 * Check expiring batches and send daily summary to Telegram
 * Called manually or via a scheduled task (e.g., from Settings page)
 */
export async function sendDailyExpiryReport(supabase: any): Promise<void> {
  const now = new Date();
  const d7 = new Date(now); d7.setDate(d7.getDate() + 7);
  const d30 = new Date(now); d30.setDate(d30.getDate() + 30);

  // Fetch all active batches
  const { data: batches } = await supabase
    .from('product_batches')
    .select('*, products(name, sku)')
    .neq('status', 'consumed')
    .order('expired_at', { ascending: true });

  if (!batches || batches.length === 0) return;

  const expired: any[] = [];
  const warning7: any[] = [];
  const warning30: any[] = [];

  batches.forEach((b: any) => {
    const expDate = new Date(b.expired_at);
    if (expDate < now) expired.push(b);
    else if (expDate <= d7) warning7.push(b);
    else if (expDate <= d30) warning30.push(b);
  });

  if (expired.length === 0 && warning7.length === 0 && warning30.length === 0) return;

  // Build message
  let msg = `📊 *BÁO CÁO HẠN SỬ DỤNG - TapHoa Pro*\n`;
  msg += `📅 ${now.toLocaleDateString('vi-VN')}\n\n`;

  if (expired.length > 0) {
    msg += `🔴 *ĐÃ HẾT HẠN (${expired.length} lô):*\n`;
    expired.slice(0, 10).forEach(b => {
      const days = Math.abs(Math.ceil((new Date(b.expired_at).getTime() - now.getTime()) / 86400000));
      msg += `  • ${b.products?.name} — Hết hạn ${days} ngày — SL: ${b.quantity}\n`;
    });
    msg += '\n';
  }

  if (warning7.length > 0) {
    msg += `🟠 *SẮP HẾT HẠN < 7 NGÀY (${warning7.length} lô):*\n`;
    warning7.slice(0, 10).forEach(b => {
      const days = Math.ceil((new Date(b.expired_at).getTime() - now.getTime()) / 86400000);
      msg += `  • ${b.products?.name} — Còn ${days} ngày — SL: ${b.quantity}\n`;
    });
    msg += '\n';
  }

  if (warning30.length > 0) {
    msg += `🟡 *SẮP HẾT HẠN < 30 NGÀY (${warning30.length} lô):*\n`;
    warning30.slice(0, 5).forEach(b => {
      const days = Math.ceil((new Date(b.expired_at).getTime() - now.getTime()) / 86400000);
      msg += `  • ${b.products?.name} — Còn ${days} ngày — SL: ${b.quantity}\n`;
    });
    msg += '\n';
  }

  msg += `_Hãy kiểm tra và xử lý hàng sắp hết hạn kịp thời!_`;

  await sendTelegramAlert(msg);
}

/**
 * Khẩn cấp: Gởi cảnh báo ngay cho mặt hàng < 10 ngày.
 * Lưu localStorage để tránh spam (mỗi 12 tiếng mới gửi 1 lần).
 */
export async function sendEmergencyExpiryAlert(urgentBatches: any[]): Promise<boolean> {
  if (!urgentBatches || urgentBatches.length === 0) return false;

  const now = new Date();
  const lastAlertStr = localStorage.getItem('taphoa_last_emergency_telegram');
  if (lastAlertStr) {
    const lastAlert = new Date(lastAlertStr);
    const diffHours = (now.getTime() - lastAlert.getTime()) / (1000 * 60 * 60);
    if (diffHours < 12) {
      return false; // Chưa tới 12 tiếng từ lần gửi trước, ngăn chặn spam tin nhắn
    }
  }

  let msg = `🚨 *CẢNH BÁO KHẨN CẤP — TapHoa Pro* 🚨\n\n`;
  msg += `Phát hiện có *${urgentBatches.length} mặt hàng* SẮP HẾT HẠN (DƯỚI 10 NGÀY).\n\n`;

  urgentBatches.slice(0, 7).forEach(b => {
    const days = Math.floor((new Date(b.expired_at).getTime() - now.getTime()) / 86400000);
    msg += `❌ *${b.products?.name}*\n`;
    msg += `  ⏳ CÒN ĐÚNG ${days} NGÀY\n`;
    msg += `  📦 Tồn: ${b.quantity}\n\n`;
  });

  if (urgentBatches.length > 7) {
    msg += `_...và ${urgentBatches.length - 7} lô hàng khác._\n`;
  }

  msg += `_Xin hãy nhắc cửa hàng đưa lên quầy Sale hoặc xử lý trả nhà cung cấp ngay lập tức!_`;

  const success = await sendTelegramAlert(msg);
  if (success) {
    localStorage.setItem('taphoa_last_emergency_telegram', now.toISOString());
  }
  return success;
}
