// Kanal pose: kumpulan angka yang menentukan tubuh dan wajah. Motion hanya mengubah angka-angka ini.
// Sisi: L = kiri karakter (+x), R = kanan karakter (-x). Tangan: x keluar, y atas, z depan, dalam satuan panjang lengan dari bahu.
export const REST = {
  // akar dan badan
  py: 0, ry: 0, rx: 0, rz: 0, sq: 0, hipX: 0, hipY: 0, hipZ: 0, hrx: 0, hry: 0, hrz: 0, spx: 0, spy: 0, spz: 0, br: 0,
  hx: 0, hy: 0, hz: 0,
  // tangan: posisi, putaran siku, gulungan telapak, arah telapak paksa (w = bobot), tekuk pergelangan
  aLx: .24, aLy: -.92, aLz: .1, aLs: 0, aLr: 0, aLb: 0, aLpw: 0, aLpx: 0, aLpy: 0, aLpz: 1,
  aRx: .24, aRy: -.92, aRz: .1, aRs: 0, aRr: 0, aRb: 0, aRpw: 0, aRpx: 0, aRpy: 0, aRpz: 1,
  // jari: c = tiga jari, i = telunjuk, m = tengah, t = jempol (0 lurus, 1 mengepal), sp = renggang
  cL: .3, iL: .22, mL: .28, tL: .25, spL: .15, cR: .3, iR: .22, mR: .28, tR: .25, spR: .15,
  // kaki: geser dari posisi berdiri; p = jinjit, o = arah keluar, k = lutut keluar
  gLx: 0, gLy: 0, gLz: 0, gLp: 0, gLo: .18, gLk: .15, gRx: 0, gRy: 0, gRz: 0, gRp: 0, gRo: .18, gRk: .15,
  // papan luncur: board 1 = diinjak, boardY/X/Z = angkat, jungkit, miring, roll = putaran roda
  board: 0, boardY: 0, boardX: 0, boardZ: 0, roll: 0,
  // wajah
  lid: .8, lidLow: 0, lidTilt: 0, winkL: 0, winkR: 0, gx: 0, gy: 0, pupil: 1,
  bLy: 0, bRy: 0, bLr: 0, bRr: 0, smile: .35, open: 0, round: 0, mw: 1, mx: 0, teeth: 1, tongue: .5, blush: 0, tear: 0,
};
export const hand = (S, x, y, z, o = {}) => {
  const r = { [`a${S}x`]: x, [`a${S}y`]: y, [`a${S}z`]: z };
  if ('swivel' in o) r[`a${S}s`] = o.swivel; if ('roll' in o) r[`a${S}r`] = o.roll; if ('bend' in o) r[`a${S}b`] = o.bend;
  if (o.palm) { r[`a${S}pw`] = 1;[r[`a${S}px`], r[`a${S}py`], r[`a${S}pz`]] = o.palm; }
  return r;
};
export const FINGERS = { santai: [.3, .22, .28, .25, .15], buka: [0, 0, 0, 0, .8], kepal: [1, 1, 1, .85, 0], tunjuk: [1, 0, 1, .8, 0], jempol: [1, 1, 1, -.35, 0], damai: [1, 0, 0, .9, .9], lurus: [.05, .05, .05, .15, 0] };
export const fingers = (S, name) => { const [c, i, m, t, sp] = FINGERS[name]; return { [`c${S}`]: c, [`i${S}`]: i, [`m${S}`]: m, [`t${S}`]: t, [`sp${S}`]: sp }; };
