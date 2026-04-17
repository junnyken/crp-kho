-- ================================================================
-- TapHoa Pro — Seed Database Hàng Hoá Quốc Dân 🇻🇳
-- ================================================================

DO $$
DECLARE
  nuoc_id UUID;
  bia_id UUID;
  thuoc_id UUID;
  mi_id UUID;
  sua_id UUID;
BEGIN
  -- Lấy ID của các Danh Mục
  SELECT id INTO nuoc_id FROM categories WHERE name = 'Nước giải khát' LIMIT 1;
  SELECT id INTO bia_id FROM categories WHERE name = 'Bia & Rượu' LIMIT 1;
  SELECT id INTO thuoc_id FROM categories WHERE name = 'Thuốc lá' LIMIT 1;
  SELECT id INTO mi_id FROM categories WHERE name = 'Mì gói & Bún phở' LIMIT 1;
  SELECT id INTO sua_id FROM categories WHERE name = 'Sữa & Từ sữa' LIMIT 1;

  -- 1. NƯỚC GIẢI KHÁT
  IF nuoc_id IS NOT NULL THEN
    INSERT INTO products (name, sku, brand, category_id, unit, cost_price, sale_price, current_stock, unit_box, qty_per_box, cost_box, price_box, unit_pack, qty_per_pack, price_pack) VALUES 
    ('Nước ngọt Coca-Cola (Lon 320ml)', 'NUOC-COCA-LON', 'Coca-Cola', nuoc_id, 'lon', 8500, 10000, 48, 'thùng', 24, 185000, 220000, 'lốc', 6, 56000),
    ('Nước ngọt Pepsi (Lon 320ml)', 'NUOC-PEPSI-LON', 'PepsiCo', nuoc_id, 'lon', 8000, 10000, 48, 'thùng', 24, 180000, 215000, 'lốc', 6, 55000),
    ('Nước tăng lực Redbull (Lon)', 'NUOC-BO-HUC', 'Redbull', nuoc_id, 'lon', 10500, 13000, 72, 'thùng', 24, 245000, 280000, 'lốc', 6, 75000),
    ('Nước tăng lực Sting Dâu (Chai 330ml)', 'NUOC-STING-CHAI', 'Suntory', nuoc_id, 'chai', 8500, 10000, 48, 'thùng', 24, 195000, 230000, 'lốc', 6, 58000),
    ('Trà Ô Long Không Độ (Chai 455ml)', 'NUOC-OLONG-CHAI', 'Tân Hiệp Phát', nuoc_id, 'chai', 8000, 10000, 24, 'thùng', 24, 180000, 220000, 'lốc', 6, 56000),
    ('Trà Xanh Không Độ (Chai 455ml)', 'NUOC-TXKD-CHAI', 'Tân Hiệp Phát', nuoc_id, 'chai', 8000, 10000, 24, 'thùng', 24, 180000, 220000, 'lốc', 6, 56000),
    ('Nước suối Aquafina (Chai 500ml)', 'NUOC-AQUA-500', 'Suntory', nuoc_id, 'chai', 4000, 5000, 48, 'thùng', 24, 85000, 110000, 'lốc', 0, 0);
  END IF;

  -- 2. BIA & RƯỢU
  IF bia_id IS NOT NULL THEN
    INSERT INTO products (name, sku, brand, category_id, unit, cost_price, sale_price, current_stock, unit_box, qty_per_box, cost_box, price_box, unit_pack, qty_per_pack, price_pack) VALUES 
    ('Bia Tiger Nâu (Lon 330ml)', 'BIA-TIGER-NAU', 'Heineken', bia_id, 'lon', 15000, 17000, 96, 'thùng', 24, 350000, 375000, 'lốc', 6, 95000),
    ('Bia Tiger Bạc (Crystal 330ml)', 'BIA-TIGER-BAC', 'Heineken', bia_id, 'lon', 16000, 18000, 48, 'thùng', 24, 385000, 410000, 'lốc', 6, 105000),
    ('Bia Heineken (Lon 330ml)', 'BIA-KEN-XANH', 'Heineken', bia_id, 'lon', 17000, 19000, 48, 'thùng', 24, 420000, 450000, 'lốc', 6, 110000),
    ('Bia Sài Gòn Đỏ (Export 330ml)', 'BIA-SG-DO', 'Sabeco', bia_id, 'lon', 11000, 13000, 48, 'thùng', 24, 250000, 280000, 'lốc', 6, 75000),
    ('Bia 333 (Lon 330ml)', 'BIA-333-LON', 'Sabeco', bia_id, 'lon', 11000, 12000, 48, 'thùng', 24, 255000, 275000, 'lốc', 6, 70000);
  END IF;

  -- 3. THUỐC LÁ (Yêu cầu riêng)
  IF thuoc_id IS NOT NULL THEN
    INSERT INTO products (name, sku, brand, category_id, unit, cost_price, sale_price, current_stock, unit_box, qty_per_box, cost_box, price_box) VALUES 
    ('Thuốc lá 3 Số 555 (State Express)', 'THUOC-555-THUONG', 'BAT', thuoc_id, 'gói', 29000, 31000, 50, 'cây', 10, 285000, 305000),
    ('Thuốc lá Jet', 'THUOC-JET-VANG', 'BAT', thuoc_id, 'gói', 21000, 23000, 50, 'cây', 10, 205000, 220000),
    ('Thuốc lá Hero', 'THUOC-HERO', 'Hero', thuoc_id, 'gói', 19000, 21000, 30, 'cây', 10, 185000, 205000),
    ('Thuốc lá Craven A (Con mèo)', 'THUOC-CRAVEN-A', 'Craven', thuoc_id, 'gói', 22000, 24000, 30, 'cây', 10, 215000, 235000),
    ('Thuốc lá Sài Gòn (Bạc)', 'THUOC-SG-BAC', 'Vinataba', thuoc_id, 'gói', 12000, 14000, 20, 'cây', 10, 115000, 135000),
    ('Thuốc lá Thăng Long (Mềm)', 'THUOC-TL-MEM', 'Thăng Long', thuoc_id, 'gói', 10000, 12000, 30, 'cây', 10, 95000, 115000);
  END IF;

  -- 4. MÌ GÓI
  IF mi_id IS NOT NULL THEN
    INSERT INTO products (name, sku, brand, category_id, unit, cost_price, sale_price, current_stock, unit_box, qty_per_box, cost_box, price_box, unit_pack, qty_per_pack, price_pack) VALUES 
    ('Mì Hảo Hảo tôm chua cay', 'MI-HH-CHUA-CAY', 'Acecook', mi_id, 'gói', 3400, 4000, 150, 'thùng', 30, 95000, 115000, 'lốc', 10, 38000),
    ('Mì Omachi sườn hầm ngũ quả', 'MI-OMA-SUON', 'Masan', mi_id, 'gói', 7500, 9000, 90, 'thùng', 30, 210000, 255000, 'lốc', 5, 43000),
    ('Mì Kokomi Đại 90g', 'MI-KOKOMI-90G', 'Masan', mi_id, 'gói', 2800, 3500, 60, 'thùng', 30, 80000, 100000, 'lốc', 10, 34000),
    ('Phở bò Vifon (Gói tím)', 'PHO-VIFON-BO', 'Vifon', mi_id, 'gói', 6500, 8000, 60, 'thùng', 30, 185000, 225000, 'lốc', 0, 0);
  END IF;

  -- 5. SỮA
  IF sua_id IS NOT NULL THEN
    INSERT INTO products (name, sku, brand, category_id, unit, cost_price, sale_price, current_stock, unit_box, qty_per_box, cost_box, price_box) VALUES 
    ('Sữa đặc Ông Thọ (Trắng)', 'SUA-ONGTHO-TRANG', 'Vinamilk', sua_id, 'lon', 21000, 23000, 24, 'thùng', 24, 490000, 530000),
    ('Sữa tươi Vinamilk 100% (Có đường 180ml)', 'SUA-VNM-COD-H180', 'Vinamilk', sua_id, 'hộp', 6500, 8000, 96, 'thùng', 48, 305000, 350000),
    ('Sữa TH True Milk (Có đường 180ml)', 'SUA-TH-COD-H180', 'TH', sua_id, 'hộp', 7000, 8500, 96, 'thùng', 48, 330000, 370000);
  END IF;

END $$;
