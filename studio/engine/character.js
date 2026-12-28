// Karakter lengkap: badan, baju, tangan, kaki, ekor. new Character(spec) lalu update(pose, dt, time).
import { THREE, V, TAU, clamp, lerp, smooth, mix, Grid, Sweep, strand, strandRings } from './util.js';
import { torsoTex, cloth, scaleTex } from './textures.js';
import { normalize } from './spec.js';
import { REST } from './pose.js';
import { Head } from './head.js';
const PI = Math.PI, Q = () => new THREE.Quaternion(), eul = (x, y, z, o = 'YXZ') => Q().setFromEuler(new THREE.Euler(x, y, z, o));
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .8, ...o });
const curve = (keys, v) => { if (v <= keys[0][0]) return keys[0]; for (let i = 1; i < keys.length; i++) if (v <= keys[i][0]) { const a = keys[i - 1], b = keys[i], k = (v - a[0]) / (b[0] - a[0]); return [v, lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; } return keys[keys.length - 1]; };
// v: 0 selangkangan, 1 pangkal leher -> [v, lebar, tebal]
const TORSO = [[-.1, .02, .02], [-.07, .1, .09], [0, .158, .13], [.12, .172, .142], [.35, .158, .132], [.6, .163, .134], [.78, .162, .128], [.88, .142, .112], [.95, .1, .09], [1, .068, .066], [1.06, .06, .06]];
class Spring { // partikel yang tertinggal di belakang titik jangkar
  constructor(k = 95, c = 9) { this.k = k; this.c = c; this.p = null; this.v = V(); this.o = V(); }
  step(a, dt) { if (!this.p || dt <= 0) { if (!this.p) this.p = a.clone(); return; } const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.v.addScaledVector(V().subVectors(a, this.p), this.k * h).multiplyScalar(Math.exp(-this.c * h)); this.p.addScaledVector(this.v, h); } this.o.subVectors(this.p, a).clampLength(0, .22); }
}
export class Character {
  constructor(input) {
    const { spec, notes } = normalize(input); this.spec = spec; this.notes = notes; const b = spec.body;
    this.root = new THREE.Group(); this.root.name = spec.name; this.body = new THREE.Group(); this.root.add(this.body); this.root.scale.setScalar(b.height);
    this.k = b.build; this.L = .5 * b.legs; this.foot = .075; this.T = .42; this.arm = .4 * b.arms; this.hipY = this.L * .985 + this.foot; this.hipW = .083 * lerp(1, this.k, .7); this.shW = .152 * lerp(1, this.k, .85);
    const skin = phys(spec.skin, { roughness: .52, sheen: .22, sheenRoughness: .45, sheenColor: new THREE.Color(mix(spec.skin, '#ff6a4c', .55)) });
    this.mats = { skin, lid: phys(mix(spec.skin, '#8a3a2a', .07), { roughness: .5 }), nose: phys(mix(spec.skin, '#e8604a', .16), { roughness: .45 }), hair: phys(spec.hair.color, { roughness: .5, sheen: .55, sheenRoughness: .35, sheenColor: new THREE.Color(mix(spec.hair.color, '#ffffff', .35)) }) };
    if (spec.skinPattern === 'sisik') { const t = scaleTex(spec.skin); skin.color.set('#ffffff'); skin.map = t; t.repeat.set(3, 3); skin.roughness = .38; skin.clearcoat = .35; }
    this.clothes(); this.hands(); this.shoes();
    this.neck = this.sweep(6, 28, skin); this.headG = new THREE.Group(); this.body.add(this.headG); this.head = new Head(spec, this.mats); this.head.g.scale.setScalar(b.head); this.head.g.position.y = .29 * b.head; this.headG.add(this.head.g); if (spec.skinPattern === 'sisik') { const m = skin.clone(); m.map = scaleTex(spec.skin); m.map.repeat.set(5, 3); this.head.skin.mesh.material = m; this.mats.skinFace = m; } this.head.update({ ...REST }, V(), 0); this.head.buildReach();
    this.chestG = new THREE.Group(); this.body.add(this.chestG); this.accessories(); this.hipsG = new THREE.Group(); this.body.add(this.hipsG); this.tail(); this.skateboard();
    this.sHead = new Spring(); this.sHip = new Spring(80, 8);
    this.tall = (this.hipY + this.T + .06 + .635 * b.head) * b.height; this.eye = (this.hipY + this.T + .05 + .275 * b.head) * b.height;
    this.update({ ...REST }, 0, 0);
  }
  sweep(r, s, m, o) { const w = new Sweep(r, s, m, o); this.body.add(w.mesh); return w; }
  clothes() {
    const { top, bottom } = this.spec, sheen = c => ({ sheen: .7, sheenRoughness: .6, sheenColor: new THREE.Color(mix(c, '#ffffff', .45)) });
    const tm = new THREE.MeshPhysicalMaterial({ map: torsoTex(top), roughness: .88, ...sheen(top.color) }); const pat = top.pattern !== 'polos'; const sm = pat ? new THREE.MeshPhysicalMaterial({ map: cloth(top.pattern, top.color, top.accent), roughness: .88, ...sheen(top.color) }) : phys(top.color, { roughness: .88, ...sheen(top.color) });
    const kain = { sarung: () => cloth('kotak', bottom.color, mix(bottom.color, '#ffffff', .55)), jarik: () => cloth('batik', bottom.color, mix(bottom.color, '#f3d9a0', .7)), duyung: () => scaleTex(bottom.color) }[bottom.type]; const bm = kain ? new THREE.MeshPhysicalMaterial({ map: kain(), roughness: .9, ...sheen(bottom.color) }) : phys(bottom.color, { roughness: .9, ...sheen(bottom.color) }); bm.side = THREE.DoubleSide;
    this.topM = sm; this.trim = phys(top.type === 'kemeja' ? mix(top.color, '#ffffff', .18) : mix(top.color, '#000000', .14), { roughness: .9 });
    this.torso = this.sweep(34, 56, tm); this.pelvis = this.sweep(14, 48, bm); if (bottom.type === 'duyung') { bm.roughness = .35; bm.clearcoat = .5; } this.long = ['hoodie', 'jaket', 'kemeja', 'kebaya'].includes(top.type);
    this.sleeve = {}; this.armS = {}; this.legS = {}; this.pants = {}; this.mermaid = bottom.type === 'duyung'; this.dress = ['gaun', 'daster'].includes(top.type) && !this.mermaid; this.skirtT = this.dress ? top.type : { rok: 'rok', sarung: 'sarung', jarik: 'sarung' }[bottom.type] ?? null;
    for (const S of ['L', 'R']) { this.armS[S] = this.sweep(18, 20, this.mats.skin); this.sleeve[S] = this.sweep(26, 24, sm, { uRep: .5, vRep: this.long ? 1 : .5 }); this.legS[S] = this.sweep(18, 22, this.mats.skin); if (!this.skirtT && !this.mermaid) this.pants[S] = this.sweep(26, 28, bm); }
    if (this.mermaid) { this.legS.L.mesh.visible = this.legS.R.mesh.visible = false; this.fishB = this.sweep(34, 40, bm, { uRep: 3, vRep: 4 }); const m = phys(mix(bottom.color, '#ffffff', .12), { roughness: .4, side: THREE.DoubleSide, clearcoat: .4 }); this.fluke = new Grid(12, 60, m, { closed: false }); this.body.add(this.fluke.mesh); }
    if (this.dress) this.pelvis.mesh.material = sm;
    if (this.skirtT) { const m = this.dress ? sm.clone() : bm; m.side = THREE.DoubleSide; this.skirt = this.sweep(20, 72, m, this.skirtT === 'sarung' ? { uRep: 3, vRep: 1.6 } : { uRep: 3, vRep: 1.4 }); }
  }
  hands() {
    this.hand = {}; const m = this.mats.skin;
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, g = new THREE.Group(), palm = new THREE.Mesh(new THREE.SphereGeometry(.05, 26, 20), m); palm.scale.set(.95, 1, .62); palm.position.y = -.035; g.add(palm); const F = [];
      const finger = (x, y, z, len, r, rz) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, z); a.rotation.z = rz; const c = () => { const q = new THREE.Mesh(new THREE.CapsuleGeometry(r, len * .5, 6, 14), m); q.position.y = -len * .25; return q; }; b.position.y = -len * .5; a.add(c(), b); b.add(c()); g.add(a); return { a, b, rz }; };
      F.push(finger(s * .03, -.07, 0, .062, .0175, s * .06), finger(0, -.077, 0, .068, .018, 0), finger(-s * .03, -.07, 0, .058, .017, -s * .06)); const th = finger(s * .038, -.03, .008, .055, .0185, s * .75);
      g.traverse(o => o.castShadow = o.receiveShadow = true); g.scale.setScalar(1.12); this.body.add(g); this.hand[S] = { g, F, th, s };
    }
  }
  shoes() {
    const { type, color } = this.spec.shoes, M = phys(color, { roughness: .6 }), white = phys(type === 'bot' ? mix(color, '#000000', .45) : '#fbf7ee', { roughness: .7 }), skin = this.mats.skin; this.shoe = {};
    const last = (z, w, h, sole) => { const k = clamp((z + .075) / .225), W = Math.sqrt(Math.max(0, 1 - Math.abs(2 * k - 1) ** 3.2)) * lerp(.05, .066, smooth(.1, .75, k)) * w; const H = (lerp(.1, .062, smooth(.25, .75, k)) * Math.sqrt(Math.max(0, 1 - Math.max(0, 2 * k - 1) ** 3)) * Math.sqrt(Math.min(1, k * 9))) * h; return sole ? [W * 1.07, .03] : [W, H]; };
    for (const S of ['L', 'R']) {
      const g = new THREE.Group(); const part = (w, h, m, sole, y0) => { const n = 30, G = new Sweep(n, 32, m); for (let i = 0; i < n; i++) { const z = -.075 + .225 * (.5 - .5 * Math.cos(i / (n - 1) * PI)), [W, H] = last(z, w, h, sole); for (let j = 0; j <= 32; j++) { const a = j / 32 * TAU, c = Math.cos(a), q = Math.sin(a); const x = Math.sign(c) * Math.abs(c) ** (sole ? .55 : .85) * W, y = sole ? Math.sign(q) * Math.abs(q) ** .5 * H * .5 * Math.min(1, W / .03) + H * .5 : Math.max(-.02, q * H); G.set(i, j, x, y0 + y, z * (sole ? 1.03 : 1)); } } g.add(G.done().mesh); };
      if (type === 'sandal') { part(1.05, 1, white, true, 0); part(.86, .62, skin, false, .028); g.add(strand([V(-.062, .03, .055), V(-.045, .068, .05), V(0, .082, .045), V(.045, .068, .05), V(.062, .03, .055)], () => .017, M, { n: 18, segs: 10, flat: .4, hint: V(0, 1, 0) })); }
      else {
        part(1, 1, white, true, 0); part(1, type === 'bot' ? 1.15 : 1, M, false, .024);
        if (type === 'bot') { const c = new Sweep(6, 28, M); c.update([[.06, .06], [.1, .066], [.15, .068], [.165, .072], [.175, .068], [.172, .05]].map(([y, r]) => ({ c: V(0, y, -.018), x: V(1, 0, 0), z: V(0, 0, 1), rx: r, rz: r * 1.08 }))); g.add(c.mesh); }
        else for (let i = 0; i < 3; i++) { const z = .03 + i * .024, y = .024 + last(z, 1, 1)[1] + .001; g.add(strand([V(-.03, y - .008, z), V(0, y + .002, z), V(.03, y - .008, z)], () => .0055, white, { n: 8, segs: 8 })); }
      }
      g.traverse(o => o.castShadow = o.receiveShadow = true); this.body.add(g); this.shoe[S] = g; g.visible = !this.mermaid;
    }
  }
  accessories() { // ditempel di pangkal leher (chestG)
    const { top, extra, hat } = this.spec, g = this.chestG, F = ['hoodie', 'jaket'].includes(top.type) ? .02 : .004, K = lerp(1, this.k, .8), X = phys(extra.color, { roughness: .9, sheen: .7, sheenColor: new THREE.Color(mix(extra.color, '#ffffff', .5)) });
    const loop = (R, Rz, y, r, m, tilt = 0, bulge = 0, flat = 1) => { const n = 64, w = new Sweep(n, 14, m), P = a => V(Math.sin(a) * R, y - Math.cos(a) * tilt, Math.cos(a) * Rz); w.update(Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * TAU, c = P(a), t = V().subVectors(P(a + .05), P(a - .05)).normalize(), x = V().crossVectors(t, V(0, 1, 0)).normalize(), q = r * (1 + bulge * (.5 - .5 * Math.cos(a))); return { c, x, z: V().crossVectors(x, t), rx: q, rz: q * flat }; })); g.add(w.mesh); };
    if (top.type === 'hoodie') { loop(.118 * K, .108, -.02, .03, this.topM, .022, 1.05); for (const s of [1, -1]) { g.add(strand([V(s * .045, -.045, .128), V(s * .05, -.1, .152), V(s * .047, -.16, .158)], () => .0062, phys(top.accent), { n: 10, segs: 8 })); const e = new THREE.Mesh(new THREE.SphereGeometry(.0105, 12, 10), phys(top.accent)); e.position.set(s * .047, -.165, .158); g.add(e); } }
    if (['kaos', 'gaun', 'daster', 'kebaya'].includes(top.type)) loop(.082, .08, -.006, .012, this.trim, .012);
    if (top.type === 'kemeja' || top.type === 'jaket') for (const s of [1, -1]) g.add(strand([V(s * .008, -.05, .118), V(s * .062, -.012, .1), V(s * .1, .012, .02), V(s * .06, .022, -.075), V(0, .024, -.092)], k => .03 * (1 - .25 * k), this.trim, { n: 18, segs: 12, flat: .32, hint: V(0, .5, 1) }));
    if (extra.scarf === 'syal') { loop(.115, .108, .012, .037, X, .014, .1); g.add(strand([V(.05, -.01, .135), V(.066, -.1, .165 + F), V(.07, -.22, .168 + F)], k => .038, X, { n: 14, segs: 14, flat: .38 })); }
    if (extra.scarf === 'dasi') { const m = new THREE.Mesh(new THREE.SphereGeometry(.02, 16, 12), X); m.position.set(0, -.045, .128 + F * 1.5); g.add(m, strand([V(0, -.05, .128 + F * 1.5), V(0, -.13, .156 + F * 1.2), V(0, -.24, .162 + F * 1.2), V(0, -.275, .158 + F * 1.2)], k => k > .85 ? .034 * (1 - k) / .15 + .001 : lerp(.014, .034, k), X, { n: 24, segs: 12, flat: .25 })); }
    if (extra.bag === 'ransel' || extra.skateboard === 'punggung') {
      const X = extra.bag === 'ransel' ? phys(extra.color, { roughness: .9, sheen: .7, sheenColor: new THREE.Color(mix(extra.color, '#ffffff', .5)) }) : phys('#2a2a30', { roughness: .85 }); if (extra.bag === 'ransel') { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30), X), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * Math.abs(v) ** .5; p.setXYZ(i, f(p.getX(i)) * .125 * K, f(p.getY(i)) * .155, f(p.getZ(i)) * .062); } m.geometry.computeVertexNormals(); m.position.set(0, -.2, -.205); g.add(m); const q = m.clone(); q.scale.set(.72, .45, .6); q.position.set(0, -.255, -.25); g.add(q); }
      for (const s of [1, -1]) g.add(strand([V(s * .09 * K, -.06, -.15), V(s * .105 * K, .0, -.05), V(s * .108 * K, -.035, .09 + F), V(s * .115 * K, -.15, .128 + F * 1.6), V(s * (.158 + F) * K, -.27, .07), V(s * .13 * K, -.31, -.14)], () => .017, X, { n: 30, segs: 10, flat: .5, hint: V(1, 0, 0) })); }
    if (hat.type === 'hijab') { const w = new Sweep(12, 56, phys(hat.color, { roughness: .85, sheen: .6, side: THREE.DoubleSide, sheenColor: new THREE.Color(mix(hat.color, '#ffffff', .5)) })); w.update([[-.17, .2, .165], [-.172, .215, .18], [-.15, .213, .178], [-.1, .2, .168], [-.05, .18, .155], [-.01, .155, .14], [.03, .13, .125], [.07, .13, .13], [.11, .15, .15], [.15, .16, .16], [.18, .15, .15], [.2, .1, .1]].map(([y, a, b], i) => ({ c: V(0, y, .004), x: V(1, 0, 0), z: V(0, 0, 1), rx: a * lerp(1, K, i < 5 ? 1 : 0), rz: b }))); g.add(w.mesh); }
    g.traverse(o => o.castShadow = o.receiveShadow = true);
  }
  tail() { const t = this.spec.tail; if (t === 'tidak') return; const m = this.mats.hair; if (t === 'kelinci') { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 4), phys(mix(this.spec.hair.color, '#ffffff', .6), { roughness: 1, sheen: 1 })); s.position.set(0, .06, -.17); s.castShadow = true; this.hipsG.add(s); return; } if (t === 'ikan') { this.tailS = this.sweep(24, 22, this.mats.skin); this.tailF = new Grid(9, 48, phys(mix(this.spec.hair.color, '#ffffff', .16), { roughness: .45, side: THREE.DoubleSide }), { closed: false }); this.body.add(this.tailF.mesh); return; } this.tailS = this.sweep(24, 16, m); }
  /** Ekor bercabang dua: pangkal c, arah f (menjauh dari badan), arah lebar w. */
  flukeShape(G, c, f, w, size, wave = 0) {
    const n = V().crossVectors(f, w).normalize(), S = G.segs, R = G.rows; for (let j = 0; j <= S; j++) { const u = j / S * 2 - 1, a = u * 1.12, L = size * (.62 + .55 * Math.abs(u) ** 1.4 - .1 * Math.cos(u * 34) * .35) * smooth(1.04, .9, Math.abs(u) * .97); for (let i = 0; i < R; i++) { const k = i / (R - 1), q = k * Math.max(.18 * size, L); const p = c.clone().addScaledVector(f, Math.cos(a) * q).addScaledVector(w, Math.sin(a) * q * 1.15).addScaledVector(n, Math.sin(j / S * PI * 14) * .007 * k + wave * k * k); G.set(i, j, p.x, p.y, p.z); } } G.done();
  }
  /** Papan luncur: satu benda yang bisa ditenteng, digendong, atau diinjak (kanal pose "board"). */
  skateboard() {
    const g = this.boardG = new THREE.Group(), c = this.spec.extra.color, deck = phys(c, { roughness: .4, clearcoat: .6, side: THREE.DoubleSide }), grip = phys('#26262c', { roughness: 1 }), wood = phys('#d9a56b', { roughness: .6 }), steel = phys('#c4c8cf', { metalness: .9, roughness: .3 }), wheel = phys('#fbf4e2', { roughness: .5 });
    const LL = .66, slab = (m, y, t, ins) => { const n = 40, G = new Sweep(n, 28, m); G.update(Array.from({ length: n }, (_, i) => { const k = .5 - .5 * Math.cos(i / (n - 1) * PI), z = (k - .5) * (LL - ins * 2), e = Math.abs(z) / (LL / 2), W = (.098 - ins) * Math.pow(Math.max(0, 1 - Math.max(0, (e - .62) / .38) ** 2.6), .5) + .0005, r = .055 * smooth(.62, 1, e) ** 1.2; return { c: V(0, y + r, z), x: V(1, 0, 0), z: V(0, 1, 0), rx: W, rz: Math.min(t, W) }; })); g.add(G.mesh); };
    slab(deck, .064, .0065, 0); slab(wood, .068, .0055, .001); slab(grip, .0735, .003, .004); this.wheels = [];
    for (const z of [-.19, .19]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .06), steel); b.position.set(0, .05, z); const ax = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .16, 10), steel); ax.rotation.z = PI / 2; ax.position.set(0, .032, z); g.add(b, ax); for (const s of [1, -1]) { const w = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.031, .031, .038, 24), wheel), h = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .041, 12), deck), d = new THREE.Mesh(new THREE.BoxGeometry(.012, .042, .02), deck); d.position.x = .014; t.rotation.z = h.rotation.z = d.rotation.z = PI / 2; d.position.set(0, .016, 0); w.add(t, h, d); w.position.set(s * .078, .031, z); g.add(w); this.wheels.push(w); } }
    g.traverse(o => o.castShadow = o.receiveShadow = true); this.body.add(g);
  }
  placeBoard(P, qc, nb, un) { // simpan <-> injak
    const g = this.boardG, st = this.spec.extra.skateboard, b = clamp(P.board), K = lerp(1, this.k, .8); g.visible = st !== 'tidak' || b > .02; if (!g.visible) return;
    const under = V(0, -.077 + P.boardY, 0), qu = eul(P.boardX, 0, P.boardZ), c = V(), q = Q(); let sc = 1;
    if (st === 'punggung') { const z = this.spec.extra.bag === 'ransel' ? -.315 : -.205; c.set(0, -.2, z).applyQuaternion(qc).add(nb); q.copy(qc).multiply(eul(0, 0, .5)).multiply(eul(-PI / 2, 0, 0)); }
    else if (st === 'ditenteng') { const w = this.wrist.L; c.copy(w).add(V(-.055, .03, .02).applyQuaternion(qc)); q.copy(qc).multiply(eul(.12, 0, 0)).multiply(eul(0, 0, PI / 2 + .1)); }
    else { c.copy(under); q.copy(qu); sc = b; }
    const e = smooth(0, 1, b); g.position.copy(c).lerp(under, e); g.quaternion.copy(q).slerp(qu, e); g.scale.setScalar(Math.max(.01, sc)); for (const w of this.wheels) w.rotation.x = P.roll;
  }
  /** Dua ruas (lengan/kaki): kembalikan titik tengah dan target yang terjangkau. */
  ik(a, target, l1, l2, pole) {
    const d = V().subVectors(target, a), D = clamp(d.length(), (l1 + l2) * .24, (l1 + l2) * .998); d.normalize(); const end = a.clone().addScaledVector(d, D); const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize(); return { mid: a.clone().addScaledVector(d, k).addScaledVector(p, h), end, n: V().crossVectors(p, d).normalize(), d };
  }
  /** Lengan yang tidak menembus kepala, rambut, atau topi: titik-titik di tangan dan lengan bawah didorong keluar sampai bebas. */
  clear(S, A, T, pole, toHead, qhead) {
    const P = this.P, l = this.arm * .5, hs = this.spec.body.head, open = 1 - (P[`c${S}`] + P[`i${S}`] + P[`m${S}`]) / 3, tip = P[`i${S}`] < .5 ? 1 : open, o = S === 'L' ? 1 : -1, sl = this.long ? .02 : 0; let K = this.ik(A, T, l, l, pole);
    for (let it = 0; it < 20; it++) {
      const f = V().subVectors(K.end, K.mid).normalize(), push = V(), out = V(); let worst = 0;
      for (const [b, at, r] of [[K.end, .13 * tip + .05, .024], [K.end, .045, .058], [K.end, 0, .045 + sl], [K.mid, l * .66, .044 + sl], [K.mid, l * .33, .048 + sl], [K.mid, 0, .05 + sl]]) {
        const p = toHead(b.clone().addScaledVector(f, at)), d = p.length(), deep = (this.head.reach(p) + r / hs - d) * hs; if (deep <= 0) continue;
        out.copy(p).divideScalar(d || 1); if (out.z < .75) out.x += o * .35; out.applyQuaternion(qhead).normalize(); if (deep > worst) { worst = deep; push.copy(out).multiplyScalar(deep * 1.25); }
      }
      if (worst < .002) break; T = K.end.clone().add(push); pole = pole.clone().addScaledVector(push, 4); K = this.ik(A, T, l, l, pole);
    }
    return K;
  }
  limbRings(a, b, c, n, s0, s1, rows, radius, lip) { // garis tengah dengan siku membulat
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), L = l1 + l2, r = Math.min(l1, l2) * .42, p = V(), t = V(), d1 = V().subVectors(b, a).normalize(), d2 = V().subVectors(c, b).normalize(), out = [];
    const at = q => { const x = q * L; if (x < l1 - r) { p.copy(a).addScaledVector(d1, x); t.copy(d1); } else if (x > l1 + r) { p.copy(b).addScaledVector(d2, x - l1); t.copy(d2); } else { const k = (x - l1 + r) / (2 * r), A = b.clone().addScaledVector(d1, -r), C = b.clone().addScaledVector(d2, r); p.copy(A).multiplyScalar((1 - k) ** 2).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(C, k * k); t.copy(d1).lerp(d2, k).normalize(); } };
    for (let i = 0; i < rows; i++) { let q = s0 + (s1 - s0) * Math.min(1, i / (rows - (lip ? 3 : 1))); at(q); let R = radius(q); if (lip && i === rows - 2) R *= .93; if (lip && i === rows - 1) { at(q - .035); R *= .72; } if (i === 0) R *= .25; if (i === 1) R *= .85; const x = n.clone(); x.addScaledVector(t, -x.dot(t)).normalize(); const z = V().crossVectors(x, t); out.push({ c: p.clone(), x, z, rx: R, rz: R }); } return out;
  }
  update(P, dt = 0, time = 0) {
    const s = this.spec, K = this.k, up = V(0, 1, 0), bd = this.body, B = clamp(P.board); if (s.extra.skateboard === 'ditenteng' && B < 1) { const w = 1 - B, hold = { aLx: .3 + .16 * K, aLy: -.86, aLz: .06, aLs: .2, aLpw: 1, aLpx: -1, aLpy: 0, aLpz: 0, cL: .75, iL: .75, mL: .75, tL: .1, spL: 0 }; P = { ...P }; for (const k in hold) P[k] = lerp(P[k], hold[k], w); } this.P = P;
    bd.position.set(0, P.py + .077 * B, 0); bd.rotation.set(P.rx, P.ry, P.rz, 'YXZ'); bd.scale.set(1 - P.sq * .5, 1 + P.sq, 1 - P.sq * .5);
    // tulang belakang
    const qh = eul(P.hrx, P.hry, P.hrz), qs = eul(P.spx, P.spy, P.spz), qc = qh.clone().multiply(qs), N = 24, C = [], O = [], p = V(P.hipX, this.hipY + P.hipY, P.hipZ);
    for (let i = 0; i <= N; i++) { const q = qh.clone().slerp(qc, smooth(.05, .8, i / N)); O.push(q); C.push(p.clone()); p.addScaledVector(up.clone().applyQuaternion(q), this.T / N); }
    const ring = (v, grow, off = 0) => { const i = clamp(v, 0, 1) * N, a = Math.min(N - 1, Math.floor(i)), c = C[a].clone().lerp(C[a + 1], i - a), q = O[a].clone().slerp(O[a + 1], i - a); if (v < 0 || v > 1) c.addScaledVector(up.clone().applyQuaternion(q), (v < 0 ? v : v - 1) * this.T); const [, w, d] = curve(TORSO, v), kk = lerp(K, 1, smooth(.82, 1, v)), bel = s.body.belly * .075 * Math.exp(-((v - .3) ** 2) / .035), br = 1 + P.br * .035 * Math.exp(-((v - .68) ** 2) / .03); const z = V(0, 0, 1).applyQuaternion(q); c.addScaledVector(z, bel * .7 + off); return { c, x: V(1, 0, 0).applyQuaternion(q), z, rx: Math.max(.001, w * kk + grow + bel * .5) * br, rz: Math.max(.001, d * kk + grow + bel) * br }; };
    const hem = { kaos: .06, hoodie: .02, kemeja: -.02, jaket: .0, gaun: .2, daster: .2, kebaya: -.06 }[s.top.type], fat = { kaos: .014, hoodie: .024, kemeja: .014, jaket: .024, gaun: .01, daster: .024, kebaya: .013 }[s.top.type], R = this.torso.rows;
    this.torso.update(Array.from({ length: R }, (_, i) => { if (i < 2) return ring(hem + .015, fat - .03 + i * .022); const v = lerp(hem, .985, (i - 2) / (R - 3)), puff = s.top.type === 'hoodie' ? .012 * Math.exp(-((v - hem - .13) ** 2) / .006) : 0; return ring(v, fat * lerp(1, .4, smooth(.85, 1, v)) + puff); }));
    this.pelvis.update(Array.from({ length: 14 }, (_, i) => ring(lerp(-.1, .3, i / 13), .006)));
    // leher, kepala, dada
    const nb = C[N], qhead = qc.clone().multiply(eul(P.hx, P.hy, P.hz)), un = up.clone().applyQuaternion(qc), hp = nb.clone().addScaledVector(un, .05);
    this.headG.position.copy(hp); this.headG.quaternion.copy(qhead); this.chestG.position.copy(nb).addScaledVector(un, -.02); this.chestG.quaternion.copy(qc); this.hipsG.position.copy(C[0]); this.hipsG.quaternion.copy(qh);
    this.neck.update(Array.from({ length: 6 }, (_, i) => { const k = i / 5, q = qc.clone().slerp(qhead, k); return { c: nb.clone().addScaledVector(un, lerp(-.06, .13, k)), x: V(1, 0, 0).applyQuaternion(q), z: V(0, 0, 1).applyQuaternion(q), rx: lerp(.07, .06, k), rz: lerp(.07, .06, k) }; }));
    // lengan
    this.wrist = {}; const caps = this.caps = [], hq = qhead.clone().invert(), hc = V(0, .29 * s.body.head, 0).applyQuaternion(qhead).add(hp), toHead = v => v.sub(hc).applyQuaternion(hq).divideScalar(s.body.head);
    for (const S of ['L', 'R']) {
      const o = S === 'L' ? 1 : -1, sh = ring(.835, 0), A = sh.c.clone().addScaledVector(sh.x, o * this.shW), dir = (x, y, z) => V(o * x, y, z).applyQuaternion(qc), T = A.clone().add(dir(P[`a${S}x`], P[`a${S}y`], P[`a${S}z`]).multiplyScalar(this.arm));
      const tl = V().subVectors(T, sh.c).applyQuaternion(qc.clone().invert()); // tangan tidak boleh menembus badan
      if (tl.y < .1 && tl.y > -.36) { const ex = (.165 + fat) * K + .045 + s.body.belly * .04, ez = (.135 + fat) * K + .045 + s.body.belly * .1, e = Math.hypot(tl.x / ex, tl.z / ez); if (e < 1) { const u = tl.x / ex, v = tl.z / ez, side = Math.max(smooth(.3, .75, u * o), smooth(.1, -.2, v)), a = lerp(Math.atan2(u, Math.sqrt(Math.max(0, 1 - u * u))), Math.atan2(o * Math.sqrt(Math.max(0, 1 - v * v)), v), side), k = smooth(1, .93, e); tl.x = lerp(tl.x, Math.sin(a) * ex, k); tl.z = lerp(tl.z, Math.cos(a) * ez, k); T.copy(tl).applyQuaternion(qc).add(sh.c); } }
      const d0 = V().subVectors(T, A).normalize(), pole = dir(.45, -.35, -1).applyAxisAngle(d0, o * P[`a${S}s`]), { mid, end, n } = this.clear(S, A, T, pole, toHead, qhead), rs = q => lerp(.052, .036, smooth(0, .95, q)) * lerp(1, K, .5);
      const cuff = s.top.type === 'hoodie', sEnd = this.long ? .93 : s.top.type === 'gaun' ? .26 : s.top.type === 'daster' ? .33 : .4, puff = { kaos: .02, hoodie: .022, kemeja: .014, jaket: .021, gaun: .024, daster: .034, kebaya: .011 }[s.top.type];
      this.armS[S].update(this.limbRings(A, mid, end, n, sEnd - .1, 1.03, 18, rs)); this.sleeve[S].update(this.limbRings(A, mid, end, n, -.1, sEnd, 26, q => rs(q) + puff * lerp(.6, 1, smooth(0, .3, q)) - (cuff && q > .86 ? .012 : 0) + (cuff ? .007 * Math.exp(-((q - .8) ** 2) / .002) : 0), true));
      { const h = v => toHead(v.clone()), q = 1 / s.body.head; caps.push({ a: h(A), b: h(mid), r: (.062 + puff) * q, o }, { a: h(mid), b: h(end), r: ((this.long ? puff : 0) + .055) * q, o }, { a: h(end), b: h(V().subVectors(end, mid).normalize().multiplyScalar(.12).add(end)), r: .07 * q, o }); }
      const f = V().subVectors(end, mid).normalize(), palm = n.clone().multiplyScalar(o); palm.applyAxisAngle(f, o * P[`a${S}r`]); const w = clamp(P[`a${S}pw`]); if (w > 0) { palm.lerp(dir(P[`a${S}px`], P[`a${S}py`], P[`a${S}pz`]), w); } palm.addScaledVector(f, -palm.dot(f)); if (palm.lengthSq() < 1e-5) palm.crossVectors(f, V(1, 0, .1)); palm.normalize();
      const Y = f.clone().negate(), Xx = V().crossVectors(Y, palm), H = this.hand[S]; H.g.position.copy(end); H.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xx, Y, palm)).multiply(eul(-P[`a${S}b`], 0, 0)); this.wrist[S] = end;
      const cs = [P[`i${S}`], P[`m${S}`], P[`c${S}`]], sp = P[`sp${S}`]; H.F.forEach((F, i) => { F.a.rotation.set(-cs[i] * 1.55, 0, F.rz * (1 + sp * 4)); F.b.rotation.x = -cs[i] * 1.75; }); const t = P[`t${S}`]; H.th.a.rotation.set(-Math.max(0, t) * .9, 0, H.th.rz * (1 - Math.max(0, t) * .55 - Math.min(0, t) * 1.6)); H.th.b.rotation.set(-Math.max(0, t) * .7, 0, -H.s * Math.max(0, t) * .7);
    }
    // kaki
    const knees = [], ankles = [];
    for (const S of ['L', 'R']) {
      const o = S === 'L' ? 1 : -1, A = V(o * this.hipW, .0, 0).applyQuaternion(qh).add(C[0]), T = V(lerp(o * (this.hipW + P[`g${S}x`]), o * P[`g${S}x`], B), this.foot + P[`g${S}y`], P[`g${S}z`]), pole = V(o * P[`g${S}k`], .1, 1).applyAxisAngle(up, P.hry * lerp(.6, 1, B)), l = this.L * .503, { mid, end, n } = this.ik(A, T, l, l, pole), nn = n.clone().negate();
      knees.push(mid); ankles.push(end); const rl = q => lerp(.074, .043, smooth(0, .85, q)) * lerp(1, K, .75), sh = s.shoes.type, short = s.bottom.type === 'pendek' && !this.skirtT, pe = short ? .47 : sh === 'bot' ? .8 : .95;
      this.legS[S].update(this.limbRings(A, mid, end, nn, this.skirtT ? .1 : pe - .1, 1.03, 18, rl)); if (this.pants[S]) this.pants[S].update(this.limbRings(A, mid, end, nn, -.06, pe, 26, q => rl(q) + (short ? .022 : lerp(.012, .02, smooth(.3, 1, q))), true));
      const g = this.shoe[S], pitch = P[`g${S}p`]; g.quaternion.copy(eul(pitch, o * P[`g${S}o`] + P.hry * .15, 0)); g.position.copy(end).add(V(0, -this.foot, .0)); if (pitch > 0) { g.position.y += Math.sin(pitch) * .09; g.position.z += (1 - Math.cos(pitch)) * .09 * 1; }
    }
    if (this.skirt) {
      const t = this.skirtT, len = this.L * (t === 'sarung' ? .9 : t === 'rok' ? .5 : t === 'daster' ? .78 : .62), fl = t === 'sarung' ? .03 : t === 'daster' ? .105 : t === 'rok' ? .13 : .12, v0 = this.dress ? .3 : .24, topR = ring(v0, this.dress ? .012 : .014), n = this.skirt.rows, sway = this.sHip.o.clone().applyQuaternion(Q().setFromEuler(new THREE.Euler(0, this.root.rotation.y + P.ry, 0)).invert()), drop = V(0, -1, 0).applyQuaternion(qh).lerp(V(0, -1, 0), .7).normalize(), full = len + v0 * this.T;
      this.skirt.update(Array.from({ length: n }, (_, i) => {
        if (i < 2) { i = 2; } const k = 1 - (i - 2) / (n - 3), c = topR.c.clone().addScaledVector(drop, full * k), pts = [0, 1].map(j => { const A = V((j ? -1 : 1) * this.hipW, 0, 0).applyQuaternion(qh).add(C[0]), kn = knees[j], an = ankles[j]; return c.y > kn.y ? A.lerp(kn, clamp((A.y - c.y) / Math.max(.01, A.y - kn.y))) : kn.clone().lerp(an, clamp((kn.y - c.y) / Math.max(.01, kn.y - an.y))); });
        const e = smooth(.12, .5, k), mx = (pts[0].x + pts[1].x) / 2, mz = (pts[0].z + pts[1].z) / 2; c.x = lerp(c.x, mx, e * .7) + sway.x * k * k * 1.1; c.z = lerp(c.z, mz, e * .7) + sway.z * k * k * 1.1; const rl = .088 * lerp(1, K, .75);
        return { c, x: topR.x.clone().lerp(V(1, 0, 0), k).normalize(), z: topR.z.clone().lerp(V(0, 0, 1), k).normalize(), rx: Math.max(topR.rx + fl * k ** .8, e * (Math.abs(pts[0].x - pts[1].x) / 2 + rl)), rz: Math.max(topR.rz + fl * k ** .8, e * (Math.abs(pts[0].z - pts[1].z) / 2 + rl)), f: t === 'sarung' ? 0 : k };
      }).map((r, i, a) => i === 0 ? { ...a[2], rx: a[2].rx * .9, rz: a[2].rz * .9, c: a[2].c.clone().add(V(0, .02, 0)) } : r));
      if (t !== 'sarung') { const S = this.skirt.segs; for (let i = 0; i < n; i++) { const k = 1 - Math.max(0, i - 2) / (n - 3); for (let j = 0; j <= S; j++) { const q = (i * (S + 1) + j) * 3, a = j / S * TAU, w = Math.sin(a * 12) * .009 * k; this.skirt.p[q] += Math.sin(a) * w; this.skirt.p[q + 2] += Math.cos(a) * w; } } this.skirt.done(); }
    }
    if (this.mermaid) { // kedua kaki menyatu jadi satu ekor
      const a = C[0], b = knees[0].clone().lerp(knees[1], .5), e = ankles[0].clone().lerp(ankles[1], .5), w = Math.sin(time * 2.4) * .02, k0 = lerp(1, K, .8), pts = [ring(.2, 0).c, a.clone().add(V(0, -.03, 0)), b.add(V(w, 0, .02)), e.clone().lerp(b, .22).add(V(-w, 0, -.015)), e.clone().add(V(0, -.03, -.035))];
      this.fishB.update(strandRings(pts, 34, k => (k < .3 ? lerp(.168, .178, smooth(0, .3, k)) : lerp(.178, .046, smooth(.3, 1, k) ** .85)) * lerp(k0, 1, k), .86, V(0, 0, 1))); const x = V(1, 0, 0).applyAxisAngle(up, P.hry * .5); this.flukeShape(this.fluke, e.clone().add(V(0, -.055, -.03)), V().crossVectors(x, up).setY(-.05).normalize(), x, .36, .11 + Math.sin(time * 2.4) * .03);
    }
    this.placeBoard(P, qc, nb, un);
    // gerak susulan
    this.root.updateMatrixWorld(true); const world = (g, x, y, z) => g.localToWorld(V(x, y, z)); this.sHead.step(world(this.headG, 0, .1, -.35), dt); this.sHip.step(world(this.hipsG, 0, -.2, -.25), dt);
    const qi = this.headG.getWorldQuaternion(Q()).invert(), sway = this.sHead.o.clone().applyQuaternion(qi); this.head.update(P, sway, time, caps);
    if (this.tailF) { const b = V(0, .05, -.1).applyQuaternion(qh).add(C[0]), h = this.sHip.o.clone().applyQuaternion(bd.getWorldQuaternion(Q()).invert()), w = Math.sin(time * 2.6) * .06, pts = [b, b.clone().add(V(w * .2, -.03, -.13)), b.clone().add(V(w * .7 + h.x * .6, -.02 + h.y * .4, -.27)), b.clone().add(V(w * 1.3 + h.x * 1.2, .05 + h.y, -.4 + h.z))]; this.tailS.update(strandRings(pts, 24, k => lerp(.1, .034, k ** .7), 1.05, V(1, 0, 0))); const f = V().subVectors(pts[3], pts[2]).normalize(); this.flukeShape(this.tailF, pts[3].clone().addScaledVector(f, -.02), f, V(0, 1, 0).addScaledVector(f, -f.y).normalize(), .2, w * .3); }
    else if (this.tailS) { const b = V(0, .05, -.12).applyQuaternion(qh).add(C[0]), h = this.sHip.o.clone().applyQuaternion(bd.getWorldQuaternion(Q()).invert()), w = Math.sin(time * 2.1) * .05, fox = s.tail === 'rubah', pts = [b, b.clone().add(V(w * .3, -.02, -.12)), b.clone().add(V(w + h.x * .6, .06, -.24)), b.clone().add(V(w * 2 + h.x * 1.2, .22 + h.y, -.28 + h.z)), b.clone().add(V(w * 3.4 + h.x * 2, .36 + h.y, -.22 + h.z))]; this.tailS.update(strandRings(pts, 24, k => fox ? .1 * Math.sin(PI * (.1 + k * .895)) ** 1.1 + .002 : .03 * Math.sqrt(1 - k ** 6 * .98), 1, V(1, 0, 0))); }
  }
  /** Titik di kepala/dada dalam koordinat dunia, untuk kamera dan tatapan. */
  point(name) { this.root.updateMatrixWorld(true); return name === 'kepala' ? this.head.g.localToWorld(V(0, 0, 0)) : name === 'dada' ? this.chestG.localToWorld(V(0, -.12, 0)) : this.root.localToWorld(V(0, this.tall / this.spec.body.height * .5, 0)); }
  dispose() { this.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; m.map?.dispose(); m.dispose(); } }); this.root.removeFromParent(); }
}
