import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function run() {
  console.log('Querying category...');
  const { data } = await supabase.from('categories').select('id').eq('name', 'Gia vị & Dầu ăn');
  if (data && data.length > 0) {
    console.log('Category found:', data[0].id);
    const { data: prods } = await supabase.from('products').select('id, image_url').eq('category_id', data[0].id);
    let size = 0;
    let base64Count = 0;
    for (const p of prods || []) {
      if (p.image_url) {
        size += p.image_url.length;
        if (p.image_url.startsWith('data:image')) base64Count++;
      }
    }
    console.log('Total products:', prods?.length);
    console.log('Total base64 images:', base64Count);
    console.log('Total image payload size:', Math.round(size / 1024 / 1024), 'MB');
  } else {
    console.log('Category not found');
  }
}
run().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
