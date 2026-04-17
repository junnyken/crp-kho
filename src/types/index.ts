// ── Entity Types for StockMate Pro ──

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'SALES';
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  categories?: Category;
  description: string | null;
  image_url: string | null;
  cost_price: number;
  sale_price: number;
  current_stock: number;
  min_stock: number;
  unit: string;
  is_active: boolean;
  created_at: string;
  // TapHoa Pro additions
  barcode?: string;
  unit_box?: string;
  qty_per_box?: number;
  unit_pack?: string;
  qty_per_pack?: number;
  unit_single?: string;
  cost_box?: number;
  price_box?: number;
  price_pack?: number;
  price_single?: number;
  expiry_alert_days?: number;
  supplier_id?: string;
  brand?: string;
  origin?: string;
  storage_location?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  contact_name: string | null;
  note: string | null;
  created_at: string;
}

export interface StockImport {
  id: string;
  supplier_id: string | null;
  imported_by: string | null;
  total_cost: number;
  note: string | null;
  created_at: string;
  items?: StockImportItem[];
}

export interface StockImportItem {
  id: string;
  import_id: string;
  product_id: string;
  quantity: number;
  cost_price: number;
  total: number;
  products?: Product;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  social_link: string | null;
  source: string;
  total_spent: number;
  order_count: number;
  rank: 'Đồng' | 'Bạc' | 'Vàng' | 'Kim cương';
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  code?: string;
  customer_id: string | null;
  created_by: string | null;
  subtotal: number;
  discount: number;
  total_amount: number;
  paid_amount: number;
  debt_amount: number;
  payment_method: string;
  payment_status: string;
  status: 'Đang xử lý' | 'Hoàn thành' | 'Đã huỷ';
  sales_channel: string;
  note: string | null;
  cancel_reason?: string | null;
  completed_at?: string | null;
  created_at: string;
  customers?: Customer;
  users?: User;
  order_items?: OrderItem[];
  payment_logs?: PaymentLog[];
  // TapHoa Pro additions
  order_type?: string;
  cash_received?: number;
  change_amount?: number;
  cashier_id?: string;
  shift_id?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  sale_price: number;
  cost_price: number;
  total: number;
  profit: number;
  products?: Product;
}

export interface Notification {
  id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string | null;
  action_url: string | null;
  action_label: string | null;
  ref_id: string | null;
  ref_type: string | null;
  is_read: boolean;
  is_dismissed: boolean;
  target_role: string;
  created_at: string;
}

export interface PaymentLog {
  id: string;
  order_id: string;
  amount: number;
  payment_method: string;
  note: string | null;
  recorded_by: string | null;
  users?: User;
  created_at: string;
}

export type CustomerRank = 'Đồng' | 'Bạc' | 'Vàng' | 'Kim cương';
export type OrderStatus = 'Đang xử lý' | 'Hoàn thành' | 'Đã huỷ';
export type PaymentStatus = 'Chưa thanh toán' | 'Thanh toán một phần' | 'Đã thanh toán';

// ── TapHoa Pro specific entities ──

export interface ProductBatch {
  id: string;
  product_id: string;
  batch_code: string | null;
  manufactured_at: string | null;
  expired_at: string;
  quantity: number;
  cost_price: number | null;
  status: string;
  created_at: string;
  products?: Product;
}

export interface Shift {
  id: string;
  cashier_id: string | null;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  closing_cash: number | null;
  total_sales: number;
  total_orders: number;
  status: string;
  users?: User;
}
