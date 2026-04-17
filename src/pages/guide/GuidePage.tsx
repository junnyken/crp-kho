import { useState } from 'react';
import {
  BookOpen, LayoutDashboard, ShoppingCart, Users, Package, Warehouse,
  Truck, BarChart3, Settings, ChevronDown, ChevronRight, Search,
  CreditCard, Download, TrendingUp, PieChart, PackageOpen, Bell,
  Zap, CheckCircle2, ArrowRight, Lightbulb, Shield, HelpCircle,
  Star, Layers, FileText, UserPlus, DollarSign, BarChart, ClipboardList,
} from 'lucide-react';

interface GuideSection {
  id: string;
  icon: any;
  title: string;
  description: string;
  color: string;
  steps: {
    title: string;
    content: string;
    tips?: string[];
  }[];
}

const guideSections: GuideSection[] = [
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    title: 'Tổng quan (Dashboard)',
    description: 'Màn hình chính hiển thị tổng quan kinh doanh của bạn.',
    color: '#C8E600',
    steps: [
      {
        title: '📊 Xem các chỉ số quan trọng',
        content: 'Dashboard hiển thị 6 thẻ KPI chính: Doanh thu, Lợi nhuận, Đơn hàng, Sắp hết hàng, Khách mới, và Công nợ. Các con số này tự động cập nhật theo thời gian thực từ database.',
        tips: [
          'Click vào thẻ "Sắp hết hàng" để xem danh sách chi tiết sản phẩm cần nhập thêm.',
          'Phần trăm thay đổi so với tháng trước giúp bạn theo dõi xu hướng kinh doanh.',
        ],
      },
      {
        title: '📈 Biểu đồ Doanh thu & Lợi nhuận',
        content: 'Biểu đồ cột hiển thị doanh thu và lợi nhuận theo thời gian. Bạn có thể chuyển đổi giữa các khoảng thời gian: 7 ngày, 30 ngày, 3 tháng, 1 năm.',
        tips: [
          'Hover chuột lên cột để xem chi tiết số liệu cho từng ngày/tuần/tháng.',
        ],
      },
      {
        title: '🍩 Biểu đồ Giá trị kho theo danh mục',
        content: 'Biểu đồ donut cho thấy tỷ lệ giá trị tồn kho phân bổ theo từng danh mục sản phẩm (Phụ kiện nội thất, Thịt bò nhập khẩu, v.v.).',
      },
      {
        title: '🚚 Lịch giao hàng',
        content: 'Widget lịch hiển thị số lượng đơn hàng cần giao trong 7 ngày tới. Nếu hôm nay có đơn cần giao, một banner vàng sẽ xuất hiện phía trên.',
        tips: ['Click vào ngày bất kỳ để xem danh sách đơn hàng chi tiết.'],
      },
    ],
  },
  {
    id: 'orders',
    icon: ShoppingCart,
    title: 'Quản lý Đơn hàng',
    description: 'Tạo, theo dõi và quản lý toàn bộ đơn hàng.',
    color: '#3B82F6',
    steps: [
      {
        title: '➕ Tạo đơn hàng mới',
        content: 'Bấm nút "Tạo đơn hàng" ở góc phải trên cùng trang Đơn hàng. Quy trình tạo bao gồm:\n• Chọn khách hàng (hoặc bỏ trống cho khách vãng lai)\n• Thêm sản phẩm từ kho (click hoặc tìm kiếm)\n• Điều chỉnh số lượng, áp dụng chiết khấu\n• Chọn kênh bán hàng (Trực tiếp / Facebook / Zalo / Website)\n• Chọn phương thức thanh toán\n• Đặt ngày giao hàng (nếu có)',
        tips: [
          'Hệ thống tự động kiểm tra tồn kho khi thêm sản phẩm.',
          'Nếu thanh toán đủ → đơn tự động "Hoàn thành" và trừ kho.',
          'Đơn chưa thanh toán đủ → trạng thái "Đang xử lý", ghi nhận công nợ.',
        ],
      },
      {
        title: '📋 Xem và lọc đơn hàng',
        content: 'Danh sách đơn hàng có thể lọc theo:\n• Trạng thái: Đang xử lý / Hoàn thành / Đã huỷ\n• Trạng thái thanh toán: Chưa thanh toán / Một phần / Đã thanh toán\n• Kênh bán: Trực tiếp, Facebook, Zalo, Website\n• Khoảng thời gian\n• Tìm kiếm theo mã đơn hoặc tên khách hàng',
      },
      {
        title: '🔄 Cập nhật trạng thái đơn',
        content: 'Mở chi tiết đơn hàng → sử dụng các nút hành động:\n• "Hoàn thành" — chuyển đơn sang hoàn thành, tự động trừ kho và cập nhật doanh thu.\n• "Huỷ đơn" — chỉ áp dụng cho đơn "Đang xử lý". Đơn đã hoàn thành không thể huỷ.',
        tips: [
          'Sau khi hoàn thành đơn, hệ thống tự động cập nhật hạng khách hàng (Đồng → Bạc → Vàng → Kim cương).',
        ],
      },
      {
        title: '💰 Thanh toán công nợ',
        content: 'Trong chi tiết đơn hàng, nếu đơn chưa thanh toán đủ, bạn có thể ghi nhận từng lần thanh toán bổ sung. Hệ thống tự tính số dư còn lại và cập nhật trạng thái.',
      },
    ],
  },
  {
    id: 'customers',
    icon: Users,
    title: 'Quản lý Khách hàng',
    description: 'Quản lý thông tin, lịch sử mua hàng và hạng thành viên.',
    color: '#8B5CF6',
    steps: [
      {
        title: '👤 Thêm khách hàng mới',
        content: 'Bấm nút "Thêm khách hàng" → nhập thông tin:\n• Họ tên (bắt buộc)\n• Số điện thoại (duy nhất)\n• Email, Địa chỉ\n• Nguồn khách: Trực tiếp / Facebook / Zalo / Website / Giới thiệu\n• Ghi chú',
      },
      {
        title: '⭐ Hệ thống hạng thành viên',
        content: 'Khách hàng được tự động xếp hạng dựa trên tổng chi tiêu:\n• 🥉 Đồng: < 10 triệu\n• 🥈 Bạc: 10 – 30 triệu\n• 🥇 Vàng: 30 – 50 triệu\n• 💎 Kim cương: ≥ 50 triệu\n\nHạng được cập nhật tự động mỗi khi đơn hàng hoàn thành.',
      },
      {
        title: '📊 Xem chi tiết khách hàng',
        content: 'Click vào tên khách hàng để xem:\n• Thông tin liên hệ đầy đủ\n• Lịch sử đơn hàng\n• Tổng chi tiêu và số đơn\n• Công nợ hiện tại\n• Timeline giao dịch',
      },
    ],
  },
  {
    id: 'debts',
    icon: CreditCard,
    title: 'Quản lý Công nợ',
    description: 'Theo dõi và thu hồi công nợ khách hàng.',
    color: '#F59E0B',
    steps: [
      {
        title: '📋 Xem danh sách công nợ',
        content: 'Trang Công nợ hiển thị tất cả đơn hàng có số dư chưa thanh toán. Bảng bao gồm:\n• Mã đơn, Tên khách hàng\n• Tổng đơn, Đã trả, Còn nợ\n• Ngày tạo đơn\n• Hành động: Xem chi tiết / Ghi nhận thanh toán',
        tips: [
          'Sắp xếp theo cột "Còn nợ" để ưu tiên thu hồi các khoản nợ lớn trước.',
          'Bấm vào dòng để mở chi tiết và ghi nhận từng lần trả nợ.',
        ],
      },
    ],
  },
  {
    id: 'products',
    icon: Package,
    title: 'Quản lý Sản phẩm',
    description: 'Thêm, sửa, xoá sản phẩm và quản lý danh mục.',
    color: '#22C55E',
    steps: [
      {
        title: '📦 Thêm sản phẩm mới',
        content: 'Bấm "Thêm sản phẩm" → điền thông tin:\n• Tên sản phẩm, Mã SKU (tự động tạo nếu để trống)\n• Danh mục (Phụ kiện nội thất / Thịt bò nhập khẩu / ...)\n• Giá vốn (Cost Price) và Giá bán (Sale Price)\n• Số lượng tồn kho ban đầu, Mức tồn tối thiểu\n• Đơn vị tính: cái / kg / hộp / thùng\n• Hình ảnh sản phẩm (upload lên Cloudinary)\n• Mô tả chi tiết',
        tips: [
          'Hệ thống cảnh báo nếu giá bán thấp hơn giá vốn.',
          'Biên lợi nhuận < 10% cũng sẽ được thông báo.',
          'Tối đa 5 ảnh cho mỗi sản phẩm.',
        ],
      },
      {
        title: '🔍 Tìm kiếm và lọc',
        content: 'Thanh tìm kiếm hỗ trợ tìm theo tên hoặc mã SKU. Các bộ lọc:\n• Danh mục\n• Trạng thái tồn kho: Còn hàng / Sắp hết / Hết hàng\n• Khoảng giá\n• Sắp xếp theo: Mới nhất, Giá, Tên, Tồn kho',
      },
      {
        title: '✏️ Chỉnh sửa và xoá',
        content: 'Click vào sản phẩm để mở form chỉnh sửa. Nút xoá sẽ:\n• Ẩn sản phẩm (soft delete) nếu đã có đơn hàng liên quan\n• Xoá vĩnh viễn nếu chưa có đơn hàng nào',
      },
      {
        title: '🏷️ In nhãn sản phẩm',
        content: 'Vào Sản phẩm → "In nhãn" để tạo và in nhãn dán cho sản phẩm với mã barcode, tên và giá.',
      },
    ],
  },
  {
    id: 'inventory',
    icon: Warehouse,
    title: 'Quản lý Kho hàng',
    description: 'Nhập kho, xuất kho, theo dõi lịch sử xuất nhập.',
    color: '#06B6D4',
    steps: [
      {
        title: '📥 Nhập kho mới',
        content: 'Vào Kho hàng → "Nhập kho mới":\n1. Chọn nhà cung cấp\n2. Thêm từng sản phẩm cần nhập (tìm kiếm hoặc chọn)\n3. Nhập số lượng và giá vốn cho mỗi dòng\n4. Ghi chú (nếu cần)\n5. Bấm "Tạo phiếu nhập"\n\nHệ thống tự động cập nhật tồn kho sau khi tạo phiếu.',
        tips: [
          'Giá vốn nhập vào sẽ cập nhật lại giá vốn trung bình của sản phẩm.',
          'Xem lịch sử nhập kho theo nhà cung cấp hoặc theo sản phẩm.',
        ],
      },
      {
        title: '📋 Xem lịch sử nhập kho',
        content: 'Tab "Lịch sử nhập" hiển thị danh sách tất cả phiếu nhập, bao gồm:\n• Mã phiếu, Nhà cung cấp, Số sản phẩm\n• Tổng giá trị, Ngày nhập\n• Click để xem chi tiết từng dòng sản phẩm trong phiếu.',
      },
      {
        title: '🔄 Theo dõi Xuất/Nhập kho',
        content: 'Trang "Xuất nhập kho" ghi lại tất cả các giao dịch làm thay đổi tồn kho:\n• Nhập kho từ nhà cung cấp (+)\n• Bán hàng (-)\n• Điều chỉnh thủ công\nBạn có thể lọc theo loại giao dịch, sản phẩm, hoặc khoảng thời gian.',
      },
      {
        title: '⚠️ Cảnh báo sắp hết hàng',
        content: 'Mục "Cần nhập thêm" liệt kê tất cả sản phẩm có tồn kho ≤ mức tồn tối thiểu (min_stock). Giúp bạn kịp thời đặt hàng bổ sung.',
      },
    ],
  },
  {
    id: 'suppliers',
    icon: Truck,
    title: 'Quản lý Nhà cung cấp',
    description: 'Lưu trữ thông tin và lịch sử làm việc với nhà cung cấp.',
    color: '#EC4899',
    steps: [
      {
        title: '🏢 Thêm nhà cung cấp',
        content: 'Bấm "Thêm NCC" để tạo:\n• Tên nhà cung cấp\n• Số điện thoại, Email\n• Địa chỉ\n• Người liên hệ\n• Ghi chú',
      },
      {
        title: '📊 Xem chi tiết NCC',
        content: 'Click vào nhà cung cấp để xem:\n• Thông tin liên hệ\n• Lịch sử nhập kho từ NCC này\n• Tổng giá trị đã giao dịch\n• Danh sách sản phẩm thường cung cấp',
      },
    ],
  },
  {
    id: 'import',
    icon: Download,
    title: 'Import Dữ liệu',
    description: 'Nhập dữ liệu hàng loạt từ file Excel/CSV.',
    color: '#F97316',
    steps: [
      {
        title: '📁 Import từ file',
        content: 'Hỗ trợ import hàng loạt cho:\n• Sản phẩm (tên, SKU, giá, tồn kho)\n• Khách hàng (tên, SĐT, email, địa chỉ)\n• Nhà cung cấp\n\nTải mẫu template → điền dữ liệu → Upload file → Xác nhận import.',
        tips: [
          'Sử dụng file template có sẵn để đảm bảo đúng format.',
          'Hệ thống sẽ báo lỗi nếu có dòng dữ liệu không hợp lệ.',
          'Dữ liệu trùng SKU hoặc SĐT sẽ được cảnh báo trước khi import.',
        ],
      },
    ],
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Thống kê & Báo cáo',
    description: 'Phân tích doanh thu, lợi nhuận và hiệu suất bán hàng.',
    color: '#6366F1',
    steps: [
      {
        title: '📊 Trang Thống kê tổng quan',
        content: 'Hiển thị các biểu đồ phân tích chi tiết:\n• Biểu đồ doanh thu theo thời gian (ngày/tuần/tháng)\n• Top khách hàng mua nhiều nhất\n• Top sản phẩm bán chạy nhất\n• Phân bổ doanh thu theo kênh bán hàng\n• Phân bổ doanh thu theo danh mục sản phẩm\n• Phân bố hạng thành viên khách hàng',
      },
      {
        title: '💰 Báo cáo Lợi nhuận',
        content: 'Phân tích lợi nhuận chi tiết:\n• Doanh thu gộp vs. Giá vốn hàng bán (COGS)\n• Lợi nhuận gộp và biên lợi nhuận %\n• Chi phí nhập kho trong kỳ\n• Bảng xếp hạng biên lợi nhuận từng sản phẩm\n\nChọn khoảng thời gian tuỳ ý để so sánh hiệu suất.',
      },
      {
        title: '📡 Báo cáo theo Kênh bán',
        content: 'So sánh hiệu quả giữa các kênh bán hàng:\n• Trực tiếp, Facebook, Zalo, Website\n• Số đơn hàng, Doanh thu, Tỷ lệ % cho từng kênh\n• Biểu đồ trực quan giúp bạn quyết định tập trung kênh nào.',
      },
    ],
  },
  {
    id: 'notifications',
    icon: Bell,
    title: 'Thông báo',
    description: 'Nhận cảnh báo tự động từ hệ thống.',
    color: '#EF4444',
    steps: [
      {
        title: '🔔 Các loại thông báo',
        content: 'Hệ thống gửi thông báo tự động cho:\n• ⚠️ Sản phẩm sắp hết hàng (tồn kho ≤ min_stock)\n• 🛒 Đơn hàng mới được tạo\n• 💎 Khách VIP lâu không mua hàng\n• 💰 Công nợ quá hạn\n• 🎂 Sinh nhật khách hàng\n• 📉 Biên lợi nhuận thấp',
        tips: [
          'Click vào thông báo để xem chi tiết sản phẩm/đơn hàng/khách hàng liên quan.',
          'Thông báo realtime — tự động xuất hiện ngay khi có sự kiện mới.',
        ],
      },
    ],
  },
  {
    id: 'settings',
    icon: Settings,
    title: 'Cài đặt Hệ thống',
    description: 'Quản lý tài khoản, cấu hình cảnh báo và thông tin cửa hàng.',
    color: '#78716C',
    steps: [
      {
        title: '👤 Quản lý người dùng',
        content: 'Admin có thể:\n• Xem danh sách tài khoản nhân viên\n• Phân quyền: ADMIN (toàn quyền) hoặc SALES (chỉ bán hàng)\n• Kích hoạt / Vô hiệu hoá tài khoản',
        tips: [
          'Tài khoản SALES chỉ thấy: Tổng quan, Đơn hàng, Khách hàng, Công nợ, Sản phẩm, Kho hàng.',
          'Tài khoản ADMIN thấy toàn bộ menu bao gồm Thống kê, Cài đặt, Import...',
        ],
      },
      {
        title: '🔔 Cấu hình cảnh báo',
        content: 'Vào Cài đặt → Cấu hình cảnh báo:\n• Bật/tắt từng loại cảnh báo\n• Cài đặt ngưỡng (vd: cảnh báo khi tồn kho ≤ 5 sản phẩm)\n• Cài đặt tần suất kiểm tra (mỗi 2h, 24h...)',
      },
      {
        title: '🏪 Thông tin cửa hàng',
        content: 'Cập nhật thông tin hiển thị trên hoá đơn:\n• Tên cửa hàng, Logo\n• Số điện thoại, Địa chỉ\n• Chân trang hoá đơn (vd: "Cảm ơn quý khách!")\n• Đơn vị tiền tệ, Múi giờ',
      },
      {
        title: '🔑 Đổi mật khẩu',
        content: 'Mỗi người dùng có thể tự đổi mật khẩu của mình trong phần Cài đặt. Nhập mật khẩu mới (tối thiểu 6 ký tự) → Bấm "Đổi mật khẩu".',
      },
    ],
  },
];

