-- ================================================================
-- 021: DISABLE RLS (Development Only)
-- Tắt Row Level Security để development không bị chặn
-- ⚠ KHÔNG DÙNG CHO PRODUCTION
-- ================================================================

ALTER TABLE suppliers         DISABLE ROW LEVEL SECURITY;
ALTER TABLE customers         DISABLE ROW LEVEL SECURITY;
ALTER TABLE categories        DISABLE ROW LEVEL SECURITY;
ALTER TABLE products          DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders            DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_items       DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_logs      DISABLE ROW LEVEL SECURITY;
ALTER TABLE stock_imports     DISABLE ROW LEVEL SECURITY;
ALTER TABLE stock_import_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements   DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications     DISABLE ROW LEVEL SECURITY;
ALTER TABLE alert_configs     DISABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings      DISABLE ROW LEVEL SECURITY;
ALTER TABLE users             DISABLE ROW LEVEL SECURITY;

-- Disable RLS on optional tables (ignore if not exists)
DO $$ BEGIN
  EXECUTE 'ALTER TABLE customer_notes DISABLE ROW LEVEL SECURITY';
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$ BEGIN
  EXECUTE 'ALTER TABLE customer_tags DISABLE ROW LEVEL SECURITY';
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$ BEGIN
  EXECUTE 'ALTER TABLE customer_tag_map DISABLE ROW LEVEL SECURITY';
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$ BEGIN
  EXECUTE 'ALTER TABLE stock_adjustments DISABLE ROW LEVEL SECURITY';
EXCEPTION WHEN undefined_table THEN NULL;
END $$;
