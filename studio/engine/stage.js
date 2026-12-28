// Panggung: cahaya, lantai, latar. build(name, warna) mengembalikan grup yang siap dipakai.
import { THREE, V, lerp, rng, mix, TAU, Grid } from './util.js';
import { gradientTex } from './textures.js';
export const SETS = { studio: 'Studio polos', taman: 'Taman', kamar: 'Kamar', panggung: 'Panggung' };
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o });
function envScene(warm) { // lingkungan pantulan: softbox buatan
  const s = new THREE.Scene(), box = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ color: warm ? '#8f8a8c' : '#5a5570', side: THREE.BackSide })); s.add(box);
  const l = (x, y, z, w, h, k, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  l(5, 5, 5, 5, 5, 7, '#fff1de'); l(-6, 3, 3, 4, 6, 2.2, '#dfe9ff'); l(0, 8, -2, 8, 4, 3, '#ffffff'); l(-3, 3, -7, 3, 6, 4, '#ffe6d0'); l(5, 1, -7, 2, 6, 4, '#e5ecff'); const f = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: '#c9b8aa' })); f.rotation.x = -Math.PI / 2; f.position.y = -3; s.add(f); return s;
}
export class Stage {
  constructor(renderer) {
    this.scene = new THREE.Scene(); this.g = new THREE.Group(); this.scene.add(this.g); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .9; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(envScene(true), .03).texture; this.scene.environmentIntensity = .62;
    const key = this.key = new THREE.DirectionalLight('#fff0dc', 2.1); key.position.set(2.6, 4.6, 3.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .018; const c = key.shadow.camera; c.left = c.bottom = -2.6; c.right = c.top = 2.6; c.near = 1; c.far = 14;
    this.rim = new THREE.DirectionalLight('#ffd9c2', 1.5); this.rim.position.set(-3, 3.2, -3.6); this.fill = new THREE.HemisphereLight('#dfe8ff', '#d8b49c', .7); this.scene.add(key, key.target, this.rim, this.fill);
  }
  focus(x, z) { this.key.target.position.set(x, .6, z); this.key.position.set(x + 2.6, 4.6, z + 3.6); }
  build(name = 'studio', color = '#e8b84a') {
    this.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); this.g.clear(); this.scene.fog = null; this.name = name; const g = this.g, r = rng(3), add = (geo, m, x, y, z, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
    this.key.intensity = 2.1; this.rim.intensity = 1.5; this.fill.intensity = .7; this.scene.environmentIntensity = .62;
    if (name === 'studio') { // cyclorama satu warna: lantai melengkung ke dinding
      const G = new Grid(40, 2, M(color, { side: THREE.DoubleSide, roughness: 1 }), { closed: false }), R = 1.6; for (let i = 0; i < 40; i++) { let y, z; if (i < 8) { y = 0; z = lerp(9, -2.2, i / 7); } else if (i < 30) { const a = (i - 7) / 23 * Math.PI / 2; z = -2.2 - Math.sin(a) * R; y = R - Math.cos(a) * R; } else { z = -2.2 - R; y = lerp(R, 11, (i - 29) / 10); } for (let j = 0; j <= 2; j++) G.set(i, j, (j - 1) * 16, y, z); } G.done(); G.mesh.castShadow = false; g.add(G.mesh); this.scene.background = new THREE.Color(color);
    }
    if (name === 'taman') {
      this.scene.background = gradientTex('#5fb0dc', '#cdeaf0'); this.scene.fog = new THREE.Fog('#c6e6ea', 9, 30); add(new THREE.CircleGeometry(40, 64), M('#6f9c48'), 0, 0, 0, false).rotation.x = -Math.PI / 2; const p = add(new THREE.PlaneGeometry(40, 1.9), M('#dcc08c'), 0, .004, .1, false); p.rotation.x = -Math.PI / 2;
      for (const [x, z, s] of [[-5, -13, 6], [6, -15, 7.5], [15, -17, 7], [-15, -16, 7]]) add(new THREE.SphereGeometry(s, 40, 24), M('#668f45'), x, -s * .62, z, false);
      const tree = (x, z, s) => { add(new THREE.CylinderGeometry(.09 * s, .14 * s, 1.3 * s, 12), M('#8a5a3a'), x, .65 * s, z); for (let i = 0; i < 6; i++) { const a = i * 2.4; add(new THREE.IcosahedronGeometry((.5 - i * .035) * s, 4), M(i % 2 ? '#4f8f3c' : '#5da045'), x + Math.cos(a) * .36 * s, (1.45 + i * .17) * s, z + Math.sin(a) * .3 * s); } }; tree(-2.5, -3.2, 1.25); tree(2.9, -4.4, 1.6); tree(-5.4, -6, 1.7); tree(6.3, -6.5, 1.5); tree(.4, -8.5, 1.5);
      for (let i = 0; i < 70; i++) { const x = (r() - .5) * 12, z = r() < .5 ? -1.2 - r() * 4 : 1.35 + r() * 1.4, c = ['#ffffff', '#ffd24a', '#f08aa8'][i % 3]; if (i % 2) { const t = add(new THREE.ConeGeometry(.018, .12 + r() * .1, 5), M('#5f9a35'), x, .05, z, false); t.rotation.z = (r() - .5) * .5; } else { add(new THREE.CylinderGeometry(.006, .006, .12, 5), M('#5f9a35'), x, .06, z, false); add(new THREE.SphereGeometry(.03, 10, 8), M(c), x, .13, z, false).scale.y = .6; } }
      for (const [x, y, z] of [[-6, 7, -20], [5, 8.6, -22], [0, 10.5, -24]]) for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(1 + r() * .5, 20, 14), new THREE.MeshBasicMaterial({ color: '#fbfdff', fog: false }), x + (i - 2) * 1.05, y + Math.sin(i * 2) * .3, z, false).scale.y = .7;
    }
    if (name === 'kamar') {
      this.scene.background = new THREE.Color('#d8b69a'); const wall = M(mix(color, '#ffffff', .25)); add(new THREE.PlaneGeometry(14, 6), wall, 0, 3, -2.4, false); const f = add(new THREE.PlaneGeometry(14, 12), M('#a86f47', { roughness: .6 }), 0, 0, 3, false); f.rotation.x = -Math.PI / 2; for (let i = -14; i < 15; i++) add(new THREE.BoxGeometry(.012, .002, 12), M('#7f4f30'), i * .45, .001, 3, false); add(new THREE.BoxGeometry(14, .16, .05), M('#fff7ea'), 0, .08, -2.37);
      add(new THREE.CylinderGeometry(1.25, 1.25, .025, 64), M('#f6ead6'), 0, .0125, .05); add(new THREE.TorusGeometry(1.1, .022, 8, 64), M('#d9694f'), 0, .024, .05).rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(1.35, 1.5, .08), M('#fff7ea'), -1.25, 2.05, -2.36); add(new THREE.PlaneGeometry(1.15, 1.3), new THREE.MeshBasicMaterial({ color: '#bfe4f2' }), -1.25, 2.05, -2.31, false); add(new THREE.BoxGeometry(.05, 1.3, .03), M('#fff7ea'), -1.25, 2.05, -2.3); add(new THREE.BoxGeometry(1.15, .05, .03), M('#fff7ea'), -1.25, 2.05, -2.3);
      add(new THREE.BoxGeometry(1.5, .06, .3), M('#8a5a3a'), 1.35, 1.75, -2.24); ['#d9694f', '#3f8f8a', '#f0bd4f', '#6a4c93', '#e9e1d0', '#3f8f8a'].forEach((c, i) => { const h = .3 + (i * 37 % 5) * .025, b = add(new THREE.BoxGeometry(.075, h, .2), M(c), .78 + i * .083, 1.78 + h / 2, -2.24); if (i === 5) b.rotation.z = -.16; }); add(new THREE.CylinderGeometry(.09, .065, .15, 24), M('#e9e1d0'), 1.8, 1.855, -2.24); for (let i = 0; i < 7; i++) { const l = add(new THREE.SphereGeometry(.075, 14, 10), M('#4f8f3c'), 1.8 + Math.cos(i * 2.4) * .07, 2 + i * .025, -2.24 + Math.sin(i * 2.4) * .06); l.scale.set(.6, 1.3, .6); l.rotation.z = Math.cos(i * 2.4) * -.7; }
      add(new THREE.BoxGeometry(1.15, .5, .5), M('#c98a55'), 1.6, .25, -2.0); add(new THREE.CylinderGeometry(.02, .02, .4, 10), M('#4a3a34'), 1.35, .7, -2.0); add(new THREE.CylinderGeometry(.11, .19, .24, 32, 1, true), M('#ffe2a6', { emissive: '#ffb652', emissiveIntensity: .7, side: THREE.DoubleSide }), 1.35, .95, -2.0);
    }
    if (name === 'panggung') {
      this.scene.background = new THREE.Color('#2a0d18'); this.key.intensity = 3; this.fill.intensity = .22; this.scene.environmentIntensity = .4; this.rim.intensity = 2.6; const f = add(new THREE.PlaneGeometry(16, 12), M('#9c5f38', { roughness: .32 }), 0, 0, 2.5, false); f.rotation.x = -Math.PI / 2; const G = new Grid(6, 260, M('#b3202f', { side: THREE.DoubleSide, roughness: .75 }), { closed: false }); for (let i = 0; i < 6; i++) for (let j = 0; j <= 260; j++) G.set(i, j, (j / 260 - .5) * 13, i * 1.15, -2.5 + Math.sin(j * .52) * .11); G.done(); g.add(G.mesh); add(new THREE.CylinderGeometry(1.35, 1.35, .001, 64), new THREE.MeshBasicMaterial({ color: '#ffe3ad', transparent: true, opacity: .16 }), 0, .002, .1, false);
      for (let i = -5; i <= 5; i++) add(new THREE.SphereGeometry(.05, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe9b8' }), i * .55, .05, 1.9, false);
    }
    return this;
  }
}
