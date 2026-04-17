-- ============================================================
-- StockMate Pro — Customer Management Extensions
-- Run AFTER 010_stockmate_schema.sql
-- ============================================================

-- ─── 1. Customer Notes (internal notes about customers) ───
CREATE TABLE IF NOT EXISTS customer_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_by  UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_notes_cust ON customer_notes(customer_id);

-- ─── 2. Customer Tags ───
CREATE TABLE IF NOT EXISTS customer_tags (
  id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name  VARCHAR(50) UNIQUE NOT NULL,
  color VARCHAR(7) DEFAULT '#C8E600'
);

CREATE TABLE IF NOT EXISTS customer_tag_map (
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  tag_id      UUID REFERENCES customer_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (customer_id, tag_id)
);

-- Seed default tags
INSERT INTO customer_tags (name, color) VALUES
  ('VIP',        '#F59E0B'),
  ('Quen thuộc', '#C8E600'),
  ('Mới',        '#3B82F6'),
  ('Tiềm năng',  '#8B5CF6'),
  ('Có nợ',      '#EF4444'),
  ('Bán buôn',   '#06B6D4')
ON CONFLICT (name) DO NOTHING;

-- ─── 3. Additional columns on customers ───
ALTER TABLE customers ADD COLUMN IF NOT EXISTS birthday      DATE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS gender        VARCHAR(10) CHECK (gender IN ('Nam','Nữ','Khác'));
ALTER TABLE customers ADD COLUMN IF NOT EXISTS province      VARCHAR(100);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS last_order_at TIMESTAMPTZ;

-- ─── 4. TRIGGER: Update last_order_at on new order ───
CREATE OR REPLACE FUNCTION update_customer_last_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.customer_id IS NOT NULL THEN
    UPDATE customers
    SET last_order_at = NOW()
    WHERE id = NEW.customer_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_last_order ON orders;
CREATE TRIGGER trg_update_last_order
  AFTER INSERT ON orders
  FOR EACH ROW
  WHEN (NEW.customer_id IS NOT NULL)
  EXECUTE FUNCTION update_customer_last_order();

-- ─── 5. TRIGGER: Auto-tag "Có nợ" when debt changes ───
CREATE OR REPLACE FUNCTION auto_tag_debt_customer()
RETURNS TRIGGER AS $$
DECLARE
  debt_tag_id UUID;
  total_debt  BIGINT;
BEGIN
  IF NEW.customer_id IS NULL THEN RETURN NEW; END IF;

  SELECT id INTO debt_tag_id FROM customer_tags WHERE name = 'Có nợ';
  IF debt_tag_id IS NULL THEN RETURN NEW; END IF;

  SELECT COALESCE(SUM(debt_amount), 0) INTO total_debt
  FROM orders
  WHERE customer_id = NEW.customer_id
    AND payment_status != 'Đã thanh toán'
    AND status != 'Đã huỷ';

  IF total_debt > 0 THEN
    INSERT INTO customer_tag_map (customer_id, tag_id)
    VALUES (NEW.customer_id, debt_tag_id)
    ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM customer_tag_map
    WHERE customer_id = NEW.customer_id AND tag_id = debt_tag_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auto_tag_debt ON orders;
CREATE TRIGGER trg_auto_tag_debt
  AFTER UPDATE ON orders
  FOR EACH ROW
  WHEN (NEW.customer_id IS NOT NULL)
  EXECUTE FUNCTION auto_tag_debt_customer();

-- ─── 6. RPC: Get full customer profile ───
CREATE OR REPLACE FUNCTION get_customer_profile(p_customer_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'id', c.id,
    'full_name', c.full_name,
    'phone', c.phone,
    'email', c.email,
    'address', c.address,
    'social_link', c.social_link,
    'source', c.source,
    'gender', c.gender,
    'birthday', c.birthday,
    'province', c.province,
    'total_spent', c.total_spent,
    'order_count', c.order_count,
    'rank', c.rank,
    'note', c.note,
    'last_order_at', c.last_order_at,
    'created_at', c.created_at,
    'total_debt', COALESCE((
      SELECT SUM(o.debt_amount)
      FROM orders o
      WHERE o.customer_id = c.id
        AND o.payment_status != 'Đã thanh toán'
        AND o.status != 'Đã huỷ'
    ), 0),
    'tags', COALESCE((
      SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color))
      FROM customer_tag_map ctm
      JOIN customer_tags t ON t.id = ctm.tag_id
      WHERE ctm.customer_id = c.id
    ), '[]'::json),
    'notes', COALESCE((
      SELECT json_agg(json_build_object(
        'id', cn.id, 'content', cn.content,
        'created_by_name', u.full_name,
        'created_at', cn.created_at
      ) ORDER BY cn.created_at DESC)
      FROM customer_notes cn
      LEFT JOIN users u ON u.id = cn.created_by
      WHERE cn.customer_id = c.id
    ), '[]'::json),
    'stats', json_build_object(
      'total_spent', c.total_spent,
      'order_count', c.order_count,
      'completed_orders', (SELECT COUNT(*) FROM orders WHERE customer_id = c.id AND status = 'Hoàn thành'),
      'cancelled_orders', (SELECT COUNT(*) FROM orders WHERE customer_id = c.id AND status = 'Đã huỷ'),
      'avg_order_value', CASE WHEN c.order_count > 0 THEN c.total_spent / c.order_count ELSE 0 END,
      'last_order_at', c.last_order_at,
      'days_since_last', CASE WHEN c.last_order_at IS NOT NULL
        THEN EXTRACT(DAY FROM NOW() - c.last_order_at)::INT
        ELSE NULL END
    ),
    'recent_orders', COALESCE((
      SELECT json_agg(json_build_object(
        'id', o.id, 'code', o.code, 'total_amount', o.total_amount,
        'status', o.status, 'payment_status', o.payment_status,
        'sales_channel', o.sales_channel, 'created_at', o.created_at
      ) ORDER BY o.created_at DESC)
      FROM (SELECT * FROM orders WHERE customer_id = c.id ORDER BY created_at DESC LIMIT 5) o
    ), '[]'::json)
  ) INTO result
  FROM customers c
  WHERE c.id = p_customer_id;

  RETURN result;
END;
$$ LANGUAGE plpgsql;
