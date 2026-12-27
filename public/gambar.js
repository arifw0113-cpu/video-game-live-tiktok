// Potongan gambar: papan, foto menu, orang. Warna dan huruf mengikuti menu.saehyoramen.workers.dev.
import { PETA } from './karakter/peta.js';
import { MENU, FOTO } from './menu.js';
export const W = 1080, H = 1920;
export const C = {
  tinta: '#17130f', kain: '#fbf8ef', krem: '#efebdd', merah: '#d8271d', merah2: '#b51c13',
  biru: '#1c36c4', hijau: '#17713c', kuning: '#ffc533', kayu: '#7a4a2b',
};
export const JUDUL = '"Bowlby One", "Arial Black", sans-serif';
export const ANGKA = 'Anton, Impact, sans-serif';
export const JEPANG = '"Zen Kaku Gothic New", sans-serif';
export const ISI = 'Signika, "Segoe UI", sans-serif';

export const kotak = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const bulat = (g, x, y, rx, ry = rx, p = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, p, 0, 7); };
const isi = (g, w, garis = 5) => { g.fillStyle = w; g.fill(); if (garis) { g.lineWidth = garis; g.strokeStyle = C.tinta; g.lineJoin = 'round'; g.stroke(); } };

export function tulis(g, s, x, y, { ukuran = 32, font = ISI, warna = C.tinta, rata = 'center', garis = 0, warnaGaris = C.tinta, maks } = {}) {
  g.font = `${font === ISI ? 700 : 400} ${ukuran}px ${font}`;
  if (maks) { const l = g.measureText(s).width; if (l > maks) g.font = g.font.replace(/[\d.]+px/, `${(ukuran * maks) / l}px`); }
  g.textAlign = rata; g.textBaseline = 'alphabetic';
  if (garis) { g.lineWidth = garis; g.lineJoin = 'round'; g.strokeStyle = warnaGaris; g.strokeText(s, x, y); }
  g.fillStyle = warna; g.fillText(s, x, y);
}
export function potong(g, s, maks, ukuran) {
  g.font = `700 ${ukuran}px ${ISI}`;
  if (g.measureText(s).width <= maks) return s;
  const h = [...s];
  while (h.length > 1 && g.measureText(h.join('') + '…').width > maks) h.pop();
  return h.join('').trimEnd() + '…';
}

// ---------- foto menu ----------
const foto = new Map();
export function muatFoto(sumber = (n) => `menu/${n}.webp`) {
  return Promise.allSettled(FOTO.map((n) => new Promise((ya, tidak) => { const f = new Image(); f.onload = () => { foto.set(n, f); ya(); }; f.onerror = tidak; f.src = sumber(n); })));
}
// Foto dipaskan ke kotak sisi x sisi, berpusat di (x, y)
export function makanan(g, id, x, y, sisi) {
  const f = foto.get(MENU[id]?.foto || id); if (!f) return;
  const s = sisi / Math.max(f.width, f.height);
  g.drawImage(f, x - (f.width * s) / 2, y - (f.height * s) / 2, f.width * s, f.height * s);
}

export function cabai(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(0.5);
  g.beginPath(); g.moveTo(-8, -16); g.quadraticCurveTo(14, -14, 6, 24); g.quadraticCurveTo(-8, 6, -8, -16); isi(g, C.merah, 4);
  g.strokeStyle = C.hijau; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -16); g.lineTo(-6, -26); g.stroke(); g.restore();
}

export function lidahApi(g, x, y, l, t, w) {
  const goyang = Math.sin(w * 11 + x) * l * 0.25;
  g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x - l * 1.1, y - t * 0.5, x + goyang, y - t); g.quadraticCurveTo(x + l * 1.1, y - t * 0.45, x + l, y); g.closePath();
}

// ---------- karakter dari Studio karakter (lihat alat/panggang.mjs) ----------
const lembar = new Map();
export function muatKarakter(sumber = (n) => `karakter/${n}.webp`) {
  return Promise.allSettled(Object.keys(PETA).map((n) => new Promise((ya, tidak) => { const f = new Image(); f.onload = () => { lembar.set(n, f); ya(); }; f.onerror = tidak; f.src = sumber(n); })));
}
// (x, y) = titik di antara kedua kaki. k = 0..1 posisi dalam satu putaran gerak; potong = jumlah piksel atas yang digambar
export function karakter(g, nama, gerak, k, x, y, { skala = 1, balik = false, bayang = true } = {}) {
  const f = lembar.get(nama), p = PETA[nama], a = p?.gerak[gerak];
  if (!f || !a) return;
  if (bayang) { bulat(g, x, y - 2, 46 * skala, 12 * skala); g.fillStyle = 'rgba(10,18,40,.4)'; g.fill(); }
  const i = a.mulai + Math.floor((((k % 1) + 1) % 1) * a.n), { lebar: l, tinggi: t } = p;
  g.save(); g.translate(x, y); g.scale(balik ? -skala : skala, skala);
  g.drawImage(f, (i % p.kolom) * l, Math.floor(i / p.kolom) * t, l, t, -l / 2, p.kaki - t, l, t);
  g.restore();
}
export const lama = (nama, gerak) => PETA[nama]?.gerak[gerak]?.detik || 1;
export const tinggiBadan = (nama) => Math.min(262, PETA[nama]?.gerak.tinggi || 210);
export const acakan = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };

// Papan menu kertas dengan bingkai, warna tepi menandai suasana
export function papanKertas(g, x, y, w, h, tepi) {
  g.save(); g.shadowColor = 'rgba(23,19,15,.4)'; g.shadowBlur = 22; g.shadowOffsetY = 12; kotak(g, x, y, w, h, 6); g.fillStyle = tepi; g.fill(); g.restore();
  kotak(g, x + 12, y + 12, w - 24, h - 24, 2); g.fillStyle = C.kain; g.fill();
}

// Judul tebal satu warna, seperti di halaman menu
export function judul(g, s, x, y, ukuran, warna, maks) { tulis(g, s, x, y, { ukuran, font: JUDUL, warna, maks }); }

// Tanzaku: lembaran menu gantung, nama Jepang menurun dan harga di bawah
export function tanzaku(g, m, x, y, miring, warna, tulisan) {
  const h = [...m.jp], u = 23, t = h.length * (u + 1) + 66;
  g.save(); g.translate(x, y); g.rotate(miring); g.fillStyle = 'rgba(23,19,15,.18)'; g.fillRect(-25, 5, 58, t); g.fillStyle = warna; g.fillRect(-29, 0, 58, t);
  bulat(g, 0, 9, 3); g.fillStyle = 'rgba(23,19,15,.5)'; g.fill();
  h.forEach((c, i) => { const cy = 38 + i * (u + 1); if (c === 'ー') { g.save(); g.translate(0, cy - 8); g.rotate(1.57); tulis(g, c, 0, 8, { ukuran: u, font: JEPANG, warna: tulisan }); g.restore(); } else tulis(g, c, 0, cy, { ukuran: u, font: JEPANG, warna: tulisan }); });
  tulis(g, `${m.harga}K`, 0, t - 12, { ukuran: 31, font: ANGKA, warna: tulisan }); g.restore();
}
