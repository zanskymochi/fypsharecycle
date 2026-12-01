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
];

const DEMO_ITEMS = [
  {
    title: 'Meja Belajar Kayu 120cm',
    description: 'Meja belajar kayu dengan dua laci sisi, masih kukuh dan stabil untuk kegunaan pelajar atau kerja dari rumah.',
    category: 'Perabot',
    condition: 'Baik',
    area: 'Shah Alam, Selangor',
    pickupNotes: 'Ambil sendiri pada hujung minggu, muat dalam kereta hatchback apabila tempat duduk belakang dilipat.',
    imageUrl: '/images/demo/meja-belajar.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-1',
    ownerName: 'Puan Rosnah',
  },
  {
    title: 'Sofa Ruang Tamu 2 Tempat Duduk',
    description: 'Sofa fabrik berwarna hijau gelap, struktur rangka masih kukuh dan kusyen selesa. Diberi percuma kerana berpindah rumah.',
    category: 'Perabot',
    condition: 'Seperti Baharu',
    area: 'Bangi, Selangor',
    pickupNotes: 'Perlu lori kecil atau kenderaan MPV untuk ambil sendiri di tingkat bawah.',
    imageUrl: '/images/demo/sofa-2-tempat-duduk.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-2',
    ownerName: 'Encik Amir',
  },
  {
    title: 'Koleksi Buku Rujukan & Novel',
    description: 'Himpunan tujuh buah novel dan buku rujukan sekolah menengah dalam keadaan bersih tanpa contengan.',
    category: 'Buku & Alat Tulis',
    condition: 'Baik',
    area: 'Petaling Jaya, Selangor',
    pickupNotes: 'Boleh ambil pada hari bekerja selepas jam 6 petang.',
    imageUrl: '/images/demo/koleksi-buku.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-3',
    ownerName: 'Cikgu Sarah',
  },
  {
    title: 'Set Baju Kemeja & T-Shirt Lelaki',
    description: 'Beberapa helai kemeja kasual dan t-shirt terpakai saiz M dan L yang sudah dicuci bersih serta jarang dipakai.',
    category: 'Pakaian',
    condition: 'Seperti Baharu',
    area: 'Subang Jaya, Selangor',
    pickupNotes: 'Boleh ambil kesemua sekali di kawasan USJ.',
    imageUrl: '/images/demo/baju-kemeja.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-4',
    ownerName: 'Encik Farid',
  },
  {
    title: 'Periuk Nasi Elektrik 1.8L',
    description: 'Periuk nasi elektrik berkapasiti 1.8 liter, masih berfungsi dengan baik dan periuk dalam tidak melekat.',
    category: 'Perkakas Dapur',
    condition: 'Baik',
    area: 'Kajang, Selangor',
    pickupNotes: 'Disertakan kabel kuasa asal dan senduk nasi.',
    imageUrl: '/images/demo/periuk-nasi.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-1',
    ownerName: 'Puan Rosnah',
  },
  {
    title: 'Basikal Kanak-kanak 16 Inci',
    description: 'Basikal kanak-kanak warna merah hitam sesuai untuk umur 5 hingga 8 tahun. Brek berfungsi, tayar cuma perlu dipam angin.',
    category: 'Kanak-kanak',
    condition: 'Perlu Baiki Ringan',
    area: 'Gombak, Selangor',
    pickupNotes: 'Ambil sendiri di hadapan rumah pada waktu pagi atau petang.',
    imageUrl: '/images/demo/basikal-kanak-kanak.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-4',
    ownerName: 'Encik Farid',
  },
  {
    title: 'Lampu Meja Belajar LED Lipat',
    description: 'Lampu meja LED berwarna putih dengan tiga tahap kecerahan, sesuai untuk meja belajar atau bilik tidur.',
    category: 'Elektronik',
    condition: 'Seperti Baharu',
    area: 'Cheras, Kuala Lumpur',
    pickupNotes: 'Disertakan penyesuai palam 3-pin Malaysia.',
    imageUrl: '/images/demo/lampu-meja.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-3',
    ownerName: 'Cikgu Sarah',
  },
  {
    title: 'Set Pinggan Mangkuk Seramik',
    description: 'Set pinggan makan, pinggan kuih, dan mangkuk seramik putih krim yang bersih tanpa retak atau sumbing.',
    category: 'Perkakas Dapur',
    condition: 'Seperti Baharu',
    area: 'Puchong, Selangor',
    pickupNotes: 'Sila bawa kotak atau beg sendiri semasa mengambil.',
    imageUrl: '/images/demo/pinggan-mangkuk.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-1',
    ownerName: 'Puan Rosnah',
  },
  {
    title: 'Beg Sekolah & Kotak Pensel',
    description: 'Beg galas sekolah berwarna biru gelap bersama kotak pensel kanvas, semua zip masih berfungsi lancar.',
    category: 'Buku & Alat Tulis',
    condition: 'Baik',
    area: 'Seremban, Negeri Sembilan',
    pickupNotes: 'Sesuai untuk pelajar sekolah rendah atau menengah.',
    imageUrl: '/images/demo/beg-sekolah.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-3',
    ownerName: 'Cikgu Sarah',
  },
  {
    title: 'Kerusi Pejabat Beroda',
    description: 'Kerusi pejabat jaring hitam dengan roda lancar. Pelaras ketinggian agak perlahan tetapi sangat selesa untuk duduk lama.',
    category: 'Perabot',
    condition: 'Perlu Baiki Ringan',
    area: 'Ampang, Selangor',
    pickupNotes: 'Ambil sendiri pada hujung minggu.',
    imageUrl: '/images/demo/kerusi-pejabat.jpg',
    status: 'Tersedia',
    ownerId: 'demo-user-2',
    ownerName: 'Encik Amir',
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
  const existingTitles = new Set(existingItems.map((item) => item.title));

  let added = 0;
  for (const item of DEMO_ITEMS) {
    if (!existingTitles.has(item.title)) {
      await store.createItem(item);
      added += 1;
    }
  }

  console.log(`Seed selesai (${store.mode}): ${added} iklan baharu ditambah. Jumlah iklan sekarang: ${existingItems.length + added}`);
}

runSeed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
