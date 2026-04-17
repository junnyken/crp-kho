import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function main() {
  // Tìm tất cả đơn POS bị paid_amount = 0 sai
  const { data: orders } = await supabase
    .from('orders')
    .select('id, code, total_amount, paid_amount, status, payment_status')
    .eq('paid_amount', 0)
    .eq('status', 'Đang xử lý');

  let output = `Found ${orders?.length || 0} orders to fix\n`;

  if (orders && orders.length > 0) {
    for (const o of orders) {
      // Cập nhật paid_amount = total_amount, payment_status, status
      const { error } = await supabase
        .from('orders')
        .update({
          paid_amount: o.total_amount,
          payment_status: 'Đã thanh toán',
          status: 'Hoàn thành',
          completed_at: new Date().toISOString()
        })
        .eq('id', o.id);

      if (error) {
        output += `FAIL ${o.code}: ${error.message}\n`;
      } else {
        output += `FIXED ${o.code}: ${o.total_amount}đ → Hoàn thành\n`;
      }
    }
  }

  fs.writeFileSync('debug_output.txt', output);
}

main().then(() => process.exit(0));
