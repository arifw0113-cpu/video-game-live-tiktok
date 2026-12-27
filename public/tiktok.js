// Membaca komentar TikTok LIVE langsung dari browser HP lewat Euler Stream,
// jadi tidak perlu laptop. Kunci API hanya disimpan di HP pemilik.
const ALAMAT = 'wss://ws.eulerstream.com';
const teks = (...n) => n.find((v) => typeof v === 'string' && v.trim()) || '';
const angka = (...n) => n.map(Number).find((x) => Number.isFinite(x) && x > 0) || 0;

function foto(u) {
  for (const k of ['avatarThumb', 'avatarMedium', 'avatarJpg', 'profilePicture']) {
    const daftar = u[k]?.url || u[k]?.urlList || u[k]?.urls;
    for (const a of Array.isArray(daftar) ? daftar : []) {
      try { const x = new URL(a); if (x.protocol === 'https:' && /(^|\.)(tiktokcdn[a-z-]*|ttwstatic|ibyteimg|byteimg)\.com$/.test(x.hostname)) return x.href; } catch { /* lewati */ }
    }
  }
  return '';
}

export function terjemahkan(pesan) {
  const d = pesan?.data;
  if (!d || typeof d !== 'object') return null;
  const u = d.user || {};
  const id = teks(u.uniqueId, u.userId && String(u.userId));
  if (!id) return null;
  const dasar = { id, nama: teks(u.nickname, id), foto: foto(u), no: teks(d.common?.msgId && String(d.common.msgId)) };
  switch (pesan.type) {
    case 'WebcastChatMessage': return { ...dasar, jenis: 'komentar', teks: teks(d.comment, d.content) };
    case 'WebcastLikeMessage': return { ...dasar, jenis: 'like', jumlah: angka(d.likeCount) || 1 };
    case 'WebcastSocialMessage': {
      const t = `${d.common?.displayText?.displayType || ''} ${d.common?.displayText?.defaultPattern || ''}`;
      if (/follow/i.test(t) || String(d.action) === '1') return { ...dasar, jenis: 'follow' };
      if (/share/i.test(t) || String(d.action) === '3') return { ...dasar, jenis: 'share' };
      return null;
    }
    case 'WebcastGiftMessage': {
      const g = d.giftDetails || d.gift || {}, jumlah = angka(d.repeatCount) || 1;
      return { ...dasar, jenis: 'gift', hadiah: teks(g.giftName, g.name), jumlah, koin: angka(g.diamondCount) * jumlah, combo: Number(g.giftType) === 1 && !Number(d.repeatEnd) };
    }
    default: return null;
  }
}

export function buatPenyaring(kirim, tunggu = 6000) {
  const combo = new Map(), sudah = new Set();
  return (pesan) => {
    const e = terjemahkan(pesan);
    if (!e) return;
    const { no, ...isi } = e;
    if (no) {
      if (sudah.has(no)) return;
      sudah.add(no);
      if (sudah.size > 5000) sudah.delete(sudah.values().next().value);
    }
    if (isi.jenis !== 'gift') return kirim(isi);
    const kunci = `${isi.id}|${isi.hadiah}`;
    clearTimeout(combo.get(kunci)); combo.delete(kunci);
    if (!isi.combo) return kirim(isi);
    combo.set(kunci, setTimeout(() => { combo.delete(kunci); kirim(isi); }, tunggu));
  };
}

const SEBAB = {
  4401: 'Kunci API salah. Periksa lagi kuncinya.', 4403: 'Kunci API ini tidak punya izin membaca live.',
  4404: 'Akun ini belum live. Menunggu live dimulai.', 4005: 'Live sudah selesai.',
  4429: 'Terlalu banyak sambungan. Tutup tab game yang lain.', 4400: 'Username TikTok tidak dikenali.',
};
const TETAP = new Set([4400, 4401, 4403]); // mengulang tidak akan menolong

export function sambungkan({ akun, kunci }, kirim, saatStatus) {
  const saring = buatPenyaring(kirim);
  let berhenti = false, ws, jeda = 3000, jam;
  const coba = () => {
    if (berhenti) return;
    ws = new WebSocket(`${ALAMAT}?${new URLSearchParams({ uniqueId: akun.replace(/^@/, ''), apiKey: kunci, 'features.bundleEvents': 'true', 'features.schemaVersion': 'v2' })}`);
    saatStatus({ tersambung: false, pesan: 'Menyambung ke TikTok...' });
    ws.onmessage = (m) => {
      let isi; try { isi = JSON.parse(m.data); } catch { return; }
      jeda = 3000; saatStatus({ tersambung: true, pesan: 'Tersambung ke live' });
      for (const pesan of Array.isArray(isi.messages) ? isi.messages : [isi]) { try { saring(pesan); } catch { /* satu pesan rusak tidak menghentikan game */ } }
    };
    ws.onclose = (e) => {
      if (berhenti) return;
      const tetap = TETAP.has(e.code);
      saatStatus({ tersambung: false, gagal: tetap, pesan: SEBAB[e.code] || 'Sambungan terputus. Mencoba lagi.' });
      if (!tetap) { jam = setTimeout(coba, e.code === 4404 ? 15000 : jeda); jeda = Math.min(jeda * 2, 60000); }
    };
  };
  coba();
  return () => { berhenti = true; clearTimeout(jam); ws?.close(); };
}
