import { useState, useEffect } from 'react';
import { ArrowLeft, ExternalLink, Plus, Trash2, Loader2, CheckCircle2, Send, X, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { testTelegramConnection } from '../../services/telegram.service';

type ChannelMode = 'zalo' | 'telegram' | 'both';
type ActiveTab = 'zalo' | 'telegram';

interface NotifyRule {
  key: string; label: string; icon: string; enabled: boolean;
  channels: { zalo: boolean; telegram: boolean };
  extra?: string;
}

const DEFAULT_RULES: NotifyRule[] = [
  { key: 'new_order', label: 'Đơn hàng mới', icon: '🛒', enabled: true, channels: { zalo: true, telegram: true } },
  { key: 'low_stock', label: 'Hàng sắp hết kho', icon: '⚠️', enabled: true, channels: { zalo: false, telegram: true } },
  { key: 'debt_overdue', label: 'Công nợ quá hạn', icon: '🔴', enabled: true, channels: { zalo: true, telegram: true } },
  { key: 'daily_report', label: 'Báo cáo cuối ngày', icon: '📊', enabled: false, channels: { zalo: false, telegram: true }, extra: '20:00' },
  { key: 'birthday', label: 'Sinh nhật khách hàng', icon: '🎂', enabled: false, channels: { zalo: false, telegram: false } },
  { key: 'delivery_reminder', label: 'Đơn giao ngày mai', icon: '📦', enabled: true, channels: { zalo: false, telegram: true } },
  { key: 'delivery_urgent', label: 'Giao hàng hôm nay — GẤP', icon: '🚚', enabled: true, channels: { zalo: false, telegram: true } },
];

export default function NotificationSettingsPage() {
  const navigate = useNavigate();
  const [channelMode, setChannelMode] = useState<ChannelMode>('telegram');
  const [activeTab, setActiveTab] = useState<ActiveTab>('telegram');

  // Telegram state
  const [tgToken, setTgToken] = useState('');
  const [tgChatIds, setTgChatIds] = useState<string[]>(['']);
  const [tgConnected, setTgConnected] = useState(false);
  const [tgTesting, setTgTesting] = useState(false);
  const [tgTestResult, setTgTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Zalo state
  const [zaloToken, setZaloToken] = useState('');
  const [zaloPhones, setZaloPhones] = useState<string[]>(['']);
  const [zaloConnected, setZaloConnected] = useState(false);

  // Notification rules
  const [rules, setRules] = useState<NotifyRule[]>(DEFAULT_RULES);

  // Saving
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load settings from localStorage (simple persistence)
  useEffect(() => {
    try {
      const s = localStorage.getItem('stockmate_notify_settings');
      if (s) {
        const d = JSON.parse(s);
        if (d.channelMode) setChannelMode(d.channelMode);
        if (d.tgToken) { setTgToken(d.tgToken); setTgConnected(true); }
        if (d.tgChatIds?.length) setTgChatIds(d.tgChatIds);
        if (d.zaloToken) { setZaloToken(d.zaloToken); setZaloConnected(true); }
        if (d.zaloPhones?.length) setZaloPhones(d.zaloPhones);
        if (d.rules) setRules(d.rules);
      }
    } catch {}
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const settings = { channelMode, tgToken, tgChatIds: tgChatIds.filter(Boolean), zaloToken, zaloPhones: zaloPhones.filter(Boolean), rules };
    localStorage.setItem('stockmate_notify_settings', JSON.stringify(settings));
    setTimeout(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000); }, 500);
  };

  const handleTestTelegram = async () => {
    if (!tgToken || !tgChatIds[0]) return;
    setTgTesting(true); setTgTestResult(null);
    const res = await testTelegramConnection(tgToken, tgChatIds[0]);
    setTgTestResult({ ok: res.success, msg: res.message });
    if (res.success) setTgConnected(true);
    setTgTesting(false);
  };

  const toggleRule = (key: string) => {
    setRules(rules.map(r => r.key === key ? { ...r, enabled: !r.enabled } : r));
  };

  const toggleRuleChannel = (key: string, ch: 'zalo' | 'telegram') => {
    setRules(rules.map(r => r.key === key ? { ...r, channels: { ...r.channels, [ch]: !r.channels[ch] } } : r));
  };

  const MODES: { key: ChannelMode; label: string; icon: string }[] = [
    { key: 'zalo', label: '📱 Zalo OA', icon: '📱' },
    { key: 'telegram', label: '✈️ Telegram', icon: '✈️' },
    { key: 'both', label: '🔗 Cả hai', icon: '🔗' },
  ];

  return (
    <div className="animate-fade-in space-y-5">
      <button onClick={() => navigate('/settings')} className="flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer">
        <ArrowLeft size={14} /> Cài đặt
      </button>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-text-main">🔔 Cài đặt thông báo tự động</h1>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1.5 !text-xs disabled:opacity-50">
          {saving ? <Loader2 size={13} className="animate-spin" /> : saved ? <CheckCircle2 size={13} /> : <Save size={13} />}
          {saving ? 'Đang lưu...' : saved ? '✅ Đã lưu!' : '💾 Lưu cài đặt'}
        </button>
      </div>

      {/* Channel Mode */}
      <div className="card space-y-3">
        <h3 className="text-sm font-bold text-text-main">Kênh thông báo đang dùng</h3>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(m => (
            <button key={m.key} onClick={() => { setChannelMode(m.key); if (m.key !== 'both') setActiveTab(m.key as ActiveTab); }}
              className={`p-3 rounded-xl text-center cursor-pointer transition-all border ${channelMode === m.key ? 'bg-primary/10 border-primary/40 text-primary' : 'bg-bg-app border-border-muted text-text-muted'}`}>
              <p className="text-lg">{m.icon}</p>
              <p className="text-xs font-semibold mt-1">{m.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Tab switcher */}
      {(channelMode === 'both' || channelMode === 'zalo' || channelMode === 'telegram') && (
        <div className="flex gap-2">
          {(channelMode === 'both' ? ['zalo', 'telegram'] as ActiveTab[] : [channelMode] as ActiveTab[]).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${activeTab === t ? 'bg-primary text-black' : 'bg-bg-card border border-border-muted text-text-muted'}`}>
              {t === 'zalo' ? '📱 Zalo OA' : '✈️ Telegram'}
            </button>
          ))}
        </div>
      )}

      {/* ═══ Zalo Tab ═══ */}
      {activeTab === 'zalo' && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${zaloConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
            <span className="text-sm font-semibold text-text-main">{zaloConnected ? '✅ Đã kết nối' : '● Chưa kết nối'}</span>
          </div>

          {/* Setup steps */}
          <div className="space-y-3">
            <div className="p-3 bg-bg-app rounded-xl space-y-2">
              <p className="text-xs font-bold text-text-main">Bước 1: Đăng ký Zalo Official Account</p>
              <p className="text-[10px] text-text-muted">→ oa.zalo.me → Đăng ký → Chọn "OA Doanh nghiệp" → Mất 1-3 ngày duyệt</p>
              <a href="https://oa.zalo.me" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"><ExternalLink size={10} /> Mở trang đăng ký Zalo OA</a>
            </div>
            <div className="p-3 bg-bg-app rounded-xl space-y-2">
              <p className="text-xs font-bold text-text-main">Bước 2: Lấy Access Token</p>
              <p className="text-[10px] text-text-muted">→ Vào OA → Cài đặt → Công cụ → Access Token</p>
            </div>
            <div className="p-3 bg-bg-app rounded-xl space-y-2">
              <p className="text-xs font-bold text-text-main">Bước 3: Dán token vào đây</p>
              <div className="flex gap-2">
                <input value={zaloToken} onChange={e => setZaloToken(e.target.value)} placeholder="Zalo OA Access Token..."
                  className="flex-1 px-3 py-2 bg-bg-card border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
                <button onClick={() => { if (zaloToken) setZaloConnected(true); }} className="px-4 py-2 bg-primary text-black text-xs font-semibold rounded-xl cursor-pointer">Kết nối</button>
              </div>
            </div>
          </div>

          {zaloConnected && (
            <div className="space-y-3 pt-2 border-t border-border-muted/30">
              <p className="text-xs font-semibold text-text-main">Số Zalo nhận thông báo:</p>
              {zaloPhones.map((phone, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input value={phone} onChange={e => { const n = [...zaloPhones]; n[i] = e.target.value; setZaloPhones(n); }} placeholder="0901xxxxxx"
                    className="flex-1 px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
                  {zaloPhones.length > 1 && <button onClick={() => setZaloPhones(zaloPhones.filter((_, j) => j !== i))} className="p-1.5 text-text-muted hover:text-red-400 cursor-pointer"><Trash2 size={12} /></button>}
                </div>
              ))}
              <button onClick={() => setZaloPhones([...zaloPhones, ''])} className="flex items-center gap-1 text-[10px] text-primary font-semibold cursor-pointer"><Plus size={10} /> Thêm số</button>
            </div>
          )}
        </div>
      )}

      {/* ═══ Telegram Tab ═══ */}
      {activeTab === 'telegram' && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${tgConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
            <span className="text-sm font-semibold text-text-main">{tgConnected ? '✅ Đã kết nối' : '● Chưa kết nối'}</span>
          </div>

          <div className="p-4 bg-bg-app rounded-xl space-y-4">
            <div className="flex items-center gap-2"><span className="text-lg">✈️</span><p className="text-xs font-bold text-text-main">SETUP TELEGRAM BOT — 5 phút, miễn phí hoàn toàn</p></div>

            <div className="space-y-3 text-[10px]">
              <div className="p-3 bg-bg-card rounded-xl space-y-1.5">
                <p className="font-bold text-text-main text-xs">Bước 1: Tạo Bot</p>
                <p className="text-text-muted">→ Mở Telegram → Tìm <span className="text-primary font-semibold">@BotFather</span></p>
                <p className="text-text-muted">→ Gõ <code className="text-primary bg-primary/10 px-1 rounded">/newbot</code> → Đặt tên: "StockMate Notify"</p>
                <p className="text-text-muted">→ Copy TOKEN nhận được (dạng: 123456:ABCdef...)</p>
                <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline text-[10px]"><ExternalLink size={10} /> Mở BotFather</a>
              </div>

              <div className="p-3 bg-bg-card rounded-xl space-y-1.5">
                <p className="font-bold text-text-main text-xs">Bước 2: Lấy Chat ID</p>
                <p className="text-text-muted">→ Tìm <span className="text-primary font-semibold">@userinfobot</span> trên Telegram</p>
                <p className="text-text-muted">→ Gõ <code className="text-primary bg-primary/10 px-1 rounded">/start</code> → Copy "Id:" (dạng: 123456789)</p>
                <p className="text-text-muted mt-1.5 italic">Hoặc: Tạo Group → Thêm bot vào group → Gõ /start</p>
              </div>

              <div className="p-3 bg-bg-card rounded-xl space-y-2">
                <p className="font-bold text-text-main text-xs">Bước 3: Điền vào đây</p>
                <div>
                  <label className="text-text-muted text-[10px] font-semibold block mb-1">Bot Token</label>
                  <input value={tgToken} onChange={e => setTgToken(e.target.value)} placeholder="123456:ABCdefGHIjklMNOpqrSTUvwx..."
                    className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main font-mono focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="text-text-muted text-[10px] font-semibold block mb-1">Chat ID(s)</label>
                  {tgChatIds.map((id, i) => (
                    <div key={i} className="flex gap-2 items-center mb-1.5">
                      <input value={id} onChange={e => { const n = [...tgChatIds]; n[i] = e.target.value; setTgChatIds(n); }} placeholder="987654321"
                        className="flex-1 px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main font-mono focus:outline-none focus:border-primary/50" />
                      {tgChatIds.length > 1 && <button onClick={() => setTgChatIds(tgChatIds.filter((_, j) => j !== i))} className="p-1.5 text-text-muted hover:text-red-400 cursor-pointer"><Trash2 size={12} /></button>}
                    </div>
                  ))}
                  <button onClick={() => setTgChatIds([...tgChatIds, ''])} className="flex items-center gap-1 text-[10px] text-primary font-semibold cursor-pointer"><Plus size={10} /> Thêm Chat ID</button>
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleTestTelegram} disabled={tgTesting || !tgToken || !tgChatIds[0]}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs font-semibold text-blue-400 hover:bg-blue-500/20 transition-colors cursor-pointer disabled:opacity-50">
                    {tgTesting ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                    {tgTesting ? 'Đang test...' : '🧪 Gửi tin nhắn test'}
                  </button>
                </div>
                {tgTestResult && (
                  <p className={`text-[10px] ${tgTestResult.ok ? 'text-green-400' : 'text-red-400'}`}>{tgTestResult.ok ? '✅' : '❌'} {tgTestResult.msg}</p>
                )}
              </div>
            </div>
          </div>

          {tgConnected && (
            <div className="space-y-2 pt-2 border-t border-border-muted/30">
              <p className="text-xs font-semibold text-text-main">Chat IDs đang nhận:</p>
              {tgChatIds.filter(Boolean).map((id, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 bg-bg-app rounded-xl">
                  <span className="text-xs text-text-main">👤 Chat ID: <span className="font-mono text-primary">{id}</span></span>
                  <button onClick={() => setTgChatIds(tgChatIds.filter((_, j) => j !== i))} className="p-1 text-text-muted hover:text-red-400 cursor-pointer"><Trash2 size={11} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ Notification Rules ═══ */}
      <div className="card space-y-3">
        <h3 className="text-sm font-bold text-text-main">📋 Cấu hình loại thông báo</h3>
        <div className="space-y-2">
          {rules.map(r => (
            <div key={r.key} className={`p-3 rounded-xl border transition-colors ${r.enabled ? 'bg-bg-app border-border-muted' : 'bg-bg-app/50 border-transparent opacity-60'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{r.icon}</span>
                  <span className="text-xs font-semibold text-text-main">{r.label}</span>
                </div>
                <button onClick={() => toggleRule(r.key)} className={`w-10 h-5 rounded-full transition-colors cursor-pointer ${r.enabled ? 'bg-primary' : 'bg-border-muted'}`}>
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${r.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
              {r.enabled && (
                <div className="mt-2 flex items-center gap-3 text-[10px]">
                  <span className="text-text-muted">Kênh:</span>
                  <button onClick={() => toggleRuleChannel(r.key, 'zalo')}
                    className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${r.channels.zalo ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-bg-card text-text-muted border border-border-muted'}`}>
                    Zalo {r.channels.zalo ? '✓' : ''}
                  </button>
                  <button onClick={() => toggleRuleChannel(r.key, 'telegram')}
                    className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${r.channels.telegram ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' : 'bg-bg-card text-text-muted border border-border-muted'}`}>
                    Telegram {r.channels.telegram ? '✓' : ''}
                  </button>
                  {r.extra && (
                    <div className="ml-auto flex items-center gap-1">
                      <span className="text-text-muted">Giờ gửi:</span>
                      <input type="time" value={r.extra} onChange={e => setRules(rules.map(x => x.key === r.key ? { ...x, extra: e.target.value } : x))}
                        className="px-1.5 py-0.5 bg-bg-card border border-border-muted rounded-md text-[10px] text-text-main focus:outline-none" />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
