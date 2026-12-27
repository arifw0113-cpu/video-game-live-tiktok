// Pemutar adegan: naskah JSON -> pose tiap frame. Semuanya fungsi dari waktu, jadi hasil render selalu sama.
import { THREE, V, clamp, lerp, smooth, TAU, rng } from './util.js';
import { REST } from './pose.js';
import { MOTIONS, MOODS, stride } from './motions.js';
import { Character } from './character.js';
const STRIDE = 4 * .2 / .56 * .5; // jarak dunia per siklus kaki saat berjalan (kaki tidak meluncur)
export const SHOTS = { jauh: 2.3, penuh: 1.35, sedang: .78, dekat: .47, wajah: .34 };
export function apply(pose, ch, w = 1) { if (w <= 0) return; for (const k in ch) { if (k[0] === '+') pose[k.slice(1)] += ch[k] * w; else if (k in pose) pose[k] = lerp(pose[k], ch[k], w); } }
/** Suku kata -> bentuk mulut. Dipakai untuk gerak bibir dan suara celoteh. */
export function syllables(text) { const out = []; for (const w of text.toLowerCase().replace(/[^a-zé\s.,!?]/g, '').split(/(\s+|[.,!?]+)/)) { if (!w) continue; if (/^\s+$/.test(w)) { out.push({ v: '', w: .25 }); continue; } if (/[.,!?]/.test(w)) { out.push({ v: '', w: w.includes(',') ? 1.1 : 1.6 }); continue; } for (const m of w.match(/[^aiueoé]*[aiueoé]+(?:ng|[nmrlskth](?![aiueoé]))?/g) ?? [w]) out.push({ v: m.match(/[aiueoé]/)?.[0] ?? 'e', c: m[0], w: 1 }); } while (out.length && !out.at(-1).v) out.pop(); const T = out.reduce((a, s) => a + s.w, 0) || 1; let t = 0; for (const s of out) { s.t = t / T; t += s.w; s.e = t / T; } return out; }
const MOUTH = { a: { open: .72, round: .1 }, i: { open: .24, round: 0, mw: 1.12 }, u: { open: .26, round: 1 }, e: { open: .42, round: .05, mw: 1.05 }, é: { open: .42, round: .05 }, o: { open: .52, round: .85 } };
export const sayDur = text => Math.max(.5, syllables(text).reduce((a, s) => a + s.w, 0) * .165);
export function validate(sc, chars = {}) {
  const e = []; if (!Array.isArray(sc.actors) || !sc.actors.length) e.push('actors: minimal satu pemain'); const ids = new Set(sc.actors?.map(a => a.id));
  if (!(sc.duration > 0 && sc.duration <= 180)) e.push('duration: 0..180 detik');
  for (const a of sc.actors ?? []) { if (typeof a.character === 'string' && !chars[a.character]) e.push(`${a.id}: karakter "${a.character}" tidak ada`); for (const k of a.do ?? []) { const w = `${a.id} detik ${k.t}`; if (!(k.t >= 0)) e.push(`${a.id}: setiap langkah butuh "t"`); if (k.move && !MOTIONS[k.move]) e.push(`${w}: gerak "${k.move}" tidak ada`); if (k.mood && !MOODS[k.mood]) e.push(`${w}: ekspresi "${k.mood}" tidak ada`); if (k.to && !(k.dur > 0)) e.push(`${w}: "to" butuh "dur"`); if (typeof k.look === 'string' && !['kamera', 'depan'].includes(k.look) && !ids.has(k.look)) e.push(`${w}: look "${k.look}" tidak dikenal`); if (k.t > sc.duration) e.push(`${w}: setelah adegan selesai`); } }
  for (const c of sc.camera ?? []) { if (c.shot && !SHOTS[c.shot]) e.push(`kamera detik ${c.t}: shot "${c.shot}" tidak ada`); if (c.on && !ids.has(c.on) && c.on !== 'semua') e.push(`kamera detik ${c.t}: on "${c.on}" tidak dikenal`); }
  return e;
}
export class Actor {
  constructor(def, spec, i = 0) { this.def = def; this.id = def.id; this.c = new Character(spec); this.seed = i * 3.7; this.keys = [...(def.do ?? [])].sort((a, b) => a.t - b.t); this.legs = this.c.spec.body.legs; this.scale = this.c.spec.body.height; this.paths(); this.blinks(); }
  paths() { let p = [...(this.def.at ?? [0, 0])], dist = 0; this.path = []; for (const k of this.keys) if (k.to) { const d = Math.hypot(k.to[0] - p[0], k.to[1] - p[1]); this.path.push({ t: k.t, e: k.t + k.dur, a: p, b: k.to, d, d0: dist, ride: k.move === 'skateboard', run: k.move === 'lari' || d / k.dur > 1.25 ? 1 : 0 }); p = k.to; dist += d; } }
  blinks() { const r = rng(17 + Math.round(this.seed * 10)); this.blink = []; let t = 1 + r() * 1.5; while (t < 200) { this.blink.push(t); t += r() < .15 ? .32 : 2 + r() * 2.8; } }
  /** Pose dan posisi pada waktu t. world = {camera, actors} untuk arah pandang. */
  pose(t, world) {
    const P = { ...REST }, time = t + this.seed; apply(P, MOTIONS.diam.f(time, {}));
    let [x, z] = this.def.at ?? [0, 0], face = (this.def.face ?? 0) * Math.PI / 180;
    for (const k of this.keys) if (k.face !== undefined && t >= k.t) { const to = k.face * Math.PI / 180; face += Math.atan2(Math.sin(to - face), Math.cos(to - face)) * smooth(k.t, k.t + .45, t); }
    for (const w of this.path) { // berjalan ke titik
      if (t < w.t) break; const n = w.e - w.t, q = clamp((t - w.t) / n), r = Math.min(.3, .35 / n), v = 1 / (1 - r), u = q < r ? v * q * q / (2 * r) : q > 1 - r ? 1 - v * (1 - q) ** 2 / (2 * r) : v * (q - r / 2); x = lerp(w.a[0], w.b[0], u); z = lerp(w.a[1], w.b[1], u);
      if (w.d > .02) { const dir = Math.atan2(w.b[0] - w.a[0], w.b[1] - w.a[1]), on = smooth(w.t - .02, w.t + .28, t) * smooth(w.e + .22, w.e - .12, t), turn = smooth(w.t, w.t + .3, t) * smooth(w.e + .3, w.e - .15, t); face += Math.atan2(Math.sin(dir - face), Math.cos(dir - face)) * turn; if (w.ride) { apply(P, MOTIONS.skateboard.f(t - w.t, {}), on); continue; } const len = STRIDE * this.legs * this.scale * (w.run ? 1.45 * .56 / .36 : 1); apply(P, stride(((w.d0 + w.d * u) / len + 1) % 1, this.legs, w.run), on); }
    }
    for (const k of this.keys) if (k.move && !k.to) { const m = MOTIONS[k.move], d = k.dur ?? m.dur ?? 3, l = t - k.t; if (l < 0 || l > d + .3) continue; const w = smooth(0, Math.min(.28, d * .3), l) * smooth(d + .3, d - .05, l); apply(P, m.f(m.loop ? l : Math.min(l * (m.dur ? m.dur / d : 1), m.dur ?? d), { side: k.side ?? 'R', dur: d }), w); }
    for (let i = 0, prev = 0; i < this.keys.length; i++) { const k = this.keys[i]; if (!k.mood || t < k.t) continue; const nx = this.keys.slice(i + 1).find(q => q.mood), w = smooth(k.t, k.t + .22, t) * (nx ? smooth(nx.t + .2, nx.t, t) : 1), moving = this.keys.some(q => ['tertawa', 'nangis', 'kaget'].includes(q.move) && t >= q.t && t < q.t + (q.dur ?? MOTIONS[q.move].dur)); if (!moving) apply(P, MOODS[k.mood].f, w); }
    let voice = 0;
    for (const k of this.keys) if (k.say) { const d = k.dur ?? sayDur(k.say), q = (t - k.t) / d; if (q < 0 || q > 1.03) continue; k._s ??= syllables(k.say); const S = k._s, i = S.findIndex(s => q < s.e), s = S[i]; if (s?.v) { const u = (q - s.t) / (s.e - s.t), w = Math.sin(clamp(u * 1.08) * Math.PI) ** .6, m = MOUTH[s.v]; voice = w; const base = P.smile; apply(P, { open: m.open, round: m.round, mw: m.mw ?? 1, smile: base * .6 }, Math.max(.25, w)); if (k.env) P.open *= .25 + 1.1 * (k.env[Math.floor((t - k.t) * 60)] ?? 0); } else apply(P, { open: .06, round: 0 }, .8); P.hx += Math.sin(q * d * 7) * .025; P.bLy += Math.sin(q * d * 3.1) * .18; P.bRy += Math.sin(q * d * 3.1) * .18; }
    // arah pandang: mata dulu, kepala menyusul
    let look = null; for (const k of this.keys) if (k.look !== undefined && t >= k.t) look = k; const at = look?.look ?? 'kamera';
    if (at !== 'depan' && world) { const T = Array.isArray(at) ? V(...at) : at === 'kamera' ? world.camera : world.actors.find(a => a.id === at)?.eyeAt(t); if (T) { const h = this.c.eye, dx = T.x - x, dz = T.z - z, yaw = Math.atan2(Math.sin(Math.atan2(dx, dz) - face - P.ry), Math.cos(Math.atan2(dx, dz) - face - P.ry)), pit = Math.atan2(h - T.y, Math.hypot(dx, dz)), l = look ? t - look.t : 1, we = smooth(0, .1, l), wh = smooth(.06, .42, l), Y = clamp(yaw, -1.25, 1.25); P.hy += Y * .62 * wh; P.hx += clamp(pit, -.5, .5) * .5 * wh; if (P.gx === 0) P.gx = clamp((Y - Y * .62 * wh) * 1.25 * we, -1, 1); if (P.gy === 0) P.gy = clamp(-pit * .8 * we, -1, 1); } }
    P.gx += Math.sin(Math.floor(time * 1.7) * 12.9) * .035; for (const b of this.blink) if (Math.abs(t - b) < .11) P.lid *= smooth(.02, .1, Math.abs(t - b));
    return { P, x, z, face, voice };
  }
  eyeAt() { return this._eye ?? V(...(([x, z]) => [x, this.c.eye, z])(this.def.at ?? [0, 0])); }
  update(t, dt, world) { const { P, x, z, face, voice } = this.pose(t, world); this.c.root.position.set(x, 0, z); this.c.root.rotation.y = face; this.c.update(P, dt, t + this.seed); this.voice = voice; this._eye = V(x, this.c.eye, z); this.x = x; this.z = z; }
}
export class Player {
  constructor(scene, sc, chars) { this.sc = sc; this.group = new THREE.Group(); scene.add(this.group); this.actors = sc.actors.map((a, i) => new Actor(a, typeof a.character === 'string' ? chars[a.character] : a.character, i)); this.actors.forEach(a => this.group.add(a.c.root)); this.cam = [...(sc.camera ?? [{ t: 0, shot: 'penuh' }])].sort((a, b) => a.t - b.t); this.t = -1; this.eye = V(0, 1, 6); this.world = { camera: this.eye, actors: this.actors }; this.hold = this.cam.map(() => null); }
  /** Posisi kamera untuk satu kunci. */
  frame(k, aspect, t) {
    const on = k.on && k.on !== 'semua' ? this.actors.filter(a => a.id === k.on) : this.actors, tall = Math.max(...on.map(a => a.c.tall)), xs = on.map(a => a.x), zs = on.map(a => a.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, span = Math.max(...xs) - Math.min(...xs) + tall * .62;
    const size = SHOTS[k.shot ?? 'penuh'], head = this.head(on), h = size >= 1 ? tall * .5 : head - tall * (size > .6 ? .125 : size > .4 ? 0 : .015), fov = k.fov ?? 28, H = tall * size * (k.zoom ? 1 / k.zoom : 1), tan = Math.tan(fov * Math.PI / 360), dist = Math.max(H / 2 / tan, (size >= 1 || on.length > 1 ? span : tall * (size > .6 ? .62 : size > .4 ? .53 : .4)) / 2 / tan / aspect / (k.zoom ?? 1)); const lift = size >= 1 ? Math.max(0, 2 * dist * tan - H) * .13 : 0, a = (k.angle ?? 0) * Math.PI / 180, e = (k.height ?? 4) * Math.PI / 180, target = V(cx, h + lift, cz);
    return { target, pos: V(cx + Math.sin(a) * Math.cos(e) * dist, h + lift + Math.sin(e) * dist, cz + Math.cos(a) * Math.cos(e) * dist), fov, dist };
  }
  head(on) { return Math.max(...on.map(a => a.c.eye)); }
  camera(cam, t) {
    let i = 0; while (i < this.cam.length - 1 && this.cam[i + 1].t <= t) i++; const k = this.cam[i], nx = this.cam[i + 1], end = nx?.t ?? this.sc.duration; let f = this.frame(k, cam.aspect, t); const follow = k.follow ?? true; if (!follow) f = this.hold[i] ??= f;
    if (k.blend && i > 0) { const p = this.frame(this.cam[i - 1], cam.aspect, t), w = smooth(k.t, k.t + k.blend, t); f = { target: p.target.lerp(f.target, w), pos: p.pos.lerp(f.pos, w), fov: lerp(p.fov, f.fov, w) }; }
    const q = clamp((t - k.t) / Math.max(.1, end - k.t)), pos = f.pos.clone(); if (k.push) pos.lerp(f.target, k.push * q); if (k.orbit) pos.sub(f.target).applyAxisAngle(V(0, 1, 0), k.orbit * Math.PI / 180 * (q - .5)).add(f.target); if (k.shake) { const s = k.shake * .03 * (1 - q); pos.x += Math.sin(t * 61) * s; pos.y += Math.sin(t * 53 + 1) * s; }
    pos.y = Math.max(.12, pos.y); cam.fov = f.fov; cam.position.copy(pos); cam.lookAt(f.target); cam.updateProjectionMatrix(); this.eye.copy(pos); this.focus = f.target;
  }
  /** Maju ke waktu t. Langkah mundur mengulang simulasi dari awal supaya hasilnya tetap sama. */
  seek(t, cam, step = 1 / 60) { if (t < this.t || this.t < 0) { this.t = 0; for (const a of this.actors) { a.c.sHead.p = a.c.sHip.p = null; a.c.sHead.v.set(0, 0, 0); a.c.sHip.v.set(0, 0, 0); } this.tick(0, 0, cam); } while (t - this.t > 1e-6) { const d = Math.min(step, t - this.t); this.t += d; this.tick(this.t, d, cam); } }
  tick(t, dt, cam) { for (const a of this.actors) a.update(t, dt, this.world); if (cam) this.camera(cam, t); }
  dispose() { this.actors.forEach(a => a.c.dispose()); this.group.removeFromParent(); }
}
