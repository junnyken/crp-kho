import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const rawData = `Bánh snack Poca mực lăn muối ớt 60G
Poca
10,700₫
Snack Poca Bánh Phồng Tôm Gói 29g
Poca
5,500₫
Snack Khoai Tây Chiên Vị Phô Mai Cheese Slide 75Gr
Slide
31,400₫
Bánh Snack Poca Bò Lúc Lắc 60g
Poca
10,700₫
Lays Wavy vị Tôm Hùm Xốt Trứng Muối Hoàng Kim 56gr
Lays
10,900₫
Lays Max vị kem chua hành 75g
Lays
22,600₫
Kẹo Coffeeshot Cappuccino Kopiko Gói 140G
Kopiko
17,700₫
Snack Lay's Wavy Vị Gà Cay Phô Mai Hàn Quốc Gói 95g
Lays
21,600₫
Lays Max vị bò Wagyu 75g
Lays
22,600₫
Snack Bánh Que Thịt Xông Khói Thái Lan Gói 50g
Dorkbua
17,100₫
Snack Tôm Oishi Vị Muối Ớt Xanh 32G
Oishi
5,400₫
Bánh Snack Oishi Pillows Nhân Sữa Dừa 85G
Oishi
10,900₫
Snack Lay's Wavy Vị Bò Bít Tết Manhattan Gói 90g
Lays
22,300₫
Snack Khoai Tây Lay's Vị Bò Wagyu Gói 42G
Lays
11,300₫
Bánh Que Cam Lotus Biscuit Stick Vị Thịt Heo Xông Khói Dorkbua 25G
Dorkbua
8,200₫
Bánh Pillows Oishi Nhân Socola 85G
Oishi
10,900₫
Snack Khoai Tây Lay's Vị Kem Chua Hành Gói 42G
Lays
11,300₫
Snack Lay's Vị Thăn Bò Nướng Texas Gói 54G
Lays
11,300₫
Snack Bánh Que Thái Vị Truyền Thống Dorkbua Gói 20g
Dorkbua
8,200₫
Snack Masita Vị Bắp Bơ Kiểu Hàn Quốc Gói 60G
Orion
12,000₫
Snack Hành Oishi Orion Rings 32G
Oishi
5,500₫
Snack chay vị da heo quay Oishi 32gr
Oishi
5,100₫
Snack Oishi Bánh Phồng Mực 32G
Oishi
5,400₫
Snack Bắp Ngọt Oishi 32G
Oishi
5,400₫
Snack Bí Đỏ Oishi Vị Bò Nướng 32G
Oishi
5,400₫
Bánh TayoX tảo ngọt 30g
Orion
5,500₫
Snack tôm cay đặc biệt Oishi 75g
Oishi
10,600₫
Bánh phô mai (dạng xốp) Richeese Black Wafer 50g
Richeese
7,200₫
Bánh Swing Phô Mai 56gr
Orion
12,200₫
Bánh TayoX trứng muối 34g
Orion
5,300₫
Lays vị Khoai tây Tự nhiên Classic 56g
Lays
11,300₫
Snack O-Star khoai tây vị tự nhiên 48gr/63g
Orion
12,200₫
Kẹo gum Xylitol Strawberry mint 58g
Lotte
30,000₫
Đậu Phộng Pinattsu Nước Cốt Dừa 100g
Oishi
10,900₫
Đậu Phộng Pinattsu Vị Mực Cay 100g
Oishi
10,900₫
Snack Bắp 4 Lớp Vị Cay 75gr
Oishi
10,900₫
Lays vị Tảo biển Nori 29g
Lays
6,700₫
Poca vị Gà quay da giòn 37g
Poca
5,500₫
Bánh gạo rong biển cay 135gr
Bin Bin
36,700₫
Poca vị Bò Lúc Lắc 37g
Poca
5,700₫
Corn chip vị bắp nướng bơ 42g gói
Orion
5,300₫
Snack tôm cay 40gr
Oishi
5,400₫
Lays vị Tảo biển Nori 56g
Lays
11,300₫
Lays vị Sườn nướng BBQ Brazil 56g
Lays
11,300₫
Lays vị Khoai tây Tự nhiên Classic 29g
Lays
6,500₫
Snack Oishi Cua Sốt Chua Ngọt 40g
Oishi
5,300₫
Poca vị Mực lăn muối ớt 37g
Poca
5,500₫
Snack cà chua 40g Oishi
Oishi
5,400₫
Snack Oishi Phô Mát Miếng 40g
Oishi
5,400₫
Snack O-star Kim Chi 108g
Orion
22,600₫
Snack bắp ngọt vị phô mai 40g Oishi
Oishi
5,400₫
Snack O-star Tảo Biển 108g
Orion
21,700₫
Cosy quế chocolate 132gr
Cosy
15,500₫
Toonies vị gà 38g gói
Orion
6,400₫
Chocopie 2 bánh 66g
Orion
12,200₫
Bánh kem xốp phô mai Nabati (50g/52g)
Nabati
7,500₫
Bánh Oreo Vanilla 137g
Oreo
17,900₫
Bánh Oreo Vanilla 68.5g
Oreo
10,100₫
Snack Tôm Hanami 110g
Hanami
61,700₫
Snack tôm Ruay Puan 20g
Ruay Puan
5,800₫
Snack Swing Bò New York 108g
Orion
22,600₫
Bánh Marine Boy Gà 1P 35g
Orion
14,700₫
Bánh OStar vị Kim Chi 58g
Orion
12,200₫
Snack O-Star Tảo Biển 56g
Orion
11,800₫
Snack Swing Bò NY 56g
Orion
11,800₫
Xúc xích tiệt trùng Heo Cao Bồi lắc phô mai bắp bơ 3 cây 20g
Heo Cao Bồi
10,500₫`;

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
    if (ln.includes('cây')) return 'cây';
    if (ln.includes('hộp')) return 'hộp';
    return 'gói'; // snack mostly comes in gói/bịch
}

async function seed() {
  console.log("Starting seed process for snacks...");
  const CAT_NAME = 'Bánh kẹo & Ăn vặt';
  let catMap = {};
  
  let { data: cat } = await supabase.from('categories').select('id').eq('name', CAT_NAME).single();
  if (!cat) {
    const { data, error } = await supabase.from('categories').insert({ name: CAT_NAME, icon: '🍿' }).select().single();
    if (error) {
       console.error("Error creating category:", error.message);
       process.exit(1);
    }
    catMap[CAT_NAME] = data.id;
  } else {
    catMap[CAT_NAME] = cat.id;
  }

  for (const item of newProducts) {
    const sku = 'SNACK-' + Date.now().toString(36).toUpperCase() + Math.random().toString().slice(2, 6);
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
      current_stock: 50,
      min_stock: 10,
      unit: unit,
      unit_single: unit,
      price_single: sale_price,
      unit_box: 'thùng',
      qty_per_box: 24, // Typically 24-40 packs per carton for snacks
      is_active: true
    });
    
    if (error) console.error('Error inserting', item.name, ':', error.message);
    else console.log(`Inserted: [${CAT_NAME}] ${item.name}`);
  }
}
seed().catch(console.error).finally(() => process.exit(0));
