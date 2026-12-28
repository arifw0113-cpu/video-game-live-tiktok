import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Warung, KEJADIAN } from './public/engine.js';
import { sambungkan } from './tikfinity.js';
import { buatPenontonPalsu } from './public/penonton-palsu.js';

const AKAR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIK = path.join(AKAR, 'public');
const CATATAN = path.join(process.env.FOLDER_CATATAN || path.join(AKAR, 'data'), 'catatan.json');

let config = {};
try { config = JSON.parse(readFileSync(path.join(AKAR, 'config.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) {
  console.error(`config.json tidak terbaca (${e.message}). Periksa tanda koma dan kutipnya. Untuk sementara dipakai pengaturan bawaan.`);
}
const PORT = Number(process.env.PORT || config.port || 3000);

const layar = new Set();
const siar = (jenis, data) => { const s = `event: ${jenis}\ndata: ${JSON.stringify(data)}\n\n`; for (const l of layar) l.write(s); };
const warung = new Warung(config, { saatKabar: (k) => siar('kabar', k) });

// Melanjutkan live yang terputus kurang dari 6 jam lalu.
try {
  const s = JSON.parse(readFileSync(CATATAN, 'utf8'));
  if (Date.now() - s.kapan < 6 * 3600e3) warung.pulihkan(s);
  else warung.diblokir = new Set(s.diblokir || []);
} catch { /* belum ada catatan */ }
function simpan() {
  try {
    mkdirSync(path.dirname(CATATAN), { recursive: true });
    writeFileSync(CATATAN + '.baru', JSON.stringify({ kapan: Date.now(), ...warung.simpan() }));
    renameSync(CATATAN + '.baru', CATATAN);
  } catch (e) { console.error('Gagal menyimpan catatan:', e.message); }
}

let tikfinity = false;
let kejadianTerakhir = 0;
let jumlahKejadian = 0;
sambungkan(process.env.TIKFINITY_URL || config.tikfinity || 'ws://127.0.0.1:21213/', (e) => {
  kejadianTerakhir = Date.now();
  jumlahKejadian++;
  warung.terima(e);
}, (ya) => {
  if (ya !== tikfinity) console.log(ya ? 'TikFinity tersambung.' : 'TikFinity terputus, mencoba lagi...');
  tikfinity = ya;
});

const palsu = buatPenontonPalsu((e) => warung.terima(e));
let ramai = false;

let lalu = performance.now();
setInterval(() => {
  const kini = performance.now();
  const dt = Math.min(1, (kini - lalu) / 1000);
  lalu = kini;
  if (ramai) palsu.tick(dt, warung.kejadian?.jenis);
  warung.tick(dt);
  siar('potret', { ...warung.potret(), foto: config.tampilkanFotoProfil !== false });
}, 200);
setInterval(simpan, 15000);

const PERINTAH = {
  uji: ({ kejadian }) => warung.terima(kejadian),
  ramai: ({ nyala }) => { ramai = !!nyala; },
  kejadian: ({ nama }) => { if (KEJADIAN[nama]) warung.mulaiKejadian(nama); },
  jeda: ({ nyala }) => { warung.jeda = !!nyala; },
  reset: () => { ramai = false; warung.reset(); simpan(); },
  blokir: ({ id }) => { if (id) { warung.blokir(String(id)); simpan(); } },
  bukaBlokir: () => { warung.diblokir.clear(); simpan(); },
};

const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Server ini hanya untuk laptop sendiri: situs lain tidak boleh ikut memerintah.
const hostSah = (h) => /^(localhost|127\.0\.0\.1|([a-z0-9-]+\.)*localtest\.me)(:\d+)?$/i.test(h || '');

const server = http.createServer(async (req, res) => {
  if (!hostSah(req.headers.host)) { res.writeHead(403).end(); return; }
  let jalur;
  try { jalur = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }

  if (req.method === 'POST' && jalur === '/perintah') {
    const asal = req.headers.origin;
    if ((asal && !hostSah(asal.replace(/^https?:\/\//, ''))) || !/^application\/json/.test(req.headers['content-type'] || '')) { res.writeHead(403).end(); return; }
    try {
      let isi = '';
      for await (const b of req) { isi += b; if (isi.length > 10000) throw new Error('terlalu besar'); }
      const p = JSON.parse(isi);
      if (!Object.hasOwn(PERINTAH, p.perintah)) throw new Error('perintah tidak dikenal');
      PERINTAH[p.perintah](p);
      res.writeHead(204).end();
    } catch { res.writeHead(400).end(); }
    return;
  }
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (jalur === '/arus') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write('retry: 1000\n\n');
    layar.add(res);
    req.on('close', () => layar.delete(res));
    return;
  }
  if (jalur === '/status') {
    res.writeHead(200, { 'content-type': JENIS['.js'].replace('text/javascript', 'application/json'), 'cache-control': 'no-store' });
    const p = warung.potret();
    res.end(JSON.stringify({
      tikfinity, jumlahKejadian, detikLalu: kejadianTerakhir ? Math.round((Date.now() - kejadianTerakhir) / 1000) : null,
      ramai, jeda: warung.jeda, layar: layar.size, diblokir: warung.diblokir.size, antre: p.antre, aktif: warung.jumlahAktif(),
      orang: [...warung.antrean, ...warung.makan].filter((o) => !o.tetangga).slice(0, 30).map(({ id, nama }) => ({ id, nama })),
      port: PORT,
    }));
    return;
  }
  const nama = jalur === '/' ? 'index.html' : jalur === '/panel' ? 'panel.html' : jalur.slice(1);
  const berkas = path.join(PUBLIK, nama);
  if (!berkas.startsWith(PUBLIK + path.sep) || !JENIS[path.extname(berkas)]) { res.writeHead(404).end(); return; }
  try {
    const isi = await readFile(berkas);
    res.writeHead(200, { 'content-type': JENIS[path.extname(berkas)], 'cache-control': 'no-cache' }).end(isi);
  } catch { res.writeHead(404).end(); }
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} sedang dipakai. Mungkin game ini sudah jalan di jendela lain. Tutup jendela itu, atau ganti "port" di config.json.`);
  else console.error(e.message);
  process.exit(1);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`
  Saehyo Ramen Live sudah buka.

  Link untuk TikTok LIVE Studio : http://localtest.me:${PORT}
  Panel kontrol (buka di browser): http://localhost:${PORT}/panel

  Biarkan jendela ini terbuka selama live. Tekan Ctrl+C untuk berhenti.
`);
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { simpan(); process.exit(0); });
