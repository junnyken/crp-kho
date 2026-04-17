import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function run() {
  console.log("Fetching categories");
  const { data } = await supabase.from('categories').select('*').eq('name', 'Gia vị & Dầu ăn');
  console.log('Categories:', data);

  if (data && data.length > 0) {
    const { data: prods } = await supabase.from('products').select('id, name, image_url').in('category_id', data.map(c => c.id));
    let size = 0;
    for (const p of prods || []) {
      if (p.image_url) size += p.image_url.length;
    }
    console.log('Total size:', size);
  }
}
run().then(() => process.exit(0));
