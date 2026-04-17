import { useState, useEffect } from 'react';
import { AlertTriangle, X, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { sendEmergencyExpiryAlert } from '../../services/telegram.service';
import { useNavigate } from 'react-router-dom';

interface UrgentBatch {
  id: string;
  quantity: number;
  expired_at: string;
  storage_location?: string;
  products: {
    name: string;
  };
}

export default function UrgentExpiryBanner() {
  const [urgentItems, setUrgentItems] = useState<UrgentBatch[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Nếu hôm nay đã đóng banner rối thì thôi không kiểm tra lại đỡ nặng
    const hideUntil = localStorage.getItem('taphoa_hide_urgent_expiry');
    if (hideUntil && new Date(hideUntil) > new Date()) {
      setDismissed(true);
      return;
    }

    const checkUrgentExpiry = async () => {
      const today = new Date();
      const in10Days = new Date(today);
      in10Days.setDate(today.getDate() + 10);

      const { data, error } = await supabase
        .from('product_batches')
        .select('id, quantity, expired_at, storage_location, products(name)')
        .neq('status', 'consumed')
        .lte('expired_at', in10Days.toISOString())
        .order('expired_at', { ascending: true });

      if (data && data.length > 0) {
        setUrgentItems(data as unknown as UrgentBatch[]);
        // Send telegram alert behind the scenes (throttled inside service)
        sendEmergencyExpiryAlert(data);
      }
    };

    checkUrgentExpiry();
  }, []);

  const handleDismiss = () => {
    // Ẩn cảnh báo trong 1 ngày (24 tiếng)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    localStorage.setItem('taphoa_hide_urgent_expiry', tomorrow.toISOString());
    setDismissed(true);
  };

  if (dismissed || urgentItems.length === 0) return null;

  return (
    <div className="bg-danger text-white px-4 py-3 shadow-lg shadow-danger/20 relative z-[90]">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 bg-black/20 rounded-lg shrink-0 animate-pulse">
            <AlertTriangle size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-base sm:text-lg">
              CẢNH BÁO: Tủ/Kệ có {urgentItems.length} mặt hàng sắp hết đát!
            </h3>
            <p className="text-xs sm:text-sm text-white/90 mt-0.5">
              VD: {urgentItems[0]?.products?.name} (Còn {Math.floor((new Date(urgentItems[0]?.expired_at).getTime() - new Date().getTime()) / 86400000)} ngày). Khẩn trương đưa ra kệ thanh lý.
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button 
            onClick={() => navigate('/inventory/expiry')}
            className="flex-1 sm:flex-none px-4 py-2 bg-white text-danger font-bold text-sm rounded-xl hover:bg-white/90 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            Vào Xem Ngay <ArrowRight size={16} />
          </button>
          <button 
            onClick={handleDismiss}
            className="p-2 bg-black/10 hover:bg-black/20 rounded-xl transition-colors cursor-pointer"
            title="Tạm ẩn trong hôm nay"
          >
            <X size={20} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
