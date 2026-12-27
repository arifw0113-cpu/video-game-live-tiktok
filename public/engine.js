// Aturan main Warung Live. Tidak menyentuh jaringan atau layar, jadi bisa
// dipakai server (Node), halaman demo (browser), dan tes.

export const MENU = {
  bakso: { nama: 'Bakso', pola: /\bbas?kso\b|\bbaso\b/ },
  mieayam: { nama: 'Mie ayam', pola: /\bmi(e)? ?ayam\b/ },
  nasgor: { nama: 'Nasgor', pola: /\bnasi ?goreng\b|\bnasgor\b/ },
  sate: { nama: 'Sate', pola: /\bsate\b/ },
  esteh: { nama: 'Es teh', pola: /\bes ?teh?\b/ },
};

export const KEJADIAN = {
  kucing: { judul: 'Oyen nyolong!', kata: 'hus', pola: /\bhus+h?\b/, beres: 'Oyen kabur' },
  hujan: { judul: 'Hujan deras!', kata: 'payung', pola: /\bpayung\b/, beres: 'Warung aman dari hujan' },
  gas: { judul: 'Gas habis!', kata: 'gas', pola: /\bgas\b/, beres: 'Gas terpasang lagi' },
  lampu: { judul: 'Mati lampu!', kata: 'nyala', pola: /\bnyala\b/, beres: 'Lampu nyala lagi' },
};

// Karakter dari Studio karakter yang bisa dipilih penonton: "jadi oyen"
export const PILIHAN = { raka: 'raka', sekar: 'sekar', oyen: 'oyen', 'pak ?joko': 'pakjoko', 'bu ?tini': 'butini', 'bu ?ratna': 'buratna', '(bang ?)?kakap': 'kakap', mutiara: 'mutiara', bimo: 'bimo' };
// Yang dibagikan otomatis. Oyen dan Pak Joko punya peran sendiri, jadi hanya muncul kalau dipilih.
const WARGA = ['raka', 'sekar', 'butini', 'buratna', 'kakap', 'mutiara', 'bimo', 'warga1', 'warga2', 'warga3', 'warga4', 'warga5', 'warga6', 'warga7', 'warga8', 'warga9'];
const acakan = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };

const ANGKA = { satu: 1, dua: 2, tiga: 3, 1: 1, 2: 2, 3: 3 };
const TETANGGA = ['Pak RT', 'Mbak Sari', 'Kang Ojek', 'Bu Lurah', 'Mas Kos', 'Pak Satpam'];
export const KURSI = 4;
const MAKS_ANTRE = 300;
const LAMA_MASAK = 4.5;
const LAMA_MAKAN = 9;
const LAMA_KEJADIAN = 25;
const LAMA_JEDA = 12;

const batas = (n, min, maks) => Math.max(min, Math.min(maks, n));

