import { useState } from 'react';
import { ArrowLeft, Save, Play, Bell, Package, Crown, CreditCard, Cake, ShoppingCart, TrendingDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DEFAULT_CONFIGS = [
  { type: 'low_stock',    label: 'Hàng sắp hết / Hết hàng',   icon: Package,      color: 'text-amber-400',  description: 'Cảnh báo khi tồn kho dưới ngưỡng tối thiểu',    schedule: 'Kiểm tra mỗi 2 giờ',     is_enabled: true, threshold: 5,  threshold2: 0,  unit: 'sản phẩm', unit2: '', t1Label: 'Cảnh báo khi tồn kho ≤', t2Label: '', hasPreview: true, previewCount: 3, previewLabel: 'sản phẩm đang ở ngưỡng' },
  { type: 'vip_inactive', label: 'Khách VIP lâu không mua',    icon: Crown,        color: 'text-yellow-400', description: 'Nhắc nhở khi khách Vàng/Kim cương lâu không mua', schedule: 'Kiểm tra hàng ngày 8:00 SA', is_enabled: true, threshold: 30, threshold2: 60, unit: 'ngày', unit2: 'ngày', t1Label: 'Cảnh báo sau', t2Label: 'Cảnh báo khẩn sau', hasPreview: true, previewCount: 1, previewLabel: 'khách VIP chưa mua > 30 ngày' },
  { type: 'debt_overdue', label: 'Công nợ quá hạn',            icon: CreditCard,   color: 'text-red-400',    description: 'Cảnh báo khi khách/NCC nợ quá thời hạn',         schedule: 'Kiểm tra hàng ngày 8:00 SA', is_enabled: true, threshold: 7,  threshold2: 30, unit: 'ngày', unit2: 'ngày', t1Label: 'Nhắc nhở sau', t2Label: 'Cảnh báo khẩn sau', hasPreview: true, previewCount: 2, previewLabel: 'đơn công nợ quá hạn' },
  { type: 'birthday',     label: 'Sinh nhật khách hàng',       icon: Cake,         color: 'text-pink-400',   description: 'Nhắc khi có khách hàng sinh nhật hôm nay',       schedule: 'Kiểm tra hàng ngày 7:00 SA', is_enabled: true, threshold: 0,  threshold2: 0,  unit: '',  unit2: '', t1Label: '', t2Label: '', hasPreview: true, previewCount: 1, previewLabel: 'khách hàng sinh nhật hôm nay' },
  { type: 'new_order',    label: 'Đơn hàng mới',              icon: ShoppingCart,  color: 'text-primary',    description: 'Thông báo ngay khi có đơn hàng mới',             schedule: 'Tức thời (trigger)',         is_enabled: true, threshold: 0,  threshold2: 0,  unit: '',  unit2: '', t1Label: '', t2Label: '', hasPreview: false, previewCount: 0, previewLabel: '' },
  { type: 'price_margin', label: 'Sản phẩm bán lỗ / Margin thấp', icon: TrendingDown, color: 'text-red-400', description: 'Cảnh báo khi margin bán hàng < ngưỡng',         schedule: 'Kiểm tra hàng ngày 8:00 SA', is_enabled: true, threshold: 10, threshold2: 5,  unit: '%', unit2: '%', t1Label: 'Cảnh báo khi margin <', t2Label: 'Cảnh báo khẩn khi margin <', hasPreview: true, previewCount: 0, previewLabel: 'sản phẩm margin < 10%' },
];

export default function AlertConfigPage() {
  const navigate = useNavigate();
  const [configs, setConfigs] = useState(DEFAULT_CONFIGS);
  const [saving, setSaving] = useState(false);

  function updateConfig(idx: number, field: string, value: any) {
    setConfigs(configs.map((c, i) => i === idx ? { ...c, [field]: value } : c));
  }

  function handleSave() {
    setSaving(true);
    setTimeout(() => setSaving(false), 1000);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/settings')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Cài đặt</button>
          <div>
            <h1 className="text-xl font-bold text-text-main">Cài đặt cảnh báo tự động</h1>
            <p className="text-xs text-text-muted mt-0.5">Tuỳ chỉnh ngưỡng và loại cảnh báo</p>
          </div>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1.5 !text-xs !py-2">
          <Save size={13} /> {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {configs.map((cfg, idx) => {
          const Icon = cfg.icon;
          return (
            <div key={cfg.type} className={`card transition-opacity ${!cfg.is_enabled ? 'opacity-50' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-bg-app flex items-center justify-center"><Icon size={16} className={cfg.color} /></div>
                  <div>
                    <h3 className="text-sm font-bold text-text-main">{cfg.label}</h3>
                    <p className="text-[10px] text-text-muted mt-0.5">{cfg.description}</p>
                  </div>
                </div>
                {/* Toggle */}
                <button onClick={() => updateConfig(idx, 'is_enabled', !cfg.is_enabled)}
                  className={`relative w-10 h-5 rounded-full cursor-pointer transition-colors ${cfg.is_enabled ? 'bg-primary' : 'bg-border-muted'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${cfg.is_enabled ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
                </button>
              </div>

              <div className="text-[10px] text-text-muted flex items-center gap-1 mb-3"><Bell size={9} /> {cfg.schedule}</div>

              {cfg.is_enabled && (
                <div className="space-y-2.5">
                  {cfg.t1Label && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-text-muted whitespace-nowrap">{cfg.t1Label}</span>
                      <input type="number" value={cfg.threshold} onChange={e => updateConfig(idx, 'threshold', parseInt(e.target.value) || 0)}
                        className="w-16 bg-bg-app border border-border-muted rounded-md px-2 py-1 text-xs text-center text-text-main focus:border-primary/50 focus:outline-none" />
                      {cfg.unit && <span className="text-text-muted">{cfg.unit}</span>}
                    </div>
                  )}
                  {cfg.t2Label && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-text-muted whitespace-nowrap">{cfg.t2Label}</span>
                      <input type="number" value={cfg.threshold2} onChange={e => updateConfig(idx, 'threshold2', parseInt(e.target.value) || 0)}
                        className="w-16 bg-bg-app border border-border-muted rounded-md px-2 py-1 text-xs text-center text-text-main focus:border-primary/50 focus:outline-none" />
                      {cfg.unit2 && <span className="text-text-muted">{cfg.unit2}</span>}
                    </div>
                  )}

                  {cfg.hasPreview && (
                    <div className="flex items-center justify-between mt-2 p-2 bg-bg-app rounded-lg">
                      <span className="text-[10px] text-text-muted">Hiện có <span className="text-primary font-bold">{cfg.previewCount}</span> {cfg.previewLabel}</span>
                      <button className="flex items-center gap-1 px-2 py-1 text-[9px] font-semibold text-primary bg-primary/10 rounded-md cursor-pointer hover:bg-primary/20">
                        <Play size={8} /> Kiểm tra ngay
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
