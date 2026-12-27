# Warung Live

Game warung untuk TikTok LIVE. Penonton ikut main lewat komentar dan like, streamer cukup ngobrol. Karakternya 3D dari Studio karakter (folder `studio/`).

## Cara main penonton

| Penonton melakukan | Yang terjadi di layar |
| --- | --- |
| Komentar `bakso`, `mie ayam`, `nasgor`, `sate`, `es teh` | Karakternya datang dan antre dengan namanya |
| Tambah `dua` / `tiga` / `pedas` | Porsi bertambah, atau mulutnya keluar api saat makan |
| `jadi oyen`, `jadi raka`, `jadi sekar`, `jadi mutiara`, `jadi kakap`, `jadi bimo`, `jadi pak joko`, `jadi bu tini`, `jadi bu ratna` | Ganti karakter |
| `joget` saat antre | Karakternya joget |
| `batal` | Keluar dari antrean |
| Tap layar (like) | Api kompor membesar, masak sampai 3x lebih cepat |
| Follow | Lampion dengan namanya digantung |
| Gift | Ucapan terima kasih, konfeti, dan semua karakter joget |

Tiap shift 3 menit ada target porsi bersama. Di tengah shift muncul kejadian yang harus diatasi ramai-ramai lewat komentar: Oyen nyolong (`hus`), hujan (`payung`), gas habis (`gas`), mati lampu (`nyala`).

Gift dan follow sengaja tidak memberi keuntungan main. Jangan janjikan hadiah untuk gift atau follow.

## Pasang di laptop Windows (sekali saja)

1. Pasang [Node.js LTS](https://nodejs.org) (versi 22 atau lebih baru).
2. Pasang [aplikasi desktop TikFinity](https://tikfinity.zerody.one/app/). Versi browser tidak cukup, karena game membaca Event API milik aplikasi desktop.
3. Pasang TikTok LIVE Studio.
4. Unduh repo ini (Code, Download ZIP), lalu ekstrak.

## Setiap mau live

1. Klik dua kali `mulai.bat`. Panel kontrol terbuka di browser. Biarkan jendela hitamnya tetap terbuka.
2. Di TikTok LIVE Studio pilih layar vertikal, tambah sumber **Link**, isi `http://localtest.me:3000`, ukuran 1080 x 1920. Kalau `localhost` ditolak, itulah gunanya alamat `localtest.me`: tetap menuju laptop sendiri.
3. Mulai live.
4. Buka TikFinity, masukkan username TikTok di Setup, tekan Connect. Panel akan bertuliskan "TikFinity tersambung".
5. Coba komentar `bakso satu` dari HP lain.

Sebelum live pertama, latihan dulu lewat tombol **Penonton simulasi** di panel. Matikan lagi dan pilih **Mulai dari awal** sebelum live sungguhan.

Seperempat bawah layar sengaja hanya gambar jalan, karena bagian itu tertutup komentar TikTok.

## Pengaturan (`config.json`)

`namaWarung`, `lamaShiftDetik`, `jedaKejadianDetik`, `tampilkanFotoProfil`, dan `kataTerlarang` (nama yang memuat kata itu ditampilkan sebagai "Pelanggan"). Jalankan ulang `mulai.bat` setelah mengubah.

## Kalau bermasalah

- **TikFinity belum tersambung**: pakai aplikasi desktop, bukan browser. Cek alamat Event API di TikFinity sama dengan `tikfinity` di `config.json`.
- **Tersambung tapi komentar tidak masuk**: live harus sudah jalan dan akunnya tidak privat. Tekan Connect lagi di TikFinity.
- **Tidak ada suara**: klik sekali di layar game. Tombol `M` mematikan suara.
- **Port 3000 dipakai**: ganti `port` di `config.json`, lalu pakai angka yang sama di link.
- **Link localtest.me tidak terbuka**: alamat itu butuh internet. Coba `http://127.0.0.1:3000`.

## Untuk pengembang

- `public/engine.js` aturan game, `public/layar.js` gambar, `tikfinity.js` penerjemah event, `server.js` server. Tanpa paket npm.
- `npm test` menjalankan tes.
- Menambah karakter: simpan JSON dari Studio ke `studio/characters/`, daftarkan di `alat/daftar-karakter.js`, lalu `node alat/panggang.mjs nama` (butuh Playwright). Karakter 3D dijadikan lembar gambar supaya laptop tetap ringan saat live.
- Huruf: Titan One dan Signika, lisensi SIL Open Font License.