// "BAKSOOO satuu!!" -> "bakso satu"
export function rapikan(teks) {
  return String(teks ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function bacaKomentar(teks) {
  const t = rapikan(teks);
  const hasil = { menu: null, porsi: 1, pedas: false, joget: /\bjoget\b/.test(t), batal: /\bbatal\b/.test(t), jadi: null, teks: t };
  for (const [pola, id] of Object.entries(PILIHAN)) if (new RegExp(`\\bjadi ${pola}\\b`).test(t)) hasil.jadi = id;
  let awal = Infinity;
  for (const [id, m] of Object.entries(MENU)) {
    const i = t.search(m.pola);
    if (i >= 0 && i < awal) { awal = i; hasil.menu = id; }
  }
  const angka = t.match(/\b(satu|dua|tiga|[123])\b/);
  if (angka) hasil.porsi = ANGKA[angka[1]];
  hasil.pedas = /\bped[ae]s\b|\bsambal\b|\bsambel\b/.test(t) && !/\b(ga|gak|tidak|jangan|tanpa|no) (ped[ae]s|samb[ae]l)\b/.test(t);
  return hasil;
}

export function buatPembersihNama(kataTerlarang = []) {
  const kata = kataTerlarang.map((k) => rapikan(k).replace(/ /g, '')).filter(Boolean);
  return (nama) => {
    const bersih = String(nama ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
    const rapat = rapikan(bersih).replace(/ /g, '');
    if (!bersih || kata.some((k) => rapat.includes(k))) return 'Pelanggan';
    return [...bersih].slice(0, 24).join('');
  };
}

export class Warung {
  constructor(config = {}, { acak = Math.random, saatKabar = () => {} } = {}) {
    this.config = { lamaShiftDetik: 180, jedaKejadianDetik: 45, pelangganBohongan: true, ...config };
    this.acak = acak;
    this.saatKabar = saatKabar;
    this.bersihkan = buatPembersihNama(this.config.kataTerlarang);
    this.diblokir = new Set();
    this.reset();
  }

  reset() {
    this.waktu = 0;
    this.nomor = 0;
    this.antrean = [];
    this.makan = [];
    this.aktif = new Map();
    this.pilihan = new Map();
    this.papan = new Map();
    this.lampion = [];
    this.api = 10;
    this.jeda = false;
    this.kejadian = null;
    this.gasMati = 0;
    this.sepiSejak = 0;
    this.shift = 1;
    this.mulaiShift();
  }

  mulaiShift() {
    this.fase = 'buka';
    this.sisa = this.config.lamaShiftDetik;
    this.porsi = 0;
    const n = this.jumlahAktif(); // live sepi dapat target lebih ringan
    this.target = batas(Math.round(2 + n * (n > 5 ? 2 : 1.2) + Math.min(this.shift, 10) / 3), 3, 100);
    this.papanShift = new Map();
    this.hasil = null;
    this.kejadianBerikut = this.config.jedaKejadianDetik;
  }

  kabar(jenis, data = {}) { this.saatKabar({ jenis, ...data }); }

  jumlahAktif() {
    for (const [id, w] of this.aktif) if (this.waktu - w > 180) this.aktif.delete(id);
    return this.aktif.size;
  }

  // Satu pintu untuk semua kejadian dari TikTok.
  // { jenis: 'komentar'|'like'|'follow'|'gift'|'share', id, nama, foto, teks, jumlah, hadiah, koin }
  terima(e) {
    if (!e || !e.id || this.diblokir.has(e.id)) return;
    const orang = { id: String(e.id), nama: this.bersihkan(e.nama || e.id), foto: e.foto || '' };
    if (this.jeda) return;
    this.aktif.set(orang.id, this.waktu);
    if (e.jenis === 'komentar') this.komentar(orang, e.teks);
    else if (e.jenis === 'like') this.like(orang, e.jumlah);
    else if (e.jenis === 'follow') this.follow(orang);
    else if (e.jenis === 'gift') this.kabar('gift', { nama: orang.nama, hadiah: String(e.hadiah || 'hadiah').slice(0, 24), jumlah: e.jumlah || 1, koin: e.koin || 0 });
    else if (e.jenis === 'share') this.kabar('share', { nama: orang.nama });
  }

  komentar(orang, teks) {
    const k = bacaKomentar(teks);
    if (this.kejadian && KEJADIAN[this.kejadian.jenis].pola.test(k.teks)) this.bantu(orang);
    const milikku = [...this.antrean, ...this.makan].find((p) => p.id === orang.id);
    if (k.jadi) {
      this.pilihan.set(orang.id, k.jadi);
      if (this.pilihan.size > 5000) this.pilihan.delete(this.pilihan.keys().next().value);
      if (milikku) milikku.karakter = k.jadi;
      this.kabar('jadi', { nama: orang.nama, karakter: k.jadi });
    }
    if (k.joget && milikku) { milikku.joget = this.waktu + 6; this.kabar('joget', { id: orang.id }); }
    if (k.batal && this.antrean.includes(milikku)) {
      if (!milikku.masak) this.antrean.splice(this.antrean.indexOf(milikku), 1);
      return;
    }
    if (k.menu) this.pesan(orang, k, milikku);
  }

  karakter(id) { return this.pilihan.get(id) || WARGA[acakan(id) % WARGA.length]; }

  pesan(orang, k, milikku) {
    if (milikku && this.antrean.includes(milikku)) {
      // Sudah antre: pesanan boleh diganti selama belum dimasak, tempatnya tetap.
      if (!milikku.masak) Object.assign(milikku, { menu: k.menu, porsi: k.porsi, pedas: k.pedas });
      return;
    }
    if (milikku) this.makan.splice(this.makan.indexOf(milikku), 1);
    if (this.antrean.length >= MAKS_ANTRE) return;
    const p = { no: ++this.nomor, ...orang, karakter: this.karakter(orang.id), menu: k.menu, porsi: k.porsi, pedas: k.pedas, masak: 0, tetangga: false };
    // Penonton asli selalu di depan tetangga yang belum dimasakkan.
    let i = this.antrean.findIndex((x) => x.tetangga && !x.masak);
    if (i < 0) i = this.antrean.length;
    this.antrean.splice(i, 0, p);
    this.kabar('pesan', { nama: p.nama, menu: p.menu, posisi: i + 1 });
  }

  like(orang, jumlah = 1) {
    const n = batas(Number(jumlah) || 1, 1, 100);
    this.api = Math.min(100, this.api + n * 0.9 * (1 - this.api / 125));
    this.catat(orang, 'kipas', n);
    this.kabar('like', { nama: orang.nama, jumlah: n });
  }

  follow(orang) {
    this.lampion = [...this.lampion.filter((l) => l.id !== orang.id), { id: orang.id, nama: orang.nama }].slice(-5);
    this.kabar('follow', { nama: orang.nama });
  }

  catat(orang, kolom, n) {
    for (const papan of [this.papan, this.papanShift]) {
      const b = papan.get(orang.id) || { id: orang.id, nama: orang.nama, porsi: 0, kipas: 0 };
      b.nama = orang.nama;
      b[kolom] += n;
      papan.set(orang.id, b);
    }
  }

  mulaiKejadian(jenis) {
    if (this.fase !== 'buka' || this.kejadian || !KEJADIAN[jenis]) return;
    this.kejadian = { jenis, sisa: LAMA_KEJADIAN, ada: 0, butuh: batas(Math.ceil(this.jumlahAktif() * 0.6), 3, 40), per: new Map() };
    this.kabar('kejadian', { kejadian: jenis });
  }

  bantu(orang) {
    const j = this.kejadian;
    const kali = j.per.get(orang.id) || 0;
    if (kali >= 3) return; // supaya satu orang tidak menyelesaikan sendirian di live ramai
    j.per.set(orang.id, kali + 1);
    j.ada++;
    this.kabar('bantu', { nama: orang.nama });
    if (j.ada >= j.butuh) this.selesaiKejadian(true);
  }

  selesaiKejadian(berhasil) {
    const { jenis } = this.kejadian;
    this.kejadian = null;
    this.kejadianBerikut = this.config.jedaKejadianDetik * (0.8 + this.acak() * 0.4);
    if (berhasil) this.api = Math.max(this.api, 60);
    else { this.api = 0; this.porsi = Math.max(0, this.porsi - 2); }
    this.kabar('kejadianSelesai', { kejadian: jenis, berhasil });
    this.cekTarget();
  }

  kecepatan() {
    if (this.kejadian?.jenis === 'gas') return 0.35;
    const ramai = Math.max(0, this.antrean.length - 6) / 12; // dapur ikut ngebut saat antrean panjang
    return 1 + (this.api / 100) * 2 + Math.min(ramai, 3);
  }

  tick(dt) {
    if (this.jeda) return;
    this.waktu += dt;
    this.api = Math.max(0, this.api - (1 + this.api * 0.045) * dt);
    this.makan = this.makan.filter((p) => p.sampai > this.waktu);
    if (this.fase === 'jeda') {
      this.sisa -= dt;
      if (this.sisa <= 0) { this.mulaiShift(); this.kabar('buka', { shift: this.shift }); }
      return;
    }
    this.tetangga(dt);
    this.masak(dt);
    if (this.fase !== 'buka') return;
    if (this.kejadian) {
      this.kejadian.sisa -= dt;
      if (this.kejadian.sisa <= 0) this.selesaiKejadian(false);
    } else {
      this.kejadianBerikut -= dt;
      if (this.kejadianBerikut <= 0 && this.sisa > LAMA_KEJADIAN && this.jumlahAktif() > 0) {
        const semua = Object.keys(KEJADIAN);
        this.mulaiKejadian(semua[Math.floor(this.acak() * semua.length)]);
      }
    }
    this.sisa -= dt;
    if (this.sisa <= 0) this.tutup(false);
  }

  // Saat sepi, tetangga datang supaya layar tidak pernah kosong. Tidak dihitung ke target.
  tetangga(dt) {
    if (this.antrean.length || !this.config.pelangganBohongan) { this.sepiSejak = 0; return; }
    this.sepiSejak += dt;
    if (this.sepiSejak < 4) return;
    this.sepiSejak = 0;
    const nama = TETANGGA[this.nomor % TETANGGA.length];
    const menu = Object.keys(MENU);
    this.antrean.push({ no: ++this.nomor, id: `tetangga:${nama}`, nama, foto: '', karakter: this.karakter(nama), menu: menu[Math.floor(this.acak() * menu.length)], porsi: 1, pedas: false, masak: 0, tetangga: true });
  }

  masak(dt) {
    const p = this.antrean[0];
    if (!p) return;
    p.masak += (dt * this.kecepatan()) / (LAMA_MASAK * (1 + 0.5 * (p.porsi - 1)));
    if (p.masak < 1) return;
    this.antrean.shift();
    const terisi = new Set(this.makan.map((m) => m.kursi));
    const kursi = [...Array(KURSI).keys()].find((k) => !terisi.has(k));
    if (kursi !== undefined) this.makan.push({ ...p, kursi, sampai: this.waktu + LAMA_MAKAN });
    if (!p.tetangga) {
      this.porsi += p.porsi;
      this.catat(p, 'porsi', p.porsi);
    }
    this.kabar('saji', { nama: p.nama, menu: p.menu, porsi: p.porsi, pedas: p.pedas, tetangga: p.tetangga, bungkus: kursi === undefined });
    this.cekTarget();
  }

  cekTarget() { if (this.fase === 'buka' && this.porsi >= this.target) this.tutup(true); }

  tutup(berhasil) {
    const papan = [...this.papanShift.values()];
    this.hasil = {
      berhasil, shift: this.shift, porsi: this.porsi, target: this.target,
      juara: papan.filter((b) => b.porsi).sort((a, b) => b.porsi - a.porsi).slice(0, 3).map(({ nama, porsi }) => ({ nama, porsi })),
      kipas: papan.filter((b) => b.kipas).sort((a, b) => b.kipas - a.kipas)[0]?.nama || null,
    };
    if (berhasil) this.shift++;
    this.kejadian = null;
    this.fase = 'jeda';
    this.sisa = LAMA_JEDA;
    this.kabar('tutup', { berhasil });
  }

  blokir(id) {
    this.diblokir.add(id);
    this.antrean = this.antrean.filter((p) => p.id !== id);
    this.makan = this.makan.filter((p) => p.id !== id);
    this.lampion = this.lampion.filter((l) => l.id !== id);
    this.papan.delete(id);
    this.papanShift.delete(id);
  }

  potret() {
    const orang = ({ no, id, nama, foto, karakter, menu, porsi, pedas, masak, joget, kursi, tetangga }) =>
      ({ no, id, nama, foto, karakter, menu, porsi, pedas, masak, joget: (joget || 0) > this.waktu, kursi, tetangga });
    const j = this.kejadian;
    return {
      fase: this.fase, jeda: this.jeda, shift: this.shift, sisa: Math.ceil(Math.max(0, this.sisa)),
      porsi: this.porsi, target: this.target, api: this.api, hasil: this.hasil,
      antre: this.antrean.length, antrean: this.antrean.slice(0, 10).map(orang), belakang: this.antrean.slice(-3).map((p) => p.nama),
      makan: this.makan.map(orang), lampion: this.lampion.map((l) => l.nama),
      kejadian: j && { jenis: j.jenis, ada: j.ada, butuh: j.butuh, sisa: Math.ceil(j.sisa) },
    };
  }

  simpan() {
    return { shift: this.shift, papan: [...this.papan.values()], lampion: this.lampion, diblokir: [...this.diblokir] };
  }

  pulihkan(s) {
    if (!s) return;
    this.shift = s.shift || 1;
    this.papan = new Map((s.papan || []).map((b) => [b.id, b]));
    this.lampion = s.lampion || [];
    this.diblokir = new Set(s.diblokir || []);
    this.mulaiShift();
  }
}
