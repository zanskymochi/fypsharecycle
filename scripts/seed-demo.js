import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { initFirebaseContext } from '../src/config/firebase.js';
import { createStore } from '../src/repositories/store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const DEMO_USERS = [
  {
    uid: 'demo-user-1',
    name: 'Puan Rosnah',
    email: 'rosnah.demo@sharecycle.my',
    area: 'Shah Alam, Selangor',
    phone: '012-3011101',
  },
  {
    uid: 'demo-user-2',
    name: 'Encik Amir',
    email: 'amir.demo@sharecycle.my',
    area: 'Bangi, Selangor',
    phone: '013-4022202',
  },
  {
    uid: 'demo-user-3',
    name: 'Cikgu Sarah',
    email: 'sarah.demo@sharecycle.my',
    area: 'Petaling Jaya, Selangor',
    phone: '019-5033303',
  },
  {
    uid: 'demo-user-4',
    name: 'Encik Farid',
    email: 'farid.demo@sharecycle.my',
    area: 'Gombak, Selangor',
    phone: '017-6044404',
  },
  {
    uid: 'demo-user-5',
    name: 'Puan Aisyah',
    email: 'aisyah.demo@sharecycle.my',
    area: 'Gelugor, Pulau Pinang',
    phone: '011-2890412',
  },
  {
    uid: 'demo-user-6',
    name: 'Saudara Daniel',
    email: 'daniel.demo@sharecycle.my',
    area: 'Skudai, Johor',
    phone: '016-7723910',
  },
];

// Liputan semua 14 negeri & wilayah di Malaysia dengan bandar/kawasan spesifik
const MALAYSIA_AREAS = [
  'Puchong, Selangor',
  'Shah Alam, Selangor',
  'Bangi, Selangor',
  'Petaling Jaya, Selangor',
  'Subang Jaya, Selangor',
  'Kajang, Selangor',
  'Cheras, Kuala Lumpur',
  'Setapak, Kuala Lumpur',
  'Bangsar, Kuala Lumpur',
  'Presint 8, Putrajaya',
  'Presint 11, Putrajaya',
  'Skudai, Johor',
  'Johor Bahru, Johor',
  'Batu Pahat, Johor',
  'Muar, Johor',
  'Gelugor, Pulau Pinang',
  'Bayan Lepas, Pulau Pinang',
  'Georgetown, Penang',
  'Bukit Mertajam, Pulau Pinang',
  'Ipoh, Perak',
  'Taiping, Perak',
  'Seri Iskandar, Perak',
  'Alor Setar, Kedah',
  'Sungai Petani, Kedah',
  'Kulim, Kedah',
  'Kangar, Perlis',
  'Arau, Perlis',
  'Kota Bharu, Kelantan',
  'Kubang Kerian, Kelantan',
  'Pasir Mas, Kelantan',
  'Kuala Terengganu, Terengganu',
  'Kemaman, Terengganu',
  'Dungun, Terengganu',
  'Kuantan, Pahang',
  'Temerloh, Pahang',
  'Bentong, Pahang',
  'Seremban, Negeri Sembilan',
  'Nilai, Negeri Sembilan',
  'Port Dickson, Negeri Sembilan',
  'Ayer Keroh, Melaka',
  'Bandar Hilir, Melaka',
  'Alor Gajah, Melaka',
  'Kota Kinabalu, Sabah',
  'Sandakan, Sabah',
  'Tawau, Sabah',
  'Kuching, Sarawak',
  'Miri, Sarawak',
  'Sibu, Sarawak',
];

