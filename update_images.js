import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Bảng màu cho các thương hiệu
const brandColors = {
  'Coca-Cola': 'E3000F',
  'PepsiCo': '004B93',
  'Redbull': 'FDB913',
  'Suntory': '00A3E0',
  'Tân Hiệp Phát': '00A651',
  'Heineken': '008200',
  'Sabeco': 'FFC000',
  'Nestlé': '0068B3',
  'BAT': '1A1A1A',
  'Hero': 'D31245',
  'Craven': 'B11116',
  'Vinataba': 'EC1C24',
  'Acecook': 'F29BBD', // Hảo hảo hồng
  'Masan': 'E32322', // Omachi, Nam Ngư
  'URC': 'F58220', // C2
  'Orion': 'ED1B24', // Chocopie
  'Kinh Đô': 'DA251D',
  'Oishi': 'F71231',
  'Pepsico': 'E2231A', // Poca
  'Perfetti': 'E94E1B',
  'Simply': 'FDB71A',
  'Tường An': '0073B2',
  'Ajinomoto': 'E50012',
  'Knorr': '007A33',
  'Unilever': '005EAB', // OMO, PS
  'P&G': '003DA5', // Ariel
  'Tempo': '00A0E3'
};

async function updateImages() {
  console.log('Đang tạo nhãn ảnh tự động theo màu thương hiệu...');
  
  try {
    const { data: products, error } = await supabase.from('products').select('id, name, brand').is('image_url', null);
    
    if (error) {
      console.error('Supabase query error:', error);
      return;
    }
    if (!products || products.length === 0) {
      console.log('Tất cả sản phẩm đã có ảnh, hoặc không tìm thấy sản phẩm.');
      return;
    }

    let count = 0;
    for (const p of products) {
      let bgColor = '808080'; // Xám mặc định
      if (p.brand && brandColors[p.brand]) bgColor = brandColors[p.brand];
      else if (p.name.includes('Tiger')) bgColor = '0055A5';
      else if (p.name.includes('Pepsi')) bgColor = '004B93';
      else if (p.name.includes('Coca')) bgColor = 'E3000F';
      else if (p.name.includes('Thăng Long')) bgColor = 'FFD700';

      let shortName = p.name.split(' (')[0];
      let words = shortName.split(' ');
      if (words.length > 3) shortName = words.slice(0, 3).join(' ');
      if (p.name.includes('Tiger Nâu')) shortName = 'TIGER NÂU';
      if (p.name.includes('Tiger Bạc')) shortName = 'TIGER BẠC';

      const text = encodeURIComponent(shortName);
      const url = `https://placehold.co/400x400/${bgColor}/FFF?text=${text}`;

      const { error: upError } = await supabase.from('products').update({ image_url: url }).eq('id', p.id);
      if (upError) console.error('Error updating', p.id, upError);
      else count++;
    }

    console.log(`✅ Đã đính kèm ảnh màu cho ${count} sản phẩm!`);
  } catch (err) {
    console.error('Unhandled exception:', err);
  }
}

updateImages();
