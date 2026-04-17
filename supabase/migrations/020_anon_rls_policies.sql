-- ================================================================
-- 020: Anon Access Policies (Development)
-- Allow anonymous access for all CRUD operations
-- ⚠ WARNING: For development only. In production, use authenticated policies.
-- ================================================================

-- ── Suppliers ──
CREATE POLICY "anon_all_suppliers" ON suppliers
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Customers ──
CREATE POLICY "anon_all_customers" ON customers
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_customer_notes" ON customer_notes
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_customer_tags" ON customer_tags
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Products & Categories ──
CREATE POLICY "anon_all_categories" ON categories
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_products" ON products
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Orders ──
CREATE POLICY "anon_all_orders" ON orders
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_order_items" ON order_items
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_payment_logs" ON payment_logs
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Inventory ──
CREATE POLICY "anon_all_stock_imports" ON stock_imports
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_stock_import_items" ON stock_import_items
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_stock_movements" ON stock_movements
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Stock Adjustments (if table exists) ──
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'stock_adjustments') THEN
    EXECUTE 'CREATE POLICY "anon_all_stock_adjustments" ON stock_adjustments FOR ALL TO anon USING (true) WITH CHECK (true)';
  END IF;
END $$;

-- ── Customer Tag Map (if table exists) ──
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_tag_map') THEN
    EXECUTE 'CREATE POLICY "anon_all_customer_tag_map" ON customer_tag_map FOR ALL TO anon USING (true) WITH CHECK (true)';
  END IF;
END $$;

-- ── Settings & Notifications ──
CREATE POLICY "anon_all_notifications" ON notifications
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_alert_configs" ON alert_configs
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "anon_all_app_settings" ON app_settings
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Users (read-only for anon) ──
CREATE POLICY "anon_read_users" ON users
  FOR SELECT TO anon USING (true);
