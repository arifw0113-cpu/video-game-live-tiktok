// Menggambar keadaan kedai. Semua aturan ada di engine.js; berkas ini hanya menampilkan.
import { W, H, C, JUDUL, ANGKA, JEPANG, kotak, bulat, tulis, potong, makanan, muatFoto, cabai, lidahApi, karakter, muatKarakter, lama, tinggiBadan, acakan, papanKertas, judul, tanzaku } from './gambar.js';
import { KEJADIAN } from './engine.js';
import { MENU, KATEGORI } from './menu.js';
import { buatSuara } from './suara.js';

const TEPI = [C.merah, C.kuning, C.biru, '#fff', C.hijau];
const LAMA_HALAMAN = 6;
const TIPS = ['Boleh sebut porsinya, contoh: miso dua', 'Tap layar yang banyak biar apinya besar', 'Coba ketik: curry dua pedas', 'Ketik jadi oyen, jadi raka, jadi sekar, jadi mutiara', 'Lagi antre? Ketik joget'];
// Bagian bawah layar (y > 1420) sengaja kosong dari info penting: tertutup komentar TikTok.
const tempatAntre = (i) => (i < 5 ? { x: 900 - i * 194, y: 1120 } : { x: 124 + (i - 5) * 194, y: 1384 });
const BADAN = 0.9; // yang antre sedikit lebih kecil dari yang duduk, supaya nama baris belakang tidak tertutup
const tempatMakan = (k) => ({ x: 104 + k * 148, y: 850 });
const garisIsi = (g, w, l = 5) => { g.fillStyle = w; g.fill(); g.lineWidth = l; g.lineJoin = 'round'; g.strokeStyle = C.tinta; g.stroke(); };

