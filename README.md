# Literica

Aplikasi pribadi untuk mencatat buku, sesi membaca, dan kategori. Dibuat dengan Next.js, TypeScript, Google Apps Script, Google Sheets, dan Open Library.

## 1. Siapkan Google Sheet

1. Buka [Google Sheets](https://sheets.google.com), buat spreadsheet kosong, dan beri nama **Literica**.
2. Salin ID spreadsheet dari URL: `https://docs.google.com/spreadsheets/d/ID_SPREADSHEET/edit`. Simpan ID itu untuk langkah berikutnya.
3. Biarkan sheet bawaan; tab `books`, `sessions`, `categories`, dan `memberships` akan dibuat otomatis saat pertama kali menyimpan data. Setiap baris berisi satu rekaman JSON: jangan mengeditnya secara manual kecuali tahu formatnya, dan buat cadangan jika perlu.

## 2. Siapkan Google Apps Script

1. Di spreadsheet, buka **Extensions → Apps Script**.
2. Hapus isi `Code.gs` di editor, lalu salin seluruh isi [google-script/Code.gs](google-script/Code.gs) ke sana. Simpan proyeknya.
3. Buka **Project Settings → Script properties → Add script property**. Tambahkan:
   - `SPREADSHEET_ID`: ID spreadsheet dari langkah 1.
   - `WRITE_PIN`: PIN pilihanmu. Gunakan PIN yang panjang dan sulit ditebak; simpan secara pribadi.
4. Klik **Deploy → New deployment**, pilih jenis **Web app**.
5. Pilih **Execute as: Me** dan **Who has access: Anyone**, lalu klik **Deploy**. Ikuti layar otorisasi Google menggunakan akun pemilik spreadsheet.
6. Salin URL web app yang berakhir dengan `/exec`. Setiap kali `Code.gs` diperbarui, buka **Deploy → Manage deployments**, edit deployment, pilih versi baru, dan deploy kembali.

Data bacaan dapat dilihat siapa pun yang memiliki akses ke aplikasi atau URL Apps Script. PIN membatasi perubahan, bukan pembacaan. `sessionStorage` menyimpan PIN dalam tab browser sampai sesi tab berakhir; jangan gunakan perangkat bersama untuk data sensitif. PIN ini adalah perlindungan sederhana, bukan sistem akun atau perlindungan terhadap percobaan PIN berulang.

Untuk fitur beberapa timeline dalam satu kategori, perbarui `Code.gs` lalu deploy versi baru sesuai langkah 6. Timeline dan urutan lama tetap ditampilkan sebagai **Timeline utama**; tidak perlu membuat sheet baru. Buku tetap ada di koleksi jika timeline dihapus.

## 3. Jalankan aplikasi

Butuh Node.js 20.9 atau lebih baru. Di PowerShell dalam folder Literica:

```powershell
npm install
Copy-Item .env.example .env.local
```

Edit `.env.local` dan isi `GOOGLE_SCRIPT_URL` dengan URL `/exec` dari langkah 2. Jangan tambahkan tanda kutip yang tidak perlu. Jalankan:

```powershell
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Restart server jika mengubah `.env.local`. Untuk production, atur variabel lingkungan yang sama pada hosting Next.js yang mendukung server; URL ini tidak memerlukan prefix `NEXT_PUBLIC_`.

Saat pertama menyimpan perubahan, masukkan PIN dari Script properties. Setelah benar, PIN diingat selama sesi tab. Kamu bisa memilih Open Library untuk mencari buku atau mengisi data secara manual. Untuk mengaktifkan Google Books, ikuti langkah berikut.

## 4. Aktifkan pencarian Google Books

Google Books mempunyai katalog edisi yang berbeda dari Open Library. Untuk mengaktifkan pencariannya:

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan pilih atau buat project.
2. Buka **APIs & Services → Library**, cari **Books API**, lalu pilih **Enable**.
3. Buka **APIs & Services → Credentials → Create Credentials → API key**. Di pengaturan key, batasi API ke **Books API**. Jika server nanti memiliki alamat IP keluar tetap, tambahkan pembatasan IP yang sesuai; jangan gunakan pembatasan HTTP referrer untuk key yang dipakai server.
4. Tambahkan baris berikut di `.env.local` (jangan hapus `GOOGLE_SCRIPT_URL`):

   ```env
   GOOGLE_BOOKS_API_KEY=isi_api_key_di_sini
   ```

5. Simpan dan restart `npm run dev`. Di **Tambah buku**, pilih sumber **Google Books**, lalu cari judul, penerbit, atau ISBN. Edisi dari Google Books tampil sebagai hasil terpisah; Open Library tetap bisa dipilih sebagai sumber lain.

Jangan bagikan API key atau masukkan `.env.local` ke Git. Penggunaan tunduk pada kuota dan ketentuan Google. Tidak semua edisi Goodreads tersedia di Google Books.

## 5. Aktifkan pencarian ASIN

Pencarian ASIN menggunakan katalog Hardcover untuk menemukan edisi dan sampul yang terkait dengan kode tersebut. Ketersediaannya bergantung pada data Hardcover dan tidak selalu sama dengan Goodreads.

1. Buat akun atau masuk ke [Hardcover](https://hardcover.app/), lalu buka [pengaturan API](https://hardcover.app/account/api).
2. Buat API key baru. Jika diminta izin (*scope*), pilih **read:catalog**; Literica tidak memerlukan izin mengubah data akun Hardcover.
3. Tambahkan `HARDCOVER_API_TOKEN=token_kamu` ke `.env.local`, simpan, lalu restart `npm run dev`. Token boleh ditempel dengan atau tanpa awalan `Bearer `; jangan bagikan token atau masukkan `.env.local` ke Git.
4. Di **Tambah buku**, isi kolom **ASIN** dan tekan **Cari**. Saat ASIN terisi, Literica mencari ASIN tersebut di Hardcover dan mengabaikan filter lain untuk pencarian itu.

## Pemeriksaan

```powershell
npm run typecheck
npm test
npm run build
```
