# Panduan Persediaan Firebase untuk ShareCycle

ShareCycle menyokong dua mod secara automatik:
1. **Mod Tempatan (`local`)**: aktif secara automatik jika fail `.env` belum mempunyai kredensial Firebase. Data disimpan dalam `data/local-db.json` dan gambar dalam `uploads/`. Sesuai untuk ujian segera sebelum menyambung ke Firebase.
2. **Mod Firebase (`firebase`)**: menggunakan **Firebase Authentication**, **Cloud Firestore**, dan **Firebase Storage**.

## Prasyarat
- **Node.js LTS (v20 atau v22)** dipasang daripada [nodejs.org](https://nodejs.org).
- Akaun Google untuk mengakses [Firebase Console](https://console.firebase.google.com/).

## Langkah 1: Cipta Projek Firebase
1. Buka [Firebase Console](https://console.firebase.google.com/) dan klik **Add project**.
2. Namakan projek (contoh: `sharecycle-fyp`), teruskan sehingga projek siap dicipta.

## Langkah 2: Aktifkan Authentication (Email/Password)
1. Di menu sebelah kiri, pilih **Build > Authentication** dan klik **Get started**.
2. Di tab **Sign-in method**, pilih **Email/Password**.
3. Aktifkan suis **Email/Password** dan klik **Save**.

## Langkah 3: Aktifkan Cloud Firestore
1. Di menu sebelah kiri, pilih **Build > Firestore Database** dan klik **Create database**.
2. Pilih lokasi pelayan terdekat (contoh: `asia-southeast1` untuk Singapura).
3. Mulakan dalam **Production mode** (kerana pelayan Node.js menggunakan Firebase Admin SDK untuk membaca dan menulis dengan selamat).

## Langkah 4: Aktifkan Firebase Storage (untuk Gambar Barangan)
1. Di menu sebelah kiri, pilih **Build > Storage** dan klik **Get started**.
2. Pilih lokasi yang sama dan cipta bucket lalai.
3. Catat nama bucket anda (contoh: `sharecycle-fyp.firebasestorage.app` atau `sharecycle-fyp.appspot.com`).

## Langkah 5: Dapatkan Kunci Service Account (Untuk Pelayan Node.js)
1. Klik ikon gear di sebelah **Project Overview** > **Project settings**.
2. Buka tab **Service accounts**.
3. Klik **Generate new private key** dan simpan fail JSON yang dimuat turun sebagai `serviceAccountKey.json` di folder akar projek ini (fail ini sudah disenaraikan dalam `.gitignore` supaya tidak terdedah ke Git).

## Langkah 6: Dapatkan Konfigurasi Web App (Untuk Log Masuk di Pelayar)
1. Di **Project settings > General**, tatal ke bahagian **Your apps** dan klik ikon Web (`</>`).
2. Daftarkan aplikasi dengan nama `ShareCycle Web`, kemudian salin nilai `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, dan `appId`.

## Langkah 7: Lengkapkan Fail `.env`
1. Salin `.env.example` kepada `.env`:
   ```bash
   copy .env.example .env
   ```
2. Isi pemboleh ubah berikut dalam `.env`:
   ```env
   PORT=3000
   STORAGE_MODE=firebase
   FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
   FIREBASE_STORAGE_BUCKET=nama-projek-anda.firebasestorage.app

   FIREBASE_WEB_API_KEY=AIza...
   FIREBASE_WEB_AUTH_DOMAIN=nama-projek-anda.firebaseapp.com
   FIREBASE_WEB_PROJECT_ID=nama-projek-anda
   FIREBASE_WEB_STORAGE_BUCKET=nama-projek-anda.firebasestorage.app
   FIREBASE_WEB_MESSAGING_SENDER_ID=1234567890
   FIREBASE_WEB_APP_ID=1:1234567890:web:abcdef
   ```

## Langkah 8: Jalankan ShareCycle
```bash
npm install
npm start
```
Buka pelayar pada `http://localhost:3000` dan semak `http://localhost:3000/api/health` untuk mengesahkan `"mode": "firebase"`.

## Peraturan Keselamatan Firestore (Rujukan)
Memandangkan semua operasi baca dan tulis melalui pelayan Express (`firebase-admin`), anda boleh mengekalkan peraturan Firestore ketat supaya klien tidak boleh menulis terus ke pangkalan data:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```
