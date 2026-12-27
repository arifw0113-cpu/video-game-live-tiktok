// Menggambar keadaan warung. Semua aturan ada di engine.js; berkas ini hanya menampilkan.
import { W, H, C, JUDUL, kotak, bulat, tulis, potong, makanan, cabai, lidahApi, karakter, muatKarakter, lama, tinggiBadan, acakan, kain, hurufSpanduk } from './gambar.js';
import { MENU, KEJADIAN } from './engine.js';
import { buatSuara } from './suara.js';

const URUT = Object.keys(MENU);
const PANGGIL = { bakso: 'bakso', mieayam: 'mie ayam', nasgor: 'nasgor', sate: 'sate', esteh: 'es teh' };
const TEPI = [C.magenta, C.kuning, C.hijau, C.biru, C.magenta];
// Bagian bawah layar (y > 1420) sengaja kosong dari info penting: tertutup komentar TikTok.
const tempatAntre = (i) => (i < 5 ? { x: 900 - i * 194, y: 1120 } : { x: 124 + (i - 5) * 194, y: 1384 });
const BADAN = 0.9; // yang antre sedikit lebih kecil dari yang duduk, supaya nama baris belakang tidak tertutup
const tempatMakan = (k) => ({ x: 104 + k * 148, y: 850 });
const garisIsi = (g, w, l = 5) => { g.fillStyle = w; g.fill(); g.lineWidth = l; g.lineJoin = 'round'; g.strokeStyle = C.tinta; g.stroke(); };

