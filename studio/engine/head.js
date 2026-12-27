// Kepala: bentuk, mata, alis, mulut, rambut, telinga, topi. Semua dihitung dari spec.
import { THREE, V, TAU, clamp, lerp, smooth, rng, mix, Grid, Sweep, strand, strandRings } from './util.js';
import { irisTex, blushTex, freckleTex } from './textures.js';
const PI = Math.PI;
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .6, ...o });
export class Head {
  constructor(spec, mats) {
    this.spec = spec; this.mats = mats; this.g = new THREE.Group(); this.dynamic = [];
    const f = spec.face; this.jawTaper = lerp(.02, .36, f.shape); this.cheek = f.cheeks;
    this.skull(); this.eyes(); this.brows(); this.mouth(); this.details(); this.ears(); this.hair(); this.hat(); this.glasses();
  }
  /** Titik permukaan kepala untuk arah satuan (x,y,z). jaw 0..1 menurunkan dagu. */
  pt(x, y, z, jaw = 0, out = V()) {
    let X = x * .345, Y = y * .345, Z = z * (z > 0 ? .315 : .335);
    const dn = clamp(-y), taper = 1 - this.jawTaper * dn * dn * 1.15; X *= taper; if (z < 0) Z *= 1 - .22 * dn;
    const ch = this.cheek * .034 * Math.exp(-((Math.abs(x) - .62) ** 2 + (y + .38) ** 2) / .07) * smooth(-.1, .5, z); X += Math.sign(x) * ch; Z += ch * .7;
    Z += .012 * Math.exp(-(x * x + (y + .8) ** 2) / .05) * (z > 0 ? 1 : 0);
    Y -= jaw * .05 * smooth(.3, .85, dn) * smooth(-.5, .3, z);
    return out.set(X, Y, Z);
  }
  /** Titik di wajah (sisi depan) pada koordinat x,y, diangkat sejauh lift. */
  on(x, y, lift = 0, jaw = 0, out = V()) {
    let dx = x / .345, dy = y / .345;
    for (let i = 0; i < 7; i++) { const l = Math.hypot(dx, dy); if (l > .985) { dx *= .985 / l; dy *= .985 / l; } this.pt(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)), jaw, out); dx += (x - out.x) / .345; dy += (y - out.y) / .345; }
    if (lift) { const n = V(out.x / .12, out.y / .12, out.z / .1).normalize(); out.addScaledVector(n, lift); }
    return out;
  }
  place(o, x, y, lift = 0) { const p = this.on(x, y), a = this.on(x + .01, y), b = this.on(x, y + .01), n = V().crossVectors(a.sub(p), b.sub(p)).normalize(); o.position.copy(p).addScaledVector(n, lift); o.quaternion.setFromUnitVectors(V(0, 0, 1), n); return o; }
  add(m) { m.castShadow = true; m.receiveShadow = true; this.g.add(m); return m; }
  shell(rows, segs, mat, fn, el0 = -PI / 2, el1 = PI / 2) {
    const G = new Grid(rows, segs, mat), p = V();
    for (let i = 0; i < rows; i++) for (let j = 0; j <= segs; j++) { const el = lerp(el0, el1, i / (rows - 1)), az = (j === segs ? 0 : j) / segs * TAU, a = az > PI ? az - TAU : az; this.pt(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el), 0, p); fn(p, a, el); G.set(i, j, p.x, p.y, p.z); }
    return G.done();
  }
  skull() {
    const R = 72, S = 96; this.skin = new Grid(R, S, this.mats.skin); this.g.add(this.skin.mesh); this.jaw = -1; this.shapeSkull(0);
  }
  shapeSkull(jaw) {
    if (Math.abs(jaw - this.jaw) < .004) return; this.jaw = jaw; const { rows, segs } = this.skin, p = V();
    for (let i = 0; i < rows; i++) for (let j = 0; j <= segs; j++) { const el = -PI / 2 + i / (rows - 1) * PI, az = (j === segs ? 0 : j) / segs * TAU; this.pt(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el), jaw, p); this.skin.set(i, j, p.x, p.y, p.z); }
    this.skin.done();
  }
  eyes() {
    const f = this.spec.face, r = .088 * f.eyeSize, X = .128 * f.eyeGap; this.eyeY = -.015; this.eye = [];
    const white = phys('#fffdf8', { roughness: .18, clearcoat: 1, clearcoatRoughness: .08 }), black = phys('#120c0c', { roughness: .12, clearcoat: 1 });
    const lidMat = this.mats.lid, lash = phys(mix(this.spec.hair.color, '#120b0b', .7), { roughness: .5 }), glow = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const iris = f.eye === 'besar' ? new THREE.MeshPhysicalMaterial({ map: irisTex(f.iris), roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }) : null;
    for (const s of [1, -1]) {
      const g = new THREE.Group(), e = { s, g }; this.place(g, s * X, this.eyeY, 0);
      const n = V(0, 0, 1).applyQuaternion(g.quaternion); g.position.addScaledVector(n, -r * .64); g.quaternion.slerp(new THREE.Quaternion(), .55); g.scale.set(1, 1.18, .86);
      if (iris) {
        const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), white));
        const cap = new THREE.SphereGeometry(r * 1.006, 36, 14, 0, TAU, 0, .66); const q = cap.attributes.position, uv = cap.attributes.uv, m = Math.sin(.66) * r * 1.006;
        for (let i = 0; i < q.count; i++) uv.setXY(i, .5 + q.getX(i) / m / 2, .5 - q.getZ(i) / m / 2);
        cap.rotateX(PI / 2); ball.add(new THREE.Mesh(cap, iris)); e.ball = ball; g.add(ball);
        const mk = (T0, T1, m2, k = 1.07) => new THREE.Mesh(new THREE.SphereGeometry(r * k, 40, 20, 0, TAU, T0, T1), m2);
        e.up = mk(0, PI / 2, lidMat); e.lo = mk(PI / 2, PI / 2, this.mats.skin, 1.035); g.add(e.up, e.lo);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.075, r * lerp(.045, .1, f.lashes), 8, 40, PI), lash); rim.rotation.x = PI / 2; e.up.add(rim);
        if (f.lashes > .3) for (let i = 0; i < 3; i++) { const a = lerp(.18, .75, i / 2), d = V(Math.cos(a) * s, 0, Math.sin(a)), c = d.clone().multiplyScalar(r * 1.05); e.up.add(strand([c, c.clone().addScaledVector(d, r * .2).add(V(0, r * .04, 0)), c.clone().addScaledVector(d, r * .34).add(V(0, r * .17, 0))], k => r * .075 * (1 - k * .85), lash, { n: 6, segs: 6, hint: V(0, 1, 0) })); }
      } else { e.dot = new THREE.Mesh(new THREE.SphereGeometry(r * .62, 32, 24), black); e.dot.position.z = r * .42; g.add(e.dot); }
      const hl = (x, y, q) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * q, 16, 12), glow), R2 = iris ? r * 1.0 : r * .6; m.position.set(x * R2, y * R2, Math.sqrt(1 - x * x - y * y) * R2 + (iris ? 0 : r * .42)); m.scale.z = .3; g.add(m); return m; };
      e.hl = [hl(.24, .3, iris ? .17 : .14), hl(-.24, -.24, iris ? .07 : .06)]; this.g.add(g); this.eye.push(e);
      const tear = new THREE.Mesh(new THREE.SphereGeometry(.02, 16, 12), phys('#bfe6ff', { roughness: .05, transparent: true, opacity: .85, clearcoat: 1 })); tear.scale.set(.8, 1.35, .6); tear.visible = false; this.g.add(tear); e.tear = tear; e.X = X;
    }
    this.r = r;
  }
  brows() {
    const f = this.spec.face, mat = phys(mix(this.spec.hair.color, '#1a1010', .25), { roughness: .8 }); this.brow = [1, -1].map(s => { const G = new Sweep(12, 10, mat); this.g.add(G.mesh); G.mesh.castShadow = false; return { s, G }; });
    this.browAt = (s, y, rot) => { const w = .072 * lerp(1, f.eyeSize, .5), cx = .128 * f.eyeGap, base = this.eyeY + this.r * 1.18 + .05; return [0, .33, .66, 1].map(k => { const u = (k - .5) * 2, x = cx + u * w, yy = base + y * .05 + Math.sin(k * PI) * .014 - u * rot * .034; return this.on(s * x, yy, .008); }); };
  }
  mouth() {
    const N = 25, f = this.spec.face; this.mN = N; const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, side: THREE.DoubleSide });
    const mk = (rows, m) => { const G = new Grid(rows, N - 1, m, { closed: false }); this.g.add(G.mesh); G.mesh.castShadow = false; return G; };
    this.mo = { fill: mk(8, std('#5a1420')), tongue: mk(6, std('#e2606a')), teeth: mk(3, std('#fffaf0')), lip: new Sweep(N * 2 - 1, 7, phys(mix(mix(this.spec.skin, '#7a2430', .62), '#d3203f', f.lipstick), { roughness: lerp(.6, .3, f.lipstick) })) };
    this.g.add(this.mo.lip.mesh); this.mo.lip.mesh.castShadow = false;
  }
  shapeMouth(P) {
    const N = this.mN, f = this.spec.face, y0 = -.168, open = clamp(P.open, 0, 1.2), rd = clamp(P.round), jaw = this.jaw;
    const w = .084 * f.mouth * P.mw * (1 + .22 * Math.max(0, P.smile)) * (1 - .52 * rd), H = .125 * open * f.mouth, bow = P.smile * .036, p = lerp(.62, .5, rd), x0 = P.mx * .03;
    const up = [], lo = [], xs = [];
    for (let i = 0; i < N; i++) { const u = -1 + 2 * i / (N - 1), uu = Math.sin(u * PI / 2), arch = Math.pow(Math.max(0, 1 - uu * uu), p), c = y0 + bow * uu * uu - bow * .35 + P.mx * uu * .012; xs.push(x0 + uu * w); up.push(c + arch * H * lerp(.12, .42, rd)); lo.push(c - arch * H * lerp(.88, .58, rd)); }
    const q = V(), strip = (G, a, b, lift) => { for (let r = 0; r < G.rows; r++) for (let i = 0; i < N; i++) { const k = r / (G.rows - 1); this.on(xs[i], lerp(b[i], a[i], k), lift, jaw, q); G.set(r, i, q.x, q.y, q.z); } G.done(); };
    const vis = open > .02; this.mo.fill.mesh.visible = vis; this.mo.teeth.mesh.visible = vis && P.teeth > .05 && open > .08; this.mo.tongue.mesh.visible = vis && open > .2;
    if (vis) {
      strip(this.mo.fill, up, lo, .0025);
      const th = .03 * P.teeth * clamp(open * 3); strip(this.mo.teeth, up, up.map((y, i) => Math.max(lo[i], y - th * Math.min(1, (y - lo[i]) / .02))), .0042);
      const T = P.tongue * H * .5; strip(this.mo.tongue, lo.map((y, i) => { const u = (xs[i] - x0) / w; return Math.min(up[i], y + Math.max(0, (1 - (u / .72) ** 2)) * T); }), lo, .0034);
    }
    const ring = []; for (let i = 0; i < N; i++) ring.push([xs[i], up[i]]); for (let i = N - 2; i >= 0; i--) ring.push([xs[i], lo[i]]);
    const pts = ring.map(([x, y]) => this.on(x, y, .001, jaw)), R = pts.length;
    this.mo.lip.update(pts.map((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(R - 1, i + 1)], t = V().subVectors(b, a); if (t.lengthSq() < 1e-10) t.set(0, 1, 0); t.normalize(); const x = V().crossVectors(t, V(0, 0, 1)); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const e = Math.min(i, R - 1 - i, Math.abs(i - (N - 1))) / 5; const r = .0062 * lerp(.75, 1, clamp(e)) * (1 + .75 * this.spec.face.lipstick * clamp(e)); return { c, x, z: V().crossVectors(x, t), rx: r, rz: r * .8 }; }));
  }
  decal(x, y, w, h, map, color, opacity) {
    const mat = new THREE.MeshStandardMaterial({ map, color, transparent: true, opacity, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), G = new Grid(14, 14, mat, { closed: false });
    for (let i = 0; i < 14; i++) for (let j = 0; j <= 14; j++) { const q = this.on(x + (j / 14 - .5) * w, y + (i / 13 - .5) * h, .0015); G.set(i, j, q.x, q.y, q.z); }
    G.done(); G.mesh.castShadow = false; G.mesh.renderOrder = 1; this.g.add(G.mesh); return G.mesh;
  }
  details() {
    const f = this.spec.face, sk = this.mats.skin, r = .034 * f.nose; const nose = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), this.mats.nose); nose.scale.set(1.12, .88, .95); this.place(nose, 0, -.09, r * .3); this.add(nose);
    const bt = blushTex(); this.blush = [1, -1].map(s => this.decal(s * .19, -.12, .15, .11, bt, mix(this.spec.skin, '#f0405a', .6), f.blush)); this.blush0 = f.blush;
    if (f.freckles > .02) [1, -1].forEach(s => this.decal(s * .125, -.1, .12, .06, freckleTex(s + 5), mix(this.spec.skin, '#6b3416', .6), f.freckles));
    const hair = this.mats.hair, b = f.beard;
    if (b === 'kumis' || b === 'brewok') for (const s of [1, -1]) this.add(strand([this.on(s * .004, -.125, .012), this.on(s * .045, -.124, .016), this.on(s * .09, -.142, .012), this.on(s * .118, -.132, .006)], k => .019 * Math.sin(PI * (.28 + k * .7)) + .001, hair, { n: 14, segs: 12 }));
    if (b === 'janggut') for (const s of [-1, 0, 1]) this.add(strand([this.on(s * .03, -.235, .002), this.on(s * .026, -.275, .018), this.on(s * .02, -.3, .01).add(V(0, -.05 + Math.abs(s) * .015, .02))], k => .034 * Math.sin(PI * (.25 + k * .74)) + .001, hair, { n: 12, segs: 12 }));
    if (b === 'brewok') { const full = true; const G = this.shell(48, 72, hair, (p, a, el) => { const A = Math.abs(a), edge = full ? lerp(-.62, .02, smooth(.35, 1.25, A)) : lerp(-.86, -1.3, smooth(.2, .6, A)), m = smooth(edge + .1, edge - .1, el) * smooth(full ? 1.75 : .75, full ? 1.45 : .5, A); p.multiplyScalar(lerp(.95, 1.075 + .01 * Math.sin(a * 40), m)); }); this.add(G.mesh); }
  }
  ears() {
    const k = this.spec.ears, sk = this.mats.skin, inner = phys(mix(this.spec.skin, '#c4453f', .3), { roughness: .7 }), hijab = this.spec.hat.type === 'hijab'; this.floppy = [];
    if ((k === 'manusia' || k === 'peri') && !hijab) for (const s of [1, -1]) {
      const g = new THREE.Group(), e = new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 18), sk), i = new THREE.Mesh(new THREE.SphereGeometry(.048, 20, 14), inner); e.scale.set(.5, 1, .78); i.scale.set(.35, .85, .7); i.position.set(s * .02, 0, .016); g.add(e, i);
      if (k === 'peri') { const tip = strand([V(0, 0, 0), V(s * .06, .05, -.02), V(s * .16, .13, -.06)], q => .05 * (1 - q) + .002, sk, { n: 12, segs: 14, flat: .55 }); g.add(tip); }
      g.position.set(s * .335, -.04, -.01); g.rotation.set(0, s * -.35, s * -.08); g.traverse(o => o.castShadow = o.receiveShadow = true); this.g.add(g);
    }
    if (this.spec.extra.earrings === 'anting' && !hijab) { const gold = phys('#f0c04a', { metalness: .9, roughness: .22 }); for (const s of [1, -1]) { const x = k === 'manusia' || k === 'peri' ? .352 : .335, a = new THREE.Mesh(new THREE.SphereGeometry(.013, 14, 10), gold), t = new THREE.Mesh(new THREE.TorusGeometry(.03, .0075, 10, 28), gold), p = new THREE.Group(); a.position.y = .03; p.add(a, t); p.position.set(s * x, -.155, .015); p.rotation.y = .5 * s; p.traverse(o => o.castShadow = true); this.g.add(p); this.floppy.push({ g: p, s, rz: 0 }); } }
    if (k === 'sirip' && !hijab) for (const s of [1, -1]) this.fin([[-1.15, .12], [-.62, .2], [-.12, .235], [.38, .215], [.85, .14]], V(s * .325, -.04, -.03), V(s, 0, -.38).normalize(), V(0, 1, 0), s);
    if (k !== 'manusia' && k !== 'peri' && k !== 'sirip') {
      const fur = this.mats.hair, pink = phys('#f2a3a0', { roughness: .8 });
      for (const s of [1, -1]) {
        const g = new THREE.Group(), long = k === 'kelinci', b = k === 'beruang';
        const shape = (m, q, z) => strand(long ? [V(0, -.04, z), V(s * .02, .16, z), V(s * .05, .34, z)] : b ? [V(0, -.03, z), V(0, .04, z), V(0, .1, z)] : [V(0, -.04, z), V(s * .012, .07, z), V(s * .035, .17, z)], t => q * (long ? .062 * Math.sin(PI * (.2 + t * .79)) + .001 : b ? .085 * Math.sqrt(Math.max(0, 1 - t * t)) + .001 : .095 * (1 - t) ** .8 + .003), m, { n: 18, segs: 20, flat: .42 });
        g.add(shape(fur, 1, 0), shape(pink, .66, .022)); const d = V(s * (long ? .32 : .56), .82, .02).normalize(), up = hijab || ['topi', 'kupluk', 'peci', 'helm'].includes(this.spec.hat.type) ? .06 : .02; g.position.copy(this.pt(d.x, d.y, d.z)).multiplyScalar(1 + up); g.rotation.z = -s * (long ? .12 : .42);
        g.traverse(o => o.castShadow = o.receiveShadow = true); this.g.add(g); this.floppy.push({ g, s, long, rz: g.rotation.z });
      }
    }
  }
  /** Sirip: jari-jari sirip [sudut, panjang] dengan selaput bergelombang di antaranya. */
  fin(rays, at, out, up, s = 1, col = this.spec.hair.color) {
    const m = phys(mix(col, '#ffffff', .16), { roughness: .45, side: THREE.DoubleSide, sheen: .4, sheenColor: new THREE.Color('#ffffff') }), M = phys(mix(col, '#0d2b3a', .25), { roughness: .5 }), n = rays.length, dir = a => out.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), g = new THREE.Group(), G = new Grid(7, 48, m, { closed: false }), side = V().crossVectors(out, up);
    for (let j = 0; j <= 48; j++) { const x = j / 48 * (n - 1), i = Math.min(n - 2, Math.floor(x)), k = x - i, a = lerp(rays[i][0], rays[i + 1][0], k), L = lerp(rays[i][1], rays[i + 1][1], k) * (1 - .17 * Math.sin(k * PI)), d = dir(a); for (let r = 0; r < 7; r++) { const p = d.clone().multiplyScalar(r / 6 * L).addScaledVector(side, Math.sin(k * PI) * .012 * r / 6); G.set(r, j, p.x, p.y, p.z); } }
    g.add(G.done().mesh); for (const [a, L] of rays) { const d = dir(a); g.add(strand([V(), d.clone().multiplyScalar(L * .5), d.clone().multiplyScalar(L * 1.03)], k => .013 * (1 - k * .75), M, { n: 8, segs: 8 })); }
    g.position.copy(at); g.traverse(o => o.castShadow = o.receiveShadow = true); this.g.add(g); this.floppy.push({ g, s, rz: 0 }); return g;
  }
  hair() {
    const st = this.spec.hair.style, hat = this.spec.hat.type, M = this.mats.hair; if (hat === 'hijab' || st === 'botak') return;
    if (st === 'sirip') { // jambul sirip dari dahi ke tengkuk
      if (['topi', 'kupluk', 'peci', 'helm'].includes(hat)) return; const m = phys(mix(this.spec.hair.color, '#ffffff', .16), { roughness: .45, side: THREE.DoubleSide }), D = phys(mix(this.spec.hair.color, '#0d2b3a', .25), { roughness: .5 }), n = 8, G = new Grid(7, 84, m, { closed: false }), P = (x, r) => { const k = x / (n - 1), el = lerp(.72, PI + .3, k), i = x - Math.floor(x), L = (.1 + .15 * Math.sin(PI * (.12 + k * .8))) * (1 - .2 * Math.sin(i * PI)), d = V(0, Math.sin(el), Math.cos(el)), b = V(0, d.y * .335, d.z * (d.z > 0 ? .305 : .325)); return b.addScaledVector(d, r * L).add(V(Math.sin(x * PI) * .008 * r, .01 * r, -.07 * r * r)); };
      for (let j = 0; j <= 84; j++) for (let r = 0; r < 7; r++) { const p = P(j / 84 * (n - 1), r / 6); G.set(r, j, p.x, p.y, p.z); } this.add(G.done().mesh); for (let i = 0; i < n; i++) this.add(strand([P(i, 0), P(i, .5), P(i, 1.03)], k => .016 * (1 - k * .7), D, { n: 8, segs: 8 })); return;
    }
    const covered = ['topi', 'kupluk', 'peci', 'helm'].includes(hat), r = rng(11);
    const line = A => A < 1 ? lerp(st === 'cepak' ? .6 : .56, .4, smooth(.2, 1, A)) : A < 1.45 ? lerp(.4, -.08, smooth(1, 1.45, A)) : lerp(-.08, -.72, smooth(1.45, 2.4, A));
    const th = covered ? .035 : { cepak: .055, samping: .12, jabrik: .1, keriting: .1, afro: .3, bob: .11, panjang: .1, kuncir: .07, cepol: .075, mohawk: .022, sanggul: .1, rol: .06 }[st];
    const groove = { cepak: .004, samping: .012, bob: .011, panjang: .011, kuncir: .01, cepol: .01, mohawk: .002 }[st] ?? .006;
    this.add(this.shell(72, 144, M, (p, a, el) => { const A = Math.abs(a), L = line(A), m = smooth(L - .05, L + .16, el), side = st === 'samping' && !covered ? .05 * smooth(-.6, .5, Math.sin(a + .5)) * smooth(.3, .9, el) : 0; p.multiplyScalar(lerp(.93, 1 + th + side + groove * Math.sin(a * 26 + el * 5), m)); if (st === 'samping' && !covered) p.y += .02 * m; }).mesh);
    const scalp = (az, el, k = 1.05) => this.pt(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(k);
    const lock = (az0, el0, az1, el1, k0, k1, w, flat = .5) => this.add(strand([0, .33, .66, 1].map(t => scalp(lerp(az0, az1, t), lerp(el0, el1, t), lerp(k0, k1, t) + Math.sin(t * PI) * .05)), t => w * (Math.sin(PI * (.22 + t * .78)) ** .8) + .001, M, { n: 14, segs: 12, flat, hint: scalp((az0 + az1) / 2, (el0 + el1) / 2).normalize() }));
    if (!covered) {
      if (st === 'samping') for (let i = 0; i < 7; i++) lock(.55 - i * .06, 1.05, .5 - i * .2, .46 + Math.abs(i - 3) * -.015, 1.13, 1.1, .062);
      if (st === 'bob' || st === 'panjang') for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; lock(u * .5, 1.12, u * .82, st === 'bob' ? .3 - Math.abs(u) * .04 : .42 - Math.abs(u) * .2, 1.1, 1.08, .06); }
      if (st === 'kuncir' || st === 'cepol') for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; lock(u * .3, 1.0, .25 + u * .7, .42 - Math.abs(u) * .06, 1.07, 1.07, .05); }
      if (st === 'jabrik') { for (let i = 0; i < 46; i++) { const k = (i + .5) / 46, el = Math.asin(lerp(1, .02, k)), az = i * 2.39996, a = Math.atan2(Math.sin(az), Math.cos(az)); if (el < line(Math.abs(a)) + .05) continue; const b = scalp(a, el, 1.02), n = b.clone().normalize(), t = b.clone().addScaledVector(n, .13 + r() * .06).add(V(0, .06, Math.cos(a) > 0 ? .05 : -.02)); this.add(strand([b, b.clone().lerp(t, .55).addScaledVector(n, .02), t], q => .062 * (1 - q) ** .75 + .001, M, { n: 9, segs: 10 })); } }
      if (st === 'sanggul') { for (const s of [1, -1]) for (let i = 0; i < 4; i++) lock(s * (.1 + i * .1), .62 + i * .05, s * (1.25 + i * .1), .35 + i * .12, 1.05, 1.08, .075); const b = new THREE.Mesh(new THREE.SphereGeometry(.15, 32, 24), M); b.scale.set(1.12, .92, .8); b.position.copy(scalp(PI, .22, 1.3)); this.add(b); const gold = phys('#f0c04a', { metalness: .85, roughness: .25 }); for (const s of [1, -1]) { const p = V(s * .11, b.position.y + .1, b.position.z), q = V(s * .22, b.position.y + .2, b.position.z + .02); this.add(strand([p, q], () => .009, gold, { n: 4, segs: 8 })); const o = new THREE.Mesh(new THREE.SphereGeometry(.024, 16, 12), gold); o.position.copy(q); this.add(o); } }
      if (st === 'rol') { // rol rambut: satu di dahi, dua baris ke belakang, dua di samping
        const pk = phys('#f07fa6', { roughness: .55 }), band = phys(mix('#f07fa6', '#ffffff', .55), { roughness: .5 }); for (const [az, el, L, R] of [[0, .72, .23, .068], [0, 1.2, .25, .07], [PI, 1.32, .25, .07], [PI, .85, .24, .068], [PI, .35, .22, .066], [1.22, .72, .17, .06], [-1.22, .72, .17, .06], [1.75, .3, .16, .057], [-1.75, .3, .16, .057]]) {
          const c = scalp(az, el, 1.1), nn = c.clone().normalize(), ax = Math.abs(Math.sin(az)) < .1 ? V(1, 0, 0) : V().crossVectors(V(0, 1, 0), nn).normalize(), q = new THREE.Group(); const wrap = new THREE.Mesh(new THREE.CapsuleGeometry(R * 1.04, L * .5, 8, 24), M), tube = new THREE.Mesh(new THREE.CylinderGeometry(R * .8, R * .8, L * 1.12 + R * .4, 24), pk); q.add(wrap, tube); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(R * .76, R * .17, 8, 24), pk); e.rotation.x = PI / 2; e.position.y = s * (L * .56 + R * .2); q.add(e); const o = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, R * .1, 8, 28), band); o.rotation.x = PI / 2; o.position.y = s * L * .16; q.add(o); }
          q.quaternion.setFromUnitVectors(V(0, 1, 0), ax); q.position.copy(c).addScaledVector(nn, R * .55); q.traverse(o => o.castShadow = o.receiveShadow = true); this.g.add(q);
        }
      }
      if (st === 'mohawk') for (let i = 0; i < 11; i++) { const el = lerp(.62, PI + .35, i / 10), b = V(0, Math.sin(el) * .345, Math.cos(el) * .32), n = b.clone().normalize(), t = b.clone().addScaledVector(n, .2 + .05 * Math.sin(i / 10 * PI)).add(V(0, .02, -.05)); this.add(strand([b, b.clone().lerp(t, .5).addScaledVector(n, .02), t], q => .06 * (1 - q) ** .6 + .001, M, { n: 9, segs: 10, flat: .75 })); }
      if (st === 'keriting' || st === 'afro') {
        const af = st === 'afro', n = af ? 190 : 150, rad = af ? .075 : .062, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(rad, 3), M, n), m = new THREE.Matrix4(); let c = 0;
        for (let i = 0; i < n; i++) { const el = Math.asin(1 - 2 * (i + .5) / n), az = i * 2.39996, a = Math.atan2(Math.sin(az), Math.cos(az)); if (el < line(Math.abs(a)) + .04) continue; const q = scalp(a, el, af ? 1.27 : 1.09), z = .85 + r() * .35; m.compose(q, new THREE.Quaternion(), V(z, z, z)); im.setMatrixAt(c++, m); }
        im.count = c; this.add(im);
      }
      if (st === 'cepol') for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.105, 28, 20), M); b.position.copy(scalp(s * 1.5, .92, 1.27)); this.add(b); }
    }
    if (st === 'bob' || st === 'panjang') this.curtain(st === 'bob' ? .2 : .52, st === 'bob', M);
    if (st === 'kuncir') { const G = new Sweep(18, 16, M); this.g.add(G.mesh); const base = covered ? scalp(PI, -.1, 1.05) : scalp(PI, .55, 1.08), tie = new THREE.Mesh(new THREE.TorusGeometry(.045, .018, 10, 24), phys(this.spec.top.color)); tie.position.copy(base).add(V(0, .015, -.03)); tie.rotation.x = -.7; this.add(tie); this.dynamic.push(w => { const p = [base, base.clone().add(V(w.x * .1, .05, -.1)), base.clone().add(V(w.x * .5, -.1 + w.y * .3, -.19 + w.z * .4)), base.clone().add(V(w.x * 1.1, -.3 + w.y * .4, -.17 + w.z)), base.clone().add(V(w.x * 1.5, -.46 + w.y * .4, -.1 + w.z * 1.4))]; G.update(strandRings(p, 18, k => k < .06 ? .035 : .082 * Math.sin(PI * (.16 + k * .84)) ** .7 + .001, 1, V(1, 0, 0))); }); }
  }
  curtain(len, bob, M) { // tirai rambut dari telinga ke telinga lewat belakang
    const R = 16, S = 60, m = M.clone(); m.side = THREE.DoubleSide; const G = new Grid(R, S, m, { closed: false }); this.g.add(G.mesh); this.tirai = G; const p = V(), d = V(), c = V();
    this.dynamic.push((w, arms) => {
      for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) {
        const t = 1 - i / (R - 1), a = lerp(1.12, TAU - 1.12, j / S), edge = Math.min(j, S - j) / S, top = .12; this.pt(Math.sin(a) * Math.cos(top), Math.sin(top), Math.cos(a) * Math.cos(top), 0, p);
        const k = 1.075 + .06 * smooth(0, .4, t) - .05 * smooth(.88, 1, t) + (bob ? .1 * Math.sin(t * PI * .8) - .12 * t * t : .05 * Math.sin(t * PI) - .1 * t) + .013 * Math.sin(a * 24 + t * 2), s = t * t;
        p.set(p.x * k + w.x * s, p.y - (len + .06) * t + (bob ? .03 * smooth(.12, 0, edge) * t : .1 * smooth(.18, 0, edge) * t) + Math.abs(w.x) * s * .1, p.z * k * (1 - (bob ? .1 : .22) * t) + w.z * s);
        for (let u = arms.length ? 4 : 0; u--;) for (const A of arms) { // rambut tersibak di balik lengan yang terangkat, dan menutupi lengan yang ada di belakang punggung
          d.subVectors(A.b, A.a); c.copy(A.a).addScaledVector(d, clamp(d.dot(V().subVectors(p, A.a)) / d.lengthSq())); d.subVectors(p, c); const l = d.length(); if (l > A.r * 1.9) continue;
          const q = u ? smooth(A.r * 1.9, A.r, l) : l < A.r ? 1 : 0; if (u) { d.x -= A.o * A.r * .9 * smooth(-.12, .0, c.z); d.z -= A.r * lerp(1.6, .9, smooth(-.12, 0, c.z)); } d.normalize().multiplyScalar(Math.max(l, A.r)).add(c); p.lerp(d, q);
        }
        G.set(i, j, p.x, p.y, p.z);
      } G.done();
    });
  }
  hat() {
    const { type, color } = this.spec.hat, M = phys(color, { roughness: .85, sheen: .6, sheenColor: new THREE.Color(mix(color, '#ffffff', .5)), side: THREE.DoubleSide }), D = phys(mix(color, '#000000', .25), { roughness: .85, side: THREE.DoubleSide });
    const ring = (y, rx, rz, tilt = 0, z = 0) => ({ c: V(0, y, z), x: V(1, 0, 0), z: V(0, Math.sin(tilt), Math.cos(tilt)), rx, rz });
    if (type === 'topi' || type === 'kupluk') {
      const cap = type === 'topi', L = cap ? .5 : .46; this.add(this.shell(30, 80, M, (p, a, el) => { p.multiplyScalar(1.1 + (cap ? .02 : .04 + .008 * Math.sin(a * 30) * smooth(1.5, 1, el)) * smooth(L, 1, el)); if (Math.abs(a) > 1) p.y -= .06 * smooth(1, 2.2, Math.abs(a)) * smooth(1.3, L, el); }, L, PI / 2).mesh);
      if (cap) { const G = new Grid(10, 40, D, { closed: false }); for (let i = 0; i < 10; i++) for (let j = 0; j <= 40; j++) { const a = lerp(-1.02, 1.02, j / 40), k = i / 9, b = this.pt(Math.sin(a) * Math.cos(L), Math.sin(L), Math.cos(a) * Math.cos(L)).multiplyScalar(1.095), e = Math.cos(a / 1.02 * PI / 2) ** .55; G.set(9 - i, j, b.x * (1 + .05 * k), b.y - .075 * k * e + .02 * Math.cos(a * 1.5), b.z + .19 * k * e); } G.done(); this.add(G.mesh); const bt = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 10), D); bt.position.y = .392; this.add(bt); }
      else { const pts = []; const G = new Sweep(80, 12, D); for (let j = 0; j < 80; j++) { const a = j / 79 * TAU, e = L + .02, b = this.pt(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(1.11); const A = Math.min(a, TAU - a); if (A > 1) b.y -= .06 * smooth(1, 2.2, A); pts.push(b); } G.update(pts.map((c, i) => { const t = V().subVectors(pts[(i + 1) % 79], pts[(i + 78) % 79]).normalize(), x = V(0, 1, 0), z = V().crossVectors(x, t).normalize(); return { c, x, z, rx: .05, rz: .024 }; })); this.add(G.mesh); const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(.075, 4), phys(mix(color, '#ffffff', .75), { roughness: 1, sheen: 1 })); pom.position.y = .44; this.add(pom); }
    }
    if (type === 'helm') { // helm sepeda/skate: batok, lis, lubang angin, tali dagu
      const L = A => lerp(.4, -.02, smooth(.75, 1.5, A)) - .16 * smooth(1.9, 2.8, A), at = (a, el, k, y = 0) => { const p = this.pt(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(k); p.y += y; return p; }, hard = phys(color, { roughness: .28, clearcoat: 1, clearcoatRoughness: .1, side: THREE.DoubleSide });
      const G = new Grid(34, 96, hard); for (let i = 0; i < 34; i++) for (let j = 0; j <= 96; j++) { const a0 = (j % 96) / 96 * TAU, a = a0 > PI ? a0 - TAU : a0, k = i / 33, el = lerp(L(Math.abs(a)), PI / 2, k), p = at(a, el, 1.15 + .035 * smooth(0, .5, k)); G.set(i, j, p.x, p.y, p.z); } G.done(); this.add(G.mesh);
      const rim = new Sweep(97, 12, D), pts = Array.from({ length: 97 }, (_, j) => { const a0 = (j % 96) / 96 * TAU, a = a0 > PI ? a0 - TAU : a0; return at(a, L(Math.abs(a)), 1.14); }); rim.update(pts.map((c, i) => { const t = V().subVectors(pts[(i + 1) % 96], pts[(i + 95) % 96]).normalize(), z = V(c.x, 0, c.z).normalize(), x = V().crossVectors(t, z).normalize(); return { c, x, z, rx: .021, rz: .021 }; })); this.add(rim.mesh);
      const hole = phys('#17171c', { roughness: .8 }), st = phys(mix(color, '#ffffff', .82), { roughness: .35, clearcoat: 1 }); for (const a of [-.62, .62, PI - .62, PI + .62]) this.add(strand([at(a, .72, 1.185), at(a, .92, 1.19), at(a, 1.1, 1.19)], k => .034 * Math.sin(PI * (.12 + k * .76)), hole, { n: 14, segs: 12, flat: .3, hint: at(a, .92, 1).normalize() }));
      this.add(strand(Array.from({ length: 9 }, (_, i) => { const e = lerp(.52, PI - .3, i / 8), d = V(0, Math.sin(e), Math.cos(e)); return at(d.z > 0 ? 0 : PI, Math.asin(d.y), 1.178); }), () => .034, st, { n: 40, segs: 12, flat: .32, hint: V(0, 0, 1) }));
      const web = phys('#2a2a30', { roughness: .8 }); this.add(strand(Array.from({ length: 13 }, (_, i) => { const a = lerp(-1, 1, i / 12) * 2.02, p = V(Math.sin(a), -Math.cos(a), .26).normalize(); return this.pt(p.x, p.y, p.z).multiplyScalar(1.045 + .055 * smooth(1.4, 2.02, Math.abs(a))); }), () => .0125, web, { n: 48, segs: 8, flat: .6 })); const bk = new THREE.Mesh(new THREE.CapsuleGeometry(.016, .035, 6, 12), D); bk.rotation.z = PI / 2; bk.position.copy(this.pt(0, -.968, .25)).multiplyScalar(1.05); this.add(bk);
    }
    if (type === 'peci') { const G = new Sweep(12, 64, phys(color, { roughness: .95, sheen: 1, sheenColor: new THREE.Color(mix(color, '#ffffff', .3)) })); const p = [[.17, .33], [.168, .338], [.19, .34], [.25, .333], [.31, .325], [.36, .318], [.385, .312], [.393, .303], [.394, .295], [.386, .27], [.383, .15], [.383, .001]]; G.update(p.map(([y, r]) => ring(y, r, r * .98, .12, -.01))); this.add(G.mesh); }
    if (type === 'hijab') {
      this.add(this.shell(80, 120, M, (p, a, el) => { const x = p.x / .262, y = (p.y + .015) / .285, d = p.z > 0 ? Math.hypot(x, y) : 9; p.multiplyScalar(lerp(.9, 1.1 + .008 * Math.sin(el * 26 + Math.abs(a) * 5) * smooth(1, 1.6, d), smooth(.93, 1.05, d))); }).mesh);
      const n = 72, G = new Sweep(n, 10, D), pts = Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * TAU; return this.on(Math.sin(a) * .258, -.015 + Math.cos(a) * .28, .014); }); G.update(pts.map((c, i) => { const t = V().subVectors(pts[(i + 1) % (n - 1)], pts[(i + n - 2) % (n - 1)]).normalize(), x = V().crossVectors(t, V(0, 0, 1)).normalize(); return { c, x, z: V().crossVectors(x, t), rx: .017, rz: .019 }; })); this.add(G.mesh);
    }
    if (type === 'headphone') { const R = this.spec.hair.style === 'afro' ? .47 : .405, band = new THREE.Mesh(new THREE.TorusGeometry(R, .024, 12, 48, PI), M); band.position.y = .02; this.add(band); for (const s of [1, -1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.085, .095, .06, 32), M), b = new THREE.Mesh(new THREE.TorusGeometry(.068, .028, 12, 32), D); a.rotation.z = PI / 2; a.position.set(s * (R + .005), -.02, 0); b.rotation.y = PI / 2; b.position.set(s * (R - .03), -.02, 0); this.add(a); this.add(b); } }
    if (type === 'mahkota') { const G = new Grid(6, 80, phys(color, { metalness: .85, roughness: .25, side: THREE.DoubleSide })); for (let i = 0; i < 6; i++) for (let j = 0; j <= 80; j++) { const a = j / 80 * TAU, k = i / 5, spike = Math.abs(((j / 80 * 6) % 1) - .5) * 2, r = .235 + k * .03; G.set(i, j, Math.sin(a) * r, .3 + k * (.07 + .1 * spike), Math.cos(a) * r - .02); } G.done(); this.add(G.mesh); }
  }
  /** Peta jarak terluar kepala (rambut, topi, telinga) per arah, dihitung dari mesh yang sudah jadi. Dipakai supaya tangan tidak menembus. */
  buildReach() {
    const W = 48, H = 24, R = this.map = new Float32Array(W * H), v = V(), m = new THREE.Matrix4(), I = new THREE.Matrix4(); this.g.updateMatrixWorld(true); const inv = this.g.matrixWorld.clone().invert();
    const put = low => { const r = v.length(); if (r < .01 || v.y < low) return; const i = Math.min(H - 1, Math.floor((Math.asin(clamp(v.y / r, -1, 1)) / PI + .5) * H)), j = Math.floor(((Math.atan2(v.x, v.z) / TAU + 1) % 1) * W) % W; R[i * W + j] = Math.max(R[i * W + j], r); };
    this.g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld); for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) { if (o.isInstancedMesh) o.getMatrixAt(q, I); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.isInstancedMesh) v.applyMatrix4(I); v.applyMatrix4(m); put(o === this.tirai?.mesh ? -.12 : -.36); } } });
    for (let j = 0; j < W; j++) for (let i = 0; i < H; i++) if (!R[i * W + j]) R[i * W + j] = .3;
  }
  /** Jarak terluar ke arah p (koordinat kepala). */
  reach(p) {
    const W = 48, H = 24, r = p.length() || 1, y = (Math.asin(clamp(p.y / r, -1, 1)) / PI + .5) * H - .5, x = ((Math.atan2(p.x, p.z) / TAU + 1) % 1) * W - .5, i = Math.floor(y), j = Math.floor(x), a = y - i, b = x - j, at = (i, j) => this.map[clamp(i, 0, H - 1) * W + (j + W) % W];
    return lerp(lerp(at(i, j), at(i, j + 1), b), lerp(at(i + 1, j), at(i + 1, j + 1), b), a);
  }
  glasses() {
    const k = this.spec.extra.glasses; if (k === 'tidak') return; const f = this.spec.face, X = .13 * f.eyeGap, r = Math.max(.1, this.r * 1.22), dark = k === 'hitam', M = phys(dark ? '#17171c' : this.spec.extra.color, { roughness: .25, clearcoat: 1 });
    const z = this.on(X * .5, this.eyeY).z + .062, g = new THREE.Group(); g.position.set(0, this.eyeY, z);
    for (const s of [1, -1]) {
      const pts = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, c = Math.cos(a), q = Math.sin(a), n = k === 'bulat' ? 2 : 3.6; return V(s * X + Math.sign(c) * Math.abs(c) ** (2 / n) * r * 1.08, Math.sign(q) * Math.abs(q) ** (2 / n) * r * (k === 'bulat' ? 1.06 : .9), -.022 * Math.abs(c)); });
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, .0095, 10, true), M); g.add(t);
      const sh = new THREE.Shape(pts.slice(0, 40).map(p => new THREE.Vector2(p.x, p.y))), lens = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshPhysicalMaterial({ color: dark ? '#14141a' : '#dff2ff', transparent: true, opacity: dark ? .93 : .1, roughness: .05, clearcoat: 1, side: THREE.DoubleSide })); lens.position.z = -.008; lens.userData.noShadow = true; g.add(lens);
      g.add(strand([V(s * (X + r * 1.08), .02, -.02), V(s * .33, .02, -.09), V(s * .372, .01, -z + .02)], () => .0085, M, { n: 10, segs: 8 }));
    }
    g.add(strand([V(-X + r * 1.05, .012, -.012), V(0, .03, .004), V(X - r * 1.05, .012, -.012)], () => .0085, M, { n: 10, segs: 8 })); g.traverse(o => { if (o.isMesh) o.castShadow = !o.userData.noShadow; }); this.g.add(g);
  }
  update(P, sway, time, arms = []) {
    this.shapeSkull(clamp(P.open)); this.shapeMouth(P);
    for (const e of this.eye) {
      const wink = e.s > 0 ? P.winkL : P.winkR, open = clamp(P.lid * (1 - wink), 0, 1.25), low = clamp(P.lidLow + wink * .35);
      if (e.ball) { e.ball.rotation.set(-clamp(P.gy, -1, 1) * .42, clamp(P.gx, -1, 1) * .5, 0); const u = lerp(-.42, 1.12, Math.min(1, open / 1.05)) + Math.max(0, open - 1.05); e.up.rotation.set(-u, 0, e.s * P.lidTilt * -.3, 'ZXY'); e.lo.rotation.x = lerp(1.02, .3, Math.max(low, clamp(1 - open * 2.2))); const show = open > .32; e.hl[0].visible = show && open > .55; e.hl[1].visible = open > .25 && low < .6; e.ball.children[1].scale.setScalar(1); }
      else { const h = Math.max(.1, Math.min(1, open * 1.15)) * (1 - low * .3); e.dot.scale.set(1 + (1 - h) * .15, h, 1); e.dot.position.x = P.gx * this.r * .2; e.dot.position.y = P.gy * this.r * .2; e.hl.forEach(m => m.visible = h > .6); }
      const T = P.tear; e.tear.visible = T > .05; if (T > .05) { const k = (time * .9 + (e.s > 0 ? 0 : .5)) % 1, q = this.on(e.s * (e.X + .035 + k * .03), this.eyeY - this.r * .95 - k * .2, .008); e.tear.position.copy(q); e.tear.scale.setScalar(T * Math.sin(Math.min(1, k * 4) * PI / 2)).multiply(V(.8, 1.35, .6)); }
    }
    for (const b of this.brow) { const L = b.s > 0; const w = this.spec.face.brow; b.G.update(strandRings(this.browAt(b.s, L ? P.bLy : P.bRy, (L ? P.bLr : P.bRr)), 12, k => .0135 * w * Math.sqrt(Math.min(1, k * 12, (1 - k) * 12)) * lerp(1, .55, k) + .0002, .7)); }
    for (const m of this.blush) { m.material.opacity = clamp(this.blush0 + P.blush); m.visible = m.material.opacity > .01; }
    for (const f of this.floppy) { f.g.rotation.z = f.rz + sway.x * (f.long ? 1.6 : .7); f.g.rotation.x = -sway.z * (f.long ? 1.8 : .7) + sway.y * .4; }
    for (const d of this.dynamic) d(sway, arms);
  }
}
