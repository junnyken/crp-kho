import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log('Bắt đầu nạp BỔ SUNG dữ liệu Tạp Hoá mẫu (Phần 2)...');

  // 1. Fetch Danh mục
  const { data: categories, error: catError } = await supabase.from('categories').select('id, name');
  if (catError) {
    console.error('Lỗi tải danh mục:', catError);
    return;
  }

  const catMap = {};
  categories.forEach(c => { catMap[c.name] = c.id; });

  // 2. Data
  const productsToInsert = [];

  const add = (catName, name, sku, brand, unit, cost_price, sale_price, stock, unit_box, qtyPerBox, costBox, priceBox, unitPack=null, qtyPerPack=1, pricePack=0) => {
    const cid = catMap[catName];
    if (cid) {
      productsToInsert.push({
        category_id: cid, name, sku, brand, unit, cost_price, sale_price, current_stock: stock,
        unit_box, qty_per_box: qtyPerBox, cost_box: costBox, price_box: priceBox,
        unit_pack: unitPack, qty_per_pack: qtyPerPack, price_pack: pricePack,
        min_stock: 5, barcode: '', storage_location: '', description: ''
      });
    }
  };

  // Nước (Bổ sung)
  add('Nước giải khát', 'Nước ngọt 7Up (Chai 390ml)', 'NUOC-7UP-C', 'Suntory', 'chai', 8000, 10000, 48, 'thùng', 24, 185000, 220000, 'lốc', 6, 56000);
  add('Nước giải khát', 'Trà Xanh C2 Hương Chanh (Chai 360ml)', 'NUOC-C2-CHANH', 'URC', 'chai', 6500, 8000, 48, 'thùng', 24, 145000, 180000, 'lốc', 6, 45000);
  add('Nước giải khát', 'Nước khoáng La Vie (Chai 500ml)', 'NUOC-LAVIE-500', 'Nestlé', 'chai', 4500, 5000, 48, 'thùng', 24, 90000, 115000, null, 1, 0);

  // Bánh kẹo & Ăn vặt
  add('Bánh kẹo & Ăn vặt', 'Bánh Chocopie (Hộp 12 cái)', 'BANH-CHOCOPIE', 'Orion', 'hộp', 48000, 55000, 20, 'thùng', 8, 375000, 420000, null, 1, 0);
  add('Bánh kẹo & Ăn vặt', 'Bánh Cosy Marie (Gói dài)', 'BANH-COSY', 'Kinh Đô', 'gói', 13000, 15000, 30, 'thùng', 12, 145000, 170000, null, 1, 0);
  add('Bánh kẹo & Ăn vặt', 'Snack Oishi Cay (Gói vừa)', 'SNACK-OISHI', 'Oishi', 'gói', 4200, 5000, 50, 'thùng', 24, 98000, 115000, null, 1, 0);
  add('Bánh kẹo & Ăn vặt', 'Khoai tây chiên Poca', 'SNACK-POCA', 'Pepsico', 'gói', 9000, 11000, 40, 'thùng', 24, 210000, 250000, null, 1, 0);
  add('Bánh kẹo & Ăn vặt', 'Kẹo Alpenliebe Dâu (Thỏi)', 'KEO-ALPEN', 'Perfetti', 'thỏi', 3500, 5000, 60, 'hộp', 20, 65000, 90000, null, 1, 0);

  // Gia vị & Dầu ăn
  add('Gia vị & Dầu ăn', 'Nước mắm Nam Ngư (Chai 500ml)', 'GIAVI-NAMNGU', 'Masan', 'chai', 38000, 42000, 24, 'thùng', 12, 450000, 490000, null, 1, 0);
  add('Gia vị & Dầu ăn', 'Nước tương Chinsu (Chai 250ml)', 'GIAVI-CHINSU-NT', 'Masan', 'chai', 15000, 17000, 24, 'thùng', 24, 350000, 400000, null, 1, 0);
  add('Gia vị & Dầu ăn', 'Dầu ăn Simply (Chai 1 Lít)', 'GIAVI-SIMPLY-1L', 'Simply', 'chai', 52000, 55000, 20, 'thùng', 12, 610000, 650000, null, 1, 0);
  add('Gia vị & Dầu ăn', 'Dầu ăn Tường An (Chai 1 Lít)', 'GIAVI-TUONGAN-1L', 'Tường An', 'chai', 45000, 48000, 20, 'thùng', 12, 530000, 565000, null, 1, 0);
  add('Gia vị & Dầu ăn', 'Bột ngọt Ajinomoto (Gói 454g)', 'GIAVI-AJI-454G', 'Ajinomoto', 'gói', 31000, 34000, 30, 'thùng', 24, 730000, 800000, null, 1, 0);
  add('Gia vị & Dầu ăn', 'Hạt nêm Knorr Thịt Thăn (Gói 400g)', 'GIAVI-KNORR-400G', 'Knorr', 'gói', 35000, 38000, 30, 'thùng', 24, 820000, 900000, null, 1, 0);

  // Hoá phẩm (Bột giặt,...)
  add('Hoá phẩm (Bột giặt,...)', 'Bột giặt OMO Hệ Xoáy (Bịch 800g)', 'HOA-OMO-800', 'Unilever', 'bịch', 38000, 41000, 20, 'thùng', 12, 445000, 485000, null, 1, 0);
  add('Hoá phẩm (Bột giặt,...)', 'Nước giặt Ariel Cửa Trước (Túi 2.1kg)', 'HOA-ARIEL-2KG', 'P&G', 'túi', 125000, 135000, 10, 'thùng', 4, 490000, 530000, null, 1, 0);
  add('Hoá phẩm (Bột giặt,...)', 'Nước xả vải Comfort (Túi dây 10 gói)', 'HOA-COMFORT-DAY', 'Unilever', 'dây', 12000, 15000, 50, 'thùng', 24, 275000, 350000, null, 1, 0);
  add('Hoá phẩm (Bột giặt,...)', 'Nước rửa chén Sunlight Chanh (Chai 380g)', 'HOA-SUN-CHANH', 'Unilever', 'chai', 16000, 18000, 24, 'thùng', 24, 375000, 420000, null, 1, 0);

  // Đồ dùng cá nhân
  add('Đồ dùng cá nhân', 'Dầu gội Clear Men (Dây 10 gói)', 'DUD-CLEAR-DAY', 'Unilever', 'dây', 13000, 16000, 60, 'thùng', 36, 450000, 560000, null, 1, 0);
  add('Đồ dùng cá nhân', 'Kem đánh răng P/S Bảo vệ 123', 'DUD-PS', 'Unilever', 'hộp', 35000, 38000, 30, 'thùng', 24, 820000, 900000, null, 1, 0);
  add('Đồ dùng cá nhân', 'Khăn giấy Tempo (Gói mini)', 'DUD-TEMPO', 'Tempo', 'lốc', 18000, 22000, 30, 'thùng', 10, 175000, 210000, null, 1, 0);

  // 3. Bulk Insert
  console.log(`Đang chèn ${productsToInsert.length} sản phẩm MỚI...`);
  const { data, error } = await supabase.from('products').upsert(productsToInsert, { onConflict: 'sku' });

  if (error) {
    console.error('Lỗi Insert:', error);
  } else {
    console.log('✅ Hoàn tất Bổ sung Cơ sở dữ liệu!');
  }
}

seed();