const CATEGORY_CATALOG = [
  // 16 Perabot
  {
    category: 'Perabot',
    imageUrl: '/images/demo/meja-belajar.jpg',
    altImageUrl: '/images/demo/sofa-2-tempat-duduk.jpg',
    thirdImageUrl: '/images/demo/kerusi-pejabat.jpg',
    titles: [
      'Meja Belajar Kayu 120cm',
      'Sofa Ruang Tamu 2 Tempat Duduk',
      'Kerusi Pejabat Ergonomik Hitam',
      'Rak Buku Kayu 4 Tingkat',
      'Meja Kopi Ruang Tamu Minimalis',
      'Almari Pakaian 2 Pintu Terpakai',
      'Kerusi Makan Kayu Set 2 Unit',
      'Rak Kasut Besi 5 Tingkat',
      'Meja Sisi Katil Dengan Laci',
      'Meja Lipat Belajar Pelajar',
      'Kerusi Santai Balkoni Rotan',
      'Kabinet TV Rendah Warna Putih',
      'Meja Komputer Sudut Kompak',
      'Rak Dapur Bertingkat Serbaguna',
      'Bangku Panjang Kayu Solid',
      'Cermin Berdiri Bingkai Kayu',
    ],
  },
  // 14 Elektronik
  {
    category: 'Elektronik',
    imageUrl: '/images/demo/lampu-meja.jpg',
    altImageUrl: '/images/demo/lampu-meja.jpg',
    thirdImageUrl: '/images/demo/lampu-meja.jpg',
    titles: [
      'Lampu Meja Belajar LED Lipat',
      'Kipas Berdiri 16 Inci Masih Elok',
      'Papan Kekunci & Tetikus USB',
      'Monitor Komputer 22 Inci Full HD',
      'Pembesar Suara Bluetooth Mudah Alih',
      'Penghala WiFi Dual Band Terpakai',
      'Seterika Wap Elektrik Berfungsi Baik',
      'Pengering Rambut Lipat 1200W',
      'Kipas Meja Mini USB Untuk Belajar',
      'Lampu Tidur Sensor Sentuh',
      'Pemegang Laptop Aluminium Boleh Laras',
      'Sambungan Soket 4 Hala Dengan Suis',
      'Mesin Pengisar Buah Kecil',
      'Jam Penggera Digital Meja',
    ],
  },
  // 17 Buku & Alat Tulis
  {
    category: 'Buku & Alat Tulis',
    imageUrl: '/images/demo/koleksi-buku.jpg',
    altImageUrl: '/images/demo/beg-sekolah.jpg',
    thirdImageUrl: '/images/demo/koleksi-buku.jpg',
    titles: [
      'Koleksi Buku Rujukan & Novel',
      'Beg Galas Sekolah Menengah',
      'Set Buku Latihan SPM Sains & Matematik',
      'Kamus Dewan Edisi Terkini Terpakai',
      'Himpunan 5 Buah Novel Remaja',
      'Buku Nota & Fail Dokumen Kolej',
      'Kalkulator Saintifik Pelajar Universiti',
      'Ensiklopedia Bergambar Kanak-kanak',
      'Set Pen Marker & Alat Tulis Pejabat',
      'Buku Panduan Pengaturcaraan Web Asas',
      'Kotak Pensel Kanvas & Set Geometri',
      'Koleksi Majalah Sains & Teknologi',
      'Buku Cerita Dwibahasa Sekolah Rendah',
      'Papan Putih Mini Bersama Pen',
      'Buku Rujukan MUET & Latihan Menulis',
      'Set Buku Resepi Masakan Harian',
      'Beg Fail Dokumen Berzip Pelajar',
    ],
  },
  // 15 Pakaian
  {
    category: 'Pakaian',
    imageUrl: '/images/demo/baju-kemeja.jpg',
    altImageUrl: '/images/demo/baju-kemeja.jpg',
    thirdImageUrl: '/images/demo/baju-kemeja.jpg',
    titles: [
      'Set Baju Kemeja & T-Shirt Lelaki',
      'Baju Kurung Moden Saiz M (Bersih)',
      'Jaket Denim Terpakai Saiz L',
      'Seluar Slack Pejabat 3 Helai',
      'Tudung Bawal & Selendang Pelbagai Warna',
      'Baju Sukan Lengan Panjang Saiz M',
      'Kemeja Batik Majlis Rasmi Saiz L',
      'Skirt Labuh & Blous Wanita Saiz S',
      'Sweater Rajut Hangat Warna Krim',
      'Set Pakaian Seragam Sekolah Menengah',
      'Kasut Sukan Kasual Saiz 41 UK7',
      'T-Shirt Polo Kolej 4 Helai',
      'Jubah Lelaki Putih Bersih Saiz M',
      'Beg Sandang Kain Kanvas Harian',
      'Kot Hujan Lipat Untuk Penunggang',
    ],
  },
  // 13 Perkakas Dapur
  {
    category: 'Perkakas Dapur',
    imageUrl: '/images/demo/periuk-nasi.jpg',
    altImageUrl: '/images/demo/pinggan-mangkuk.jpg',
    thirdImageUrl: '/images/demo/periuk-nasi.jpg',
    titles: [
      'Periuk Nasi Elektrik 1.8L',
      'Set Pinggan Mangkuk Seramik 12 Keping',
      'Cerek Elektrik Keluli Tahan Karat',
      'Kuali Tidak Melekat 28cm Bersama Penutup',
      'Set Bekas Simpanan Makanan Kedap Udara',
      'Pembakar Roti 2 Keping Terpakai',
      'Set Cawan Kopi & Piring 6 Unit',
      'Papan Pemotong Kayu & Set Pisau Dapur',
      'Jag Air Kaca Dengan 4 Gelas',
      'Pengukus Makanan 2 Tingkat Elektrik',
      'Rak Pengering Pinggan Mangkuk Sinki',
      'Termos Air Panas 2 Liter',
      'Set Sudu Garfu Keluli 18 Keping',
    ],
  },
  // 11 Kanak-kanak
  {
    category: 'Kanak-kanak',
    imageUrl: '/images/demo/basikal-kanak-kanak.jpg',
    altImageUrl: '/images/demo/beg-sekolah.jpg',
    thirdImageUrl: '/images/demo/basikal-kanak-kanak.jpg',
    titles: [
      'Basikal Kanak-kanak 16 Inci',
      'Kereta Sorong Bayi Boleh Lipat',
      'Set Permainan Blok Kayu Pendidikan',
      'Beg Sekolah Tadika Bertema Kartun',
      'Kerusi Makan Bayi Tinggi Mudah Alih',
      'Skuter 3 Roda Kanak-kanak',
      'Kotak Mainan Puzzle & Kad Imbasan',
      'Katil Bayi Kayu Dengan Tilam Nipis',
      'Set Pakaian Bayi 6-12 Bulan (Bersih)',
      'Botol Susu & Pensteril Wap Terpakai',
      'Topi Keledar Basikal Kanak-kanak',
    ],
  },
  // 14 Lain-lain
  {
    category: 'Lain-lain',
    imageUrl: '/images/demo/beg-sekolah.jpg',
    altImageUrl: '/images/demo/kerusi-pejabat.jpg',
    thirdImageUrl: '/images/demo/koleksi-buku.jpg',
    titles: [
      'Tikar Yoga & Tali Senaman Rumah',
      'Beg Kembara 40L Untuk Aktiviti Luar',
      'Pasu Bunga Seramik 4 Unit',
      'Khemah Perkhemahan 2 Orang Mudah Lipat',
      'Raket Badminton Berpasangan & Beg',
      'Kotak Simpanan Plastik Bertutup 3 Unit',
      'Jam Dinding Kayu Gaya Minimalis',
      'Alas Kaki & Langsir Ruang Tamu Terpakai',
      'Set Peralatan Berkebun Mini',
      'Payung Lipat Besar Tahan Angin',
      'Bekas Sangkar Kucing Mudah Alih',
      'Pam Angin Basikal Manual',
      'Beg Pakaian Beroda Saiz Kabin',
      'Lampu Solar Taman 2 Unit',
    ],
  },
];

