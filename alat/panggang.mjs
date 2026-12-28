// node alat/panggang.mjs [nama...]  -> public/karakter/*.webp dan peta.js. Butuh Playwright.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { KARAKTER } from './daftar-karakter.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const akar = new URL('..', import.meta.url);
const jenis = { js: 'text/javascript', html: 'text/html', json: 'application/json' };
const srv = http.createServer(async (q, s) => { try { const b = await readFile(new URL('.' + new URL(q.url, 'http://x').pathname, akar)); s.writeHead(200, { 'content-type': jenis[q.url.split('.').pop()] || 'application/octet-stream' }).end(b); } catch { s.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const WARGA = { lebar: 184, tinggi: 290, skala: 134, kaki: 20, kolom: 9 }, BESAR = { lebar: 300, tinggi: 330, skala: 236, kaki: 20, kolom: 6 };
const kerja = [
  ...Object.keys(KARAKTER).filter((n) => n !== 'penjual').map((n) => [n, n, ['antre', 'jalan', 'joget', 'makan', 'pedas'], WARGA]),
  ['maling', 'oyen', ['lari', 'nyolong'], { ...BESAR, skala: 205 }],
  ['host', 'penjual', ['masak', 'sambut'], { ...BESAR, skala: 200, kaki: -80 }],
].filter(([n]) => process.argv.length < 3 || process.argv.includes(n));
const berkasPeta = new URL('public/karakter/peta.js', akar);
const peta = await import(berkasPeta).then((m) => ({ ...m.PETA }), () => ({}));
await Promise.all([0, 1, 2, 3].map(async () => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/alat/panggang.html`); await p.waitForFunction('window.siap');
  while (kerja.length) {
    const [nama, spec, gerak, ukuran] = kerja.shift();
    const h = await p.evaluate(([s, g, u]) => window.panggang(s, g, u), [KARAKTER[spec], gerak, ukuran]);
    const isi = Buffer.from(h.gambar.split(',')[1], 'base64'); await writeFile(new URL(`public/karakter/${nama}.webp`, akar), isi);
    peta[nama] = { lebar: ukuran.lebar, tinggi: ukuran.tinggi, kaki: ukuran.kaki, kolom: ukuran.kolom, gerak: h.peta }; console.log(nama, Math.round(isi.length / 1024) + ' KB');
  }
}));
await writeFile(berkasPeta, `// Dibuat oleh alat/panggang.mjs\nexport const PETA = ${JSON.stringify(Object.fromEntries(Object.entries(peta).sort()))};\n`);
await b.close(); srv.close();
