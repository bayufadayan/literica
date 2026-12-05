# Literica — moodboard liquid glass

Literica tetap memakai identitas biru gelap dan aksen kuning yang sudah dipilih, dengan foto ruang baca sebagai latar. Permukaan kaca menjadi lapisan yang terlihat punya ketebalan, bukan kotak putih dengan sedikit transparansi.

## Acuan visual dan material

- [Apple — Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/): material membelokkan cahaya dan bergerak merespons interaksi; jaga teks tetap terbaca.
- [Kube — Liquid Glass in the Browser](https://kube.io/blog/liquid-glass-css-svg/): distorsi latar, pantulan, dan tepi melengkung; dukungan filter SVG berbeda antar-browser.
- [Figma — studi efek kaca](https://designzig.com/how-to-make-liquid-glass-in-figma-new-update-without-plugin/): bias cahaya, kedalaman tepi, highlight, dan lapisan frost sebagai kontrol material.
- [Literica — ruang baca](../public/reading-room.webp): foto yang dibuat untuk proyek ini, dengan pantulan air pada buku dan kaca sebagai sumber warna dan cahaya.

## Terjemahan ke Literica

- Navbar dan panel bacaan: permukaan bening berwarna biru, tepi terang, bayangan di dalam, dan pantulan yang mengikuti kontur.
- Tombol: kapsul kaca dengan keadaan aktif dan fokus yang jelas. Gerakan merespons hover atau tekan, dan mengikuti preferensi reduced motion.
- Hirarki: teks putih di atas kaca biru gelap untuk area foto; halaman koleksi dan formulir mempertahankan permukaan yang mudah dibaca.
- Refraksi SVG pada browser yang mendukung; fallback blur dan highlight tetap tersedia pada browser lain.
