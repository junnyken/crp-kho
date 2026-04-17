-- ================================================================
-- TapHoa Pro — Làm sạch dữ liệu cũ và khởi tạo Danh mục
-- ================================================================

-- 1. Xoá sạnh toàn bộ dữ liệu giao dịch và sản phẩm cũ
-- (Lệnh CASCADE sẽ tự động xoá các bảng liên quan như order_items, variants, batches...)
TRUNCATE TABLE 
  shifts,
  stock_import_items, 
  stock_imports, 
  order_items, 
  orders, 
  product_batches, 
  product_variants, 
  products, 
  categories 
RESTART IDENTITY CASCADE;

-- 2. Thêm mới các danh mục chuẩn cho tiệm tạp hoá
INSERT INTO categories (name, icon) VALUES 
  ('Mì gói & Bún phở', '🍜'),
  ('Nước giải khát', '🥤'),
  ('Bia & Rượu', '🍺'),
  ('Bánh kẹo & Ăn vặt', '🍬'),
  ('Đồ hộp & Thực phẩm khô', '🥫'),
  ('Sữa & Từ sữa', '🥛'),
  ('Gia vị & Dầu ăn', '🧂'),
  ('Gạo & Đường & Bột (cân ký)', '🌾'),
  ('Thuốc lá', '🚬'),
  ('Đồ dùng cá nhân', '🧻'),
  ('Hoá phẩm (Bột giặt,...)', '🧼'),
  ('Khác', '📦');
