import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const newProducts = [
  { brand: 'Vinataba', name: 'Saigon Capsule Mango Bấm Xoài The', price: 21000 },
  { brand: 'Camel', name: 'Camel Caster Trà Đen', price: 30000 },
  { brand: 'Camel', name: 'Camel 1913 Legend White (Nhẹ)', price: 17000 },
  { brand: 'Camel', name: 'Camel 1913 Legend Yellow (Nặng)', price: 17000 },
  { brand: 'Camel', name: 'Camel Caster Black Tea Bấm Trà Đen', price: 45000 },
  { brand: 'Camel', name: 'Camel Compact Melon Touch Bấm Dưa Hấu', price: 30000 },
  { brand: 'Vinataba', name: 'Saigon Capsule Melon Bấm Dưa Gang The', price: 25000 },
  { brand: 'Vinataba', name: 'Saigon Capsule Peach Bấm Đào The', price: 21000 },
  { brand: 'Vinataba', name: 'Saigon Menthol Bạc Hà (Sài Gòn Xanh)', price: 15000 },
  { brand: 'Craven', name: 'Craven A Classic Mèo Đỏ', price: 25000 },
  { brand: 'Vinataba', name: 'Saigon Silver (Sài Gòn Bạc)', price: 25000 },
  { brand: 'Craven', name: 'Craven Demi Mèo Mi', price: 16000 },
  { brand: 'Vinataba', name: 'Saigon Menthol Slim Bạc Hà (Sài Gòn Xanh Slim)', price: 14000 },
  { brand: 'Thăng Long', name: 'Thăng Long Special Edition Vuông Xanh', price: 55000 },
  { brand: 'Thăng Long', name: 'Thăng Long Cứng Vàng', price: 15000 }
];

async function seed() {
  console.log("Starting seed process...");
  let { data: cat } = await supabase.from('categories').select('id').eq('name', 'Thuốc lá').single();
  let category_id = cat?.id;
  if (!category_id) {
    console.log("Category 'Thuốc lá' not found, creating it.");
    const { data, error } = await supabase.from('categories').insert({ name: 'Thuốc lá', icon: '🚬' }).select().single();
    if (error) {
       console.error("Error creating category:", error.message);
       process.exit(1);
    }
    category_id = data.id;
  } else {
    console.log("Category found:", category_id);
  }

  for (const item of newProducts) {
    const sku = 'THUOCLA-' + Date.now().toString(36).toUpperCase() + Math.random().toString().slice(2, 6);
    const sale_price = item.price;
    const cost_price = Math.round(sale_price * 0.8 / 100) * 100; // 20% margin
    
    // Thuốc lá thường 1 cây = 10 gói, giảm 5k/cây
    const price_box = sale_price * 10 - 5000; 

    const { error } = await supabase.from('products').insert({
      name: item.name,
      sku: sku,
      category_id: category_id,
      brand: item.brand,
      sale_price: sale_price,
      cost_price: cost_price,
      current_stock: 50,
      min_stock: 5,
      unit: 'gói',
      unit_single: 'gói',
      price_single: sale_price,
      unit_box: 'cây',
      qty_per_box: 10,
      price_box: price_box > 0 ? price_box : sale_price * 10,
      is_active: true
    });
    
    if (error) {
       console.error('Error inserting', item.name, ':', error.message);
    } else {
       console.log('Inserted:', item.name);
    }
  }
  console.log("Seed completed successfully!");
}

seed().catch(console.error).finally(() => process.exit(0));
