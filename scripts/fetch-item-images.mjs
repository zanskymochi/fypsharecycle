import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'images', 'items');

const ITEMS_WITH_QUERIES = [
  // Perabot (16)
  ['Meja Belajar Kayu 120cm', 'wooden study desk'],
  ['Sofa Ruang Tamu 2 Tempat Duduk', 'two seater fabric sofa'],
  ['Kerusi Pejabat Ergonomik Hitam', 'black ergonomic office chair'],
  ['Rak Buku Kayu 4 Tingkat', 'wooden bookshelf'],
  ['Meja Kopi Ruang Tamu Minimalis', 'wooden coffee table living room'],
  ['Almari Pakaian 2 Pintu Terpakai', 'wooden wardrobe closet'],
  ['Kerusi Makan Kayu Set 2 Unit', 'wooden dining chair'],
  ['Rak Kasut Besi 5 Tingkat', 'shoe rack organizer'],
  ['Meja Sisi Katil Dengan Laci', 'wooden bedside nightstand table'],
  ['Meja Lipat Belajar Pelajar', 'folding study table'],
  ['Kerusi Santai Balkoni Rotan', 'rattan lounge chair'],
  ['Kabinet TV Rendah Warna Putih', 'white tv stand cabinet'],
  ['Meja Komputer Sudut Kompak', 'computer desk setup'],
  ['Rak Dapur Bertingkat Serbaguna', 'kitchen storage shelf rack'],
  ['Bangku Panjang Kayu Solid', 'solid wood bench'],
  ['Cermin Berdiri Bingkai Kayu', 'wooden frame standing mirror'],

  // Elektronik (14)
  ['Lampu Meja Belajar LED Lipat', 'led desk lamp'],
  ['Kipas Berdiri 16 Inci Masih Elok', 'electric standing fan'],
  ['Papan Kekunci & Tetikus USB', 'computer keyboard mouse'],
  ['Monitor Komputer 22 Inci Full HD', 'computer monitor display'],
  ['Pembesar Suara Bluetooth Mudah Alih', 'portable bluetooth speaker'],
  ['Penghala WiFi Dual Band Terpakai', 'wifi wireless router'],
  ['Seterika Wap Elektrik Berfungsi Baik', 'electric steam iron'],
  ['Pengering Rambut Lipat 1200W', 'hair dryer'],
  ['Kipas Meja Mini USB Untuk Belajar', 'mini desk fan'],
  ['Lampu Tidur Sensor Sentuh', 'bedside table lamp'],
  ['Pemegang Laptop Aluminium Boleh Laras', 'aluminum laptop stand'],
  ['Sambungan Soket 4 Hala Dengan Suis', 'power strip extension cord'],
  ['Mesin Pengisar Buah Kecil', 'kitchen blender appliance'],
  ['Jam Penggera Digital Meja', 'digital alarm clock'],

  // Buku & Alat Tulis (17)
  ['Koleksi Buku Rujukan & Novel', 'stack of books'],
  ['Beg Galas Sekolah Menengah', 'school backpack'],
  ['Set Buku Latihan SPM Sains & Matematik', 'mathematics textbook'],
  ['Kamus Dewan Edisi Terkini Terpakai', 'hardcover dictionary book'],
  ['Himpunan 5 Buah Novel Remaja', 'paperback novels shelf'],
  ['Buku Nota & Fail Dokumen Kolej', 'spiral notebook stationery'],
  ['Kalkulator Saintifik Pelajar Universiti', 'scientific calculator'],
  ['Ensiklopedia Bergambar Kanak-kanak', 'encyclopedia book open'],
  ['Set Pen Marker & Alat Tulis Pejabat', 'colored markers pens stationery'],
  ['Buku Panduan Pengaturcaraan Web Asas', 'programming textbook'],
  ['Kotak Pensel Kanvas & Set Geometri', 'pencil case stationery'],
  ['Koleksi Majalah Sains & Teknologi', 'science magazines'],
  ['Buku Cerita Dwibahasa Sekolah Rendah', 'children story book'],
  ['Papan Putih Mini Bersama Pen', 'whiteboard marker'],
  ['Buku Rujukan MUET & Latihan Menulis', 'english grammar book'],
  ['Set Buku Resepi Masakan Harian', 'cookbook recipe book'],
  ['Beg Fail Dokumen Berzip Pelajar', 'document folder organizer'],

  // Pakaian (15)
  ['Set Baju Kemeja & T-Shirt Lelaki', 'folded cotton shirts'],
  ['Baju Kurung Moden Saiz M (Bersih)', 'malay baju kurung traditional dress'],
  ['Jaket Denim Terpakai Saiz L', 'blue denim jacket'],
  ['Seluar Slack Pejabat 3 Helai', 'folded trousers pants'],
  ['Tudung Bawal & Selendang Pelbagai Warna', 'colorful hijab scarf'],
  ['Baju Sukan Lengan Panjang Saiz M', 'sports jersey shirt'],
  ['Kemeja Batik Majlis Rasmi Saiz L', 'batik shirt'],
  ['Skirt Labuh & Blous Wanita Saiz S', 'women blouse clothing'],
  ['Sweater Rajut Hangat Warna Krim', 'cream knit sweater'],
  ['Set Pakaian Seragam Sekolah Menengah', 'school uniform shirt'],
  ['Kasut Sukan Kasual Saiz 41 UK7', 'running sneakers shoes'],
  ['T-Shirt Polo Kolej 4 Helai', 'polo t-shirt'],
  ['Jubah Lelaki Putih Bersih Saiz M', 'white cotton robe'],
  ['Beg Sandang Kain Kanvas Harian', 'canvas tote bag'],
  ['Kot Hujan Lipat Untuk Penunggang', 'raincoat jacket'],

  // Perkakas Dapur (13)
  ['Periuk Nasi Elektrik 1.8L', 'electric rice cooker'],
  ['Set Pinggan Mangkuk Seramik 12 Keping', 'ceramic dinnerware plates'],
  ['Cerek Elektrik Keluli Tahan Karat', 'stainless steel electric kettle'],
  ['Kuali Tidak Melekat 28cm Bersama Penutup', 'nonstick frying pan'],
  ['Set Bekas Simpanan Makanan Kedap Udara', 'food storage containers'],
  ['Pembakar Roti 2 Keping Terpakai', 'two slice toaster'],
  ['Set Cawan Kopi & Piring 6 Unit', 'coffee cup saucer set'],
  ['Papan Pemotong Kayu & Set Pisau Dapur', 'wooden cutting board kitchen knife'],
  ['Jag Air Kaca Dengan 4 Gelas', 'glass water pitcher'],
  ['Pengukus Makanan 2 Tingkat Elektrik', 'food steamer'],
  ['Rak Pengering Pinggan Mangkuk Sinki', 'dish drying rack'],
  ['Termos Air Panas 2 Liter', 'insulated thermos flask'],
  ['Set Sudu Garfu Keluli 18 Keping', 'stainless steel cutlery spoon fork'],

  // Kanak-kanak (11)
  ['Basikal Kanak-kanak 16 Inci', 'children bicycle'],
  ['Kereta Sorong Bayi Boleh Lipat', 'baby stroller'],
  ['Set Permainan Blok Kayu Pendidikan', 'wooden building blocks toy'],
  ['Beg Sekolah Tadika Bertema Kartun', 'kids backpack'],
  ['Kerusi Makan Bayi Tinggi Mudah Alih', 'baby high chair'],
  ['Skuter 3 Roda Kanak-kanak', 'kids kick scooter'],
  ['Kotak Mainan Puzzle & Kad Imbasan', 'jigsaw puzzle pieces'],
  ['Katil Bayi Kayu Dengan Tilam Nipis', 'wooden baby crib'],
  ['Set Pakaian Bayi 6-12 Bulan (Bersih)', 'baby clothes folded'],
  ['Botol Susu & Pensteril Wap Terpakai', 'baby feeding bottle'],
  ['Topi Keledar Basikal Kanak-kanak', 'bicycle helmet'],

  // Lain-lain (14)
  ['Tikar Yoga & Tali Senaman Rumah', 'yoga mat'],
  ['Beg Kembara 40L Untuk Aktiviti Luar', 'hiking backpack'],
  ['Pasu Bunga Seramik 4 Unit', 'ceramic flower pot'],
  ['Khemah Perkhemahan 2 Orang Mudah Lipat', 'camping tent'],
  ['Raket Badminton Berpasangan & Beg', 'badminton racket shuttlecock'],
  ['Kotak Simpanan Plastik Bertutup 3 Unit', 'plastic storage bin'],
  ['Jam Dinding Kayu Gaya Minimalis', 'wooden wall clock'],
  ['Alas Kaki & Langsir Ruang Tamu Terpakai', 'window curtains'],
  ['Set Peralatan Berkebun Mini', 'gardening hand tools'],
  ['Payung Lipat Besar Tahan Angin', 'folding umbrella'],
  ['Bekas Sangkar Kucing Mudah Alih', 'pet carrier'],
  ['Pam Angin Basikal Manual', 'bicycle air pump'],
  ['Beg Pakaian Beroda Saiz Kabin', 'rolling suitcase luggage'],
  ['Lampu Solar Taman 2 Unit', 'solar garden light'],
];

