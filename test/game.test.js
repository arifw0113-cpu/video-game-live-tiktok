import test from 'node:test';
import assert from 'node:assert/strict';
import { Warung, bacaKomentar, buatPembersihNama, KEJADIAN } from '../public/engine.js';
import { terjemahkan, buatPenyaring } from '../tikfinity.js';

const baru = (c = {}) => { const kabar = []; const w = new Warung({ pelangganBohongan: false, jedaKejadianDetik: 9999, ...c }, { acak: () => 0.5, saatKabar: (k) => kabar.push(k) }); return { w, kabar }; };
const komen = (id, teks) => ({ jenis: 'komentar', id, nama: id, teks });
const jalan = (w, detik) => { for (let i = 0; i < detik * 10; i++) w.tick(0.1); };

test('komentar gaya penonton terbaca', () => {
  for (const [teks, menu, porsi, pedas] of [
    ['bakso satu', 'bakso', 1, false], ['BAKSOOO DUA PEDES!!!', 'bakso', 2, true], ['mi ayam', 'mieayam', 1, false],
    ['bang mie ayam 3 dong', 'mieayam', 3, false], ['nasgor gak pedas', 'nasgor', 1, false], ['es teh', 'esteh', 1, false],
    ['sate 🍢 sambal', 'sate', 1, true], ['halo semua', null, 1, false], ['satelit', null, 1, false], ['bakso 99', 'bakso', 1, false],
  ]) { const k = bacaKomentar(teks); assert.deepEqual([k.menu, k.porsi, k.pedas], [menu, porsi, pedas], teks); }
});

test('pesan, dimasak, dihitung, lalu duduk makan', () => {
  const { w } = baru();
  w.terima(komen('budi', 'bakso dua'));
  assert.equal(w.antrean[0].nama, 'budi');
  jalan(w, 8);
  assert.equal(w.antrean.length, 0); assert.equal(w.porsi, 2); assert.equal(w.makan[0].id, 'budi');
  jalan(w, 10); assert.equal(w.makan.length, 0);
});

test('satu orang satu tempat; spam hanya mengganti pesanan', () => {
  const { w } = baru();
  w.terima(komen('a', 'bakso')); w.terima(komen('b', 'sate'));
  for (let i = 0; i < 50; i++) w.terima(komen('b', 'es teh'));
  assert.equal(w.antrean.length, 2); assert.equal(w.antrean[1].menu, 'esteh');
  w.terima(komen('b', 'batal')); assert.equal(w.antrean.length, 1);
});

test('like membesarkan api dan mempercepat masak', () => {
  const { w } = baru(); const awal = w.kecepatan();
  for (let i = 0; i < 20; i++) w.terima({ jenis: 'like', id: 'a', nama: 'a', jumlah: 15 });
  assert.ok(w.kecepatan() > awal * 1.5); assert.ok(w.api <= 100);
});

test('gift dan follow tidak memberi keuntungan main', () => {
  const { w } = baru(); w.terima(komen('a', 'bakso')); w.terima(komen('b', 'bakso'));
  const sebelum = [w.api, w.porsi, w.antrean.map((p) => p.id).join()];
  w.terima({ jenis: 'gift', id: 'b', nama: 'b', hadiah: 'Rose', jumlah: 9, koin: 9999 }); w.terima({ jenis: 'follow', id: 'b', nama: 'b' });
  assert.deepEqual([w.api, w.porsi, w.antrean.map((p) => p.id).join()], sebelum);
});

test('kejadian butuh kerja sama, bisa gagal', () => {
  for (const jenis of Object.keys(KEJADIAN)) {
    const { w, kabar } = baru(); for (const n of 'abcdefgh') w.terima(komen(n, 'halo'));
    w.mulaiKejadian(jenis); const { butuh } = w.kejadian; assert.equal(butuh, 5);
    for (let i = 0; i < 20; i++) w.terima(komen('a', KEJADIAN[jenis].kata));
    assert.equal(w.kejadian.ada, 3);
    w.terima(komen('b', KEJADIAN[jenis].kata.toUpperCase() + '!!')); w.terima(komen('c', KEJADIAN[jenis].kata));
    assert.equal(w.kejadian, null); assert.equal(kabar.at(-1).berhasil, true);
    w.mulaiKejadian(jenis); jalan(w, 26); assert.equal(kabar.at(-1).berhasil, false); assert.equal(w.api, 0);
  }
});

