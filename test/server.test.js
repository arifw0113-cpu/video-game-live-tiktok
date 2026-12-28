// Menjalankan server.js sungguhan dengan TikFinity tiruan (WebSocket kecil buatan sendiri).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 3177, ALAMAT = `http://127.0.0.1:${PORT}`;
const folder = mkdtempSync(path.join(tmpdir(), 'warung-'));
let game, colok, palsu, keluaran = '';

const kirim = (event, data) => {
  const isi = Buffer.from(JSON.stringify({ event, data }));
  colok.write(Buffer.concat([Buffer.from([0x81, 126, isi.length >> 8, isi.length & 255]), isi]));
};
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
async function tunggu(cek, pesan) {
  for (let i = 0; i < 100; i++) { try { const h = await cek(); if (h) return h; } catch { /* belum siap */ } await tidur(100); }
  assert.fail(`${pesan}\n${keluaran}`);
}
const status = async () => (await fetch(`${ALAMAT}/status`)).json();
const minta = (jalur, { headers = {}, method = 'GET', body } = {}) => new Promise((ok, gagal) => {
  const q = http.request({ host: '127.0.0.1', port: PORT, path: jalur, method, headers }, (r) => { r.resume(); r.on('end', () => ok({ kode: r.statusCode, jenis: r.headers['content-type'] })); });
  q.on('error', gagal); q.end(body);
});
const perintah = (p, headers = {}) => minta('/perintah', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(p) });
function nyalakan() {
  game = spawn(process.execPath, ['server.js'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT, FOLDER_CATATAN: folder, TIKFINITY_URL: `ws://127.0.0.1:${palsu.address().port}/` } });
  game.stdout.on('data', (d) => { keluaran += d; }); game.stderr.on('data', (d) => { keluaran += d; });
}

before(async () => {
  palsu = http.createServer();
  palsu.on('upgrade', (req, s) => {
    const kunci = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${kunci}\r\n\r\n`);
    s.on('error', () => {}); colok = s;
  });
  await new Promise((r) => palsu.listen(0, '127.0.0.1', r));
  nyalakan();
  await tunggu(async () => (await status()).tikfinity, 'TikFinity tiruan tidak tersambung');
});
after(() => { game.kill(); colok?.destroy(); palsu.close(); rmSync(folder, { recursive: true, force: true }); });

test('komentar dari TikFinity masuk antrean, dan yang diblokir hilang', async () => {
  kirim('chat', { uniqueId: 'budi', nickname: 'Budi', comment: 'curry satu' });
  kirim('chat', { uniqueId: 'iseng', nickname: 'Iseng', comment: 'miso' });
  kirim('like', { uniqueId: 'budi', nickname: 'Budi', likeCount: 5 });
  const s = await tunggu(async () => { const s = await status(); return s.orang.length === 2 && s.jumlahKejadian === 3 && s; }, 'pesanan tidak masuk');
  assert.deepEqual(s.orang.map((o) => o.nama).sort(), ['Budi', 'Iseng']);
  assert.equal((await perintah({ perintah: 'blokir', id: 'iseng' })).kode, 204);
  assert.deepEqual((await status()).orang.map((o) => o.nama), ['Budi']);
});

test('semua berkas layar terkirim dengan jenis yang benar', async () => {
  for (const [jalur, jenis] of [['/', 'text/html'], ['/panel', 'text/html'], ['/karakter/peta.js', 'text/javascript'], ['/karakter/raka.webp', 'image/webp']]) {
    const r = await minta(jalur);
    assert.equal(r.kode, 200, jalur); assert.ok(r.jenis.startsWith(jenis), jalur);
  }
});

test('localtest.me boleh, situs lain dan alamat rusak ditolak tanpa mematikan server', async () => {
  assert.equal((await minta('/', { headers: { host: `localtest.me:${PORT}` } })).kode, 200);
  assert.equal((await minta('/', { headers: { host: 'situslain.com' } })).kode, 403);
  assert.equal((await perintah({ perintah: 'reset' }, { origin: 'https://situslain.com' })).kode, 403);
  assert.equal((await minta('/%')).kode, 400);
  assert.equal((await minta('//')).kode, 400);
  assert.equal((await minta('/../server.js')).kode, 404);
  assert.equal((await minta('/%2e%2e%2fserver.js')).kode, 404);
  assert.equal((await status()).tikfinity, true);
});

test('tersambung lagi setelah TikFinity ditutup dan dibuka', async () => {
  colok.destroy();
  await tunggu(async () => !(await status()).tikfinity, 'putusnya tidak terdeteksi');
  await tunggu(async () => (await status()).tikfinity, 'tidak menyambung lagi');
});

test('daftar blokir tetap ada setelah server dibuka ulang', async () => {
  const mati = new Promise((r) => game.once('exit', r)); game.kill(); await mati;
  nyalakan();
  assert.equal((await tunggu(status, 'server tidak menyala lagi')).diblokir, 1);
});
