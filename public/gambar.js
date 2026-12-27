// Potongan gambar: spanduk, makanan, orang, gerobak. Semua digambar dengan canvas.
import { PETA } from './karakter/peta.js';
export const W = 1080, H = 1920;
export const C = {
  malam: '#16264a', tinta: '#1b2440', kain: '#fdfbf2', magenta: '#e4157c', hijau: '#009a4e',
  biru: '#0a57c2', kuning: '#ffd21f', merah: '#e02a1f', kayu: '#8a4f2a', terpal: '#1f7fd1',
};
export const JUDUL = '"Titan One", "Arial Black", sans-serif';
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

// ---------- makanan (kotak kira-kira 100x100, berpusat di 0,0) ----------
function mangkok(g, kuah) {
  g.beginPath(); g.moveTo(-46, -4); g.bezierCurveTo(-42, 40, -20, 44, 0, 44); g.bezierCurveTo(20, 44, 42, 40, 46, -4); g.closePath(); isi(g, '#fff');
  // ayam jago khas mangkok bakso
  g.fillStyle = C.merah; g.beginPath(); g.moveTo(-12, 28); g.quadraticCurveTo(-16, 12, -2, 14); g.quadraticCurveTo(4, 4, 10, 10); g.lineTo(15, 14); g.lineTo(9, 17); g.quadraticCurveTo(8, 30, -4, 30); g.fill();
  g.fillStyle = C.tinta; g.beginPath(); g.moveTo(-10, 26); g.quadraticCurveTo(-26, 22, -20, 8); g.quadraticCurveTo(-14, 14, -8, 18); g.fill();
  bulat(g, 0, -5, 46, 14); isi(g, kuah);
}
const MAKANAN = {
  bakso(g) {
    mangkok(g, '#e9a95a');
    for (const [x, y, r] of [[-20, -14, 14], [16, -15, 15], [-2, -8, 14]]) { bulat(g, x, y, r); isi(g, '#b57b5b', 4); bulat(g, x - 4, y - 5, 4, 3); g.fillStyle = '#e3b79b'; g.fill(); }
    g.fillStyle = C.hijau; for (const [x, y] of [[-34, -6], [32, -4], [6, 3], [-14, 4]]) { bulat(g, x, y, 4, 2.5); g.fill(); }
  },
  mieayam(g) {
    mangkok(g, '#f3c95b');
    g.strokeStyle = '#ffe48a'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-36, -6 + i * 2); g.bezierCurveTo(-16, -30 + i * 7, 10, 10 - i * 4, 36, -12 + i * 4); g.stroke(); }
    kotak(g, -14, -22, 16, 11, 3); isi(g, '#a0582c', 3); kotak(g, 2, -16, 15, 11, 3); isi(g, '#b8692f', 3); kotak(g, -4, -31, 14, 11, 3); isi(g, '#a0582c', 3);
    g.beginPath(); g.moveTo(16, -14); g.quadraticCurveTo(40, -40, 40, -10); g.closePath(); isi(g, C.hijau, 4);
  },
  nasgor(g) {
    bulat(g, 0, 22, 50, 18); isi(g, '#fff');
    g.beginPath(); g.moveTo(-34, 20); g.quadraticCurveTo(-26, -26, 2, -26); g.quadraticCurveTo(28, -24, 34, 20); g.quadraticCurveTo(0, 32, -34, 20); isi(g, '#c8702b');
    g.fillStyle = '#f0a65a'; for (const [x, y] of [[-20, 4], [-8, 14], [20, 10], [8, 18], [-16, 16], [25, 0]]) { bulat(g, x, y, 4, 2.5); g.fill(); }
    bulat(g, 0, -16, 25, 13); isi(g, '#fff', 4); bulat(g, 1, -19, 10, 8); isi(g, '#ffb81f', 3);
  },
  sate(g) {
    for (const p of [-0.5, 0, 0.5]) {
      g.save(); g.rotate(p); g.strokeStyle = C.tinta; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 48); g.lineTo(0, -46); g.stroke(); g.strokeStyle = '#e8c48a'; g.lineWidth = 4; g.stroke();
      for (const y of [-34, -14, 6]) { kotak(g, -12, y, 24, 17, 7); isi(g, '#8c4322', 4); bulat(g, -3, y + 6, 5, 3); g.fillStyle = '#c97a45'; g.fill(); }
      g.restore();
    }
  },
  esteh(g) {
    g.beginPath(); g.moveTo(-28, -34); g.lineTo(28, -34); g.lineTo(21, 44); g.lineTo(-21, 44); g.closePath(); isi(g, '#c9672a');
    g.fillStyle = 'rgba(255,255,255,.55)'; for (const [x, y, p] of [[-13, -16, 0.2], [6, -10, -0.3], [-5, 6, 0.5]]) { g.save(); g.translate(x, y); g.rotate(p); g.fillRect(-8, -8, 16, 16); g.restore(); }
    g.strokeStyle = C.tinta; g.lineWidth = 11; g.beginPath(); g.moveTo(6, -10); g.lineTo(18, -52); g.stroke(); g.strokeStyle = C.magenta; g.lineWidth = 5; g.stroke();
  },
};
export function makanan(g, jenis, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); MAKANAN[jenis]?.(g); g.restore(); }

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

// Kain spanduk warung tenda, sedikit bergelombang
export function kain(g, x, y, w, h, t, tepi) {
  const jalur = () => {
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + w / 2, y + 14, x + w, y);
    g.lineTo(x + w - 5, y + h + Math.sin(t) * 3);
    for (let i = 1; i <= 6; i++) { const cx = x + w - ((i - 0.5) * w) / 6, nx = x + w - (i * w) / 6 + (i === 6 ? 5 : 0); g.quadraticCurveTo(cx, y + h + (i % 2 ? 12 : -8) + Math.sin(t + i) * 4, nx, y + h + Math.sin(t + i) * 3); }
    g.closePath();
  };
  g.save(); g.shadowColor = 'rgba(8,14,34,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 12; jalur(); g.fillStyle = C.kain; g.fill(); g.restore();
  g.save(); jalur(); g.clip();
  const gr = g.createLinearGradient(x, 0, x + w, 0); tepi.forEach((c, i) => gr.addColorStop(i / (tepi.length - 1), c));
  g.strokeStyle = gr; g.lineWidth = 34; jalur(); g.stroke();
  g.strokeStyle = 'rgba(27,36,64,.06)'; g.lineWidth = 22; for (const p of [0.18, 0.42, 0.66, 0.88]) { g.beginPath(); g.moveTo(x + w * p, y); g.quadraticCurveTo(x + w * p + 14, y + h / 2, x + w * p - 6, y + h + 12); g.stroke(); }
  g.restore();
}

// Huruf cat semprot khas spanduk pecel lele: dua warna, garis tepi tebal
export function hurufSpanduk(g, s, x, y, ukuran, atas, bawah, maks) {
  g.font = `${ukuran}px ${JUDUL}`; const l = g.measureText(s).width; if (maks && l > maks) { ukuran *= maks / l; g.font = `${ukuran}px ${JUDUL}`; }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  g.strokeStyle = C.kuning; g.lineWidth = ukuran * 0.3; g.strokeText(s, x, y);
  g.strokeStyle = C.tinta; g.lineWidth = ukuran * 0.16; g.strokeText(s, x, y);
  const gr = g.createLinearGradient(0, y - ukuran * 0.75, 0, y); gr.addColorStop(0.25, atas); gr.addColorStop(0.95, bawah);
  g.fillStyle = gr; g.fillText(s, x, y);
}
