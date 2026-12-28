# Saehyo Ramen Live

Game kedai ramen untuk TikTok LIVE @saehyoramen. Penonton memesan menu asli Saehyo Ramen lewat komentar, karakternya antre dengan nama mereka, dan mbak penjual melayani. Bisa dijalankan dari HP saja.

## Cara main penonton

| Penonton melakukan | Yang terjadi di layar |
| --- | --- |
| Komentar nama menu: `curry`, `miso`, `tori`, `gyoza`, `mercon`, `lemon tea`, `matcha`, dan lainnya | Karakternya datang dan antre dengan namanya |
| Tambah `dua` / `tiga` / `pedas` | Porsi bertambah, atau mulutnya keluar api saat makan |
| `jadi oyen`, `jadi raka`, `jadi sekar`, `jadi mutiara`, `jadi kakap`, `jadi bimo`, `jadi pak joko`, `jadi bu tini`, `jadi bu ratna` | Ganti karakter |
| `joget` saat antre | Karakternya joget |
| `batal` | Keluar dari antrean |
| Tap layar (like) | Api kompor membesar, masak sampai 3x lebih cepat |
| Follow | Lampion dengan namanya digantung |
| Gift | Ucapan terima kasih, konfeti, dan semua karakter joget |

Tiap shift 3 menit ada target porsi bersama. Di tengah shift muncul kejadian yang harus diatasi ramai-ramai lewat komentar: Oyen nyolong (`hus`), hujan (`payung`), gas habis (`gas`), mati lampu (`nyala`).

Gift dan follow sengaja tidak memberi keuntungan main. Jangan janjikan hadiah untuk gift atau follow.

## Live dari HP

Halaman game: https://game.saehyoramen.workers.dev

Sekali saja: daftar gratis di [eulerstream.com](https://www.eulerstream.com), buat API key, lalu tempel di halaman game. Kunci hanya disimpan di HP itu.

Setiap mau live:

1. Nyalakan mode Jangan Ganggu supaya notifikasi tidak ikut tersiar.
2. Buka halaman game di Chrome atau Safari, pastikan kuncinya sudah terisi.
3. Buka TikTok, tekan +, LIVE, pilih Mobile gaming, lalu mulai siaran layar.
4. Kembali ke halaman game dan tekan **Buka kedai**.

Tombol **Atur** di bawah layar untuk memulai kejadian atau memblokir penonton. Siaran layar di TikTok butuh usia 18 tahun ke atas dan biasanya minimal 1.000 pengikut.

## Mengubah menu

Nama, harga, dan kata pesanan ada di `public/menu.js`. Fotonya di `public/menu/`. Isinya salinan dari menu.saehyoramen.workers.dev, jadi kalau harga di situs berubah, ubah juga di sini.

## Pilihan lain: lewat laptop Windows

Pasang sekali saja:

1. Pasang [Node.js LTS](https://nodejs.org) (versi 22 atau lebih baru).
2. Pasang [aplikasi desktop TikFinity](https://tikfinity.zerody.one/app/). Versi browser tidak cukup, karena game membaca Event API milik aplikasi desktop.
3. Pasang TikTok LIVE Studio.
4. Unduh repo ini (Code, Download ZIP), lalu ekstrak.

### Setiap mau live dari laptop

1. Klik dua kali `mulai.bat`. Panel kontrol terbuka di browser. Biarkan jendela hitamnya tetap terbuka.
2. Di TikTok LIVE Studio pilih layar vertikal, tambah sumber **Link**, isi `http://localtest.me:3000`, ukuran 1080 x 1920. Kalau `localhost` ditolak, itulah gunanya alamat `localtest.me`: tetap menuju laptop sendiri.
3. Mulai live.
4. Buka TikFinity, masukkan username TikTok di Setup, tekan Connect. Panel akan bertuliskan "TikFinity tersambung".
5. Coba komentar `curry satu` dari HP lain.

Sebelum live pertama, latihan dulu lewat tombol **Penonton simulasi** di panel. Matikan lagi dan pilih **Mulai dari awal** sebelum live sungguhan.

Seperempat bawah layar sengaja hanya gambar jalan, karena bagian itu tertutup komentar TikTok.

## Pengaturan (`config.json`)

`lamaShiftDetik`, `jedaKejadianDetik`, `tampilkanFotoProfil`, dan `kataTerlarang` (nama yang memuat kata itu ditampilkan sebagai "Pelanggan"). Jalankan ulang `mulai.bat` setelah mengubah.

## Kalau bermasalah

- **TikFinity belum tersambung**: pakai aplikasi desktop, bukan browser. Cek alamat Event API di TikFinity sama dengan `tikfinity` di `config.json`.
- **Tersambung tapi komentar tidak masuk**: live harus sudah jalan dan akunnya tidak privat. Tekan Connect lagi di TikFinity.
- **Tidak ada suara**: klik sekali di layar game. Tombol `M` mematikan suara.
- **Port 3000 dipakai**: ganti `port` di `config.json`, lalu pakai angka yang sama di link.
- **Link localtest.me tidak terbuka**: alamat itu butuh internet. Coba `http://127.0.0.1:3000`.

## Untuk pengembang

- `public/engine.js` aturan game, `public/menu.js` menu, `public/live.html` halaman HP, `public/tiktok.js` pembaca Euler Stream, `public/layar.js` gambar, `tikfinity.js` penerjemah event, `server.js` server. Tanpa paket npm.
- `npm test` menjalankan tes.
- Menambah karakter: simpan JSON dari Studio ke `studio/characters/`, daftarkan di `alat/daftar-karakter.js`, lalu `node alat/panggang.mjs nama` (butuh Playwright). Karakter 3D dijadikan lembar gambar supaya laptop tetap ringan saat live.
- Huruf: Bowlby One, Anton, Zen Kaku Gothic New dan Signika, lisensi SIL Open Font License.
- https://game.saehyoramen.workers.dev dilayani Worker Cloudflare "game", yang meneruskan isi folder `public/` dari satu commit repo ini. Setelah mengubah game, ganti `VERSI` di Worker itu dengan commit terbaru.