export async function mulaiLayar(kanvas, { suara = true, sumber, sumberFoto, skala = 1, fps = 60 } = {}) {
  await Promise.allSettled([document.fonts.load(`80px ${JUDUL}`), document.fonts.load('700 30px Signika'), document.fonts.load(`30px ${ANGKA}`, '30K'), document.fonts.load(`30px ${JEPANG}`, 'ラーメン'), muatKarakter(sumber), muatFoto(sumberFoto)]);
  kanvas.width = W * skala; kanvas.height = H * skala;
  const g = kanvas.getContext('2d'); g.scale(skala, skala);
  const bunyi = suara ? buatSuara() : () => {};
  const latar = document.createElement('canvas'); latar.width = W * skala; latar.height = H * skala; { const l = latar.getContext('2d'); l.scale(skala, skala); gambarLatar(l); }
  const tokoh = new Map(), foto = new Map();
  let p = null, w = 0, api = 0, papan = null, percik = [], teksTerbang = [], pesta = 0, petir = 0, kucingX = -170, denyut = 0;
  let sapa = null; // yang sedang diucapkan penjual
  const ucap = (s, lama = 2.4, penting = false) => { if (!sapa || penting || sapa.t < 0.4) sapa = { s, t: lama }; };

  function ambilFoto(url) {
    if (!url || !p.foto) return null;
    let f = foto.get(url);
    if (!f) {
      f = new Image(); f.referrerPolicy = 'no-referrer'; f.src = url; foto.set(url, f);
      if (foto.size > 200) foto.delete(foto.keys().next().value);
    }
    return f.complete && f.naturalWidth ? f : null;
  }
  const sembur = (n, x, y, warna, { vx = 260, vy = 420, jenis = 'kertas', hidup = 1.6 } = {}) => {
    for (let i = 0; i < n && percik.length < 420; i++) percik.push({ x, y, vx: (Math.random() - 0.5) * 2 * vx, vy: -Math.random() * vy - vy * 0.2, s: 6 + Math.random() * 9, p: Math.random() * 6, c: warna[i % warna.length], jenis, t: hidup * (0.6 + Math.random() * 0.6) });
  };
  const terbang = (s, x, y, warna, ukuran = 44) => { teksTerbang.push({ s, x, y, warna, ukuran, t: 1.5 }); if (teksTerbang.length > 14) teksTerbang.shift(); };
  // Pengumuman di spanduk berjajar satu-satu, supaya tiap nama sempat terbaca.
  const umum = []; let umumT = 0;
  const umumkan = (u) => { umum.push(u); if (umum.length > 6) umum.splice(1, 1); };

  function kabar(k) {
    if (k.jenis === 'pesan') { bunyi('pesan'); ucap(`Siap, ${k.nama}!`, 1.8); }
    else if (k.jenis === 'saji') {
      if (!k.tetangga) { bunyi('saji'); denyut = 1; terbang(`+${k.porsi}`, 1000, 735, C.kuning, 60); }
      ucap(k.tetangga ? 'Silakan, ayo ikut pesan' : `${MENU[k.menu].nama} buat ${k.nama}`, 2.2, true);
      sembur(8, 735, 660, ['#fff'], { vx: 60, vy: 120, jenis: 'uap' });
    } else if (k.jenis === 'like') { bunyi('like'); sembur(Math.min(5, 1 + k.jumlah / 4), 735, 760, [C.merah, '#ff7a6e'], { vx: 90, vy: 330, jenis: 'hati', hidup: 1.2 }); }
    else if (k.jenis === 'follow') { bunyi('follow'); ucap(`Makasih, ${k.nama}!`, 2.4, true); umumkan({ judul: 'Selamat datang', nama: k.nama, ket: 'Lampionmu sudah digantung', atas: C.hijau }); }
    else if (k.jenis === 'share') { bunyi('share'); terbang(`${k.nama} ngajak teman`, 540, 640, '#fff', 40); }
    else if (k.jenis === 'gift') {
      bunyi('gift'); pesta = Math.max(pesta, k.koin >= 100 ? 10 : 4);
      ucap(`Makasih banyak, ${k.nama}!`, 2.8, true);
      sembur(k.koin >= 100 ? 220 : 70, 540, 380, TEPI, { vx: 620, vy: 700, hidup: 3 });
      umumkan({ judul: 'Makasih ya', nama: k.nama, ket: `${k.hadiah}${k.jumlah > 1 ? ` x${k.jumlah}` : ''}`, atas: C.merah });
    } else if (k.jenis === 'kejadian') { bunyi('kejadian'); if (k.kejadian === 'kucing') kucingX = -170; petir = k.kejadian === 'hujan' ? 0.5 : 0; }
    else if (k.jenis === 'bantu') { bunyi('bantu'); terbang(k.nama, 200 + Math.random() * 680, 740, C.kuning, 38); }
    else if (k.jenis === 'kejadianSelesai') {
      bunyi(k.berhasil ? 'berhasil' : 'gagal');
      const { beres } = KEJADIAN[k.kejadian];
      umumkan(k.berhasil ? { judul: 'Kompak!', nama: beres, ket: 'Api kompor membesar lagi', atas: C.hijau } : { judul: 'Yah, telat!', nama: 'Api padam, 2 porsi tumpah', ket: 'Tap layar untuk menyalakan apinya', atas: C.merah });
      if (k.berhasil) sembur(60, 540, 420, [C.kuning, C.hijau, '#fff'], { vx: 500, vy: 500, hidup: 2 });
    } else if (k.jenis === 'tutup') { umum.length = 0; bunyi(k.berhasil ? 'berhasil' : 'gagal'); if (k.berhasil) { sembur(200, 540, 300, TEPI, { vx: 640, vy: 700, hidup: 3.4 }); pesta = 5; } }
  }

  function potret(baru) {
    p = baru; papan = baru.hasil;
    const ada = new Set();
    const taruh = (o, sasaran, mode) => {
      ada.add(o.no);
      let t = tokoh.get(o.no);
      if (!t) { t = { x: sasaran.y > 1250 ? W + 90 : -90, y: sasaran.y, langkah: 0 }; if (tokoh.size > 60) Object.assign(t, sasaran); tokoh.set(o.no, t); }
      Object.assign(t, { o, sasaran, mode });
    };
    baru.antrean.forEach((o, i) => taruh(o, tempatAntre(i), 'antre'));
    baru.makan.forEach((o) => taruh(o, tempatMakan(o.kursi), 'makan'));
    for (const [no, t] of tokoh) if (!ada.has(no) && t.mode !== 'pulang') { t.mode = 'pulang'; t.sasaran = { x: t.x > 640 ? W + 140 : -140, y: 1235 }; }
  }

  function gerak(dt) {
    w += dt; if (sapa && (sapa.t -= dt) <= 0) sapa = null; aduk += dt * (0.5 + api / 60); denyut = Math.max(0, denyut - dt * 2.5); pesta = Math.max(0, pesta - dt); petir = Math.max(0, petir - dt);
    api += (p.api - api) * Math.min(1, dt * 4);
    for (const [no, t] of tokoh) {
      const dx = t.sasaran.x - t.x, dy = t.sasaran.y - t.y, j = Math.hypot(dx, dy);
      const v = Math.min(j, Math.max(330, j * 2.6) * dt);
      if (j > 2) { t.x += (dx / j) * v; t.y += (dy / j) * v; t.langkah += v; t.arah = Math.abs(dx) > 4 ? Math.sign(dx) : t.arah; t.jalan = true; }
      else { t.jalan = false; t.langkah = 0; if (t.mode === 'pulang') tokoh.delete(no); }
    }
    for (const q of percik) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.p += dt * 5; q.vy += (q.jenis === 'kertas' ? 620 : q.jenis === 'hati' ? 120 : -40) * dt; if (q.jenis === 'kertas') { q.vx *= 0.985; q.vy = Math.min(q.vy, 260); } }
    percik = percik.filter((q) => q.t > 0);
    for (const t of teksTerbang) { t.t -= dt; t.y -= 60 * dt; }
    teksTerbang = teksTerbang.filter((t) => t.t > 0);
    if (umum.length) { umumT += dt; if (umumT > (umum.length > 2 ? 1.8 : 3)) { umum.shift(); umumT = 0; } }
    kucingX += ((p.kejadian?.jenis === 'kucing' ? 575 : -190) - kucingX) * Math.min(1, dt * 2.2);
  }

  function gambarTokoh(t) {
    const { o } = t, h = (acakan(o.id) % 100) / 100, n = o.karakter;
    if (t.mode === 'makan' && !t.jalan) {
      const ge = o.pedas ? 'pedas' : 'makan';
      karakter(g, n, ge, w / lama(n, ge) + h, t.x, t.y + (tinggiBadan(n) - 210) * 0.7 + 34, { bayang: false });
      return;
    }
    if (t.jalan) karakter(g, n, 'jalan', t.langkah / 175, t.x, t.y, { skala: BADAN, balik: t.arah < 0 });
    else { const ge = o.joget || pesta > 0 ? 'joget' : 'antre'; karakter(g, n, ge, w / lama(n, ge) + (ge === 'joget' ? 0 : h), t.x, t.y, { skala: BADAN }); }
    if (t.mode === 'antre') {
      // pesanan melayang di samping badan
      const bx = t.x + 64, by = t.y - 62;
      bulat(g, bx, by, 36); garisIsi(g, '#fff', 4);
      makanan(g, o.menu, bx, by, 60);
      if (o.pedas) cabai(g, bx + 28, by - 26, 0.85);
      if (o.porsi > 1) { bulat(g, bx + 27, by + 25, 18); garisIsi(g, C.kuning, 4); tulis(g, String(o.porsi), bx + 27, by + 35, { ukuran: 28 }); }
      if (o.masak > 0) { g.beginPath(); g.arc(bx, by, 41, -1.57, -1.57 + Math.min(1, o.masak) * 6.283); g.lineWidth = 9; g.strokeStyle = C.hijau; g.stroke(); }
    }
  }
  function papanNama(o, x, y, maks = 172) {
    const f = ambilFoto(o.foto), d = f ? 40 : 0;
    const s = potong(g, o.nama, maks - 18 - d, 30);
    const l = g.measureText(s).width + 18 + d;
    const cx = Math.max(l / 2 + 4, Math.min(W - l / 2 - 4, x));
    kotak(g, cx - l / 2, y - 28, l, 39, 7); g.fillStyle = o.tetangga ? '#dcd6c6' : '#fff'; g.fill();
    if (f) { const fx = cx - l / 2 + 19, fy = y - 9; g.save(); bulat(g, fx, fy, 24); g.clip(); g.drawImage(f, fx - 24, fy - 24, 48, 48); g.restore(); bulat(g, fx, fy, 24); g.lineWidth = 4; g.strokeStyle = C.kuning; g.stroke(); }
    tulis(g, s, cx + d / 2, y + 2, { ukuran: 30 });
  }
  function meja() {
    // meja panjang bertaplak plastik kotak-kotak
    kotak(g, 28, 800, 592, 104, 8); g.fillStyle = C.merah; g.fill();
    g.save(); g.clip(); g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(28 + i * 26, 800 + j * 26, 26, 26); g.fillStyle = 'rgba(23,19,15,.2)'; g.fillRect(28, 832, 592, 80); g.restore();
    kotak(g, 28, 800, 592, 104, 8); g.lineWidth = 6; g.strokeStyle = C.tinta; g.stroke();
    for (const t of tokoh.values()) if (t.mode === 'makan' && !t.jalan) {
      { const d = MENU[t.o.menu].minum; makanan(g, t.o.menu, t.x, d ? 796 : 812, d ? 92 : 94); }
      if (t.o.pedas) { // kepedasan
        const s = 0.7 + Math.max(0, Math.sin(w * 4 + t.o.no)) * 0.6;
        g.save(); g.translate(t.x + 6, 738); g.rotate(1.25); lidahApi(g, 0, 0, 13 * s, 74 * s, w); garisIsi(g, C.merah, 4); lidahApi(g, 0, -2, 7 * s, 42 * s, w); g.fillStyle = C.kuning; g.fill(); g.restore();
      }
      papanNama(t.o, t.x, 880, 142);
    }
  }

  let aduk = 0;
  function balon(s) {
    const t = potong(g, s, 520, 30), l = g.measureText(t).width + 36, x = 812 - l, y = 562;
    g.save(); g.globalAlpha = Math.min(1, sapa.t * 5);
    kotak(g, x, y, l, 54, 14); garisIsi(g, '#fff', 5);
    g.beginPath(); g.moveTo(796, y + 20); g.lineTo(830, y + 46); g.lineTo(784, y + 44); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(804, y + 20); g.lineTo(830, y + 46); g.lineTo(792, y + 52); g.stroke();
    tulis(g, t, x + l / 2, y + 37, { ukuran: 30 }); g.restore();
  }
  function gerobak() {
    const panas = api / 100;
    karakter(g, 'host', sapa ? 'sambut' : 'masak', sapa ? w / lama('host', 'sambut') : aduk, 905, 822, { skala: 0.84, bayang: false });
    // meja kerja
    kotak(g, 640, 738, 408, 172, 10); garisIsi(g, C.biru, 6);
    kotak(g, 630, 722, 428, 26, 8); garisIsi(g, '#dfe5ee', 6);
    // tungku
    kotak(g, 660, 758, 150, 134, 10); garisIsi(g, '#2b2420', 5);
    const nyala = p.kejadian?.jenis === 'gas' ? 0 : 0.22 + panas * 0.95;
    if (nyala) for (const [i, x] of [692, 735, 778].entries()) {
      const t = (74 + (i === 1 ? 26 : 0)) * nyala;
      lidahApi(g, x, 886, 21, t * 1.12, w + i); g.fillStyle = panas > 0.75 ? '#4aa8ff' : C.merah; g.fill();
      lidahApi(g, x, 886, 13, t * 0.75, w + i * 2); g.fillStyle = panas > 0.75 ? '#fff' : C.kuning; g.fill();
    } else tulis(g, 'gas habis', 735, 834, { ukuran: 30, warna: '#fff' });
    // panci
    kotak(g, 672, 648, 126, 78, 12); garisIsi(g, '#aab4c6', 6); kotak(g, 662, 640, 146, 18, 8); garisIsi(g, '#dfe5ee', 5);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(686, 668, 10, 44);
    if (Math.random() < 0.08 + panas * 0.35) sembur(1, 735 + (Math.random() - 0.5) * 80, 632, ['#fff'], { vx: 24, vy: 90, jenis: 'uap', hidup: 1.4 });
    // papan target di badan gerobak
    kotak(g, 826, 758, 210, 134, 8); garisIsi(g, C.kain, 5);
    const s = 1 + denyut * 0.12;
    g.save(); g.translate(931, 822); g.scale(s, s); tulis(g, `${p.porsi}/${p.target}`, 0, 0, { ukuran: 60, font: ANGKA, warna: C.merah, maks: 184 }); g.restore();
    const men = `${Math.floor(p.sisa / 60)}:${String(p.sisa % 60).padStart(2, '0')}`;
    tulis(g, p.fase === 'jeda' ? 'istirahat' : `porsi, sisa ${men}`, 931, 856, { ukuran: 27, maks: 190, warna: p.sisa < 20 && p.fase === 'buka' ? C.merah : C.tinta });
    kotak(g, 842, 868, 178, 13, 6); g.fillStyle = '#d9d9cf'; g.fill(); kotak(g, 842, 868, Math.max(13, 178 * Math.min(1, p.porsi / p.target)), 13, 6); g.fillStyle = C.hijau; g.fill();
  }

  function spanduk() {
    const x = 40, y = 208, l = 1000, t = 322;
    const j = p.kejadian;
    if (j) {
      const k = KEJADIAN[j.jenis], kedip = Math.sin(w * 8) > 0;
      papanKertas(g, x, y, l, t, kedip ? C.merah : C.kuning);
      judul(g, k.judul, 540, 312, 72, C.merah, 860);
      tulis(g, 'Ketik di komentar', 330, 404, { ukuran: 42 });
      judul(g, k.kata.toUpperCase(), 720, 420, 84, C.biru, 420);
      kotak(g, 90, 454, 700, 38, 6); garisIsi(g, C.krem, 5); if (j.ada) { kotak(g, 90, 454, Math.max(20, 700 * Math.min(1, j.ada / j.butuh)), 38, 6); garisIsi(g, C.hijau, 5); }
      tulis(g, `${j.ada} dari ${j.butuh}`, 440, 485, { ukuran: 32, warna: j.ada / j.butuh > 0.5 ? '#fff' : C.tinta });
      tulis(g, `${j.sisa} detik`, 900, 486, { ukuran: 38, warna: j.sisa < 8 ? C.merah : C.tinta });
      return;
    }
    papanKertas(g, x, y, l, t, C.merah);
    if (p.jeda) { judul(g, 'Istirahat dulu', 540, 380, 88, C.merah, 860); tulis(g, 'Sebentar lagi buka lagi', 540, 446, { ukuran: 42 }); return; }
    if (p.fase === 'jeda' && papan) {
      judul(g, papan.berhasil ? `Shift ${papan.shift} beres!` : 'Shift belum tembus', 540, 304, 66, papan.berhasil ? C.hijau : C.merah, 860);
      tulis(g, `${papan.porsi} dari ${papan.target} porsi`, 540, 350, { ukuran: 36 });
      papan.juara.forEach((o, i) => { const px = [540, 240, 840][i]; tulis(g, `Juara ${i + 1}`, px, 398, { ukuran: 30, warna: [C.merah, C.biru, C.hijau][i] }); tulis(g, potong(g, o.nama, 270, 40), px, 438, { ukuran: 40 }); });
      tulis(g, `${papan.kipas ? `Tukang kipas: ${potong(g, papan.kipas, 260, 32)}. ` : ''}Buka lagi ${p.sisa} detik`, 540, 494, { ukuran: 32, maks: 900 });
      return;
    }
    const u = umum[0];
    if (u) {
      const m = 1 + Math.max(0, 0.25 - umumT) * 1.2;
      g.save(); g.translate(540, 360); g.scale(m, m); g.translate(-540, -360);
      tulis(g, u.judul, 540, 290, { ukuran: 46 }); judul(g, u.nama, 540, 396, 82, u.atas, 850); tulis(g, u.ket, 540, 470, { ukuran: 42, maks: 860 }); g.restore();
      return;
    }
    // satu kategori menu per halaman, bergantian
    const k = KATEGORI[Math.floor(w / LAMA_HALAMAN) % KATEGORI.length], n = k.item.length, lebar = 936 / n;
    makanan(g, 'logo', 112, 262, 84);
    tulis(g, k.nama, 172, 284, { ukuran: 56, font: JUDUL, warna: C.merah, rata: 'left' });
    tulis(g, 'ketik namanya di komentar', 1008, 276, { ukuran: 34, rata: 'right', warna: C.biru });
    k.item.forEach((m, i) => {
      const px = 72 + lebar * (i + 0.5);
      makanan(g, m.id, px, 366 + Math.sin(w * 2 + i) * 2, Math.min(lebar - 14, k.minum ? 122 : 146));
      tulis(g, m.ketik, px, 464, { ukuran: 34, maks: lebar - 12 });
      kotak(g, px + 32, 296, 58, 40, 4); g.fillStyle = C.merah; g.fill(); tulis(g, `${m.harga}K`, px + 61, 327, { ukuran: 29, font: ANGKA, warna: C.kain });
    });
    tulis(g, TIPS[Math.floor(w / LAMA_HALAMAN) % TIPS.length], 540, 504, { ukuran: 33, maks: 920, warna: C.biru });
  }

  function lampion() {
    p.lampion.forEach((n, i) => {
      const x = 130 + i * 205, y = 96 + Math.sin(i * 1.9) * 14, a = Math.sin(w * 1.4 + i) * 0.05;
      g.save(); g.translate(x, 20); g.rotate(a); g.strokeStyle = C.tinta; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, y - 54); g.stroke();
      const c = g.createRadialGradient(0, y - 14, 6, 0, y - 14, 96); c.addColorStop(0, 'rgba(255,225,160,.8)'); c.addColorStop(1, 'rgba(255,225,160,0)'); g.fillStyle = c; g.fillRect(-100, y - 114, 200, 200);
      bulat(g, 0, y - 14, 50, 42); garisIsi(g, '#fff3d2', 5); g.lineWidth = 2; g.strokeStyle = 'rgba(23,19,15,.35)'; for (const r of [18, 36]) { bulat(g, 0, y - 14, r, 42); g.stroke(); }
      g.restore();
      const s = potong(g, n, 170, 28), l = g.measureText(s).width + 18; kotak(g, x - l / 2, y + 48, l, 36, 7); g.fillStyle = C.kain; g.fill(); tulis(g, s, x, y + 76, { ukuran: 28 });
    });
  }

  function gambarPercik(q) {
    g.save(); g.globalAlpha = Math.min(1, q.t * 2) * (q.jenis === 'uap' ? 0.5 : 1); g.translate(q.x, q.y); g.fillStyle = q.c;
    if (q.jenis === 'uap') { bulat(g, 0, 0, q.s * Math.max(0.5, 2.6 - q.t)); g.fill(); }
    else if (q.jenis === 'hati') { const s = q.s / 9; g.scale(s, s); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-24, -4, -12, -20, 0, -7); g.bezierCurveTo(12, -20, 24, -4, 0, 14); g.fill(); }
    else { g.rotate(q.p); g.scale(1, Math.cos(q.p * 1.7)); g.fillRect(-q.s, -q.s / 2, q.s * 2, q.s); }
    g.restore();
  }

  function gambar() {
    g.drawImage(latar, 0, 0, W, H);
    lampion();
    // cahaya kedai
    const gl = g.createRadialGradient(640, 590, 10, 640, 700, 620); gl.addColorStop(0, `rgba(255,226,150,${0.5 + Math.sin(w * 7) * 0.02})`); gl.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gl; g.fillRect(0, 520, W, 900);
    const urut = [...tokoh.values()].sort((a, b) => a.y - b.y);
    for (const t of urut) if (t.mode === 'makan' && !t.jalan) gambarTokoh(t);
    gerobak(); meja();
    if (kucingX > -180) { // Oyen, maling dapur
      const di = p.kejadian?.jenis === 'kucing', sampai = di && kucingX > 560;
      const ge = sampai ? 'nyolong' : 'lari';
      karakter(g, 'maling', ge, w / lama('maling', ge), kucingX, 1000, { balik: !di });
    }
    for (const q of percik) if (q.jenis === 'kertas') gambarPercik(q);
    spanduk();
    for (const t of urut) if (!(t.mode === 'makan' && !t.jalan)) gambarTokoh(t);
    for (const t of urut) if (t.mode === 'antre' || (t.mode === 'makan' && t.jalan)) papanNama(t.o, t.x, t.y + 34); // nama selalu di atas semua badan
    const lebih = p.antre - 10;
    if (lebih > 0) { kotak(g, 60, 1438, 960, 62, 10); garisIsi(g, C.kuning, 5); tulis(g, `+${lebih} lagi antre, terakhir ${potong(g, p.belakang.at(-1), 260, 36)}`, 540, 1482, { ukuran: 36, maks: 920 }); }
    for (const q of percik) if (q.jenis !== 'kertas') gambarPercik(q);
    if (sapa) balon(sapa.s);
    const j = p.kejadian?.jenis;
    if (j === 'hujan') {
      g.strokeStyle = 'rgba(190,220,255,.5)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 110; i++) { const rx = (i * 197.3 + w * 260) % (W + 200) - 100, ry = (i * 331.7 + w * 1900) % H; g.moveTo(rx, ry); g.lineTo(rx - 10, ry + 46); } g.stroke();
      if (Math.random() < 0.004) petir = 0.3; if (petir > 0) { g.fillStyle = `rgba(230,240,255,${petir})`; g.fillRect(0, 0, W, H); }
    }
    if (j === 'lampu') {
      const r = g.createRadialGradient(735, 800, 40, 735, 800, 560); r.addColorStop(0, 'rgba(6,10,26,.1)'); r.addColorStop(1, 'rgba(6,10,26,.68)'); g.fillStyle = r; g.fillRect(0, 540, W, H - 540); g.fillStyle = 'rgba(6,10,26,.68)'; g.fillRect(0, 0, W, 190);
    }
    if (pesta > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(0.32, pesta * 0.2); [C.merah, C.kuning, '#fff', C.biru].forEach((c, i) => { const a = Math.sin(w * 1.8 + i * 1.6) * 0.6; g.save(); g.translate(150 + i * 260, 520); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(-170, 1000); g.lineTo(170, 1000); g.fill(); g.restore(); }); g.restore(); }
    for (const t of teksTerbang) { g.globalAlpha = Math.min(1, t.t * 2); tulis(g, t.s, t.x, t.y, { ukuran: t.ukuran, font: t.ukuran > 50 ? JUDUL : undefined, warna: t.warna, garis: 10, maks: 700 }); g.globalAlpha = 1; }
  }

  let lalu = performance.now();
  (function putar(kini) {
    if (kini - lalu < 1000 / fps - 4) { requestAnimationFrame(putar); return; } // HP: gambar lebih jarang supaya tidak panas
    const dt = Math.min(0.1, Math.max(0, (kini - lalu) / 1000)); lalu = kini;
    if (p) { gerak(dt); gambar(); }
    requestAnimationFrame(putar);
  })(lalu);
  return { potret, kabar };
}

