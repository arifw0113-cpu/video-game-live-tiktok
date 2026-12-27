import test from 'node:test';
import assert from 'node:assert/strict';
import { Warung, bacaKomentar, buatPembersihNama, KEJADIAN, MENU } from '../public/engine.js';
import { terjemahkan as dariEuler, buatPenyaring as saringEuler } from '../public/tiktok.js';
import { terjemahkan, buatPenyaring } from '../tikfinity.js';

const baru = (c = {}) => { const kabar = []; const w = new Warung({ pelangganBohongan: false, jedaKejadianDetik: 9999, ...c }, { acak: () => 0.5, saatKabar: (k) => kabar.push(k) }); return { w, kabar }; };
const komen = (id, teks) => ({ jenis: 'komentar', id, nama: id, teks });
const jalan = (w, detik) => { for (let i = 0; i < detik * 10; i++) w.tick(0.1); };

test('komentar gaya penonton terbaca', () => {
  for (const [teks, menu, porsi, pedas] of [
    ['curry satu', 'curry', 1, false], ['CURRYYY DUA PEDES!!!', 'curry', 2, true], ['mbak miso ramen 3 dong', 'miso', 3, false],
    ['ramen tori', 'tori', 1, false], ['ramen satu', 'curry', 1, false], ['genin gak pedas', 'genin', 1, false], ['mie goreng', 'gomugomu', 1, false],
    ['dimsum', 'ayamudang', 1, false], ['dimsum mozzarella', 'mozza', 1, false], ['mercon', 'mercon', 1, true], ['gyoza 🥟 sambal', 'gyoza', 1, true], ['money bag', 'moneybag', 1, false],
    ['es teh', 'icetea', 1, false], ['ocha', 'ocha', 1, false], ['lemon tea', 'lemontea', 1, false], ['es teh lemon', 'lemontea', 1, false], ['lemon ocha', 'ochalemon', 1, false], ['ocha lemon', 'ochalemon', 1, false],
    ['leci tea', 'lycheetea', 1, false], ['lychee tea', 'lycheetea', 1, false], ['ocha leci', 'ochalychee', 1, false], ['soda leci', 'splychee', 1, false], ['lychee', 'splychee', 1, false], ['soda lemon', 'splemon', 1, false], ['sparkling raspberry', 'sprasp', 1, false], ['melon', 'spmelon', 1, false],
    ['red velvet', 'redvelvet', 1, false], ['matcha latte pedas', 'matcha', 1, false], ['taro', 'taro', 1, false], ['coklat 2', 'choco', 2, false], ['miso sama ocha', 'miso', 1, false],
    ['halo semua', null, 1, false], ['misoka', null, 1, false], ['curry 99', 'curry', 1, false],
  ]) { const k = bacaKomentar(teks); assert.deepEqual([k.menu, k.porsi, k.pedas], [menu, porsi, pedas], teks); }
});

test('pesan, dimasak, dihitung, lalu duduk makan', () => {
  const { w } = baru();
  w.terima(komen('budi', 'curry dua'));
  assert.equal(w.antrean[0].nama, 'budi');
  jalan(w, 8);
  assert.equal(w.antrean.length, 0); assert.equal(w.porsi, 2); assert.equal(w.makan[0].id, 'budi');
  jalan(w, 10); assert.equal(w.makan.length, 0);
});

test('satu orang satu tempat; spam hanya mengganti pesanan', () => {
  const { w } = baru();
  w.terima(komen('a', 'curry')); w.terima(komen('b', 'miso'));
  for (let i = 0; i < 50; i++) w.terima(komen('b', 'es teh'));
  assert.equal(w.antrean.length, 2); assert.equal(w.antrean[1].menu, 'icetea');
  w.terima(komen('b', 'batal')); assert.equal(w.antrean.length, 1);
});

test('like membesarkan api dan mempercepat masak', () => {
  const { w } = baru(); const awal = w.kecepatan();
  for (let i = 0; i < 20; i++) w.terima({ jenis: 'like', id: 'a', nama: 'a', jumlah: 15 });
  assert.ok(w.kecepatan() > awal * 1.5); assert.ok(w.api <= 100);
});

test('gift dan follow tidak memberi keuntungan main', () => {
  const { w } = baru(); w.terima(komen('a', 'curry')); w.terima(komen('b', 'curry'));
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
  for (let i = 0; i < 9; i++) w.terima(komen('p' + i, 'curry tiga'));
  for (let i = 0; i < 300; i++) { w.terima({ jenis: 'like', id: 'p1', nama: 'p1', jumlah: 15 }); w.tick(0.1); if (w.fase === 'jeda') break; }
  assert.equal(w.hasil.berhasil, true); assert.equal(w.shift, 2); assert.equal(w.hasil.kipas, 'p1');
});

