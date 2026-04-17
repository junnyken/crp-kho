import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const rawData = `Sữa đặc Ngôi sao phương Nam 380g
Vinamilk
24,000₫
Sữa đặc có đường Ông Thọ trắng 380g
Vinamilk
35,400₫
Trà ô long Tea+ 350ml
Suntory
7,700₫
Trà đào hạt chia Fuze Tea 450ml
Coca Cola
8,800₫
Trà bí đao Wonderfarm 280ml
Wonderfarm
7,500₫
Trà bí đao Wonderfarm 310ml
Wonderfarm
9,000₫
Nước tinh khiết TH true water 500ml
TH
5,500₫
Nước Teppy vị cam 390ml
Minute Maid
10,600₫
Nước tăng lực Sting dâu 330ml
PepsiCo
12,700₫
Nước tăng lực Sting dâu 320ml
PepsiCo
12,700₫
Nước tăng lực Redbull 250ml (VN)
Redbull
13,100₫
Nước tăng lực Redbull 250ml (Thailand)
Redbull
21,300₫
Nước suối Dasani 500ml
Coca Cola
4,700₫
Nước Revive chanh muối 390ml
PepsiCo
11,400₫
Nước Revive 500ml
PepsiCo
12,500₫
Nước Pororo vị táo 235ml
Pororo
20,700₫
Nước khoáng Lavie 500ml
Lavie
5,100₫
Nước khoáng không ga Vĩnh Hảo 500ml
Vĩnh Hảo
4,200₫
Nước Fanta cam 320ml
Coca Cola
9,200₫
Nước điện giải I-on life 330ml
I-on Life
5,700₫
Bia 333 lon 330ml
333
14,100₫`;

const lines = rawData.split('\n').map(l => l.trim()).filter(l => l);
const newProducts = [];
for (let i = 0; i < lines.length; i += 3) {
  newProducts.push({
    name: lines[i],
    brand: lines[i+1],
    price: parseInt(lines[i+2].replace(/[^0-9]/g, ''))
  });
}

async function seed() {
  const CATS = ['Bia & Rượu nhẹ', 'Sữa & Tã bỉm', 'Đồ uống & Giải khát', 'Trà & Cà phê'];
  const catMap = {};
  
  for (const c of CATS) {
    let { data: cat } = await supabase.from('categories').select('id').eq('name', c).single();
    if (!cat) {
      const { data } = await supabase.from('categories').insert({ name: c, icon: '🥤' }).select().single();
      catMap[c] = data.id;
    } else {
      catMap[c] = cat.id;
    }
  }

  for (const item of newProducts) {
    const sku = 'DRINK-' + Date.now().toString(36).toUpperCase() + Math.random().toString().slice(2, 6);
    const sale_price = item.price;
    const cost_price = Math.round(sale_price * 0.8 / 100) * 100;

    let catName = 'Đồ uống & Giải khát';
    const ln = item.name.toLowerCase();
    if (ln.includes('bia')) catName = 'Bia & Rượu nhẹ';
    else if (ln.includes('sữa') || ln.includes('ensure') || ln.includes('fami')) catName = 'Sữa & Tã bỉm';
    else if (ln.includes('trà') || ln.includes('cà phê') || ln.includes('cafe') || ln.includes('g7') || ln.includes('lipton') || ln.includes('tea')) catName = 'Trà & Cà phê';

    let unit = 'chai';
    if (ln.includes('lon')) unit = 'lon';
    if (ln.includes('bịch') || ln.includes('gói') || ln.includes('túi')) unit = 'bịch';
    if (ln.includes('hộp')) unit = 'hộp';
    if (ln.includes('thùng') && !ln.includes('lon') && !ln.includes('chai')) unit = 'thùng';

    const { error } = await supabase.from('products').insert({
      name: item.name,
      sku: item.name.includes('Thùng') ? sku + '-T' : sku,
      category_id: catMap[catName],
      brand: item.brand,
      sale_price: sale_price,
      cost_price: cost_price,
      current_stock: 100,
      min_stock: 10,
      unit: unit,
      unit_single: unit,
      price_single: sale_price,
      unit_box: 'thùng',
      qty_per_box: 24,
      is_active: true
    });
    
    if (error) console.error('Error inserting', item.name, ':', error.message);
    else console.log(`Inserted: [${catName}] ${item.name}`);
  }
}
seed().catch(console.error).finally(() => process.exit(0));