const USER_AGENT = 'ShareCycleFYP/1.0 (https://github.com/zanskymochi/fypsharecycle)';

async function searchAndDownloadWikimedia(query, usedFiles, destPath) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}` +
    `&gsrnamespace=6&gsrlimit=15&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json`;

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${query}`);
  const data = await res.json();
  const pages = Object.values(data.query?.pages || {});

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info || !info.thumburl) continue;
    if (info.mime !== 'image/jpeg' && info.mime !== 'image/png' && info.mime !== 'image/webp') continue;
    if (usedFiles.has(page.title)) continue;

    try {
      await downloadFile(info.thumburl, destPath);
      usedFiles.add(page.title);
      return page.title;
    } catch {
      // Try next candidate if thumbnail fails or is too small
    }
  }
  return null;
}

async function downloadFile(url, destPath) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2000) throw new Error(`File too small (${buf.length} bytes)`);
  fs.writeFileSync(destPath, buf);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const usedFiles = new Set();
  const manifest = [];

  for (let i = 0; i < ITEMS_WITH_QUERIES.length; i += 1) {
    const [title, query] = ITEMS_WITH_QUERIES[i];
    const num = String(i + 1).padStart(3, '0');
    const filename = `item-${num}.jpg`;
    const destPath = path.join(OUT_DIR, filename);

    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 2000) {
      manifest.push({ title, imageUrl: `/images/items/${filename}` });
      continue;
    }

    let fileTitle = await searchAndDownloadWikimedia(query, usedFiles, destPath);
    if (!fileTitle) {
      const fallbackQuery = query.split(' ').slice(-2).join(' ');
      fileTitle = await searchAndDownloadWikimedia(fallbackQuery, usedFiles, destPath);
    }

    if (!fileTitle) {
      console.error(`MISS [${num}] ${title} (${query})`);
      process.exitCode = 1;
      continue;
    }

    manifest.push({ title, imageUrl: `/images/items/${filename}` });
    console.log(`[${num}/100] ${title} -> ${fileTitle}`);

    await new Promise((r) => setTimeout(r, 150));
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );
  console.log(`Selesai memuat turun ${manifest.length} gambar unik ke public/images/items/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