export async function mulaiLayar(kanvas, { suara = true, sumber } = {}) {
  await Promise.allSettled([document.fonts.load(`80px ${JUDUL}`), document.fonts.load('700 30px Signika'), muatKarakter(sumber)]);
  const g = kanvas.getContext('2d');
  const bunyi = suara ? buatSuara() : () => {};
  const latar = document.createElement('canvas'); latar.width = W; latar.height = H; gambarLatar(latar.getContext('2d'));
  const tokoh = new Map(), foto = new Map();
  let p = null, w = 0, api = 0, papan = null, percik = [], teksTerbang = [], pesta = 0, petir = 0, kucingX = -170, denyut = 0;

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
    if (k.jenis === 'pesan') bunyi('pesan');
    else if (k.jenis === 'saji') {
      if (!k.tetangga) { bunyi('saji'); denyut = 1; terbang(`+${k.porsi}`, 1000, 735, C.kuning, 60); }
      sembur(8, 735, 660, ['#fff'], { vx: 60, vy: 120, jenis: 'uap' });
    } else if (k.jenis === 'like') { bunyi('like'); sembur(Math.min(5, 1 + k.jumlah / 4), 735, 760, [C.magenta, C.merah], { vx: 90, vy: 330, jenis: 'hati', hidup: 1.2 }); }
    else if (k.jenis === 'follow') { bunyi('follow'); umumkan({ judul: 'Selamat datang', nama: k.nama, ket: 'Lampionmu sudah digantung', atas: C.hijau, bawah: C.biru }); }
    else if (k.jenis === 'share') { bunyi('share'); terbang(`${k.nama} ngajak teman`, 540, 640, '#fff', 40); }
    else if (k.jenis === 'gift') {
      bunyi('gift'); pesta = Math.max(pesta, k.koin >= 100 ? 10 : 4);
      sembur(k.koin >= 100 ? 220 : 70, 540, 380, [C.magenta, C.kuning, C.hijau, C.biru, '#fff'], { vx: 620, vy: 700, hidup: 3 });
      umumkan({ judul: 'Makasih ya', nama: k.nama, ket: `${k.hadiah}${k.jumlah > 1 ? ` x${k.jumlah}` : ''}`, atas: C.magenta, bawah: C.merah });
    } else if (k.jenis === 'kejadian') { bunyi('kejadian'); if (k.kejadian === 'kucing') kucingX = -170; petir = k.kejadian === 'hujan' ? 0.5 : 0; }
    else if (k.jenis === 'bantu') { bunyi('bantu'); terbang(k.nama, 200 + Math.random() * 680, 640, C.kuning, 38); }
    else if (k.jenis === 'kejadianSelesai') {
      bunyi(k.berhasil ? 'berhasil' : 'gagal');
      const { beres } = KEJADIAN[k.kejadian];
      umumkan(k.berhasil ? { judul: 'Kompak!', nama: beres, ket: 'Api kompor membesar lagi', atas: C.hijau, bawah: C.biru } : { judul: 'Yah, telat!', nama: 'Api padam, 2 porsi tumpah', ket: 'Tap layar untuk menyalakan apinya', atas: C.merah, bawah: C.tinta });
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
    w += dt; aduk += dt * (0.5 + api / 60); denyut = Math.max(0, denyut - dt * 2.5); pesta = Math.max(0, pesta - dt); petir = Math.max(0, petir - dt);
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
      makanan(g, o.menu, bx, by + (o.menu === 'bakso' || o.menu === 'mieayam' ? -5 : 0), 0.55);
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
    kotak(g, cx - l / 2, y - 28, l, 39, 7); g.fillStyle = o.tetangga ? '#cfd6e6' : '#fff'; g.fill();
    if (f) { const fx = cx - l / 2 + 19, fy = y - 9; g.save(); bulat(g, fx, fy, 24); g.clip(); g.drawImage(f, fx - 24, fy - 24, 48, 48); g.restore(); bulat(g, fx, fy, 24); g.lineWidth = 4; g.strokeStyle = C.kuning; g.stroke(); }
    tulis(g, s, cx + d / 2, y + 2, { ukuran: 30 });
  }
  function meja() {
    // meja panjang bertaplak plastik kotak-kotak
    kotak(g, 28, 800, 592, 104, 8); g.fillStyle = C.merah; g.fill();
    g.save(); g.clip(); g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(28 + i * 26, 800 + j * 26, 26, 26); g.fillStyle = 'rgba(27,36,64,.22)'; g.fillRect(28, 832, 592, 80); g.restore();
    kotak(g, 28, 800, 592, 104, 8); g.lineWidth = 6; g.strokeStyle = C.tinta; g.stroke();
    for (const t of tokoh.values()) if (t.mode === 'makan' && !t.jalan) {
      makanan(g, t.o.menu, t.x, 792, 0.72);
      if (t.o.pedas) { // kepedasan
        const s = 0.7 + Math.max(0, Math.sin(w * 4 + t.o.no)) * 0.6;
        g.save(); g.translate(t.x + 6, 738); g.rotate(1.25); lidahApi(g, 0, 0, 13 * s, 74 * s, w); garisIsi(g, C.merah, 4); lidahApi(g, 0, -2, 7 * s, 42 * s, w); g.fillStyle = C.kuning; g.fill(); g.restore();
      }
      papanNama(t.o, t.x, 880, 142);
    }
  }

  let aduk = 0;
  function gerobak() {
    const panas = api / 100;
    karakter(g, 'koki', 'masak', aduk, 905, 818, { skala: 0.84, bayang: false });
    // meja kerja
    kotak(g, 640, 738, 408, 172, 10); garisIsi(g, C.terpal, 6);
    kotak(g, 630, 722, 428, 26, 8); garisIsi(g, '#dfe5ee', 6);
    // tungku
    kotak(g, 660, 758, 150, 134, 10); garisIsi(g, '#26304d', 5);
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
    g.save(); g.translate(931, 822); g.scale(s, s); tulis(g, `${p.porsi}/${p.target}`, 0, 0, { ukuran: 60, font: JUDUL, warna: C.magenta, maks: 184 }); g.restore();
    const men = `${Math.floor(p.sisa / 60)}:${String(p.sisa % 60).padStart(2, '0')}`;
    tulis(g, p.fase === 'jeda' ? 'istirahat' : `porsi, sisa ${men}`, 931, 856, { ukuran: 27, maks: 190, warna: p.sisa < 20 && p.fase === 'buka' ? C.merah : C.tinta });
    kotak(g, 842, 868, 178, 13, 6); g.fillStyle = '#d9d9cf'; g.fill(); kotak(g, 842, 868, Math.max(13, 178 * Math.min(1, p.porsi / p.target)), 13, 6); g.fillStyle = C.hijau; g.fill();
  }

  function spanduk() {
    const x = 46, y = 212, l = 988, t = 312;
    g.strokeStyle = '#d8c79c'; g.lineWidth = 6; for (const s of [[x + 8, 212, 8, 158], [x + l - 8, 212, W - 8, 158]]) { g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); }
    const j = p.kejadian;
    if (j) {
      const k = KEJADIAN[j.jenis], kedip = Math.sin(w * 8) > 0;
      kain(g, x, y, l, t, w, kedip ? [C.merah, C.kuning, C.merah] : [C.kuning, C.merah, C.kuning]);
      hurufSpanduk(g, k.judul, 540, 312, 80, C.merah, C.magenta, 860);
      tulis(g, 'Ketik di komentar', 330, 408, { ukuran: 42 });
      hurufSpanduk(g, k.kata.toUpperCase(), 710, 424, 96, C.biru, C.hijau, 420);
      kotak(g, 100, 452, 700, 38, 10); garisIsi(g, '#e4e0d0', 5); if (j.ada) { kotak(g, 100, 452, Math.max(20, 700 * Math.min(1, j.ada / j.butuh)), 38, 10); garisIsi(g, C.hijau, 5); }
      tulis(g, `${j.ada} dari ${j.butuh}`, 450, 483, { ukuran: 32 });
      tulis(g, `${j.sisa} detik`, 900, 484, { ukuran: 38, warna: j.sisa < 8 ? C.merah : C.tinta });
      return;
    }
    kain(g, x, y, l, t, w, TEPI);
    if (p.jeda) { hurufSpanduk(g, 'Istirahat dulu', 540, 370, 96, C.magenta, C.biru, 860); tulis(g, 'Sebentar lagi buka lagi', 540, 446, { ukuran: 42 }); return; }
    if (p.fase === 'jeda' && papan) {
      hurufSpanduk(g, papan.berhasil ? `Shift ${papan.shift} beres!` : 'Shift belum tembus', 540, 306, 74, papan.berhasil ? C.hijau : C.merah, C.biru, 860);
      tulis(g, `${papan.porsi} dari ${papan.target} porsi`, 540, 352, { ukuran: 36 });
      papan.juara.forEach((o, i) => { const px = [540, 250, 830][i]; tulis(g, `Juara ${i + 1}`, px, 398, { ukuran: 30, warna: [C.magenta, C.biru, C.hijau][i] }); tulis(g, potong(g, o.nama, 270, 40), px, 438, { ukuran: 40 }); });
      tulis(g, `${papan.kipas ? `Tukang kipas: ${potong(g, papan.kipas, 260, 32)}. ` : ''}Buka lagi ${p.sisa} detik`, 540, 488, { ukuran: 32, maks: 900 });
      return;
    }
    const u = umum[0];
    if (u) {
      const m = 1 + Math.max(0, 0.25 - umumT) * 1.2;
      g.save(); g.translate(540, 360); g.scale(m, m); g.translate(-540, -360);
      tulis(g, u.judul, 540, 288, { ukuran: 46 }); hurufSpanduk(g, u.nama, 540, 396, 92, u.atas, u.bawah, 850); tulis(g, u.ket, 540, 470, { ukuran: 42, maks: 860 }); g.restore();
      return;
    }
    hurufSpanduk(g, p.namaWarung, 540, 300, 78, C.magenta, C.merah, 760);
    URUT.forEach((m, i) => { const px = 154 + i * 193; makanan(g, m, px, 368 + Math.sin(w * 2 + i) * 2, 0.82); tulis(g, PANGGIL[m], px, 446, { ukuran: 40, warna: [C.merah, C.biru, C.hijau, C.magenta, C.biru][i], maks: 176 }); });
    tulis(g, ['Ketik nama menunya di komentar, langsung antre', 'Tap layar yang banyak biar apinya besar', 'Coba ketik: bakso dua pedas', 'Ketik jadi oyen, jadi raka, jadi sekar, jadi mutiara', 'Lagi antre? Ketik joget'][Math.floor(w / 6) % 5], 540, 492, { ukuran: 38, maks: 890 });
  }

  function lampion() {
    p.lampion.forEach((n, i) => {
      const x = 130 + i * 205, y = 96 + Math.sin(i * 1.9) * 14, a = Math.sin(w * 1.4 + i) * 0.05;
      g.save(); g.translate(x, 40); g.rotate(a); g.strokeStyle = '#d8c79c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -40); g.lineTo(0, y - 74); g.stroke();
      const c = g.createRadialGradient(0, y - 34, 6, 0, y - 34, 96); c.addColorStop(0, 'rgba(255,190,80,.6)'); c.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = c; g.fillRect(-100, y - 134, 200, 200);
      bulat(g, 0, y - 34, 50, 42); garisIsi(g, [C.merah, C.magenta, '#e8542a'][i % 3], 5); g.lineWidth = 2.5; for (const r of [18, 36]) { bulat(g, 0, y - 34, r, 42); g.stroke(); }
      g.restore();
      const s = potong(g, n, 170, 28), l = g.measureText(s).width + 18; kotak(g, x - l / 2, y + 48, l, 36, 7); g.fillStyle = C.kuning; g.fill(); tulis(g, s, x, y + 76, { ukuran: 28 });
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
    g.drawImage(latar, 0, 0);
    lampion();
    // lampu petromaks
    const gl = g.createRadialGradient(640, 590, 10, 640, 700, 620); gl.addColorStop(0, `rgba(255,226,150,${0.5 + Math.sin(w * 7) * 0.02})`); gl.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gl; g.fillRect(0, 520, W, 900);
    const urut = [...tokoh.values()].sort((a, b) => a.y - b.y);
    for (const t of urut) if (t.mode === 'makan' && !t.jalan) gambarTokoh(t);
    gerobak(); meja();
    if (kucingX > -180) { // Oyen, maling warung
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
    const j = p.kejadian?.jenis;
    if (j === 'hujan') {
      g.strokeStyle = 'rgba(190,220,255,.5)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 110; i++) { const rx = (i * 197.3 + w * 260) % (W + 200) - 100, ry = (i * 331.7 + w * 1900) % H; g.moveTo(rx, ry); g.lineTo(rx - 10, ry + 46); } g.stroke();
      if (Math.random() < 0.004) petir = 0.3; if (petir > 0) { g.fillStyle = `rgba(230,240,255,${petir})`; g.fillRect(0, 0, W, H); }
    }
    if (j === 'lampu') {
      const r = g.createRadialGradient(735, 800, 40, 735, 800, 560); r.addColorStop(0, 'rgba(6,10,26,.1)'); r.addColorStop(1, 'rgba(6,10,26,.68)'); g.fillStyle = r; g.fillRect(0, 540, W, H - 540); g.fillStyle = 'rgba(6,10,26,.68)'; g.fillRect(0, 0, W, 190);
    }
    if (pesta > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(0.32, pesta * 0.2); [C.magenta, C.kuning, C.hijau, C.biru].forEach((c, i) => { const a = Math.sin(w * 1.8 + i * 1.6) * 0.6; g.save(); g.translate(150 + i * 260, 520); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(-170, 1000); g.lineTo(170, 1000); g.fill(); g.restore(); }); g.restore(); }
    for (const t of teksTerbang) { g.globalAlpha = Math.min(1, t.t * 2); tulis(g, t.s, t.x, t.y, { ukuran: t.ukuran, font: t.ukuran > 50 ? JUDUL : undefined, warna: t.warna, garis: 10, maks: 700 }); g.globalAlpha = 1; }
  }

  let lalu = performance.now();
  (function putar(kini) {
    const dt = Math.min(0.1, Math.max(0, (kini - lalu) / 1000)); lalu = kini;
    if (p) { gerak(dt); gambar(); }
    requestAnimationFrame(putar);
  })(lalu);
  return { potret, kabar };
}

function gambarLatar(g) {
  const la = g.createLinearGradient(0, 0, 0, 560); la.addColorStop(0, '#101c3b'); la.addColorStop(1, '#2b4a86'); g.fillStyle = la; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 40; i++) { bulat(g, (i * 271) % W, (i * 97) % 250, 1.5 + (i % 3)); g.fill(); }
  // atap kampung
  g.fillStyle = '#0d1732'; for (let i = 0; i < 6; i++) { const x = i * 200 - 40, y = 150 + (i % 3) * 26; g.beginPath(); g.moveTo(x, y + 60); g.lineTo(x + 100, y); g.lineTo(x + 230, y + 60); g.lineTo(x + 230, 560); g.lineTo(x, 560); g.fill(); }
  // terpal tenda
  g.fillStyle = '#17447f'; g.fillRect(0, 500, W, 420);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1a4e92' : '#17447f'; g.fillRect(i * 120, 500, 120, 420); }
  g.fillStyle = 'rgba(8,14,34,.35)'; g.fillRect(0, 500, W, 50);
  // tiang bambu
  for (const x of [6, W - 28]) { g.fillStyle = '#c99b4a'; g.fillRect(x, 150, 22, 800); g.strokeStyle = C.tinta; g.lineWidth = 4; g.strokeRect(x, 150, 22, 800); for (let y = 200; y < 940; y += 110) { g.fillStyle = '#8f6726'; g.fillRect(x, y, 22, 7); } }
  // lantai paving
  g.fillStyle = '#6b6f86'; g.fillRect(0, 905, W, 620);
  g.strokeStyle = 'rgba(27,36,64,.28)'; g.lineWidth = 3; for (let r = 0; r < 14; r++) for (let k = -1; k < 13; k++) g.strokeRect(k * 92 + (r % 2) * 46, 905 + r * 45, 92, 45);
  const te = g.createLinearGradient(0, 905, 0, 960); te.addColorStop(0, 'rgba(8,14,34,.5)'); te.addColorStop(1, 'rgba(8,14,34,0)'); g.fillStyle = te; g.fillRect(0, 905, W, 55);
  // trotoar hitam-putih
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#e9e9e2' : '#20263a'; g.fillRect(i * 108, 1520, 108, 40); g.fillStyle = i % 2 ? '#b9bcc4' : '#141929'; g.fillRect(i * 108, 1560, 108, 24); }
  // aspal
  const as = g.createLinearGradient(0, 1584, 0, H); as.addColorStop(0, '#2b3350'); as.addColorStop(1, '#1a2138'); g.fillStyle = as; g.fillRect(0, 1584, W, H);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (const x of [40, 420, 800]) g.fillRect(x, 1750, 230, 16);
  for (const [x, y, r] of [[300, 1660, 150], [820, 1820, 190]]) { const s = g.createRadialGradient(x, y, 5, x, y, r); s.addColorStop(0, 'rgba(255,205,110,.5)'); s.addColorStop(1, 'rgba(255,205,110,0)'); g.save(); g.translate(0, y); g.scale(1, 0.25); g.translate(0, -y); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
}
