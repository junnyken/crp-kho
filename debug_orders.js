import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function main() {
  // Test query giống getOrders
  const { data, error, count } = await supabase
    .from('orders')
    .select(`
      *,
      customers!left(id, full_name, phone, rank, address),
      users!left(id, full_name),
      order_items(quantity, sale_price, total, products(name))
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(0, 49);

  let output = '';
  if (error) {
    output = `ERROR: ${error.message}\nCode: ${error.code}\nDetails: ${error.details}\nHint: ${error.hint}\n`;
  } else {
    output = `Success! Count=${count}, data.length=${data?.length}\n`;
    if (data) {
      data.forEach(o => {
        output += `${o.code} created_by=${o.created_by}\n`;
      });
    }
  }

  // Test WITHOUT users join
  const { data: d2, error: e2 } = await supabase
    .from('orders')
    .select(`
      *,
      customers!left(id, full_name, phone, rank, address),
      order_items(quantity, sale_price, total, products(name))
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(0, 49);

  output += `\n--- WITHOUT users join ---\n`;
  if (e2) {
    output += `ERROR: ${e2.message}\n`;
  } else {
    output += `Success! Count=${d2?.length}\n`;
  }

  fs.writeFileSync('debug_output.txt', output);
}

main().then(() => process.exit(0));
