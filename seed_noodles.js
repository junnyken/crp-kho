import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const rawData = `Xúc Xích Heo Tiệt Trùng DHA Vissan Gói 5 Cây 35G
Vissan
21,300₫
Mì Omachi Special Xốt Bò Hầm 92G
Omachi
10,300₫
Phở Bò Tái Lăn Đệ Nhất Đặc Biệt Gói 68G
Acecook
11,100₫
Mì Omachi Xốt Bò Hầm Gói 80G
Omachi
8,800₫
Mì Omachi Sườn Hầm Ngũ Quả Gói 80G
Omachi
8,800₫
Mì Omachi Tôm Chua Cay 5 Sao Gói 80G
Omachi
8,800₫
Mì Ly Handy Hảo Hảo Tomyum 67gr
Acecook
10,500₫
Mì Đệ Nhất Thịt Bằm
Acecook
8,000₫
Mì Hảo 100 Tôm Chua Cay
Acecook
3,500₫
Mì Hảo Hảo Lẩu kim chi 75g
Hảo Hảo
4,900₫
Mì Hảo Hảo sườn heo tỏi phi 73g
Acecook
4,900₫
Mì Hảo Hảo Tôm Chua Cay
Acecook
4,400₫
Mì Hảo Hảo Tôm chua cay 67g
Acecook
9,300₫
Mì Ly Modern Lẩu Thái Tôm
Acecook
9,200₫
Mì Siukay - vị bò
Acecook
14,400₫
Mì thế giới mì lẩu Thái Tôm 81g
Acecook
8,000₫`;

const lines = rawData.split('\n').map(l => l.trim()).filter(l => l);
const newProducts = [];
for (let i = 0; i < lines.length; i += 3) {
  newProducts.push({
    name: lines[i],
    brand: lines[i+1],
    price: parseInt(lines[i+2].replace(/[^0-9]/g, ''))
  });
}

function normalizeUnit(name) {
    const ln = name.toLowerCase();
    if (ln.includes('ly')) return 'ly';
    if (ln.includes('tô')) return 'tô';
    return 'gói';
}

async function seed() {
  console.log("Starting seed process for Noodles & Sausages...");
  const CAT_NAME = 'Mì gói & Bún phở';
  let catMap = {};
  
  let { data: cat } = await supabase.from('categories').select('id').eq('name', CAT_NAME).single();
  if (!cat) {
    const { data, error } = await supabase.from('categories').insert({ name: CAT_NAME, icon: '🍜' }).select().single();
    if (error) {
       console.error("Error creating category:", error.message);
       process.exit(1);
    }
    catMap[CAT_NAME] = data.id;
  } else {
    catMap[CAT_NAME] = cat.id;
  }

  for (const item of newProducts) {
    const sku = 'MIPHO-' + Date.now().toString(36).toUpperCase() + Math.random().toString().slice(2, 6);
    const sale_price = item.price;
    const cost_price = Math.round(sale_price * 0.8 / 100) * 100;

    let unit = normalizeUnit(item.name);

    const { error } = await supabase.from('products').insert({
      name: item.name,
      sku: sku,
      category_id: catMap[CAT_NAME],
      brand: item.brand,
      sale_price: sale_price,
      cost_price: cost_price,
      current_stock: 60,
      min_stock: 10,
      unit: unit,
      unit_single: unit,
      price_single: sale_price,
      unit_box: 'thùng',
      qty_per_box: 30, // typically 30 per box for noodles
      price_box: sale_price * 30 - 10000,
      is_active: true
    });
    
    if (error) console.error('Error inserting', item.name, ':', error.message);
    else console.log(`Inserted: [${CAT_NAME}] ${item.name}`);
  }
}
seed().catch(console.error).finally(() => process.exit(0));
