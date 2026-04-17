-- ============================================================
-- Migration 002: Customer rank trigger
-- Fires AFTER INSERT or UPDATE on orders when status = 'Completed'
-- Recalculates total_spent and updates rank automatically
-- ============================================================

CREATE OR REPLACE FUNCTION recalculate_customer_rank()
RETURNS TRIGGER AS $$
DECLARE
  v_total DECIMAL(15,2);
  v_rank  VARCHAR(20);
BEGIN
  -- Only act when the order is (now) Completed
  -- For UPDATE: only if status changed TO 'Completed'
  -- For INSERT: only if new row is already 'Completed'
  IF (TG_OP = 'UPDATE' AND NEW.status = 'Completed' AND OLD.status <> 'Completed')
     OR (TG_OP = 'INSERT' AND NEW.status = 'Completed')
  THEN
    -- Sum all completed orders for this customer
    SELECT COALESCE(SUM(total_amount), 0)
      INTO v_total
      FROM orders
     WHERE customer_id = NEW.customer_id
       AND status = 'Completed';

    -- Determine rank based on total spent (VND thresholds)
    IF v_total >= 30000000 THEN
      v_rank := 'Gold';
    ELSIF v_total >= 10000000 THEN
      v_rank := 'Silver';
    ELSE
      v_rank := 'Bronze';
    END IF;

    -- Update customer record
    UPDATE customers
       SET total_spent = v_total,
           rank        = v_rank
     WHERE id = NEW.customer_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on INSERT and UPDATE
CREATE TRIGGER trg_order_completed_rank
  AFTER INSERT OR UPDATE OF status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION recalculate_customer_rank();
