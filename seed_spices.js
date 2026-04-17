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
  { name: 'Nước Mắm Nam Ngư 3 Trong 1 750ML', brand: 'Nam Ngư', price: 56200 },
  { name: 'Nước Mắm Nam Ngư 3 Trong 1 10 Độ Đạm Chai 500ml', brand: 'Nam Ngư', price: 39200 },
  { name: 'Nước tương Tam Thái Tử II ca 500ml', brand: 'Chinsu', price: 8700 },
  { name: 'Tương ớt Chinsu chai eo 500g', brand: 'Chinsu', price: 42600 },
  { name: 'Knorr hạt nêm từ thịt thăn, xương ống & tủy 400g', brand: 'Knorr', price: 39500 },
  { name: 'Tương ớt chua ngọt pet 270g', brand: 'Cholimex', price: 13000 },
  { name: 'Tương ớt Xí Muội Pet 270g', brand: 'Cholimex', price: 13400 },
  { name: 'Maggi nước tương tỏi ớt tươi 200ml', brand: 'Maggi', price: 18200 },
  { name: 'Tương ớt Pet 130gr', brand: 'Cholimex', price: 8600 },
  { name: 'Đường phèn thiên nhiên Biên Hòa Pro 500g', brand: 'Biên Hoà', price: 42700 },
  { name: 'Dầu ăn Cook Đỏ 2L', brand: 'Tường An', price: 135800 },
  { name: 'Bột ngọt Ajinomoto 1kg hạt lớn', brand: 'Ajinomoto', price: 85100 },
  { name: 'Nước tương đậu nành Maggi 700ml', brand: 'Maggi', price: 32800 },
  { name: 'Nước tương đậu nành Maggi 300ml', brand: 'Maggi', price: 16300 },
  { name: 'Tương Cà Cholimex Pet 270g', brand: 'Cholimex', price: 13400 },
  { name: 'Tương ớt Chin Su 250g', brand: 'Chin Su', price: 20800 },
  { name: 'Tương ớt Cholimex Pet 270g', brand: 'Cholimex', price: 13400 },
  { name: 'Bột ngọt AJINOMOTO 100G hạt lớn', brand: 'Ajinomoto', price: 10200 },
  { name: 'Bột ngọt AJINOMOTO 400G hạt lớn', brand: 'Ajinomoto', price: 35300 },
  { name: 'Dầu ăn Meizan Đậu Nành 1L', brand: 'Meizan', price: 70900 },
  { name: 'Dầu ăn Tường An Cook Đỏ ST 400ml', brand: 'Tường An', price: 27900 },
  { name: 'Dầu ăn Tường An Cook Đỏ ST 1L', brand: 'Tường An', price: 63400 },
  { name: 'Đường Biên Hòa Pure 500g', brand: 'Biên Hoà', price: 20300 },
  { name: 'Đường Biên Hòa Pure 1kg', brand: 'Biên Hoà', price: 36400 },
  { name: 'Đường vàng Biên Hoà thiên nhiên túi 1 kg', brand: 'Biên Hoà', price: 40600 }
];

async function seed() {
  console.log("Starting seed process for Gia vị & Dầu ăn products...");
  let { data: cat } = await supabase.from('categories').select('id').eq('name', 'Gia vị & Dầu ăn').single();
  let category_id = cat?.id;
  if (!category_id) {
    const { data, error } = await supabase.from('categories').insert({ name: 'Gia vị & Dầu ăn', icon: '🧂' }).select().single();
    if (error) {
       console.error("Error creating category:", error.message);
       process.exit(1);
    }
    category_id = data.id;
  }

  for (const item of newProducts) {
    const sku = 'GIAVI-' + Date.now().toString(36).toUpperCase() + Math.random().toString().slice(2, 6);
    const sale_price = item.price;
    const cost_price = Math.round(sale_price * 0.8 / 100) * 100; // 20% margin
    
    // Gia vị (chai, chai nhựa, gói...) nên giả định unit là 'chai' hoặc 'gói'
    let unit = 'chai';
    if (item.name.toLowerCase().includes('gói') || item.name.toLowerCase().includes('túi') || item.name.toLowerCase().includes('bột ngọt') || item.name.toLowerCase().includes('đường') || item.name.toLowerCase().includes('hạt nêm')) {
        unit = 'gói';
    }

    const { error } = await supabase.from('products').insert({
      name: item.name,
      sku: sku,
      category_id: category_id,
      brand: item.brand,
      sale_price: sale_price,
      cost_price: cost_price,
      current_stock: 30,
      min_stock: 5,
      unit: unit,
      unit_single: unit,
      price_single: sale_price,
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
