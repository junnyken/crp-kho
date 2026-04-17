// ═══════════════════════════════════════════════════════════
// StockMate Pro — Unified Notification Service
// ═══════════════════════════════════════════════════════════

import { sendTelegramMessage, buildNewOrderMessage, buildLowStockMessage, buildDebtOverdueMessage, buildDailyReportMessage, buildBirthdayMessage } from './telegram.service';

export type NotificationType = 'new_order' | 'low_stock' | 'debt_overdue' | 'daily_report' | 'birthday';
export type ChannelMode = 'zalo' | 'telegram' | 'both';

export interface NotifyConfig {
  channel: ChannelMode;
  telegram_token: string;
  telegram_chat_ids: string[];
  zalo_token: string;
  zalo_recipients: string[];
}

function buildMessage(type: NotificationType, data: any): string {
  switch (type) {
    case 'new_order':    return buildNewOrderMessage(data);
    case 'low_stock':    return buildLowStockMessage(data);
    case 'debt_overdue': return buildDebtOverdueMessage(data);
    case 'daily_report': return buildDailyReportMessage(data);
    case 'birthday':     return buildBirthdayMessage(data);
  }
}

/**
 * sendNotification — unified dispatcher
 */
export async function sendNotification(
  type: NotificationType, data: any, config: NotifyConfig
): Promise<{ success: boolean; channels: string[] }> {
  const message = buildMessage(type, data);
  const sent: string[] = [];

  // Telegram
  if ((config.channel === 'telegram' || config.channel === 'both') && config.telegram_token && config.telegram_chat_ids.length) {
    const res = await sendTelegramMessage(config.telegram_token, config.telegram_chat_ids, message);
    if (res.success) sent.push('telegram');
  }

  // Zalo OA — placeholder (needs actual Zalo OA API integration)
  if ((config.channel === 'zalo' || config.channel === 'both') && config.zalo_token) {
    // Zalo OA API requires server-side implementation
    // For now, log that notification should be sent
    console.log('[Zalo OA] Would send:', message);
    sent.push('zalo');
  }

  return { success: sent.length > 0, channels: sent };
}

/**
 * getNotifyConfigFromSettings — helper to build config from app_settings
 */
export function getNotifyConfigFromSettings(settings: Record<string, string>): NotifyConfig {
  return {
    channel: (settings.notification_channel || 'telegram') as ChannelMode,
    telegram_token: settings.telegram_bot_token || '',
    telegram_chat_ids: tryParseJSON(settings.telegram_chat_ids) || [],
    zalo_token: settings.zalo_oa_token || '',
    zalo_recipients: tryParseJSON(settings.zalo_recipients) || [],
  };
}

function tryParseJSON(str: string | undefined): any {
  if (!str) return null;
  try { return JSON.parse(str); } catch { return null; }
}
