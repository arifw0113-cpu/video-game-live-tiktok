import * as THREE from './lib/three.module.min.js';
export { THREE };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Nilai acak yang selalu sama untuk seed yang sama. */
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** Keyframe: [[waktu, nilai], ...] dengan ease in-out. */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t));
  return keys[keys.length - 1][1];
}
export const mix = (hex, other, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(other), k).getHexString();

/** Kisi permukaan (baris x kolom melingkar) yang bisa dihitung ulang tiap frame. */
export class Grid {
  constructor(rows, segs, material, { uRep = 1, vRep = 1, closed = true } = {}) {
    this.rows = rows; this.segs = segs; this.closed = closed;
    const n = rows * (segs + 1), g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(n * 2);
    this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3);
    for (let i = 0; i < rows; i++) for (let j = 0; j <= segs; j++) {
      const k = i * (segs + 1) + j; uv[k * 2] = j / segs * uRep; uv[k * 2 + 1] = i / (rows - 1) * vRep;
      if (i < rows - 1 && j < segs) idx.push(k, k + 1, k + segs + 1, k + 1, k + segs + 2, k + segs + 1);
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(i, j, x, y, z) { const k = (i * (this.segs + 1) + j) * 3; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; }
  done() {
    const { rows, segs, p, n, closed } = this, w = segs + 1;
    for (let i = 0; i < rows; i++) for (let j = 0; j <= segs; j++) {
      const jl = j > 0 ? j - 1 : closed ? segs - 1 : 0, jr = j < segs ? j + 1 : closed ? 1 : segs;
      const iu = Math.min(rows - 1, i + 1), id = Math.max(0, i - 1);
      const a = (i * w + jl) * 3, b = (i * w + jr) * 3, c = (id * w + j) * 3, d = (iu * w + j) * 3, k = (i * w + j) * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z);
      if (l < 1e-12) { // kutub: pinjam arah dari tetangga
        const s = i === 0 ? 1 : -1; x = s * (p[c] - p[d]); y = s * (p[c + 1] - p[d + 1]); z = s * (p[c + 2] - p[d + 2]);
        const m = Math.hypot(x, y, z) || 1; n[k] = x / m * s; n[k + 1] = y / m * s; n[k + 2] = z / m * s;
      } else { n[k] = x / l; n[k + 1] = y / l; n[k + 2] = z / l; }
    }
    const at = this.mesh.geometry.attributes; at.position.needsUpdate = at.normal.needsUpdate = true;
    return this;
  }
}
/** Tabung mengikuti cincin {c, x, z, rx, rz}. Kolom 0 ada di depan (+z). */
export class Sweep extends Grid {
  update(rings) {
    for (let i = 0; i < this.rows; i++) {
      const r = rings[i];
      for (let j = 0; j <= this.segs; j++) {
        const a = j / this.segs * TAU, s = Math.sin(a) * r.rx, c = Math.cos(a) * r.rz;
        this.set(i, j, r.c.x + r.x.x * s + r.z.x * c, r.c.y + r.x.y * s + r.z.y * c, r.c.z + r.x.z * s + r.z.z * c);
      }
    }
    return this.done();
  }
}
/** Untai rambut/ekor: tabung melengkung lewat beberapa titik dengan jari-jari menurut fungsi. */
export function strandRings(pts, n, radius, flat = 1, hint = V(0, 0, 1)) {
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0], pts[1]), out = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), c = curve.getPoint(k), t = curve.getTangent(k);
    const x = V().crossVectors(t, hint); if (x.lengthSq() < 1e-4) x.crossVectors(t, V(1, 0, .01)); x.normalize();
    const z = V().crossVectors(x, t).normalize(), r = Math.max(1e-4, radius(k));
    out.push({ c, x, z, rx: r, rz: r * flat });
  }
  return out;
}
export const strand = (pts, radius, mat, { n = 10, segs = 10, flat = 1, hint } = {}) => new Sweep(n, segs, mat).update(strandRings(pts, n, radius, flat, hint)).mesh;