function gambarLatar(g) {
  g.fillStyle = C.krem; g.fillRect(0, 0, W, H);
  // dinding papan
  g.strokeStyle = 'rgba(122,74,43,.13)'; g.lineWidth = 3; for (let x = 0; x <= W; x += 90) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 905); g.stroke(); }
  g.fillStyle = C.kayu; g.fillRect(0, 846, W, 60); g.fillStyle = 'rgba(23,19,15,.25)'; g.fillRect(0, 846, W, 7);
  // lembaran menu gantung di dinding
  [['curry', 72, -0.03], ['miso', 162, 0.02], ['tori', 252, -0.015], ['genin', 342, 0.03], ['gyoza', 432, -0.02], ['matcha', 522, 0.02]].forEach(([m, x, a], i) => tanzaku(g, MENU[m], x, 544, a, i % 2 ? C.biru : C.merah, C.kain));
  // noren: tirai merah khas kedai ramen
  g.fillStyle = 'rgba(23,19,15,.22)'; g.fillRect(0, 20, W, 186);
  for (let i = 0; i < 4; i++) {
    const x = i * 270, b = 182 + (i % 2) * 8;
    g.beginPath(); g.moveTo(x + (i ? 3 : 0), 14); g.lineTo(x + 267, 14); g.lineTo(x + 268, b); g.quadraticCurveTo(x + 135, b + 16, x + (i ? 4 : 0), b - 6); g.closePath(); g.fillStyle = C.merah; g.fill();
    g.strokeStyle = C.merah2; g.lineWidth = 5; for (const s of [62, 200]) { g.beginPath(); g.moveTo(x + s, 14); g.lineTo(x + s + 4, b + 2); g.stroke(); }
    tulis(g, 'ラーメン'[i], x + 135, 156, { ukuran: 138, font: JEPANG, warna: C.kain });
  }
  g.fillStyle = C.kayu; g.fillRect(0, 6, W, 16); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 8, W, 4);
  // lantai ubin
  g.fillStyle = '#cfc6b0'; g.fillRect(0, 905, W, 640);
  g.fillStyle = '#c1b69c'; for (let r = 0; r < 8; r++) for (let k = 0; k < 14; k++) if ((r + k) % 2) g.fillRect(k * 80, 905 + r * 80, 80, 80);
  const te = g.createLinearGradient(0, 905, 0, 965); te.addColorStop(0, 'rgba(23,19,15,.42)'); te.addColorStop(1, 'rgba(23,19,15,0)'); g.fillStyle = te; g.fillRect(0, 905, W, 60);
  // ambang pintu, lalu jalan di depan kedai
  g.fillStyle = C.merah; g.fillRect(0, 1520, W, 40); g.fillStyle = C.merah2; g.fillRect(0, 1560, W, 24);
  const as = g.createLinearGradient(0, 1584, 0, H); as.addColorStop(0, '#3a332d'); as.addColorStop(1, '#1d1814'); g.fillStyle = as; g.fillRect(0, 1584, W, H);
  makanan(g, 'logo', 540, 1745, 250);
}
