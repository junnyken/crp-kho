import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings, FileText, Users, Bell, Lock, Save, Plus, Key, Ban,
  Eye, EyeOff, ShieldCheck, ChevronRight, CheckCircle, Info, Coins, Loader2, Send, AlertTriangle
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getUsers, changePassword } from '../../services/user.service.js';

type SettingsTab = 'general' | 'invoice' | 'profit' | 'users' | 'alerts' | 'notifications' | 'security';

const TABS: { key: SettingsTab; icon: typeof Settings; label: string; route?: string }[] = [
  { key: 'general',  icon: Settings, label: 'Chung' },
  { key: 'invoice',  icon: FileText, label: 'Hóa đơn' },
  { key: 'profit',   icon: Coins,    label: 'Tính lợi nhuận' },
  { key: 'users',    icon: Users,    label: 'Người dùng' },
  { key: 'alerts',   icon: Bell,     label: 'Cảnh báo' },
  { key: 'notifications', icon: Bell, label: '🔔 Thông báo', route: '/settings/notifications' },
  { key: 'security', icon: Lock,     label: 'Bảo mật' },
];

function getPasswordStrength(pw: string): { label: string; pct: number; color: string } {
  if (!pw) return { label: '', pct: 0, color: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Yếu', pct: 25, color: 'bg-red-500' };
  if (score === 2) return { label: 'Trung bình', pct: 50, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Mạnh', pct: 75, color: 'bg-primary' };
  return { label: 'Rất mạnh', pct: 100, color: 'bg-green-500' };
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [tab, setTab] = useState<SettingsTab>('general');
  const [saving, setSaving] = useState(false);

  // General
  const [appName, setAppName] = useState('StockMate Pro');
  const [logoUrl, setLogoUrl] = useState('');

  // Invoice
  const [invName, setInvName] = useState('Công Ty TNHH StockMate');
  const [invPhone, setInvPhone] = useState('0901234567');
  const [invAddress, setInvAddress] = useState('123 Nguyễn Huệ, Quận 1, TP.HCM');
  const [invFooter, setInvFooter] = useState('Cảm ơn quý khách! Hẹn gặp lại 🙏');

  // Telegram
  const [tgBotToken, setTgBotToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [tgEnabled, setTgEnabled] = useState(false);
  const [testingTg, setTestingTg] = useState(false);

  // Low stock alert
  const [lowStockEmail, setLowStockEmail] = useState(true);
  const [debtReminderDays, setDebtReminderDays] = useState(7);

  // Users
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await getUsers();
      setUsersList(data || []);
    } catch (err) {
      console.error('Lỗi tải người dùng', err);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'users') {
      fetchUsers();
    }
  }, [tab, fetchUsers]);

  // Security
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const pwStrength = getPasswordStrength(newPw);
  const [pwSaving, setPwSaving] = useState(false);

  function handleSave() { setSaving(true); setTimeout(() => setSaving(false), 800); }

  async function handleUpdatePassword() {
    setPwSaving(true);
    try {
      await changePassword(newPw);
      alert('Đổi mật khẩu thành công! Bạn có thể cần đăng nhập lại.');
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err: any) {
      alert(`Đổi mật khẩu thất bại: ${err.message || ''}`);
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="flex gap-5 animate-fade-in min-h-[calc(100vh-120px)]">
      {/* Left Nav */}
      <div className="w-52 shrink-0 hidden md:block">
        <div className="sticky top-20 space-y-1">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.key} onClick={() => t.route ? navigate(t.route) : ['alerts', 'profit'].includes(t.key) ? navigate(t.key === 'alerts' ? '/settings/alerts' : '/settings/profit-calculator') : setTab(t.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${tab === t.key ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-text-main hover:bg-bg-card'}`}>
                <Icon size={14} /> {t.label} {(t.route || ['alerts', 'profit'].includes(t.key)) && <ChevronRight size={10} className="ml-auto" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile tab bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-bg-card border-t border-border-muted flex z-40">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => t.route ? navigate(t.route) : ['alerts', 'profit'].includes(t.key) ? navigate(t.key === 'alerts' ? '/settings/alerts' : '/settings/profit-calculator') : setTab(t.key)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[9px] cursor-pointer ${tab === t.key ? 'text-primary' : 'text-text-muted'}`}>
              <Icon size={14} />{t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 max-w-3xl">
        {/* ── GENERAL ── */}
        {tab === 'general' && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-text-main">Thông tin chung</h2>
            <div className="card space-y-4">
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-semibold">Tên ứng dụng</label>
                <input value={appName} onChange={e => setAppName(e.target.value)} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-semibold">Logo URL</label>
                <input value={logoUrl} onChange={e => setLogoUrl(e.target.value)} placeholder="https://..." className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                {logoUrl && <img src={logoUrl} alt="Logo" className="mt-2 w-12 h-12 rounded-lg border border-border-muted object-cover" />}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Đơn vị tiền tệ</label>
                  <input value="VND (₫)" disabled className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted" />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Múi giờ</label>
                  <input value="Asia/Ho_Chi_Minh (UTC+7)" disabled className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted" />
                </div>
              </div>
              <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 !text-xs"><Save size={13} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
            </div>
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2"><Send size={13} className="text-info" /> Thông báo Telegram</h3>
              <div className="flex items-center justify-between bg-bg-app p-3 rounded-xl">
                <div>
                  <p className="text-xs font-semibold text-text-main">Bật thông báo Telegram</p>
                  <p className="text-[10px] text-text-muted">Nhận báo cáo doanh thu cuối ngày, cảnh báo hết hạn</p>
                </div>
                <button onClick={() => setTgEnabled(!tgEnabled)} className={`w-10 h-5 rounded-full transition-colors ${tgEnabled ? 'bg-primary' : 'bg-gray-300'} relative cursor-pointer`}>
                  <div className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-transform ${tgEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
              {tgEnabled && (
                <>
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5 font-semibold">Bot Token</label>
                    <input value={tgBotToken} onChange={e => setTgBotToken(e.target.value)} placeholder="123456:ABC-DEF..." className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main font-mono focus:outline-none focus:border-primary/50" />
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5 font-semibold">Chat ID</label>
                    <input value={tgChatId} onChange={e => setTgChatId(e.target.value)} placeholder="-100xxxx" className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main font-mono focus:outline-none focus:border-primary/50" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 !text-xs"><Save size={13} /> Lưu</button>
                    <button onClick={async () => {
                      if (!tgBotToken || !tgChatId) return alert('Nhập Bot Token và Chat ID');
                      setTestingTg(true);
                      try {
                        const r = await fetch(`https://api.telegram.org/bot${tgBotToken}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: tgChatId, text: 'StockMate Pro - Test OK!' }) });
                        const j = await r.json();
                        alert(j.ok ? 'Gửi thành công!' : 'Lỗi: ' + j.description);
                      } catch { alert('Lỗi kết nối'); } finally { setTestingTg(false); }
                    }} disabled={testingTg} className="flex items-center gap-1.5 px-3 py-2 bg-info/10 text-info text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50">
                      {testingTg ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Test
                    </button>
                  </div>
                </>
              )}
            </div>
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2"><AlertTriangle size={13} className="text-warning" /> Cấu hình cảnh báo</h3>
              <div className="flex items-center justify-between bg-bg-app p-3 rounded-xl">
                <div>
                  <p className="text-xs font-semibold text-text-main">Cảnh báo hàng sắp hết</p>
                  <p className="text-[10px] text-text-muted">Thông báo khi tồn kho thấp</p>
                </div>
                <button onClick={() => setLowStockEmail(!lowStockEmail)} className={`w-10 h-5 rounded-full transition-colors ${lowStockEmail ? 'bg-primary' : 'bg-gray-300'} relative cursor-pointer`}>
                  <div className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-transform ${lowStockEmail ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-semibold">Nhắc nợ sau (ngày)</label>
                <input type="number" min={1} max={90} value={debtReminderDays} onChange={e => setDebtReminderDays(parseInt(e.target.value) || 7)} className="w-24 px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
              </div>
              <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 !text-xs"><Save size={13} /> Lưu</button>
            </div>
            <div className="card">
              <h3 className="text-sm font-semibold text-text-main mb-1 flex items-center gap-2"><Info size={13} className="text-primary" /> Về ứng dụng</h3>
              <p className="text-xs text-text-muted">StockMate Pro v1.0 — Quản lý bán hàng & kho thông minh</p>
              <p className="text-[10px] text-text-muted/60 mt-0.5">© 2026 StockMate Pro. All rights reserved.</p>
            </div>
          </div>
        )}

        {/* ── INVOICE ── */}
        {tab === 'invoice' && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-text-main">Cài đặt hóa đơn</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="card space-y-4">
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Tên doanh nghiệp</label>
                  <input value={invName} onChange={e => setInvName(e.target.value)} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Số điện thoại</label>
                  <input value={invPhone} onChange={e => setInvPhone(e.target.value)} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Địa chỉ</label>
                  <input value={invAddress} onChange={e => setInvAddress(e.target.value)} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-semibold">Chân trang hóa đơn</label>
                  <textarea value={invFooter} onChange={e => setInvFooter(e.target.value)} rows={2} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50 resize-none" />
                </div>
                <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 !text-xs"><Save size={13} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
              </div>
              {/* Preview */}
              <div className="card !bg-white !text-black !border-gray-200">
                <div className="text-center border-b border-gray-200 pb-3 mb-3">
                  <p className="font-bold text-sm">{invName || 'Tên doanh nghiệp'}</p>
                  <p className="text-[10px] text-gray-500">{invAddress || 'Địa chỉ'}</p>
                  <p className="text-[10px] text-gray-500">SĐT: {invPhone || '...'}</p>
                </div>
                <p className="text-xs font-bold text-center mb-2">HÓA ĐƠN BÁN HÀNG</p>
                <div className="space-y-1 text-[10px] text-gray-600 mb-3">
                  <p>Mã đơn: SM-20260328-001</p>
                  <p>Ngày: 28/03/2026 01:30</p>
                  <p>Khách: Nguyễn Thị Kim Anh</p>
                </div>
                <table className="w-full text-[9px] mb-3">
                  <thead><tr className="border-b border-gray-200"><th className="text-left py-1">SP</th><th className="text-center py-1">SL</th><th className="text-right py-1">Thành tiền</th></tr></thead>
                  <tbody>
                    <tr><td className="py-1">Bộ chén dĩa sứ</td><td className="text-center">2</td><td className="text-right">1.000.000₫</td></tr>
                    <tr><td className="py-1">Thịt bò Wagyu A5</td><td className="text-center">1</td><td className="text-right">2.500.000₫</td></tr>
                  </tbody>
                </table>
                <div className="border-t border-gray-200 pt-2 text-xs text-right font-bold">Tổng: 3.500.000₫</div>
                <p className="text-center text-[9px] text-gray-400 mt-3 italic">{invFooter}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── USERS ── */}
        {tab === 'users' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-text-main">Quản lý tài khoản</h2>
              <button onClick={() => setShowUserModal(true)} className="btn-primary flex items-center gap-1.5 !text-xs"><Plus size={13} /> Thêm nhân viên</button>
            </div>
            {loadingUsers ? (
              <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {usersList.length === 0 && <p className="col-span-2 text-sm text-text-muted text-center py-4">Chưa có dữ liệu</p>}
                {usersList.map(u => (
                  <div key={u.id} className={`card relative ${!u.is_active ? 'opacity-50' : ''}`}>
                    {!u.is_active && <div className="absolute inset-0 bg-bg-card/60 rounded-xl z-10 flex items-center justify-center"><span className="px-3 py-1 bg-danger/20 text-danger text-xs font-bold rounded-lg">Đã vô hiệu hoá</span></div>}
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center text-primary font-bold text-sm shrink-0">{u.full_name?.charAt(0) || '?'}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-text-main">{u.full_name}</p>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold mt-0.5 ${u.role === 'ADMIN' ? 'bg-primary/15 text-primary' : 'bg-blue-500/15 text-blue-400'}`}>{u.role === 'ADMIN' ? '👑 Admin' : '🛒 Sales'}</span>
                        <p className="text-[10px] text-text-muted mt-0.5">{u.email}</p>
                      </div>
                    </div>
                    <div className="border-t border-border-muted/50 pt-2.5 space-y-1 text-[10px] text-text-muted mb-3">
                      <p>🕐 Quản lý từ: {new Date(u.created_at).toLocaleDateString('vi-VN')}</p>
                      <p className="flex items-center gap-1">Trạng thái: <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-green-400' : 'bg-red-400'}`} /> {u.is_active ? 'Đang hoạt động' : 'Đã tắt'}</p>
                    </div>
                    <div className="flex items-center gap-2 border-t border-border-muted/50 pt-2.5">
                      <button className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-text-muted hover:text-primary bg-bg-app rounded-lg cursor-pointer transition-colors">✏️ Sửa</button>
                      <button onClick={() => setShowResetModal(u.id)} className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-text-muted hover:text-warning bg-bg-app rounded-lg cursor-pointer transition-colors"><Key size={9} /> Reset PW</button>
                      <button className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-text-muted hover:text-danger bg-bg-app rounded-lg cursor-pointer transition-colors"><Ban size={9} /> {u.is_active ? 'Vô hiệu' : 'Kích hoạt'}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add User Modal */}
            {showUserModal && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowUserModal(false)}>
                <div className="w-full max-w-md bg-bg-card border border-border-muted rounded-2xl p-5 space-y-4" onClick={e => e.stopPropagation()}>
                  <h3 className="text-base font-bold text-text-main">Thêm nhân viên mới</h3>
                  <div className="space-y-3">
                    <div><label className="block text-xs text-text-muted mb-1 font-semibold">Họ tên</label><input placeholder="Nguyễn Văn A" className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" /></div>
                    <div><label className="block text-xs text-text-muted mb-1 font-semibold">Email</label><input placeholder="email@stockmate.vn" className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" /></div>
                    <div>
                      <label className="block text-xs text-text-muted mb-1 font-semibold">Vai trò</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button className="p-3 bg-bg-app border-2 border-border-muted rounded-xl text-left hover:border-primary/50 cursor-pointer transition-colors">
                          <p className="text-xs font-bold text-text-main">👑 Admin</p>
                          <p className="text-[9px] text-text-muted mt-0.5">Toàn quyền — xem thống kê, quản lý người dùng, cài đặt</p>
                        </button>
                        <button className="p-3 bg-bg-app border-2 border-primary rounded-xl text-left cursor-pointer">
                          <p className="text-xs font-bold text-primary">🛒 Nhân viên bán hàng</p>
                          <p className="text-[9px] text-text-muted mt-0.5">Tạo đơn hàng, quản lý khách & sản phẩm</p>
                        </button>
                      </div>
                    </div>
                    <div className="p-2.5 bg-primary/10 rounded-lg"><p className="text-[10px] text-primary">📌 Mật khẩu mặc định: <span className="font-mono font-bold">StockMate@123</span></p><p className="text-[9px] text-text-muted mt-0.5">Nhân viên cần đổi mật khẩu sau khi đăng nhập</p></div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button onClick={() => setShowUserModal(false)} className="flex-1 py-2.5 text-xs font-semibold text-text-muted bg-bg-app border border-border-muted rounded-xl cursor-pointer hover:text-text-main">Huỷ</button>
                    <button className="flex-1 btn-primary !text-xs !py-2.5" onClick={() => alert('Chức năng thêm nhân viên yêu cầu quyền Service Role API.')}>Tạo tài khoản</button>
                  </div>
                </div>
              </div>
            )}

            {/* Reset Password Modal */}
            {showResetModal && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowResetModal(null)}>
                <div className="w-full max-w-sm bg-bg-card border border-border-muted rounded-2xl p-5" onClick={e => e.stopPropagation()}>
                  <h3 className="text-sm font-bold text-text-main mb-3">Đặt lại mật khẩu?</h3>
                  <p className="text-xs text-text-muted mb-1">Mật khẩu sẽ được đặt lại thành:</p>
                  <p className="text-sm font-mono font-bold text-primary bg-primary/10 px-3 py-2 rounded-lg text-center mb-3">StockMate@123</p>
                  <p className="text-[10px] text-text-muted mb-4">Nhân viên cần đổi mật khẩu sau khi đăng nhập lại.</p>
                  <div className="flex gap-2">
                    <button onClick={() => setShowResetModal(null)} className="flex-1 py-2 text-xs font-semibold text-text-muted bg-bg-app border border-border-muted rounded-xl cursor-pointer">Huỷ</button>
                    <button onClick={() => { alert('Yêu cầu Service Role API'); setShowResetModal(null); }} className="flex-1 py-2 text-xs font-semibold text-black bg-warning rounded-xl cursor-pointer">Xác nhận reset</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── SECURITY ── */}
        {tab === 'security' && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-text-main">Bảo mật</h2>
            <div className="card space-y-4 max-w-lg">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2"><Lock size={13} className="text-primary" /> Đổi mật khẩu</h3>
              
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-semibold">Mật khẩu mới</label>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Tối thiểu 8 ký tự, 1 chữ hoa, 1 số" className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                  <button onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted cursor-pointer">{showPw ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                </div>
                {newPw && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between mb-1"><span className="text-[10px] text-text-muted">Độ mạnh:</span><span className={`text-[10px] font-bold ${pwStrength.pct >= 75 ? 'text-green-400' : pwStrength.pct >= 50 ? 'text-amber-400' : 'text-red-400'}`}>{pwStrength.label}</span></div>
                    <div className="h-1.5 bg-bg-app rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all duration-300 ${pwStrength.color}`} style={{ width: `${pwStrength.pct}%` }} /></div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-semibold">Xác nhận mật khẩu mới</label>
                <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} className="w-full px-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
                {confirmPw && confirmPw !== newPw && <p className="text-[10px] text-danger mt-1">Mật khẩu xác nhận không khớp</p>}
                {confirmPw && confirmPw === newPw && newPw.length >= 8 && <p className="text-[10px] text-success mt-1 flex items-center gap-1"><CheckCircle size={10} /> Mật khẩu khớp</p>}
              </div>
              <button disabled={!newPw || newPw !== confirmPw || newPw.length < 8 || pwSaving} onClick={handleUpdatePassword} className="btn-primary flex items-center justify-center gap-1.5 !text-xs disabled:opacity-40">
                {pwSaving ? <Loader2 size={13} className="animate-spin" /> : <Lock size={13} />} 
                {pwSaving ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
              </button>
            </div>
            <div className="card max-w-lg">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2 mb-3"><ShieldCheck size={13} className="text-primary" /> Phiên đăng nhập</h3>
              <div className="space-y-2 text-xs text-text-muted">
                <p>Vai trò hiện tại: <span className="text-primary font-bold">{user?.role || 'ADMIN'}</span></p>
                <p>Mã phiên bản ứng dụng: <span className="text-text-main font-medium">BETA-2026</span></p>
                <p>Nền tảng: <span className="text-text-main font-medium">Browser / PWA</span></p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
