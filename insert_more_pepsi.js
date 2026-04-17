import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data: cats } = await supabase.from('categories').select('*');
  let drinkCat = cats.find(c => c.name.toLowerCase().includes('đồ uống') || c.name.toLowerCase().includes('nước'));
  if (!drinkCat) drinkCat = cats[0];
  
  const ms = Date.now();
  
  const products = [
    {
      name: 'Pepsi vị chanh không calo lon 320ml',
      sku: 'PEPSI-CHANH-320-' + ms,
      barcode: 'PEPSINC320' + ms,
      brand: 'PepsiCo',
      price_single: 10600,
      cost_price: 9000,
      sale_price: 10600,
      current_stock: 100,
      min_stock: 10,
      unit: 'lon',
      unit_single: 'lon',
      category_id: drinkCat.id,
      image_url: 'https://cdn.tgdd.vn/Products/Images/2565/224673/bhx/nuoc-ngot-pepsi-khong-calo-vi-chanh-320ml-202312160849202157.jpg' 
    },
    {
      name: 'Pepsi không calo lon 320ml',
      sku: 'PEPSI-ZERO-320-' + ms,
      barcode: 'PEPSIZERO320' + ms,
      brand: 'PepsiCo',
      price_single: 10900,
      cost_price: 9500,
      sale_price: 10900,
      current_stock: 100,
      min_stock: 10,
      unit: 'lon',
      unit_single: 'lon',
      category_id: drinkCat.id,
      image_url: 'https://cdn.tgdd.vn/Products/Images/2565/327341/bhx/6-lon-nuoc-ngot-pepsi-khong-calo-320ml-202409051323381467.jpg' 
    },
    {
      name: 'Nước ngọt Sprite hương chanh lon 320ml',
      sku: 'SPRITE-320-' + ms,
      barcode: 'SPRITE320' + ms,
      brand: 'Coca Cola',
      price_single: 8900,
      cost_price: 7500,
      sale_price: 8900,
      current_stock: 100,
      min_stock: 10,
      unit: 'lon',
      unit_single: 'lon',
      category_id: drinkCat.id,
      image_url: 'https://cdn.tgdd.vn/Products/Images/2565/76465/bhx/nuoc-ngot-sprite-huong-chanh-320ml-202103170519391039.jpg' 
    },
    {
      name: 'Nước ngọt Sprite chai 390ml',
      sku: 'SPRITE-390-' + ms,
      barcode: 'SPRITE390' + ms,
      brand: 'Coca Cola',
      price_single: 7800,
      cost_price: 6500,
      sale_price: 7800,
      current_stock: 100,
      min_stock: 10,
      unit: 'chai',
      unit_single: 'chai',
      category_id: drinkCat.id,
      image_url: 'https://cdn.tgdd.vn/Products/Images/2565/76468/bhx/nuoc-giai-khat-co-gas-sprite-390ml-202008131557007323.jpg' 
    },
    {
      name: 'Nước ngọt Pepsi chai 390ml',
      sku: 'PEPSI-390-' + ms,
      barcode: 'PEPSI390' + ms,
      brand: 'PepsiCo',
      price_single: 8600,
      cost_price: 7500,
      sale_price: 8600,
      current_stock: 100,
      min_stock: 10,
      unit: 'chai',
      unit_single: 'chai',
      category_id: drinkCat.id,
      image_url: 'https://cdn.tgdd.vn/Products/Images/2565/76483/bhx/nuoc-ngot-pepsi-cola-390ml-202302061036239109.jpg' 
    }
  ];

  const { error } = await supabase.from('products').insert(products);
  if (error) console.error(error);
  else console.log("Thêm thành công 5 sản phẩm!");
}
main();
