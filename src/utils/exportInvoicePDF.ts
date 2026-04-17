/**
 * StockMate Pro — Formal Invoice PDF Export
 * Generates A4 "Phiếu Xác Nhận Mua Hàng" using jsPDF + jspdf-autotable
 *
 * NOTE: Since jsPDF may not be installed yet, this module provides a
 * pure-DOM based invoice renderer that can be printed via window.print()
 * or exported via the InvoicePreviewModal.
 *
 * The HTML invoice is the production approach — works everywhere,
 * no extra deps needed.
 */

interface InvoiceSettings {
  app_name: string;
  invoice_phone: string;
  invoice_address: string;
  invoice_footer: string;
  app_logo_url?: string;
}

interface InvoiceItem {
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  sale_price: number;
  total: number;
}

interface InvoiceOrder {
  code: string;
  created_at: string;
  sales_channel: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  discount: number;
  total_amount: number;
  paid_amount: number;
  note?: string;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  staff_name: string;
  items: InvoiceItem[];
}

const DEFAULT_SETTINGS: InvoiceSettings = {
  app_name: 'StockMate Pro',
  invoice_phone: '0901234567',
  invoice_address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
  invoice_footer: 'Cảm ơn quý khách! Hẹn gặp lại 🙏',
};

function fmtVND(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
}

