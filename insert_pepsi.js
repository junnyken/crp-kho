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
  
  const p1 = {
    name: 'Pepsi 1,5L chai',
    sku: 'PEPSI-1500-' + ms,
    barcode: 'PEPSI-' + ms,
    brand: 'Pepsico',
    price_single: 22300,
    cost_price: 20000,
    sale_price: 22300,
    current_stock: 100,
    min_stock: 10,
    unit: 'chai',
    unit_single: 'chai',
    category_id: drinkCat.id,
    image_url: 'https://cdn.tgdd.vn/Products/Images/2565/327344/bhx/nuoc-ngot-pepsi-cola-15-lit-202409051310113264.jpg' 
  };
  const p2 = {
    name: '7 Up 1,5L chai',
    sku: '7UP-1500-' + ms,
    barcode: '7UP-' + ms,
    brand: '7Up',
    price_single: 22300,
    cost_price: 20000,
    sale_price: 22300,
    current_stock: 100,
    min_stock: 10,
    unit: 'chai',
    unit_single: 'chai',
    category_id: drinkCat.id,
    image_url: 'https://cdn.tgdd.vn/Products/Images/2565/283624/bhx/nuoc-ngot-7-up-vi-chanh-390ml-202302061036324255.jpg' 
  };
  const p3 = {
    name: 'Fanta Orange 1,5L chai',
    sku: 'FANTA-1500-' + ms,
    barcode: 'FANTA-' + ms,
    brand: 'Fanta',
    price_single: 20700,
    cost_price: 18000,
    sale_price: 20700,
    current_stock: 100,
    min_stock: 10,
    unit: 'chai',
    unit_single: 'chai',
    category_id: drinkCat.id,
    image_url: 'https://cdn.tgdd.vn/Products/Images/2565/283625/bhx/nuoc-ngot-fanta-cam-390ml-202306230919106064.png' 
  };
  
  const { error } = await supabase.from('products').insert([p1, p2, p3]);
  if (error) console.error(error);
  else console.log("Thêm thành công!");
}
main();
