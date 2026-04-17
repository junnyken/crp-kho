-- ================================================================
-- 022: Grant Standard Permissions
-- Cấp quyền truy cập cơ bản cho role 'anon' và 'authenticated'
-- Lỗi "permission denied" xảy ra do Postgres chặn quyền ở mức database, 
-- không chỉ do RLS. File này sẽ sửa triệt để lỗi này.
-- ================================================================

-- 1. Cấp quyền truy cập vào schema 'public' (nơi chứa các bảng)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Cấp toàn quyền trên TẤT CẢ các bảng hiện tại cho 'anon' và 'authenticated'
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon, authenticated;

-- 3. Cấp toàn quyền trên TẤT CẢ các chuỗi (sequences - dùng cho IDs)
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 4. Cấp toàn quyền trên các hàm (functions/routines)
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO anon, authenticated;

-- 5. (Tùy chọn) Đảm bảo các bảng tạo mới trong tương lai cũng tự động có quyền này
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON ROUTINES TO anon, authenticated;
