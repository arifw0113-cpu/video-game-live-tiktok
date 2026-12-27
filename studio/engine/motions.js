// Perpustakaan gerak. Tiap gerak: (t, p) => kanal yang ditimpa. t = detik sejak gerak mulai, p = {dur, side, tenaga}.
// Kunci berawalan '+' ditambahkan ke pose dasar, bukan menimpanya. Lihat pose.js untuk arti kanal.
import { TAU, clamp, lerp, smooth, kf } from './util.js';
import { hand, fingers } from './pose.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;
const other = S => S === 'R' ? 'L' : 'R', sg = S => S === 'L' ? 1 : -1;
const both = f => ({ ...f('L'), ...f('R') });
/** Siklus langkah; ph = fase 0..1, k = panjang langkah, a = energi (0 jalan, 1 lari). */
export function stride(ph, k, a) {
  const o = {}, S = .2 * k * lerp(1, 1.45, a), duty = lerp(.56, .36, a);
  for (const [s, off] of [['L', 0], ['R', .5]]) {
    const q = (ph + off) % 1; let z, y = 0, p = 0;
    if (q < duty) { const u = q / duty; z = lerp(S, -S, u); p = u < .2 ? lerp(-.38, 0, u / .2) : u > .62 ? lerp(0, .75, (u - .62) / .38) : 0; }
    else { const u = (q - duty) / (1 - duty), e = smooth(0, 1, u); z = lerp(-S, S, e); y = sin(u * PI) * lerp(.075, .17, a) * k; p = kf(u, [[0, .75], [.45, .6], [.8, -.3], [1, -.38]]); }
    o[`g${s}z`] = z; o[`g${s}y`] = y; o[`g${s}p`] = p; o[`g${s}x`] = -.025; o[`g${s}o`] = .08;
  }
  const c = cos(ph * TAU - .35), up = -cos(ph * 2 * TAU - .7);
  Object.assign(o, { hipY: -.022 - .02 * a + up * lerp(.016, .012, a), py: a * Math.max(0, up) * .06, hry: -c * .16, spy: c * .3, hrz: sin(ph * TAU) * .05, spz: -sin(ph * TAU) * .07, hipX: sin(ph * TAU) * .014, spx: lerp(.04, .2, a), hx: lerp(-.02, -.14, a) + up * .02, hy: -c * .1, hz: sin(ph * TAU) * .03 });
  for (const [s, d] of [['L', -1], ['R', 1]]) { const w = c * d; Object.assign(o, a > .5 ? hand(s, .2 - .1 * Math.max(0, w), -.52 + .2 * abs(w), .1 + w * .62) : hand(s, .24, -.86 + .1 * abs(w), .1 + w * .42), a > .5 ? fingers(s, 'kepal') : {}); }
  return o;
}
const beat = (t, bpm = 112) => t * bpm / 60;
export const MOTIONS = {
  diam: { label: 'Diam', loop: true, f: t => ({ hipX: sin(t * .9) * .012, hrz: sin(t * .9) * .018, spz: -sin(t * .9) * .024, spx: .015 + sin(t * 1.9) * .012, br: sin(t * 1.9), hy: sin(t * .53) * .07, hz: sin(t * .7 + 1) * .035, hx: sin(t * 1.9 - .6) * .012, aLy: -.92 + sin(t * 1.9 - .4) * .008, aRy: -.92 + sin(t * 1.9 - .4) * .008, aLz: .1 + sin(t * .9) * .02, aRz: .1 - sin(t * .9) * .02 }) },
  jalan: { label: 'Jalan', loop: true, f: t => stride((t * 1.05) % 1, 1, 0) },
  lari: { label: 'Lari', loop: true, f: t => stride((t * 1.75) % 1, 1, 1) },
  lompat: { label: 'Lompat', dur: 1.3, f: t => { // ancang-ancang, terbang, mendarat
    const T = [0, .32, .46, .8, .92, 1.3], air = clamp((t - .44) / .42), y = t > .44 && t < .86 ? 4 * air * (1 - air) * .42 : 0;
    const crouch = kf(t, [[0, 0], [.3, 1], [.44, 0], [.84, 0], [.95, .85], [1.25, 0]]), tuck = y / .42, arms = kf(t, [[0, 0], [.3, -1], [.48, 1], [.8, .8], [1.05, 0]]);
    return { py: y, sq: kf(t, [[0, 0], [.3, -.07], [.46, .1], [.65, 0], [.86, .06], [.95, -.1], [1.2, 0]]), hipY: -.17 * crouch, hipZ: -.05 * crouch, spx: .38 * crouch - .1 * tuck, hx: -.3 * crouch + .05, ...both(s => ({ ...hand(s, lerp(.3, .75, abs(arms)), arms > 0 ? lerp(-.82, .55, arms) : -.82, arms > 0 ? lerp(.12, .22, arms) : lerp(.12, -.55, -arms)), ...fingers(s, arms > .4 ? 'buka' : 'santai'), [`g${s}y`]: tuck * .1, [`g${s}p`]: kf(t, [[.36, 0], [.46, .9], [.78, .35], [.86, 0]]), [`g${s}x`]: .02 })) };
  } },
  lambai: { label: 'Melambai', dur: 2, f: (t, p) => { const S = p.side, w = sin(t * TAU * 2.1) * smooth(.15, .4, t); return { ...hand(S, .9 + w * .25, .62 - w * .22, .3, { palm: [0, 0, 1], swivel: 0 }), ...fingers(S, 'buka'), '+hz': -sg(S) * .1, '+spz': -sg(S) * .05, '+hipX': -sg(S) * .012 }; } },
  tunjuk: { label: 'Menunjuk', dur: 1.8, f: (t, p) => { const S = p.side, k = kf(t, [[0, 0], [.18, -.25], [.36, 1.06], [.5, 1]]); return { ...hand(S, lerp(.1, .5, k), lerp(-.35, .12, k), lerp(.35, .82, k), { palm: [0, -1, 0] }), ...fingers(S, 'tunjuk'), '+spy': sg(S) * -.16 * k, '+spx': .05 * k, '+hx': .03 }; } },
  jempol: { label: 'Jempol', dur: 1.8, f: (t, p) => { const S = p.side, k = kf(t, [[0, 0], [.3, 1.08], [.45, 1]]); return { ...hand(S, .22, lerp(-.5, -.1, k), lerp(.3, .8, k), { roll: 0, palm: [-1, 0, .15] }), ...fingers(S, 'jempol'), '+hx': .1 * sin(clamp(t / .7) * PI), '+hz': -sg(S) * .08 }; } },
  damai: { label: 'Pose dua jari', dur: 2, f: (t, p) => { const S = p.side; return { ...hand(S, .72, .28, .42, { palm: [0, 0, 1] }), ...fingers(S, 'damai'), '+hz': -sg(S) * .16, '+hipX': sg(S) * .02, '+spz': sg(S) * .06 }; } },
  pikir: { label: 'Berpikir', dur: 2.6, f: (t, p) => { const S = p.side, o = other(S); return { ...hand(S, -.2, .05 + sin(t * 5) * .012, .82, { palm: [-.2, .5, -1] }), ...fingers(S, 'tunjuk'), ...hand(o, -.5, -.56, .5, { palm: [0, .3, -1] }), '+hx': -.08, '+hz': sg(S) * .14, '+hy': -sg(S) * .18, '+spx': -.03, gy: .6, gx: -sg(S) * .5 }; } },
  tepuk: { label: 'Tepuk tangan', dur: 2, f: t => { const c = abs(sin(t * PI * 3.4)) ** .7; return { ...both(s => ({ ...hand(s, lerp(-.27, .12, c), -.28 + c * .06, .74, { palm: [-1, .1, 0] }), ...fingers(s, 'lurus') })), '+hipY': -.012 * (1 - c), '+hx': .04 * (1 - c) }; } },
  bahu: { label: 'Angkat bahu', dur: 1.7, f: t => { const k = kf(t, [[0, 0], [.3, 1.1], [.45, 1], [1.2, 1], [1.7, 0]]); return { ...both(s => ({ ...hand(s, lerp(.24, .74, k), lerp(-.92, -.38, k), lerp(.1, .46, k), { palm: [0, 1, .35] }), ...fingers(s, 'buka') })), '+hz': .16 * k, '+hipY': -.01 * k, '+br': 1.2 * k, bLy: .8 * k, bRy: .8 * k }; } },
  sorak: { label: 'Bersorak', dur: 2, f: t => { const b = abs(sin(t * PI * 2.2)); return { ...both(s => ({ ...hand(s, .8, .58 + b * .1, .12, { palm: [0, 0, 1] }), ...fingers(s, 'kepal'), [`g${s}p`]: b * .4 })), py: b * .09, '+hipY': -.03 * (1 - b), sq: (b - .5) * .05, '+hx': -.1, '+spx': -.08 }; } },
  angguk: { label: 'Mengangguk', dur: 1.1, f: t => ({ '+hx': .2 * sin(t * TAU * 1.9) ** 2 * smooth(1.1, .7, t) }) },
  geleng: { label: 'Menggeleng', dur: 1.3, f: t => ({ '+hy': .36 * sin(t * TAU * 1.7) * smooth(1.3, .8, t) }) },
  tertawa: { label: 'Tertawa', dur: 2.4, f: t => { const h = abs(sin(t * PI * 4.2)); return { ...both(s => ({ ...hand(s, -.12, -.5, .52, { palm: [0, 0, -1] }) })), '+spx': -.13 + h * .06, '+hx': -.16 + h * .07, '+hipY': h * -.012, '+br': h * 1.5, open: .5 + h * .45, smile: 1, lidLow: .6, lid: .1 }; } },
  nangis: { label: 'Menangis', dur: 3, f: t => { const h = abs(sin(t * PI * 2.6)); return { ...both(s => ({ ...hand(s, .06, .1 + sin(t * 9 + (s === 'L' ? 0 : 2)) * .03, .84, { palm: [0, .2, -1] }), ...fingers(s, 'kepal') })), '+spx': .12 + h * .05, '+hx': .1 + h * .05, '+br': h, tear: 1, open: .45 + h * .3, smile: -.9, bLr: .9, bRr: .9 }; } },
  bungkuk: { label: 'Membungkuk', dur: 2, f: t => { const k = kf(t, [[0, 0], [.6, 1], [1.2, 1], [1.9, 0]]); return { ...both(s => hand(s, lerp(.24, -.05, k), lerp(-.92, -.86, k), lerp(.1, .4, k), { palm: [-.3, 0, -1] })), '+hrx': .3 * k, '+spx': .42 * k, '+hx': .1 * k, '+hipZ': -.1 * k, lid: lerp(.8, .25, k) }; } },
  kaget: { label: 'Kaget', dur: 1.8, f: t => { const k = kf(t, [[0, 0], [.1, -.3], [.24, 1.15], [.4, 1]]), j = t > .1 && t < .4 ? sin((t - .1) / .3 * PI) : 0, tr = sin(t * 38) * .008 * smooth(.3, .5, t); return { ...both(s => ({ ...hand(s, .62 + tr, .06, .55, { palm: [0, .1, 1] }), ...fingers(s, 'buka'), [`g${s}x`]: .03 * k })), py: j * .08, '+hipZ': -.05 * k, '+spx': -.16 * k, '+hx': .03 * k, sq: kf(t, [[0, 0], [.1, -.07], [.25, .08], [.5, 0]]), bLy: 1.5, bRy: 1.5, lid: 1.22, lidLow: 0, open: .85, round: .75, smile: 0 }; } },
  marah: { label: 'Marah', dur: 2, f: t => { const s1 = Math.max(0, sin(t * TAU * 1.4)); return { ...both(s => ({ ...hand(s, .34, -.8, .16, { swivel: -.6 }), ...fingers(s, 'kepal') })), gRy: s1 * .07, gRp: s1 * .2, '+spx': .12, '+hx': .06, '+hipX': s1 * .02, '+hz': sin(t * 30) * .008, sq: -.02 }; } },
  pinggang: { label: 'Tangan di pinggang', dur: 2.5, f: () => ({ ...both(s => ({ ...hand(s, .2, -.62, .12, { swivel: -.75, palm: [-1, 0, -.4] }), ...fingers(s, 'kepal') })), '+spx': -.06, '+hx': -.04, '+br': .8 }) },
  joget: { label: 'Joget', loop: true, f: t => { const b = beat(t), s = sin(b * PI), d = abs(sin(b * PI)), q = b % 8, turn = smooth(3.7, 4.3, q) * smooth(8, 7.5, q); return { hipX: s * .055, hipY: -.035 - .025 * (1 - d), hrz: s * .13, hry: s * .12, spz: -s * .2, spy: -s * .16, hz: s * .14, hx: .05 * (1 - d), ...hand('L', .42 + .25 * s, lerp(-.42 + .2 * s, .05 + .35 * d, turn), .5), ...hand('R', .42 - .25 * s, lerp(-.42 - .2 * s, .05 + .35 * d, turn), .5), ...fingers('L', turn > .5 ? 'tunjuk' : 'kepal'), ...fingers('R', turn > .5 ? 'tunjuk' : 'kepal'), gLp: Math.max(0, -s) * .5, gRp: Math.max(0, s) * .5, gLx: .05, gRx: .05, gLy: 0, gRy: 0, gLz: 0, gRz: 0 }; } },
  jogetkoplo: { label: 'Joget koplo', loop: true, f: t => { const b = beat(t, 132), s = sin(b * PI), c = cos(b * PI), d = abs(s); return { hipX: s * .035, hipY: -.05 + d * .02, hry: s * .24, spy: -s * .34, hrz: c * .08, spz: -c * .1, hx: .04 + d * .06, hz: c * .08, ...hand('L', .12 + .16 * c, -.12 + .2 * s, .74, { roll: 1.4 }), ...hand('R', .12 - .16 * c, -.12 - .2 * s, .74, { roll: 1.4 }), ...fingers('L', 'jempol'), ...fingers('R', 'jempol'), gLy: Math.max(0, s) * .035, gRy: Math.max(0, -s) * .035, gLp: 0, gRp: 0, gLx: .03, gRx: .03, gLz: 0, gRz: 0 }; } },
  putar: { label: 'Berputar', dur: 1.4, f: t => { const k = kf(t, [[0, 0], [.22, -.06], [1.1, 1.02], [1.35, 1]]); return { ry: k * TAU, ...both(s => ({ ...hand(s, .85, -.1, .1, { palm: [0, -1, 0] }), ...fingers(s, 'buka') })), '+hipY': -.02, gLp: .35 * sin(clamp(t / 1.3) * PI), gRp: .35 * sin(clamp(t / 1.3) * PI), gLx: -.03, gRx: -.03 }; } },
  duduk: { label: 'Duduk di lantai', loop: true, f: t => ({ hipY: -.43, hipZ: -.1, hrx: -.12, spx: .16 + sin(t * 1.9) * .012, br: sin(t * 1.9), hx: -.02, hz: sin(t * .8) * .06, gLy: .0, gRy: .0, gLz: .34, gRz: .34, gLp: -.75, gRp: -.75, gLx: .05, gRx: .05, gLk: .5, gRk: .5, ...both(s => hand(s, .36, -.74, -.18, { swivel: .2 })), sit: 1 }) },
  skateboard: { label: 'Main skateboard', loop: true, f: t => { // dua kali mengayuh lalu meluncur
    const T = 4.4, q = t % T, u = q < 1.9 ? (q % .95) / .95 : -1, down = u < 0 ? 0 : smooth(0, .22, u) * smooth(1, .74, u), z = u < 0 ? 0 : lerp(.2, -.3, smooth(.18, .74, u)), carve = u < 0 ? sin((q - 1.9) / (T - 1.9) * TAU) : 0, low = u < 0 ? smooth(1.9, 2.4, q) * smooth(T, T - .4, q) : 0, w = sin(t * 7) * .02;
    return { board: 1, roll: t * 16, boardZ: carve * .12, rz: carve * .1, hipX: .012 - .03 * down, hipY: -.06 - .07 * low - .035 * down, hipZ: .035 * down, hrx: .06, hry: lerp(-.95, -.2, down), spy: lerp(-.2, .1, down), spx: .12 + .1 * low + .1 * down, hy: lerp(1.0, .1, down), hx: -.1, hz: -carve * .08,
      gLx: 0, gLz: .15, gLo: lerp(-1.15, -.35, down), gLk: .1, gLy: 0, gLp: 0, gRx: lerp(0, .15, down), gRz: lerp(-.16, z, down), gRy: -.077 * down * smooth(.04, .24, u) * smooth(.96, .74, u) + .05 * sin(clamp(u < 0 ? 0 : u) * PI * 2) ** 2 * (1 - down), gRo: lerp(1.35, .1, down), gRk: .15, gRp: u > .5 ? .5 * smooth(.5, .74, u) * down : 0,
      ...hand('L', .72 + w, -.18 + carve * .16, .2 + .3 * down, { palm: [0, -1, .2] }), ...hand('R', .74 - w, -.22 - carve * .16, .05 - .3 * down, { palm: [0, -1, .2] }), ...fingers('L', 'buka'), ...fingers('R', 'buka') }; } },
  ollie: { label: 'Lompat skateboard', dur: 1.7, f: t => { // jongkok, hentak ekor papan, terbang, mendarat
    const air = clamp((t - .5) / .6), y = t > .5 && t < 1.1 ? 4 * air * (1 - air) * .42 : 0, cr = kf(t, [[0, .2], [.4, 1], [.52, .1], [.8, .55], [1.08, .3], [1.2, 1], [1.55, .2]]), up = kf(t, [[.3, 0], [.62, 1], [.85, .9], [1.15, .1], [1.4, 0]]);
    return { board: 1, roll: t * 16, py: y, boardX: kf(t, [[.46, 0], [.58, -.42], [.76, -.05], [1.0, .04], [1.1, 0]]), boardY: kf(t, [[.46, 0], [.58, .02], [.78, .045], [1.1, 0]]), hipY: -.16 * cr, hry: -.95, spy: -.2, spx: .14 + .22 * cr, hy: 1.0, hx: -.12, gLx: 0, gLz: .16, gLo: -1.15, gLk: .1, gLy: kf(t, [[.46, 0], [.6, .13], [.78, .06], [1.1, 0]]), gLp: 0, gRx: 0, gRz: -.17, gRo: 1.35, gRk: .15, gRy: kf(t, [[.46, 0], [.58, -.045], [.78, .055], [1.1, 0]]), gRp: 0, sq: kf(t, [[.35, 0], [.55, .05], [1.05, .03], [1.18, -.06], [1.4, 0]]), ...both(s => ({ ...hand(s, .78, lerp(-.35, .35, up), .15, { palm: [0, -1, .2] }), ...fingers(s, 'buka') })) }; } },
  bicara: { label: 'Bicara', loop: true, f: (t, p) => { const S = p.side ?? 'R', o = other(S), a = sin(t * 3.1) * .5 + sin(t * 5.3 + 1) * .3, b = sin(t * 2.3 + 2) * .5 + sin(t * 4.7) * .3; return { ...hand(S, .3 + .14 * a, -.32 + .14 * b, .62 + .08 * a, { palm: [-.4, .75, .2] }), ...fingers(S, 'santai'), ...hand(o, .22 + .06 * b, -.6 + .12 * Math.max(0, a), .42, { palm: [-.7, .4, 0] }), '+spy': a * .07, '+hx': b * .05, '+hz': a * .06, '+hy': b * .06 }; } },
};
// Ekspresi: kanal wajah saja.
export const MOODS = {
  netral: { label: 'Netral', f: {} },
  senang: { label: 'Senang', f: { smile: .95, lidLow: .38, bLy: .35, bRy: .35, blush: .15, open: .22 } },
  girang: { label: 'Girang', f: { smile: 1, open: .75, lidLow: .55, bLy: .8, bRy: .8, blush: .25, mw: 1.08 } },
  sedih: { label: 'Sedih', f: { smile: -.8, lid: .62, bLr: .95, bRr: .95, bLy: .1, bRy: .1, gy: -.35, mw: .8 } },
  marah: { label: 'Marah', f: { smile: -.7, lid: .66, lidTilt: 1, lidLow: .35, bLr: -1.15, bRr: -1.15, bLy: -.75, bRy: -.75, mw: .85, blush: .2 } },
  kaget: { label: 'Kaget', f: { smile: 0, open: .7, round: .85, lid: 1.2, bLy: 1.4, bRy: 1.4, teeth: .3 } },
  takut: { label: 'Takut', f: { smile: -.45, open: .3, lid: 1.15, bLr: 1.1, bRr: 1.1, bLy: .9, bRy: .9, mw: 1.1, tongue: 0 } },
  ragu: { label: 'Ragu', f: { smile: -.15, mx: .9, lid: .7, bLy: 1.1, bRy: -.35, bRr: -.3, mw: .75 } },
  jahil: { label: 'Jahil', f: { smile: .85, mx: .8, lid: .6, lidLow: .3, bLy: .8, bRy: -.4, bRr: -.6 } },
  ngantuk: { label: 'Mengantuk', f: { smile: -.05, lid: .33, bLy: .3, bRy: .3, bLr: .3, bRr: .3, mw: .7 } },
  kedip: { label: 'Kedip sebelah', f: { smile: .95, winkR: 1, bLy: .6, bRy: -.3, mx: -.5, open: .2, blush: .1 } },
};