test('shift selesai lalu buka lagi; gagal mengulang shift', () => {
  const { w } = baru({ lamaShiftDetik: 30 });
  jalan(w, 31); assert.equal(w.hasil.berhasil, false); assert.equal(w.shift, 1);
  jalan(w, 13); assert.equal(w.fase, 'buka');
  for (let i = 0; i < 9; i++) w.terima(komen('p' + i, 'bakso tiga'));
  for (let i = 0; i < 300; i++) { w.terima({ jenis: 'like', id: 'p1', nama: 'p1', jumlah: 15 }); w.tick(0.1); if (w.fase === 'jeda') break; }
  assert.equal(w.hasil.berhasil, true); assert.equal(w.shift, 2); assert.equal(w.hasil.kipas, 'p1');
});

test('penonton asli mendahului tetangga', () => {
  const { w } = baru({ pelangganBohongan: true }); jalan(w, 4.2); assert.ok(w.antrean[0].tetangga);
  w.terima(komen('a', 'sate')); w.antrean.push({ ...w.antrean[0], no: 99, masak: 0 }); w.terima(komen('b', 'sate'));
  assert.deepEqual(w.antrean.map((p) => p.tetangga), [true, false, false, true]);
});

test('nama kasar dan karakter aneh disaring; yang diblokir hilang', () => {
  const b = buatPembersihNama(['kontol']); assert.equal(b('K0NTOL'), 'K0NTOL'); assert.equal(b('KON TOOL'), 'Pelanggan'); assert.equal(b('\u202eBudi\u200b'), 'Budi'); assert.equal(b('   '), 'Pelanggan');
  const { w } = baru(); w.terima(komen('x', 'bakso')); w.blokir('x'); w.terima(komen('x', 'bakso')); assert.equal(w.antrean.length, 0);
});

test('live sangat ramai tetap stabil', () => {
  const { w } = baru(); const t = performance.now();
  for (let i = 0; i < 20000; i++) { w.terima(komen('u' + (i % 3000), 'bakso')); if (i % 100 === 0) w.tick(0.2); }
  assert.ok(w.antrean.length <= 300); assert.equal(w.potret().antrean.length, 10); assert.ok(performance.now() - t < 5000);
});

test('pesan TikFinity diterjemahkan', () => {
  const data = { uniqueId: 'budi', nickname: 'Budi', profilePictureUrl: 'https://p16-sign-va.tiktokcdn.com/x.jpeg', comment: 'bakso' };
  assert.deepEqual(terjemahkan({ event: 'chat', data }), { id: 'budi', nama: 'Budi', foto: 'https://p16-sign-va.tiktokcdn.com/x.jpeg', jenis: 'komentar', teks: 'bakso' });
  assert.equal(terjemahkan({ event: 'chat', data: { ...data, profilePictureUrl: 'https://jahat.com/x' } }).foto, '');
  assert.equal(terjemahkan({ event: 'like', data: { ...data, likeCount: 12 } }).jumlah, 12);
  assert.equal(terjemahkan({ event: 'roomUser', data: { viewerCount: 3 } }), null);
  for (const rusak of [null, 5, {}, { event: 'chat' }, { event: 'gift', data: { uniqueId: 'a' } }]) terjemahkan(rusak);
});

test('gift combo diucapkan sekali, pesan ganda dibuang', async () => {
  const keluar = []; const s = buatPenyaring((e) => keluar.push(e), 30);
  const g = (repeatCount, repeatEnd, msgId) => ({ event: 'gift', data: { uniqueId: 'a', giftName: 'Rose', giftType: 1, diamondCount: 1, repeatCount, repeatEnd, msgId } });
  s(g(1, false, 1)); s(g(2, false, 2)); s(g(3, true, 3)); s(g(3, true, 3));
  assert.deepEqual(keluar.map((e) => [e.jumlah, e.koin]), [[3, 3]]);
  s(g(4, false, 4)); await new Promise((r) => setTimeout(r, 60)); assert.equal(keluar.length, 2);
});

test('penonton bisa memilih karakter studio', () => {
  const { w } = baru(); w.terima(komen('a', 'bakso jadi OYEN')); assert.equal(w.antrean[0].karakter, 'oyen');
  w.terima(komen('a', 'jadi pak joko')); assert.equal(w.antrean[0].karakter, 'pakjoko');
  w.terima(komen('b', 'jadi hantu')); w.terima(komen('b', 'sate')); assert.notEqual(w.antrean[1].karakter, 'oyen');
  assert.equal(new Set(['a', 'b'].map((n) => w.karakter(n))).size, 2);
});
