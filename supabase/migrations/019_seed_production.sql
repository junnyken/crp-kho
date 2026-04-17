-- ================================================================
-- 019: Production Seed Data
-- Run after all migrations on a fresh Supabase project
-- ================================================================

-- ── Default Admin User ──
-- (Create via Supabase Auth first, then insert here with the auth user ID)
-- Steps:
--   1. Go to Supabase Dashboard → Authentication → Users → Add User
--   2. Email: admin@stockmate.vn  Password: StockMate@Admin2026!
--   3. Copy the User UID and replace below
--
-- INSERT INTO users (id, full_name, email, role) VALUES
--   ('PASTE_AUTH_USER_UUID_HERE', 'Admin StockMate', 'admin@stockmate.vn', 'ADMIN');

-- ── Categories ──
INSERT INTO categories (id, name, description) VALUES
  (gen_random_uuid(), 'Phụ kiện nội thất', 'Chén, dĩa, đèn, khay, decor nhà cửa'),
  (gen_random_uuid(), 'Thịt bò nhập khẩu', 'Wagyu, Angus, Úc, Mỹ, các loại thịt bò cao cấp')
ON CONFLICT DO NOTHING;

-- ── Customer Tags ──
INSERT INTO customer_tags (name, color) VALUES
  ('VIP',       '#F59E0B'),
  ('Mới',       '#22C55E'),
  ('Quen',      '#3B82F6'),
  ('Tiềm năng', '#8B5CF6'),
  ('Nợ',        '#F85149')
ON CONFLICT DO NOTHING;

-- ── Alert Configs (defaults) ──
INSERT INTO alert_configs (type, is_enabled, threshold_value, threshold_critical, check_interval_hours) VALUES
  ('low_stock',    true,  5,    0,    2),
  ('vip_inactive', true,  30,   60,   24),
  ('debt_overdue', true,  7,    30,   24),
  ('birthday',     true,  0,    0,    24),
  ('new_order',    true,  0,    0,    0),
  ('price_margin', true,  10,   5,    24)
ON CONFLICT DO NOTHING;

-- ── App Settings (defaults) ──
INSERT INTO app_settings (key, value, type, label, group_name) VALUES
  ('app_name',           'StockMate Pro',       'string',  'Tên ứng dụng',         'general'),
  ('app_logo_url',       '',                    'string',  'Logo URL',             'general'),
  ('currency',           'VND',                 'string',  'Đơn vị tiền tệ',       'general'),
  ('timezone',           'Asia/Ho_Chi_Minh',    'string',  'Múi giờ',              'general'),
  ('invoice_footer',     'Cảm ơn quý khách!',  'string',  'Chân trang hóa đơn',   'invoice'),
  ('invoice_phone',      '',                    'string',  'SĐT trên hóa đơn',     'invoice'),
  ('invoice_address',    '',                    'string',  'Địa chỉ trên hóa đơn', 'invoice'),
  ('low_stock_email',    'true',                'boolean', 'Email cảnh báo kho',   'alerts'),
  ('debt_reminder_days', '7',                   'number',  'Nhắc nợ sau X ngày',   'alerts')
ON CONFLICT DO NOTHING;
