# Rancangan Literica

## Tujuan

Literica adalah aplikasi pribadi untuk mencatat buku, novel, komik, dan bacaan lain yang dibaca di tempat lain. Aplikasi tidak menyediakan pembaca isi buku. Tampilan bernuansa perpustakaan yang hangat dan nyaman di HP maupun laptop.

## Pilihan teknis

- Frontend: Next.js dan TypeScript.
- Backend: Google Apps Script dalam satu file `.gs` di folder `google-script` pada root proyek.
- Penyimpanan: Google Sheets. Pilihan database terpisah dipertimbangkan, tetapi Sheets lebih sederhana untuk kebutuhan pribadi dan mudah diperiksa secara langsung.
- Pencarian informasi buku: Open Library, dengan opsi menambah buku secara manual ketika tidak ditemukan.
- Sertakan panduan langkah demi langkah untuk menyiapkan Google Sheet, Apps Script, dan menghubungkannya ke aplikasi.

## Akses

Tidak ada login. Pengunjung dapat melihat data; tambah, edit, hapus, dan perubahan data lain memerlukan PIN. PIN disimpan di `sessionStorage` supaya tidak perlu dimasukkan kembali selama sesi tab yang sama. Backend memeriksa PIN setiap kali menerima permintaan perubahan. PIN yang salah harus diminta kembali.

## Koleksi dan bacaan

- Halaman Koleksi menampilkan semua buku, dengan pencarian dan filter status.
- Status buku: ingin dibaca, sedang dibaca, dan selesai. Halaman Ingin Dibaca menampilkan buku yang belum mulai dibaca.
- Tiap sesi baca dapat menyimpan tanggal mulai, tanggal selesai, chapter terakhir, rating bintang, dan catatan pribadi.
- Baca ulang membuat sesi baru dengan progres chapter kosong; riwayat dan progres sesi sebelumnya tetap tersimpan. Halaman buku menampilkan rating terbaru dan riwayat sesi.
- Usulan: maksimal satu sesi baca aktif per buku; tanggal, chapter, rating, dan catatan boleh dikosongkan bila belum diketahui.

## Home

Buku yang sedang dibaca ditampilkan paling atas, termasuk chapter terakhir bila tersedia. Riwayat bacaan terbaru tampil di bawahnya.

## Categorize dan timeline

Pengguna membuat kategori bebas, misalnya seri The Wheel of Time, penulis, atau tema lain. Buku yang sama boleh masuk beberapa kategori. Setiap kategori mempunyai timeline dan urutan buku sendiri. Urutan dapat diatur secara manual; tersedia juga opsi mengurutkan berdasarkan tanggal terbit, lalu merapikan hasilnya secara manual. Usulan: buku tanpa tanggal terbit diletakkan setelah buku yang memiliki tanggal saat diurutkan otomatis.

## Di luar cakupan

Membaca isi buku di aplikasi, akun pengguna, dan fitur banyak pengguna tidak termasuk tahap awal.
