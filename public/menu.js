// Menu Saehyo Ramen, disalin dari menu.saehyoramen.workers.dev.
// Ganti nama, harga, atau kata pesanan di sini. ketik = kata yang ditulis di papan menu.
// Pola dicocokkan pada teks yang sudah dirapikan: huruf kecil, huruf kembar jadi satu ("curry" -> "cury").
const teh = '(?:teh?|tea)', dingin = '(?:es |ice )?';
export const KATEGORI = [
  { id: 'ramen', nama: 'Ramen', umum: /\bramen\b/, item: [
    { id: 'curry', nama: 'Curry Ramen', ketik: 'curry', harga: 30, jp: 'カレーラーメン', pola: /\b(cury|kari|kare)\b/ },
    { id: 'miso', nama: 'Miso Ramen', ketik: 'miso', harga: 30, jp: '味噌ラーメン', pola: /\bmiso\b/ },
    { id: 'tori', nama: 'Saehyo Tori Ramen', ketik: 'tori', harga: 28, jp: '鶏ラーメン', pola: /\btori\b/ },
    { id: 'genin', nama: 'Genin Ramen', ketik: 'genin', harga: 15, jp: 'ゲニンラーメン', pola: /\bgenin\b/ },
    { id: 'gomugomu', foto: 'soba', nama: 'Gomugomu No Soba', ketik: 'soba', harga: 18, jp: 'ゴムゴムのそば', pola: /\bgomu ?gomu\b|\bsoba\b|\bmie? goreng\b/ },
  ] },
  { id: 'dimsum', nama: 'Dimsum', umum: /\bdims[ua]m\b/, item: [
    { id: 'ayamudang', nama: 'Dimsum Ayam Udang', ketik: 'ayam udang', harga: 13, jp: '鶏とエビ', pola: /\bayam ?udang\b|\budang\b/ },
    { id: 'mozza', nama: 'Dimsum Mozzarella', ketik: 'mozzarella', harga: 15, jp: 'モッツァレラ', pola: /\bmoza(rela)?\b|\bkeju\b/ },
    { id: 'mercon', nama: 'Dimsum Mercon', ketik: 'mercon', harga: 13, jp: '激辛点心', pola: /\bmercon\b/, pedas: true },
    { id: 'gyoza', nama: 'Gyoza', ketik: 'gyoza', harga: 13, jp: '餃子', pola: /\bg[yi]oza\b/ },
    { id: 'moneybag', nama: 'Money Bag', ketik: 'money bag', harga: 14, jp: '巾着揚げ', pola: /\bmoney? ?bag\b/ },
  ] },
  { id: 'teh', nama: 'Teh & Ocha', minum: true, item: [
    { id: 'icetea', nama: 'Ice Tea', ketik: 'ice tea', harga: 8, jp: 'アイスティー', pola: new RegExp(`\\b(es|ice) ?${teh}\\b|\\bteh manis\\b|^teh\\b`) },
    { id: 'ocha', nama: 'Ocha', ketik: 'ocha', harga: 8, jp: 'お茶', pola: /\b(es )?ocha\b/ },
    { id: 'lemontea', foto: 'icetea', nama: 'Lemon Tea', ketik: 'lemon tea', harga: 10, jp: 'レモンティー', pola: new RegExp(`\\b${dingin}(${teh} )?lemon( ?${teh})?\\b`) },
    { id: 'ochalemon', foto: 'ocha', nama: 'Lemon Ocha', ketik: 'lemon ocha', harga: 10, jp: 'レモン緑茶', pola: /\b(lemon ocha|ocha lemon)\b/ },
    { id: 'lycheetea', foto: 'icetea', nama: 'Leci Tea', ketik: 'leci tea', harga: 10, jp: 'ライチティー', pola: new RegExp(`\\b${dingin}(${teh} )?leci( ?${teh})?\\b|\\blyche ?${teh}\\b|\\b${dingin}${teh} lyche\\b`) },
    { id: 'ochalychee', foto: 'ocha', nama: 'Leci Ocha', ketik: 'leci ocha', harga: 10, jp: 'ライチ緑茶', pola: /\b((leci|lyche) ocha|ocha (leci|lyche))\b/ },
  ] },
  { id: 'sparkling', nama: 'Soda', minum: true, umum: /\b(soda|sparkling)\b/, item: [
    { id: 'splychee', foto: 'lychee', nama: 'Sparkling Lychee', ketik: 'soda leci', harga: 13, jp: 'ライチソーダ', pola: /\b(soda|sparkling) (leci|lyche)\b|\bleci soda\b|\blyche( soda)?\b/ },
    { id: 'spmelon', foto: 'melon', nama: 'Sparkling Melon', ketik: 'soda melon', harga: 13, jp: 'メロンソーダ', pola: /\b((soda|sparkling) )?melon\b/ },
    { id: 'sprasp', foto: 'raspberry', nama: 'Sparkling Raspberry', ketik: 'raspberry', harga: 13, jp: 'ラズベリー', pola: /\b((soda|sparkling) )?rasp?bery\b/ },
    { id: 'splemon', foto: 'lychee', nama: 'Sparkling Lemon', ketik: 'soda lemon', harga: 13, jp: 'レモンソーダ', pola: /\b((soda|sparkling) lemon|lemon soda)\b/ },
  ] },
  { id: 'latte', nama: 'Latte', minum: true, umum: /\blate\b/, item: [
    { id: 'redvelvet', foto: 'velvet', nama: 'Red Velvet', ketik: 'red velvet', harga: 15, jp: 'ベルベット', pola: /\b(red ?)?velvet\b/ },
    { id: 'matcha', nama: 'Matcha Latte', ketik: 'matcha', harga: 15, jp: '抹茶ラテ', pola: /\bmat?cha\b/ },
    { id: 'taro', nama: 'Taro Latte', ketik: 'taro', harga: 15, jp: 'タロラテ', pola: /\btaro\b/ },
    { id: 'choco', nama: 'Choco Latte', ketik: 'choco', harga: 15, jp: 'チョコラテ', pola: /\bchoco(late?)?\b|\bcok(e)?lat\b/ },
  ] },
];

export const MENU = {};
for (const k of KATEGORI) for (const i of k.item) MENU[i.id] = { foto: i.id, minum: !!k.minum, ...i };
export const FOTO = [...new Set(Object.values(MENU).map((m) => m.foto)), 'logo'];

// Yang disebut paling dulu menang; kalau mulai di tempat sama, yang paling lengkap ("lemon ocha" bukan "lemon").
// Kata umum seperti "ramen" atau "dimsum" baru dipakai kalau tidak ada menu yang disebut; hasilnya menu pertama di kategori itu.
export function cariMenu(t) {
  let pilih = null, awal = Infinity, panjang = 0;
  for (const m of Object.values(MENU)) {
    const c = m.pola.exec(t);
    if (c && (c.index < awal || (c.index === awal && c[0].length > panjang))) { pilih = m.id; awal = c.index; panjang = c[0].length; }
  }
  return pilih || KATEGORI.find((k) => k.umum?.test(t))?.item[0].id || null;
}
