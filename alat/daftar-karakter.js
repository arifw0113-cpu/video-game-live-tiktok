// Siapa saja yang dipanggang. Sembilan pertama persis dari studio/characters;
// sisanya warga tambahan yang disusun dari pilihan baju, rambut, dan aksesori studio.
import { readFileSync } from 'node:fs';
const ambil = (n) => JSON.parse(readFileSync(new URL(`../studio/characters/${n}.json`, import.meta.url)));
const ubah = (dasar, u) => { const s = ambil(dasar); for (const [k, v] of Object.entries(u)) s[k] = v && typeof v === 'object' ? { ...s[k], ...v } : v; return s; };
export const ASLI = ['raka', 'sekar', 'oyen', 'pakjoko', 'butini', 'buratna', 'kakap', 'mutiara', 'bimo'];
export const KARAKTER = {
  ...Object.fromEntries(ASLI.map((n) => [n, ambil(n)])),
  warga1: ubah('sekar', { name: 'Aisyah', skin: '#e0a27a', hat: { type: 'hijab', color: '#7fa650' }, top: { type: 'kaos', color: '#f3efe6', accent: '#7fa650', pattern: 'garis' }, bottom: { type: 'panjang', color: '#35507a' }, shoes: { type: 'sneaker', color: '#f3efe6' } }),
  warga2: ubah('raka', { name: 'Dimas', skin: '#a66a43', hair: { style: 'afro', color: '#15131a' }, hat: { type: 'headphone', color: '#e5533d' }, top: { type: 'jaket', color: '#35507a', accent: '#f2b631' }, bottom: { type: 'pendek', color: '#222831' }, body: { height: 1.05 } }),
  warga3: ubah('sekar', { name: 'Laras', hair: { style: 'bob', color: '#15131a' }, top: { type: 'hoodie', color: '#d97fa0', accent: '#ffffff', pattern: 'polos' }, bottom: { type: 'panjang', color: '#222831' }, shoes: { type: 'sneaker', color: '#f3efe6' }, extra: { glasses: 'bulat', color: '#222831' } }),
  warga4: ubah('raka', { name: 'Gilang', hair: { style: 'jabrik', color: '#2b1c18' }, hat: { type: 'topi', color: '#e5533d' }, top: { type: 'kaos', color: '#7fa650', accent: '#ffffff', pattern: 'garis' }, bottom: { type: 'pendek', color: '#7a4a33' }, shoes: { type: 'sandal', color: '#222831' }, body: { build: 1.2, belly: .4, height: .96 } }),
  warga5: ubah('pakjoko', { name: 'Pak RT', skin: '#e0a27a', hair: { style: 'cepak', color: '#8b8784' }, face: { beard: 'brewok' }, top: { type: 'kemeja', color: '#f3efe6', accent: '#e5533d', pattern: 'kotak' }, bottom: { type: 'panjang', color: '#7a4a33' }, hat: { type: 'tidak' }, extra: { glasses: 'tidak' }, body: { belly: .45, height: 1 } }),
  warga6: ubah('butini', { name: 'Bu Wulan', skin: '#eebb95', hat: { type: 'hijab', color: '#6a4c93' }, top: { type: 'daster', color: '#6a4c93', accent: '#f2b631', pattern: 'titik' }, bottom: { type: 'rok', color: '#6a4c93' }, body: { belly: .2, build: 1.12 } }),
  warga7: ubah('bimo', { name: 'Tara', skin: '#e0a27a', hat: { type: 'kupluk', color: '#9cc7dd' }, hair: { style: 'cepak', color: '#2b1c18' }, top: { type: 'hoodie', color: '#e5533d', accent: '#ffffff', pattern: 'polos' }, extra: { skateboard: 'tidak' } }),
  warga8: ubah('sekar', { name: 'Putri', skin: '#c98a5e', hair: { style: 'cepol', color: '#2b1c18' }, top: { type: 'gaun', color: '#f2b631', accent: '#ffffff', pattern: 'titik' }, bottom: { type: 'rok', color: '#f2b631' }, extra: { earrings: 'anting', color: '#e5533d' } }),
  warga9: ubah('raka', { name: 'Reno', skin: '#eebb95', hair: { style: 'mohawk', color: '#3a8f98' }, top: { type: 'jaket', color: '#222831', accent: '#e5533d', pattern: 'polos' }, bottom: { type: 'panjang', color: '#35507a' }, extra: { glasses: 'hitam', color: '#222831' } }),
  // Penjual kedai: perempuan 21 tahun, berhijab, seragam merah kedai
  penjual: ubah('sekar', { name: 'Penjual', skin: '#eebb95', body: { height: 1.04, head: 1, build: .94 }, face: { eye: 'besar', eyeSize: 1.02, lashes: .75, brow: .9, lipstick: .35, blush: .45, cheeks: .4 }, hat: { type: 'hijab', color: '#f3e6cf' }, top: { type: 'kebaya', color: '#d8271d', accent: '#f3e6cf', pattern: 'polos' }, bottom: { type: 'panjang', color: '#1d2f5c' }, shoes: { type: 'sneaker', color: '#f3efe6' } }),
};
