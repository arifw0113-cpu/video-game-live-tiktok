// Membaca Event API lokal TikFinity (aplikasi desktop) dan mengubah pesannya
// menjadi kejadian yang dimengerti game.

const teks = (...n) => n.find((v) => typeof v === 'string' && v.trim()) || '';
const angka = (...n) => { const v = n.map(Number).find((x) => Number.isFinite(x) && x > 0); return v || 0; };
const benar = (v) => v === true || v === 1 || v === '1' || v === 'true';

function fotoAman(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /(^|\.)(tiktokcdn[a-z-]*|ttwstatic|ibyteimg|byteimg)\.com$/.test(u.hostname) ? u.href : '';
  } catch { return ''; }
}

export function terjemahkan(pesan) {
  const d = pesan?.data;
  if (!d || typeof d !== 'object') return null;
  const u = d.user || {};
  const id = teks(d.uniqueId, u.uniqueId, d.userId && String(d.userId), u.userId && String(u.userId));
  if (!id) return null;
  const dasar = { id, nama: teks(d.nickname, u.nickname, id), foto: fotoAman(teks(d.profilePictureUrl, u.profilePictureUrl)) };
  switch (String(pesan.event || '').toLowerCase()) {
    case 'chat': return { ...dasar, jenis: 'komentar', teks: teks(d.comment, d.content) };
    case 'like': return { ...dasar, jenis: 'like', jumlah: angka(d.likeCount, d.count) || 1 };
    case 'follow': return { ...dasar, jenis: 'follow' };
    case 'share': return { ...dasar, jenis: 'share' };
    case 'gift': {
      const g = d.giftDetails || d.gift || {};
      const jumlah = angka(d.repeatCount) || 1;
      return {
        ...dasar, jenis: 'gift', hadiah: teks(d.giftName, g.giftName, g.name), jumlah,
        koin: angka(d.diamondCount, g.diamondCount) * jumlah,
        // Gift tipe 1 dikirim berulang selama combo; hanya kiriman terakhir yang utuh.
        combo: Number(d.giftType ?? g.giftType) === 1 && !benar(d.repeatEnd),
      };
    }
    default: return null;
  }
}

// Menahan gift combo sampai selesai (atau 6 detik tanpa kabar) supaya ucapan tidak berulang.
export function buatPenyaring(kirim, tunggu = 6000) {
  const combo = new Map();
  const sudah = new Set();
  return (pesan) => {
    const no = pesan?.data?.msgId;
    if (no) {
      if (sudah.has(no)) return;
      sudah.add(no);
      if (sudah.size > 5000) sudah.delete(sudah.values().next().value);
    }
    const e = terjemahkan(pesan);
    if (!e) return;
    if (e.jenis !== 'gift') return kirim(e);
    const kunci = `${e.id}|${e.hadiah}`;
    clearTimeout(combo.get(kunci));
    combo.delete(kunci);
    if (!e.combo) return kirim(e);
    combo.set(kunci, setTimeout(() => { combo.delete(kunci); kirim(e); }, tunggu));
  };
}

export function sambungkan(alamat, kirim, saatStatus) {
  const saring = buatPenyaring(kirim);
  let berhenti = false;
  let ws;
  const coba = () => {
    if (berhenti) return;
    let ulang = false;
    const lagi = () => { if (!ulang) { ulang = true; saatStatus(false); setTimeout(coba, 3000).unref?.(); } };
    try { ws = new WebSocket(alamat); } catch { return lagi(); }
    ws.onopen = () => saatStatus(true);
    ws.onmessage = (m) => {
      let pesan;
      try { pesan = JSON.parse(m.data); } catch { return; }
      saring(pesan);
    };
    ws.onerror = lagi;
    ws.onclose = lagi;
  };
  coba();
  return () => { berhenti = true; ws?.close(); };
}
