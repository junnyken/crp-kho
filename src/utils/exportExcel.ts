/**
 * Export data to CSV/Excel (using CSV format which Excel can open)
 * No external dependencies needed.
 */

export function exportToCSV(data: Record<string, any>[], filename: string, columns?: { key: string; label: string }[]) {
  if (!data || data.length === 0) {
    alert('Không có dữ liệu để xuất');
    return;
  }

  const cols = columns || Object.keys(data[0]).map(k => ({ key: k, label: k }));
  
  // BOM for UTF-8 Excel compatibility  
  const BOM = '\uFEFF';
  
  // Header row
  const header = cols.map(c => `"${c.label}"`).join(',');
  
  // Data rows
  const rows = data.map(row => 
    cols.map(c => {
      const val = row[c.key];
      if (val === null || val === undefined) return '""';
      if (typeof val === 'number') return String(val);
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(',')
  );

  const csv = BOM + header + '\n' + rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Export orders to Excel */
export function exportOrdersToExcel(orders: any[]) {
  exportToCSV(orders, 'don_hang', [
    { key: 'code', label: 'Mã đơn' },
    { key: 'customer_name', label: 'Khách hàng' },
    { key: 'total_amount', label: 'Tổng tiền' },
    { key: 'discount', label: 'Giảm giá' },
    { key: 'paid_amount', label: 'Đã thanh toán' },
    { key: 'payment_method', label: 'Phương thức' },
    { key: 'payment_status', label: 'Thanh toán' },
    { key: 'status', label: 'Trạng thái' },
    { key: 'created_at', label: 'Ngày tạo' },
  ]);
}

/** Export inventory to Excel */
export function exportInventoryToExcel(products: any[]) {
  exportToCSV(products, 'kho_hang', [
    { key: 'name', label: 'Sản phẩm' },
    { key: 'sku', label: 'SKU' },
    { key: 'category_name', label: 'Danh mục' },
    { key: 'current_stock', label: 'Tồn kho' },
    { key: 'min_stock', label: 'Tồn tối thiểu' },
    { key: 'unit', label: 'Đơn vị' },
    { key: 'cost_price', label: 'Giá vốn' },
    { key: 'sale_price', label: 'Giá bán' },
    { key: 'stock_status', label: 'Trạng thái' },
  ]);
}

/** Export profit report to Excel */
export function exportProfitToExcel(summary: any, products: any[]) {
  const rows = products.map(p => ({
    name: p.name,
    sku: p.sku,
    sold: p.sold,
    revenue: p.revenue,
    profit: p.profit,
    margin_pct: p.margin_pct,
  }));
  exportToCSV(rows, 'bao_cao_loi_nhuan', [
    { key: 'name', label: 'Sản phẩm' },
    { key: 'sku', label: 'SKU' },
    { key: 'sold', label: 'Đã bán' },
    { key: 'revenue', label: 'Doanh thu' },
    { key: 'profit', label: 'Lợi nhuận' },
    { key: 'margin_pct', label: 'Biên LN (%)' },
  ]);
}

/** Export stock movements to Excel */
export function exportMovementsToExcel(movements: any[]) {
  exportToCSV(movements, 'lich_su_kho', [
    { key: 'created_at', label: 'Thời gian' },
    { key: 'type', label: 'Loại' },
    { key: 'product_name', label: 'Sản phẩm' },
    { key: 'product_sku', label: 'SKU' },
    { key: 'quantity', label: 'Số lượng' },
    { key: 'stock_before', label: 'Tồn trước' },
    { key: 'stock_after', label: 'Tồn sau' },
    { key: 'note', label: 'Ghi chú' },
  ]);
}