function fmtDate(date: string): string {
  return new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fmtDateTime(date: string): string {
  return new Date(date).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/**
 * Generate formal invoice HTML string for preview and print
 */
export function generateInvoiceHTML(order: InvoiceOrder, settings: InvoiceSettings = DEFAULT_SETTINGS): string {
  const debt = order.total_amount - order.paid_amount;
  const isPaid = debt <= 0;
  const now = new Date().toLocaleString('vi-VN');

  const itemRows = order.items.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#FAFAFA'}">
      <td style="padding:8px 10px;text-align:center;border-bottom:1px solid #eee;font-size:12px">${i + 1}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #eee;font-size:12px"><strong>${item.name}</strong><br/><span style="color:#888;font-size:10px">${item.sku}</span></td>
      <td style="padding:8px 10px;text-align:center;border-bottom:1px solid #eee;font-size:12px">${item.unit}</td>
      <td style="padding:8px 10px;text-align:center;border-bottom:1px solid #eee;font-size:12px">${item.quantity}</td>
      <td style="padding:8px 10px;text-align:right;border-bottom:1px solid #eee;font-size:12px">${fmtVND(item.sale_price)}</td>
      <td style="padding:8px 10px;text-align:right;border-bottom:1px solid #eee;font-size:12px;font-weight:bold">${fmtVND(item.total)}</td>
    </tr>
  `).join('');

  return `
<div style="font-family:'Inter',system-ui,-apple-system,sans-serif;max-width:780px;margin:0 auto;padding:32px;color:#1a1a1a;background:#fff">
  <!-- HEADER -->
  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px">
    <div>
      ${settings.app_logo_url ? `<img src="${settings.app_logo_url}" style="width:48px;height:48px;border-radius:8px;margin-bottom:8px" />` : ''}
      <h2 style="margin:0;font-size:18px;font-weight:800;color:#1a1a1a">${settings.app_name}</h2>
      <p style="margin:4px 0 0;font-size:11px;color:#666">${settings.invoice_address}</p>
      <p style="margin:2px 0 0;font-size:11px;color:#666">SĐT: ${settings.invoice_phone}</p>
    </div>
    <div style="text-align:right;border:2px solid #C8E600;border-radius:10px;padding:14px 20px;min-width:220px">
      <p style="margin:0;font-size:14px;font-weight:800;color:#1a1a1a">PHIẾU XÁC NHẬN MUA HÀNG</p>
      <p style="margin:6px 0 0;font-size:12px;color:#444">Số: <strong style="color:#7A8F00">${order.code}</strong></p>
      <p style="margin:2px 0 0;font-size:11px;color:#666">Ngày: ${fmtDate(order.created_at)}</p>
      <p style="margin:2px 0 0;font-size:11px;color:#666">Kênh: ${order.sales_channel}</p>
    </div>
  </div>

  <!-- DIVIDER -->
  <div style="height:3px;background:linear-gradient(to right,#C8E600,#9DB800);border-radius:2px;margin:16px 0"></div>

  <!-- CUSTOMER INFO -->
  <div style="display:flex;gap:40px;margin:20px 0">
    <div style="flex:1">
      <p style="margin:0;font-size:10px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Thông tin khách hàng</p>
      <table style="font-size:12px"><tbody>
        <tr><td style="color:#666;padding:2px 12px 2px 0">Họ tên:</td><td style="font-weight:600">${order.customer_name}</td></tr>
        <tr><td style="color:#666;padding:2px 12px 2px 0">Điện thoại:</td><td>${order.customer_phone}</td></tr>
        ${order.customer_address ? `<tr><td style="color:#666;padding:2px 12px 2px 0">Địa chỉ:</td><td>${order.customer_address}</td></tr>` : ''}
      </tbody></table>
    </div>
    <div style="flex:1">
      <p style="margin:0;font-size:10px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Nhân viên phụ trách</p>
      <table style="font-size:12px"><tbody>
        <tr><td style="color:#666;padding:2px 12px 2px 0">Nhân viên:</td><td style="font-weight:600">${order.staff_name}</td></tr>
        <tr><td style="color:#666;padding:2px 12px 2px 0">Ngày xuất:</td><td>${fmtDateTime(order.created_at)}</td></tr>
      </tbody></table>
    </div>
  </div>

  <!-- PRODUCT TABLE -->
  <table style="width:100%;border-collapse:collapse;margin:20px 0;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden">
    <thead>
      <tr style="background:#C8E600">
        <th style="padding:10px;text-align:center;font-size:11px;font-weight:700;color:#000;width:40px">STT</th>
        <th style="padding:10px;text-align:left;font-size:11px;font-weight:700;color:#000">Tên sản phẩm</th>
        <th style="padding:10px;text-align:center;font-size:11px;font-weight:700;color:#000;width:50px">ĐVT</th>
        <th style="padding:10px;text-align:center;font-size:11px;font-weight:700;color:#000;width:60px">Số lượng</th>
        <th style="padding:10px;text-align:right;font-size:11px;font-weight:700;color:#000;width:110px">Đơn giá</th>
        <th style="padding:10px;text-align:right;font-size:11px;font-weight:700;color:#000;width:120px">Thành tiền</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <!-- TOTALS -->
  <div style="display:flex;justify-content:flex-end;margin-bottom:20px">
    <table style="font-size:12px;min-width:280px"><tbody>
      <tr><td style="padding:4px 16px 4px 0;color:#666">Tạm tính:</td><td style="text-align:right;font-weight:600">${fmtVND(order.subtotal)}</td></tr>
      ${order.discount > 0 ? `<tr><td style="padding:4px 16px 4px 0;color:#666">Giảm giá:</td><td style="text-align:right;color:#E53E3E;font-weight:600">-${fmtVND(order.discount)}</td></tr>` : ''}
      <tr style="border-top:2px solid #1a1a1a"><td style="padding:10px 16px 4px 0;font-size:14px;font-weight:800">TỔNG CỘNG:</td><td style="text-align:right;font-size:16px;font-weight:800;color:#7A8F00;padding-top:10px">${fmtVND(order.total_amount)}</td></tr>
    </tbody></table>
  </div>

  <!-- PAYMENT BOX -->
  <div style="border:1px solid #e5e5e5;border-radius:10px;padding:16px;margin-bottom:20px;background:#FAFAFA">
    <table style="font-size:12px;width:100%"><tbody>
      <tr><td style="padding:3px 0;color:#666">Hình thức thanh toán:</td><td style="text-align:right;font-weight:600">${order.payment_method}</td></tr>
      <tr><td style="padding:3px 0;color:#666">Đã thanh toán:</td><td style="text-align:right;font-weight:600;color:#22C55E">${fmtVND(order.paid_amount)} ✓</td></tr>
      <tr><td style="padding:3px 0;color:#666">Còn lại:</td><td style="text-align:right;font-weight:600;color:${isPaid ? '#22C55E' : '#D97706'}">${fmtVND(Math.max(debt, 0))} ${!isPaid ? '⚠' : ''}</td></tr>
      <tr style="border-top:1px solid #e5e5e5"><td style="padding:8px 0 0;font-weight:700">Trạng thái:</td><td style="text-align:right;padding-top:8px;font-weight:700;color:${isPaid ? '#22C55E' : '#D97706'}">${isPaid ? '✅ ĐÃ THANH TOÁN ĐỦ' : '⏳ THANH TOÁN MỘT PHẦN'}</td></tr>
    </tbody></table>
  </div>

  <!-- NOTE -->
  ${order.note ? `<div style="margin-bottom:20px;padding:12px;background:#FFF8E1;border-radius:8px;border:1px solid #FFE082"><p style="margin:0;font-size:11px;color:#666"><em>📝 Ghi chú: ${order.note}</em></p></div>` : ''}

  <!-- SIGNATURE -->
  <div style="display:flex;gap:16px;margin:32px 0 20px;page-break-inside:avoid">
    ${['NGƯỜI MUA', 'NGƯỜI BÁN', 'KẾ TOÁN'].map(role => `
      <div style="flex:1;text-align:center;border:1px solid #e5e5e5;border-radius:8px;padding:16px">
        <p style="margin:0;font-size:11px;font-weight:700;color:#444">${role}</p>
        <div style="height:64px"></div>
        <p style="margin:0;font-size:9px;color:#999">(Ký, ghi rõ họ tên)</p>
      </div>
    `).join('')}
  </div>

  <!-- FOOTER -->
  <div style="text-align:center;border-top:1px solid #e5e5e5;padding-top:12px;margin-top:20px">
    <p style="margin:0;font-size:10px;color:#888;font-weight:600">${settings.app_name} — ${settings.invoice_phone} — ${settings.invoice_address}</p>
    <p style="margin:4px 0 0;font-size:10px;color:#AAA;font-style:italic">${settings.invoice_footer}</p>
    <p style="margin:6px 0 0;font-size:8px;color:#CCC">Phiếu được xuất lúc: ${now}</p>
  </div>
</div>`;
}

export type { InvoiceOrder, InvoiceSettings, InvoiceItem };
export { DEFAULT_SETTINGS };