const CONDITIONS = ['Seperti Baharu', 'Baik', 'Baik', 'Seperti Baharu', 'Perlu Baiki Ringan'];
const STATUSES = ['Tersedia', 'Tersedia', 'Tersedia', 'Tersedia', 'Ditempah', 'Sudah Diambil'];

// Tarikh berbeza antara 1 hingga 108 hari lepas supaya nampak realistik
const DAYS_AGO_POOL = [
  1, 2, 3, 4, 6, 8, 10, 12, 15, 18, 21, 24, 27, 30, 34, 38, 42, 46, 51, 56,
  62, 68, 74, 80, 86, 92, 98, 104, 108, 5, 9, 14, 19, 25, 33, 45, 58, 71, 88, 95,
];

function buildDemoItems() {
  const items = [];
  const nowMs = Date.now();
  let index = 0;

  for (const group of CATEGORY_CATALOG) {
    for (let i = 0; i < group.titles.length; i += 1) {
      const title = group.titles[i];
      const area = MALAYSIA_AREAS[index % MALAYSIA_AREAS.length];
      const owner = DEMO_USERS[index % DEMO_USERS.length];
      const condition = CONDITIONS[index % CONDITIONS.length];
      const status = index < 10 ? 'Tersedia' : STATUSES[index % STATUSES.length];
      const daysAgo = DAYS_AGO_POOL[index % DAYS_AGO_POOL.length];
      const createdAt = new Date(nowMs - daysAgo * 24 * 60 * 60 * 1000).toISOString();

      const imageUrl = `/images/items/item-${String(index + 1).padStart(3, '0')}.jpg`;

      items.push({
        title,
        description: `${title} dalam keadaan ${condition.toLowerCase()} untuk dikongsi secara percuma kepada komuniti sekitar ${area}.`,
        category: group.category,
        condition,
        area,
        pickupNotes: `Boleh ambil sendiri sekitar ${area} pada waktu petang atau hujung minggu mengikut janji temu.`,
        imageUrl,
        status,
        ownerId: owner.uid,
        ownerName: owner.name,
        createdAt,
        updatedAt: createdAt,
      });

      index += 1;
    }
  }

  return items;
}

