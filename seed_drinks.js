import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const rawData = `Trà Ô Long Tea+ Vị Chanh Chai 450ML
SUNTORY
10,500₫
Trà Ô Long Tea Plus Chai 320ml
Suntory
8,100₫
Trà Xanh Hương Chanh C2 Chai 455ML
C2
10,800₫
Nước Ngọt Mirinda Vị Cam Chai 390ML
Mirinda
8,300₫
Bia Tiger Crystal 330ml x Thùng 24 Lon
Tiger
411,000₫
Thùng Nước Khoáng Lavie 5L
Lavie
106,000₫
Hồng trà TEA365 hương đào 500ml
TEA365
10,900₫
Thùng 24 Chai Nước khoáng Lavie 500ml/Chai
Lavie
118,000₫
Thùng Bia Heineken lon cao 330ml
Heineken
458,000₫
Bia Tiger Thùng 24 Lon 330ml
Tiger
363,000₫
Sữa Tươi Tiệt Trùng Vinamilk 100% Có Đường Bịch 220ml
Vinamilk
11,800₫
Nước Cam Ép Twister Chai 450ML
Twister
12,300₫
Sprite 390ml
Sprite
8,000₫
Nước uống ion kiềm SAKA 1.2L
Saka
12,900₫
Nước Giải Khát Có Gas Sprite Chai 600ml
Sprite
9,500₫
Nước Ngọt PEPSI Zero Không Calo Vị Chanh Chai 390ml
Pepsi
8,000₫
Trà Ô Long Tea+ Vị Chanh Chai 450ML
Suntory
10,200₫
Sữa tươi tiệt trùng Vinamilk 100% không đường bịch 220ml
Vinamilk
11,800₫
Nước Giải Khát Có Gas Sprite Lon 320ml
Sprite
9,200₫
Nước Khoáng Lavie 5L
Lavie
27,000₫
Nước uống ion kiềm SAKA 355ml
Saka
5,900₫
Bia Heineken Sleek Lon 330ml
Heineken
21,000₫
Trà Ô Long Tea Plus Chai 450ml
Suntory
10,500₫
Nước uống ion kiềm SAKA 555ml
Saka
6,500₫
Bia Tiger Sleek Lon 330ml
Tiger
17,600₫
Sữa đặc có đường Ông Thọ Chữ Xanh 380g
Vinamilk
30,200₫
Nước giải khát Ice Vị Cam Chanh 500ml
Kirin
8,300₫
Bia Saigon Special 330ml
Saigon Special
15,800₫
Sprite 600ml
Sprite
9,200₫
Lavie nắp thể thao 750ml
Lavie
9,900₫
Mirinda soda kem 320ml
Mirinda
9,300₫
Nước khoáng Vĩnh Hảo không ga 350ml
Vĩnh Hảo
3,800₫
Thùng Bia Tiger lon 330ml (24 lon)
Tiger
408,500₫
Sữa trái cây Nutriboost Strawberry 297ml
Nutriboost
20,300₫
Nước suối Dasani Purified 510ml
Dasani
5,200₫
Sting Gold 330ml
Sting
12,100₫
Lipton ice tea xoài 14gx16 gói/hộp
Lipton
43,500₫
Lipton ice tea chanh mật ong 14g x 16 gói
Lipton
43,500₫
Lipton ice tea đào 14gx16/30 hộp
Lipton
43,500₫
Sữa nước Ensure Vani 237ml
Ensure
50,900₫
Sữa đậu nành Fami nguyên chất ít đường 200ml
Vinasoy
4,400₫
Sữa đặc có đường Ngôi Sao Phương Nam Xanh 380gr
Vinamilk
24,000₫
Sữa đặc có đường Ngôi Sao Phương Nam xanh 1284g
Vinamilk
75,900₫
Sữa uống lên men Betagen 85ml (Lốc 4)
Betagen
25,700₫
Pepsi 1,5L chai
Pepsico
22,300₫
Nước tăng lực cafe wake- up 247 330ml
247
12,100₫
7 Up 1,5L chai
7Up
22,300₫
Pepsi Cola Sleek 320ml
Pepsico
10,200₫
Fanta Orange 390ml chai
Fanta
7,800₫
7Up pet 390ml
Pepsico
8,600₫
Coca Cola 1.5L
Coca Cola
22,800₫
Coca Cola 390ml
Coca Cola
8,500₫
Nước khoáng Vĩnh Hảo 1.5L
Vĩnh Hảo
8,300₫
Aquafina 1,5L
Aquafina
10,300₫
Aquafina 5L
Aquafina
32,900₫
NesCafe Đậm vị cà phê bịch (46 gói x 17g)
NesCafe
184,200₫
Cà phê G7 2in1 hộp 15gói 16gr
Trung Nguyên
86,000₫
NesCafe Việt 15 gói
NesCafe
79,800₫
Cà phê Trung Nguyên Legend Special Edition 9 gói x 25g
Trung Nguyên
75,500₫
NesCafe sữa đá 3in1 20g
NesCafe
61,600₫
Cà phê G7 3 in 1 Bịch 20 gói
Trung Nguyên
86,500₫
Cà phê Vinacafe hòa tan 3in1 20g
Vinacafe
99,600₫
Cà phê G7 3in1 hộp 21 gói 16gr
Trung Nguyên
95,200₫
Bia Tiger Crystal 330ml
Tiger
19,800₫`;

const lines = rawData.split('\n').map(l => l.trim()).filter(l => l);
const newProducts = [];
for (let i = 0; i < lines.length; i += 3) {
  newProducts.push({
    name: lines[i],
    brand: lines[i+1],
    price: parseInt(lines[i+2].replace(/[^0-9]/g, ''))
  });
}

function getCategoryName(name) {
  const n = name.toLowerCase();
  if (n.includes('bia') || n.includes('soda')) return 'Bia & Rượu nhẹ';
  if (n.includes('sữa') || n.includes('ensure') || n.includes('fami') || n.includes('betagen') || n.includes('nutriboost')) return 'Sữa & Tã bỉm';
  if (n.includes('cà phê') || n.includes('cafe') || n.includes('g7')) return 'Cà phê & Trà'; // We don't have "Cà phê & Trà", let's use "Đồ uống giải khát"
  return 'Nước giải khát';
}

async function seed() {
  // Chuẩn hoá Category: 'Bia & Rượu nhẹ', 'Sữa & Tã bỉm', 'Nước giải khát'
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
      current_stock: item.name.toLowerCase().includes('thùng') ? 10 : 100,
      min_stock: item.name.toLowerCase().includes('thùng') ? 2 : 10,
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
