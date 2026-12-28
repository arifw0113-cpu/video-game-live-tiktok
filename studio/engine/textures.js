import { THREE, TAU, mix, rng } from './util.js';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function patternInto(g, w, h, kind, base, ink, cell) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.strokeStyle = ink;
  if (kind === 'garis') for (let y = 0; y < h; y += cell) g.fillRect(0, y, w, cell * .42);
  if (kind === 'kotak') { g.globalAlpha = .5; for (let y = 0; y < h; y += cell) g.fillRect(0, y, w, cell * .5); for (let x = 0; x < w; x += cell) g.fillRect(x, 0, cell * .5, h); g.globalAlpha = 1; }
  if (kind === 'titik') for (let y = 0, r = 0; y < h + cell; y += cell * .5, r++) for (let x = r % 2 ? cell / 2 : 0; x <= w; x += cell) { g.beginPath(); g.arc(x, y, cell * .15, 0, TAU); g.fill(); }
  if (kind === 'bintang') for (let y = cell / 2, r = 0; y < h; y += cell * .8, r++) for (let x = r % 2 ? cell / 2 : 0; x <= w; x += cell) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = cell * (i % 2 ? .1 : .24); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  if (kind === 'batik') { // motif kawung
    for (let y = 0; y <= h; y += cell) for (let x = 0; x <= w; x += cell) {
      for (let q = 0; q < 4; q++) { g.save(); g.translate(x, y); g.rotate(q * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.ellipse(cell * .36, 0, cell * .25, cell * .115, 0, 0, TAU); g.fill(); g.fillStyle = base; g.beginPath(); g.ellipse(cell * .36, 0, cell * .13, cell * .03, 0, 0, TAU); g.fill(); g.fillStyle = ink; g.restore(); }
      g.beginPath(); g.arc(x + cell / 2, y, cell * .06, 0, TAU); g.arc(x, y + cell / 2, cell * .06, 0, TAU); g.fill();
    }
  }
}
export const cloth = (kind, base, ink, cell = 64) => { const t = canvas(512, 512, (g, w, h) => patternInto(g, w, h, kind, base, ink, cell)); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** Badan baju: u=0 di tengah depan, v dari bawah ke leher. */
export function torsoTex(top) {
  return canvas(2048, 1024, (g, w, h) => {
    patternInto(g, w, h, top.pattern, top.color, top.accent, 170);
    const dark = mix(top.color, '#000000', .28), wrap = f => { f(0); f(w); };
    if (top.type === 'jaket') wrap(x => { // bukaan depan memperlihatkan kaos dalam
      g.fillStyle = top.accent; g.beginPath(); g.moveTo(x - 90, h); g.lineTo(x + 90, h); g.lineTo(x + 260, 0); g.lineTo(x - 260, 0); g.fill();
      g.strokeStyle = dark; g.lineWidth = 16; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 90, h); g.lineTo(x + s * 260, 0); g.stroke(); }
    });
    if (top.type === 'kemeja') wrap(x => {
      g.fillStyle = mix(top.color, '#ffffff', .18); g.fillRect(x - 42, 0, 84, h); g.strokeStyle = dark; g.lineWidth = 4; g.strokeRect(x - 42, -9, 84, h + 18);
      for (let i = 0; i < 6; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 110 + i * 160, 17, 0, TAU); g.fill(); g.strokeStyle = dark; g.stroke(); }
    });
    if (top.type === 'kaos' && top.pattern === 'polos') wrap(x => { g.fillStyle = top.accent; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? 62 : 135; g.lineTo(x + Math.cos(a) * q, h * .4 + Math.sin(a) * q * .85); } g.lineJoin = 'round'; g.lineWidth = 30; g.strokeStyle = top.accent; g.closePath(); g.stroke(); g.fill(); });
    if (top.type === 'kebaya') wrap(x => { // kutubaru: dua lipatan depan dan bros
      g.fillStyle = mix(top.color, '#ffffff', .22); g.beginPath(); g.moveTo(x - 110, h); g.lineTo(x + 110, h); g.lineTo(x + 34, h * .3); g.lineTo(x + 60, 0); g.lineTo(x - 60, 0); g.lineTo(x - 34, h * .3); g.fill();
      g.strokeStyle = top.accent; g.lineWidth = 20; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 110, h); g.lineTo(x + s * 34, h * .3); g.lineTo(x + s * 60, 0); g.stroke(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = '#f4cf6a'; g.beginPath(); g.arc(x, h * (.42 + i * .15), 20, 0, TAU); g.fill(); }
    });
    if (top.type === 'daster') wrap(x => { for (let i = 0; i < 3; i++) { g.fillStyle = '#fff'; g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.arc(x, h * (.9 - i * .11), 17, 0, TAU); g.fill(); g.stroke(); } });
    if (top.type === 'hoodie') wrap(x => { // saku kanguru
      g.fillStyle = mix(top.color, '#000000', .1); g.strokeStyle = dark; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 210, h * .86); g.lineTo(x - 210, h * .72); g.lineTo(x - 130, h * .56); g.lineTo(x + 130, h * .56); g.lineTo(x + 210, h * .72); g.lineTo(x + 210, h * .86); g.closePath(); g.fill(); g.stroke();
    });
  });
}
/** Sisik ikan: baris lengkung yang saling menumpuk. */
export function scaleTex(color) {
  const t = canvas(512, 512, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h); const n = 8, c = w / n, line = mix(color, '#0d2b3a', .32), hi = mix(color, '#ffffff', .22);
    for (let r = n * 2 + 1; r >= -1; r--) for (let i = -1; i <= n; i++) { const x = (i + (r % 2 ? .5 : 0)) * c + c / 2, y = r * c / 2; const q = g.createLinearGradient(0, y - c * .2, 0, y + c * .6); q.addColorStop(0, color); q.addColorStop(1, hi); g.fillStyle = q; g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.arc(x, y, c * .52, 0, Math.PI); g.fill(); g.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const irisTex = color => canvas(512, 512, (g, w) => {
  const c = w / 2, R = c * .98; g.clearRect(0, 0, w, w);
  g.fillStyle = mix(color, '#000000', .72); g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
  const gr = g.createLinearGradient(0, c - R, 0, c + R); gr.addColorStop(0, mix(color, '#000000', .45)); gr.addColorStop(.55, color); gr.addColorStop(1, mix(color, '#ffe2b0', .5));
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, R * .88, 0, TAU); g.fill();
  const r = rng(5); g.lineWidth = 3; for (let i = 0; i < 90; i++) { const a = r() * TAU, q = R * (.6 + r() * .26); g.strokeStyle = r() < .5 ? 'rgba(255,235,200,.22)' : 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(c + Math.cos(a) * R * .45, c + Math.sin(a) * R * .45); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); g.stroke(); }
  g.fillStyle = '#0c0808'; g.beginPath(); g.arc(c, c, R * .5, 0, TAU); g.fill();
});
export const blushTex = () => canvas(256, 256, (g, w) => { const c = w / 2, q = g.createRadialGradient(c, c, 0, c, c, c); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
export const freckleTex = seed => canvas(256, 256, (g, w) => { const r = rng(seed); g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(40 + r() * 176, 60 + r() * 136, 8 + r() * 7, 0, TAU); g.fill(); } });
export const gradientTex = (a, b, c) => canvas(16, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(.62, b); q.addColorStop(1, c ?? b); g.fillStyle = q; g.fillRect(0, 0, w, h); });