const DEMO_ITEMS = buildDemoItems();

const DEMO_BLOGS = [
  {
    title: 'Program ShareCycle Turun Padang di Kolej Kediaman Kampus',
    summary:
      'Catatan aktiviti pengumpulan dan agihan barangan terpakai percuma bersama pelajar tahun akhir serta komuniti setempat.',
    content: [
      'Seawal jam 8.30 pagi, pasukan sukarelawan ShareCycle mula menyusun meja kayu di laluan berbumbung berhampiran dewan terbuka kolej kediaman. Tujuan program ini ringkas: memberi ruang kepada pelajar yang bakal menamatkan pengajian untuk menyumbangkan barangan yang masih elok sebelum mereka berpindah keluar.',
      'Menjelang jam 10.00 pagi, meja mula dipenuhi buku rujukan, lampu meja belajar, rak kecil, serta pakaian kasual yang sudah dilipat kemas. Setiap barangan diperiksa keadaannya bersama penyumbang sebelum dilabel dan dimuat naik ke katalog ShareCycle supaya pelajar lain yang tidak sempat hadir ke tapak juga boleh melihat senarai terkini.',
      'Pada sesi petang, pelajar tahun satu dan beberapa keluarga dari kawasan kejiranan berhampiran datang memilih barangan yang mereka perlukan tanpa sebarang bayaran. Antara momen paling bermakna hari itu ialah apabila sebuah meja belajar kayu dan set pinggan mangkuk terus mendapat penerima baharu dalam tempoh kurang dua jam selepas disiarkan.',
      'Melalui aktiviti lapangan seperti ini, ShareCycle bukan sahaja membantu mengurangkan barangan terbuang di akhir semester, malah membina hubungan terus antara penyumbang dan penerima di dalam komuniti kampus.',
    ].join('\n\n'),
    imageUrl: '/images/demo/blog-kampus.jpg',
    authorId: 'demo-admin-1',
    authorName: 'Pentadbir ShareCycle',
  },
];

async function runSeed() {
  const firebaseContext = initFirebaseContext(process.env.STORAGE_MODE || 'auto');
  const store = createStore({
    firebaseContext,
    dataDir: path.join(ROOT_DIR, 'data'),
    uploadsDir: path.join(ROOT_DIR, 'uploads'),
  });

  const passwordHash = await bcrypt.hash('sharecycle123', 10);
  const now = new Date().toISOString();

  for (const user of DEMO_USERS) {
    const existing = await store.findUserById(user.uid);
    if (!existing) {
      await store.saveUser({
        ...user,
        passwordHash,
        createdAt: now,
      });
    }
  }

  const existingItems = await store.listItems();
  const existingByTitle = new Map(existingItems.map((item) => [item.title, item]));

  let added = 0;
  let updated = 0;
  for (const item of DEMO_ITEMS) {
    const existing = existingByTitle.get(item.title);
    if (!existing) {
      await store.createItem(item);
      added += 1;
    } else if (existing.imageUrl !== item.imageUrl) {
      await store.updateItem(existing.id, { imageUrl: item.imageUrl });
      updated += 1;
    }
  }

  const existingBlogs = await store.listBlogs();
  const existingBlogTitles = new Set(existingBlogs.map((b) => b.title));
  let addedBlogs = 0;
  for (const blog of DEMO_BLOGS) {
    if (!existingBlogTitles.has(blog.title)) {
      await store.createBlog(blog);
      addedBlogs += 1;
    }
  }

  console.log(
    `Seed selesai (${store.mode}): ${added} iklan baharu ditambah, ${updated} gambar iklan dikemas kini, ${addedBlogs} blog baharu. Jumlah iklan terkini: ${existingItems.length + added}, jumlah blog: ${existingBlogs.length + addedBlogs}`
  );
}

runSeed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