const quickTips = [
  { icon: '⌨️', text: 'Tìm kiếm nhanh: Sử dụng thanh tìm kiếm ở mỗi trang để tìm dữ liệu nhanh chóng.' },
  { icon: '📱', text: 'Responsive: StockMate Pro hoạt động tốt trên cả điện thoại, máy tính bảng và máy tính.' },
  { icon: '🔄', text: 'Dữ liệu Realtime: Tất cả dữ liệu tự động đồng bộ, không cần refresh trang.' },
  { icon: '🔐', text: 'Bảo mật: Mọi dữ liệu được mã hóa và bảo vệ bởi Supabase RLS (Row Level Security).' },
  { icon: '💾', text: 'Tự động lưu: Mọi thao tác tạo/sửa/xóa đều được lưu ngay lập tức vào database.' },
  { icon: '📊', text: 'Export: Bạn có thể xuất báo cáo ra file để in hoặc gửi email.' },
];

export default function GuidePage() {
  const [expandedSections, setExpandedSections] = useState<string[]>(['dashboard']);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSection = (id: string) => {
    setExpandedSections(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const expandAll = () => setExpandedSections(guideSections.map(s => s.id));
  const collapseAll = () => setExpandedSections([]);

  // Filter sections by search
  const filteredSections = searchQuery.trim()
    ? guideSections.filter(s =>
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.steps.some(step =>
          step.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          step.content.toLowerCase().includes(searchQuery.toLowerCase())
        )
      )
    : guideSections;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="animate-fade-in">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-2xl bg-primary/20 flex items-center justify-center">
            <BookOpen size={22} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-main">Hướng dẫn sử dụng</h1>
            <p className="text-sm text-text-muted">Tất cả tính năng của StockMate Pro được giải thích chi tiết</p>
          </div>
        </div>
      </div>

      {/* Search + Controls */}
      <div className="card animate-fade-in" style={{ animationDelay: '50ms' }}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm hướng dẫn... (vd: nhập kho, đơn hàng, khách hàng)"
              className="w-full pl-10 pr-4 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={expandAll} className="px-3 py-2 text-xs font-medium text-text-muted hover:text-primary bg-bg-app border border-border-muted rounded-xl hover:border-primary/30 transition-colors cursor-pointer">
              Mở tất cả
            </button>
            <button onClick={collapseAll} className="px-3 py-2 text-xs font-medium text-text-muted hover:text-primary bg-bg-app border border-border-muted rounded-xl hover:border-primary/30 transition-colors cursor-pointer">
              Thu gọn
            </button>
          </div>
        </div>
      </div>

      {/* Quick Tips */}
      <div className="card animate-fade-in" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={16} className="text-yellow-400" />
          <h2 className="text-sm font-bold text-text-main">Mẹo nhanh</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {quickTips.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-bg-app/50 border border-border-muted/50">
              <span className="text-base shrink-0">{tip.icon}</span>
              <span className="text-xs text-text-muted leading-relaxed">{tip.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Guide Sections */}
      <div className="space-y-3 stagger">
        {filteredSections.map((section) => {
          const isExpanded = expandedSections.includes(section.id);
          const Icon = section.icon;

          return (
            <div key={section.id} className="card !p-0 overflow-hidden animate-fade-in">
              {/* Section Header */}
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center gap-3 p-4 hover:bg-bg-app/50 transition-colors cursor-pointer text-left"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${section.color}15`, color: section.color }}
                >
                  <Icon size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-text-main">{section.title}</h3>
                  <p className="text-xs text-text-muted mt-0.5">{section.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${section.color}15`, color: section.color }}>
                    {section.steps.length} bước
                  </span>
                  <div className="text-text-muted transition-transform duration-300" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    <ChevronDown size={16} />
                  </div>
                </div>
              </button>

              {/* Section Content */}
              <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="px-4 pb-4 space-y-3 border-t border-border-muted/50">
                  {section.steps.map((step, i) => (
                    <div key={i} className="mt-3">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5" style={{ backgroundColor: `${section.color}20`, color: section.color }}>
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-text-main mb-1.5">{step.title}</h4>
                          <div className="text-xs text-text-muted leading-relaxed whitespace-pre-line">
                            {step.content}
                          </div>
                          {step.tips && step.tips.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {step.tips.map((tip, j) => (
                                <div key={j} className="flex items-start gap-2 p-2 rounded-lg bg-primary/5 border border-primary/10">
                                  <Lightbulb size={12} className="text-primary shrink-0 mt-0.5" />
                                  <span className="text-[11px] text-primary/80 leading-relaxed">{tip}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="card text-center animate-fade-in">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Zap size={16} className="text-primary" />
          <span className="text-sm font-bold text-text-main">StockMate Pro</span>
        </div>
        <p className="text-xs text-text-muted">
          Phần mềm quản lý bán hàng & kho thông minh — Phiên bản 1.0.0
        </p>
        <p className="text-xs text-text-muted mt-1">
          Nếu bạn cần hỗ trợ thêm, hãy liên hệ quản trị viên hệ thống.
        </p>
      </div>
    </div>
  );
}
