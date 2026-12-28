// Spesifikasi karakter: satu objek JSON = satu karakter. Semua pilihan yang sah ada di OPTIONS dan RANGES.
import { rng } from './util.js';
export const DEFAULT = {
  name: 'Raka',
  body: { height: 1, head: 1, build: 1, belly: 0, legs: 1, arms: 1 },
  skin: '#e0a27a',
  skinPattern: 'polos',
  face: { shape: 0.4, cheeks: 0.5, eye: 'besar', eyeSize: 1, eyeGap: 1, iris: '#5a3520', lashes: 0, brow: 1, nose: 1, mouth: 1, lipstick: 0, blush: 0.35, freckles: 0, beard: 'tidak' },
  hair: { style: 'samping', color: '#2b1c18' },
  ears: 'manusia',
  tail: 'tidak',
  top: { type: 'hoodie', color: '#f2b631', accent: '#ffffff', pattern: 'polos' },
  bottom: { type: 'panjang', color: '#35507a' },
  shoes: { type: 'sneaker', color: '#e5533d' },
  hat: { type: 'tidak', color: '#d8433b' },
  extra: { glasses: 'tidak', scarf: 'tidak', bag: 'tidak', earrings: 'tidak', skateboard: 'tidak', color: '#3a7f6b' },
};
export const OPTIONS = {
  'face.eye': ['besar', 'titik'],
  'face.beard': ['tidak', 'kumis', 'janggut', 'brewok'],
  'hair.style': ['cepak', 'samping', 'jabrik', 'keriting', 'afro', 'bob', 'panjang', 'kuncir', 'cepol', 'mohawk', 'sanggul', 'rol', 'sirip', 'botak'],
  ears: ['manusia', 'kucing', 'kelinci', 'beruang', 'peri', 'sirip'],
  skinPattern: ['polos', 'sisik'],
  tail: ['tidak', 'kucing', 'rubah', 'kelinci', 'ikan'],
  'top.type': ['kaos', 'hoodie', 'kemeja', 'jaket', 'gaun', 'daster', 'kebaya'],
  'top.pattern': ['polos', 'garis', 'kotak', 'batik', 'titik', 'bintang'],
  'bottom.type': ['panjang', 'pendek', 'rok', 'sarung', 'jarik', 'duyung'],
  'shoes.type': ['sneaker', 'bot', 'sandal'],
  'hat.type': ['tidak', 'topi', 'kupluk', 'peci', 'hijab', 'helm', 'headphone', 'mahkota'],
  'extra.glasses': ['tidak', 'bulat', 'kotak', 'hitam'],
  'extra.scarf': ['tidak', 'syal', 'dasi'],
  'extra.bag': ['tidak', 'ransel'],
  'extra.earrings': ['tidak', 'anting'],
  'extra.skateboard': ['tidak', 'ditenteng', 'punggung'],
};
export const RANGES = {
  'body.height': [0.7, 1.3], 'body.head': [0.8, 1.25], 'body.build': [0.8, 1.45], 'body.belly': [0, 1], 'body.legs': [0.65, 1.4], 'body.arms': [0.85, 1.2],
  'face.shape': [0, 1], 'face.cheeks': [0, 1], 'face.eyeSize': [0.7, 1.3], 'face.eyeGap': [0.85, 1.2], 'face.lashes': [0, 1], 'face.brow': [0.4, 1.8],
  'face.nose': [0.5, 1.7], 'face.mouth': [0.7, 1.3], 'face.lipstick': [0, 1], 'face.blush': [0, 1], 'face.freckles': [0, 1],
};
export const COLORS = ['skin', 'face.iris', 'hair.color', 'top.color', 'top.accent', 'bottom.color', 'shoes.color', 'hat.color', 'extra.color'];
export const get = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
export const put = (o, path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v; return o; };
/** Lengkapi dan betulkan spesifikasi apa pun; kembalikan juga daftar yang dibetulkan. */
export function normalize(input = {}) {
  const s = structuredClone(DEFAULT), notes = [];
  s.name = String(input.name ?? s.name).slice(0, 40) || 'Tanpa nama';
  for (const [p, opts] of Object.entries(OPTIONS)) { const v = get(input, p); if (v === undefined) continue; if (opts.includes(v)) put(s, p, v); else notes.push(`${p}: "${v}" tidak dikenal, dipakai "${get(s, p)}"`); }
  for (const [p, [a, b]] of Object.entries(RANGES)) { const v = get(input, p); if (v === undefined) continue; if (!Number.isFinite(v)) notes.push(`${p}: bukan angka`); else { put(s, p, Math.min(b, Math.max(a, v))); if (v < a || v > b) notes.push(`${p}: ${v} di luar ${a}..${b}`); } }
  for (const p of COLORS) { const v = get(input, p); if (v === undefined) continue; if (/^#[0-9a-f]{6}$/i.test(v)) put(s, p, v.toLowerCase()); else notes.push(`${p}: warna harus #rrggbb`); }
  return { spec: s, notes };
}
const SKINS = ['#f6cfb0', '#eebb95', '#e0a27a', '#c98a5e', '#a66a43', '#7c4a2f', '#5b3522'];
const HAIRS = ['#2b1c18', '#15131a', '#4a2c1d', '#7a4526', '#b5652b', '#d9a648', '#8f2f2a', '#5a4a8a', '#e88aa5', '#3a8f98'];
const CLOTH = ['#f2b631', '#e5533d', '#2f7f86', '#35507a', '#f3efe6', '#7fa650', '#d97fa0', '#6a4c93', '#222831', '#ef8b45', '#9cc7dd', '#7a4a33'];
export function randomSpec(seed) {
  const r = rng(seed + 7), pick = a => a[Math.floor(r() * a.length)], s = structuredClone(DEFAULT);
  for (const [p, o] of Object.entries(OPTIONS)) put(s, p, pick(o));
  for (const [p, [a, b]] of Object.entries(RANGES)) put(s, p, +(a + (b - a) * (.5 + (r() - .5) * (r() < .25 ? 1 : .55))).toFixed(2));
  if (r() < .65) s.ears = 'manusia'; if (r() < .7) s.tail = 'tidak'; if (r() < .6) s.hat.type = 'tidak'; if (r() < .75) s.face.beard = 'tidak'; if (r() < .8) s.face.eye = 'besar';
  if (r() < .6) s.extra.glasses = 'tidak'; if (r() < .7) s.extra.scarf = 'tidak'; if (r() < .7) s.extra.bag = 'tidak'; if (s.hair.style === 'botak' && r() < .7) s.hair.style = 'samping';
  if (r() < .8) s.extra.skateboard = 'tidak'; if (s.top.type !== 'daster' && s.top.type !== 'kebaya' && s.hair.style === 'rol') s.hair.style = 'kuncir'; if (r() < .65) s.face.lipstick = 0; if (r() < .7) s.extra.earrings = 'tidak';
  const fish = r() < .08; s.skinPattern = fish ? 'sisik' : 'polos'; if (fish) { s.ears = 'sirip'; s.tail = 'ikan'; s.hair.style = 'sirip'; s.hat.type = 'tidak'; s.face.beard = 'tidak'; } else { if (s.ears === 'sirip') s.ears = 'manusia'; if (s.tail === 'ikan') s.tail = 'tidak'; if (s.hair.style === 'sirip') s.hair.style = 'cepak'; if (s.bottom.type === 'duyung') s.bottom.type = 'panjang'; }
  if (r() < .7) s.face.freckles = 0; if (s.body.belly > .5 && r() < .7) s.body.belly = .15;
  s.skin = pick(fish ? ['#5fb3a8', '#6fa8c9', '#e58a5c', '#8fbf7a'] : SKINS); s.hair.color = pick(HAIRS); s.face.iris = pick(['#5a3520', '#3b2417', '#4f7a3a', '#3a6f9c', '#8a5a22']);
  for (const p of ['top.color', 'top.accent', 'bottom.color', 'shoes.color', 'hat.color', 'extra.color']) put(s, p, pick(CLOTH));
  s.name = pick(['Bagas', 'Sekar', 'Tara', 'Dimas', 'Laras', 'Gilang', 'Putri', 'Jaka', 'Wulan', 'Bimo', 'Ayu', 'Reno']);
  return s;
}
