import { useState } from 'react';
import { Zap, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) { setError('Vui lòng nhập đầy đủ thông tin'); return; }
    setLoading(true); setError('');
    try {
      const ok = await login(email, password);
      if (ok) navigate('/dashboard');
      else setError('Sai email hoặc mật khẩu');
    } catch { setError('Đã xảy ra lỗi. Vui lòng thử lại.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-bg-app flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-scale-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center animate-glow"><Zap size={24} className="text-primary" /></div>
            <span className="text-3xl font-bold text-primary tracking-tight">StockMate</span>
          </div>
          <p className="text-text-muted text-sm">Quản lý bán hàng & kho thông minh</p>
        </div>

        {/* Card */}
        <form onSubmit={handleSubmit} className="card space-y-5">
          <h2 className="text-lg font-semibold text-text-main text-center">Đăng nhập</h2>

          {error && <div className="bg-danger/10 border border-danger/30 text-danger text-sm rounded-xl px-4 py-2.5 animate-fade-in">{error}</div>}

          <div>
            <label className="block text-sm font-medium text-text-muted mb-1.5">Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="admin@stockmate.vn" className="w-full px-4 py-3 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main placeholder-text-muted focus:outline-none focus:border-primary transition-colors" autoComplete="email" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1.5">Mật khẩu</label>
            <div className="relative">
              <input value={password} onChange={e => setPassword(e.target.value)} type={showPw ? 'text' : 'password'} placeholder="••••••••" className="w-full pl-4 pr-12 py-3 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main placeholder-text-muted focus:outline-none focus:border-primary transition-colors" autoComplete="current-password" />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main transition-colors cursor-pointer">{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 bg-primary text-black font-bold text-sm rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Đang đăng nhập...</> : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
}