test('penonton asli mendahului tetangga', () => {
  const { w } = baru({ pelangganBohongan: true }); jalan(w, 4.2); assert.ok(w.antrean[0].tetangga);
  w.terima(komen('a', 'miso')); w.antrean.push({ ...w.antrean[0], no: 99, masak: 0 }); w.terima(komen('b', 'miso'));
  assert.deepEqual(w.antrean.map((p) => p.tetangga), [true, false, false, true]);
});

test('nama kasar dan karakter aneh disaring; yang diblokir hilang', () => {
  const b = buatPembersihNama(['kontol']); assert.equal(b('K0NTOL'), 'K0NTOL'); assert.equal(b('KON TOOL'), 'Pelanggan'); assert.equal(b('\u202eBudi\u200b'), 'Budi'); assert.equal(b('   '), 'Pelanggan');
  const { w } = baru(); w.terima(komen('x', 'curry')); w.blokir('x'); w.terima(komen('x', 'curry')); assert.equal(w.antrean.length, 0);
});

test('live sangat ramai tetap stabil', () => {
  const { w } = baru(); const t = performance.now();
  for (let i = 0; i < 20000; i++) { w.terima(komen('u' + (i % 3000), 'curry')); if (i % 100 === 0) w.tick(0.2); }
  assert.ok(w.antrean.length <= 300); assert.equal(w.potret().antrean.length, 10); assert.ok(performance.now() - t < 5000);
});

test('pesan TikFinity diterjemahkan', () => {
  const data = { uniqueId: 'budi', nickname: 'Budi', profilePictureUrl: 'https://p16-sign-va.tiktokcdn.com/x.jpeg', comment: 'curry' };
  assert.deepEqual(terjemahkan({ event: 'chat', data }), { id: 'budi', nama: 'Budi', foto: 'https://p16-sign-va.tiktokcdn.com/x.jpeg', jenis: 'komentar', teks: 'curry' });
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
  const { w } = baru(); w.terima(komen('a', 'curry jadi OYEN')); assert.equal(w.antrean[0].karakter, 'oyen');
  w.terima(komen('a', 'jadi pak joko')); assert.equal(w.antrean[0].karakter, 'pakjoko');
  w.terima(komen('b', 'jadi hantu')); w.terima(komen('b', 'miso')); assert.notEqual(w.antrean[1].karakter, 'oyen');
  assert.equal(new Set(['a', 'b'].map((n) => w.karakter(n))).size, 2);
});

test('semua kata di papan menu benar-benar memesan menu itu', () => {
  for (const [id, m] of Object.entries(MENU)) for (const t of [m.ketik, m.nama]) assert.equal(bacaKomentar(t).menu, id, t);
});

test('penerjemah komentar untuk HP (Euler Stream)', () => {
  const user = { uniqueId: 'budi', nickname: 'Budi', avatarThumb: { url: ['https://p16-sign-sg.tiktokcdn.com/a.webp'] } };
  assert.deepEqual(dariEuler({ type: 'WebcastChatMessage', data: { common: { msgId: '7' }, user, comment: 'curry' } }), { id: 'budi', nama: 'Budi', foto: 'https://p16-sign-sg.tiktokcdn.com/a.webp', no: '7', jenis: 'komentar', teks: 'curry' });
  assert.equal(dariEuler({ type: 'WebcastChatMessage', data: { user: { ...user, avatarThumb: { url: ['https://jahat.example/a.png'] } }, comment: 'x' } }).foto, '');
  assert.equal(dariEuler({ type: 'WebcastSocialMessage', data: { user, action: '1' } }).jenis, 'follow');
  assert.equal(dariEuler({ type: 'WebcastSocialMessage', data: { user, common: { displayText: { displayType: 'pm_mt_guidance_share' } } } }).jenis, 'share');
  assert.equal(dariEuler({ type: 'WebcastLikeMessage', data: { user, likeCount: 12 } }).jumlah, 12);
  assert.equal(dariEuler({ type: 'roomInfo', data: {} }), null); assert.equal(dariEuler(null), null);
  const isi = []; const saring = saringEuler((e) => isi.push(e), 20);
  const gift = (n, akhir) => ({ type: 'WebcastGiftMessage', data: { user, giftDetails: { giftName: 'Rose', diamondCount: 1, giftType: 1 }, repeatCount: n, repeatEnd: akhir } });
  saring(gift(1, 0)); saring(gift(5, 0)); saring(gift(5, 1));
  const chat = { type: 'WebcastChatMessage', data: { common: { msgId: '9' }, user, comment: 'miso' } }; saring(chat); saring(chat);
  assert.deepEqual(isi.map((e) => [e.jenis, e.koin]), [['gift', 5], ['komentar', undefined]]);
});
