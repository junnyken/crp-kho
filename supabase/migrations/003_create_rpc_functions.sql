-- ============================================================
-- Migration 003: RPC function for atomic inventory stock update
-- Called from the JS service layer via supabase.rpc()
-- ============================================================

CREATE OR REPLACE FUNCTION update_product_stock(
  p_product_id UUID,
  p_quantity   INT          -- positive = add stock, negative = remove stock
)
RETURNS TABLE (
  id            UUID,
  name          VARCHAR,
  sku           VARCHAR,
  current_stock INT
) AS $$
DECLARE
  v_new_stock INT;
BEGIN
  -- Calculate new stock and guard against negatives
  SELECT p.current_stock + p_quantity
    INTO v_new_stock
    FROM products p
   WHERE p.id = p_product_id;

  -- Product not found
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product with id % not found', p_product_id;
  END IF;

  -- Prevent negative stock
  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Insufficient stock. Current stock would become %, which is below 0', v_new_stock;
  END IF;

  -- Perform the atomic update and return the updated row
  RETURN QUERY
    UPDATE products
       SET current_stock = v_new_stock
     WHERE products.id = p_product_id
    RETURNING products.id, products.name, products.sku, products.current_stock;
END;
$$ LANGUAGE plpgsql;
