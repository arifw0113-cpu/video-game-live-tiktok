// Studio: antarmuka untuk merancang karakter. Mesin 3D-nya sama persis dengan yang dipakai pipeline video.
import { THREE } from './engine/util.js';
import { Stage, SETS } from './engine/stage.js';
import { Player, validate, SHOTS } from './engine/player.js';
import { MOTIONS, MOODS } from './engine/motions.js';
import { DEFAULT, OPTIONS, RANGES, COLORS, get, put, normalize, randomSpec } from './engine/spec.js';

const $ = id => document.getElementById(id), LS = 'karakter-studio-1', clone = o => JSON.parse(JSON.stringify(o));
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k != null)); return e; };
const NAMES = { 'face.eye': 'Mata', 'face.beard': 'Kumis dan janggut', 'hair.style': 'Gaya rambut', ears: 'Telinga', tail: 'Ekor', 'top.type': 'Atasan', 'top.pattern': 'Motif', 'bottom.type': 'Bawahan', 'shoes.type': 'Sepatu', 'hat.type': 'Penutup kepala', 'extra.glasses': 'Kacamata', 'extra.scarf': 'Leher', 'extra.bag': 'Tas', 'extra.skateboard': 'Skateboard', 'extra.earrings': 'Anting', skinPattern: 'Motif kulit',
  'body.height': 'Tinggi', 'body.head': 'Ukuran kepala', 'body.build': 'Lebar badan', 'body.belly': 'Perut', 'body.legs': 'Panjang kaki', 'body.arms': 'Panjang tangan', 'face.shape': 'Rahang', 'face.cheeks': 'Pipi', 'face.eyeSize': 'Ukuran mata', 'face.eyeGap': 'Jarak mata', 'face.lashes': 'Bulu mata', 'face.brow': 'Tebal alis', 'face.nose': 'Hidung', 'face.mouth': 'Lebar mulut', 'face.lipstick': 'Lipstik', 'face.blush': 'Rona pipi', 'face.freckles': 'Bintik',
  skin: 'Warna kulit', 'face.iris': 'Warna mata', 'hair.color': 'Warna rambut', 'top.color': 'Warna atasan', 'top.accent': 'Warna motif', 'bottom.color': 'Warna bawahan', 'shoes.color': 'Warna sepatu', 'hat.color': 'Warna penutup kepala', 'extra.color': 'Warna aksesori' };
const SW = { skin: ['#f6cfb0', '#eebb95', '#d9976c', '#c98a5e', '#a66a43', '#7c4a2f', '#5b3522'], 'hair.color': ['#15131a', '#2a1a17', '#4a2c1d', '#7a4526', '#b5652b', '#d9a648', '#8f2f2a', '#e88aa5', '#3a8f98'], 'face.iris': ['#3b2417', '#6b3d1f', '#8a5a22', '#4f7a3a', '#3a6f9c', '#6a4c93'] }, CLOTH = ['#fff6e3', '#f0ae2c', '#ef8b45', '#e2503a', '#d97fa0', '#6a4c93', '#35507a', '#2f6f78', '#7fa650', '#7a4a33', '#222831'];
const TABS = { karakter: 'Karakter', tubuh: 'Tubuh', wajah: 'Wajah', rambut: 'Rambut', baju: 'Baju', aksesori: 'Aksesori', gerak: 'Gerak', adegan: 'Adegan', kode: 'Kode' };
const FIELDS = { tubuh: ['skin', 'body.height', 'body.head', 'body.build', 'body.belly', 'body.legs', 'body.arms', 'skinPattern', 'ears', 'tail'], wajah: ['face.eye', 'face.iris', 'face.eyeSize', 'face.eyeGap', 'face.lashes', 'face.brow', 'face.nose', 'face.mouth', 'face.lipstick', 'face.shape', 'face.cheeks', 'face.blush', 'face.freckles', 'face.beard'], rambut: ['hair.style', 'hair.color', 'hat.type', 'hat.color'], baju: ['top.type', 'top.color', 'top.pattern', 'top.accent', 'bottom.type', 'bottom.color', 'shoes.type', 'shoes.color'], aksesori: ['hat.type', 'hat.color', 'extra.skateboard', 'extra.glasses', 'extra.scarf', 'extra.bag', 'extra.earrings', 'extra.color'] };
const VIEWS = { penuh: 'Badan', dekat: 'Setengah', wajah: 'Wajah' }, AUTOVIEW = { tubuh: 'penuh', wajah: 'wajah', rambut: 'dekat', baju: 'penuh', gerak: 'penuh' };
const VZ = { penuh: .88, dekat: .9, wajah: .68 };
const SETC = ['#69aaa4', '#e8b84a', '#dd7b62', '#8fb4d6', '#c9a7c7', '#d8d2c4', '#3d4f58'];
const cap = s => s[0].toUpperCase() + s.slice(1);

let S = { spec: clone(DEFAULT), tab: 'karakter', view: 'penuh', move: 'lambai', mood: 'senang', set: 'studio', setColor: SETC[0], scene: '', play: false, saved: [] };
let chars = {}, player, stage, cam, gl, t = 0, face = 0, tilt = 4, zoom = 1, paused = matchMedia('(prefers-reduced-motion: reduce)').matches, undo = [], redo = [], last = '', dirty = true, rec = null, sceneObj = null, sample = null, saver = null, wantScene = '';

/* ---------- panggung ---------- */
const poseScene = () => { const m = MOTIONS[S.move], look = Math.abs(((face + 180) % 360 + 360) % 360 - 180) > 65 ? 'depan' : 'kamera'; return { duration: 180, set: { name: S.set, color: S.setColor }, actors: [{ id: 'a', character: S.spec, at: [0, 0], face, do: [{ t: 0, look }, { t: 0, mood: S.mood }, { t: .001, move: S.move, dur: m.loop ? 3000 : m.dur }] }], camera: [{ t: 0, shot: S.view, on: 'a', height: tilt, zoom: zoom * VZ[S.view] }] }; };
const period = () => S.play && sceneObj ? sceneObj.duration + .6 : MOTIONS[S.move].loop ? 180 : MOTIONS[S.move].dur + .9;
function rebuild(from = t) {
  dirty = false; const sc = S.play && sceneObj ? sceneObj : poseScene(); const key = (sc.set?.name ?? 'studio') + (sc.set?.color ?? '');
  if (rebuild.key !== key) { stage.build(sc.set?.name, sc.set?.color); rebuild.key = key; }
  const old = player; player = new Player(stage.scene, sc, { ...chars, aktif: S.spec }); old?.dispose(); player.seek(0, cam); t = from; player.t = t; for (let i = 0; i < 20; i++) player.tick(t, 1 / 60, cam);
}
const restart = () => { t = 0; rebuild(0); };
function fit() { const b = $('c').parentElement.getBoundingClientRect(); if (rec) return; const w = Math.max(2, b.width), hh = Math.max(2, b.height); gl.setPixelRatio(fit.ratio ?? Math.min(2, devicePixelRatio)); gl.setSize(w, hh, false); cam.aspect = w / hh; cam.setViewOffset(w, hh, 0, 30, w, hh); } // naik sedikit supaya kaki tidak tertutup tombol
let prev = 0, slow = 0, lastBuild = 0;
function draw() { stage.focus(player.focus.x, player.focus.z); gl.render(stage.scene, cam); }
function loop(now) {
  requestAnimationFrame(loop); const real = (now - prev) / 1000, dt = Math.min(.1, real); prev = now; if (document.hidden && !rec) return;
  if (!rec && real < 1) { slow = slow * .95 + real * .05; if (slow > .045 && now > 4000 && (fit.ratio ?? 2) > 1) { fit.ratio = 1; fit(); } }
  if (dirty && now - lastBuild > 90) { lastBuild = now; rebuild(); }
  if (!S.play) { const k = player.cam[0]; k.shot = S.view; k.height = tilt; k.zoom = zoom * VZ[S.view]; player.actors[0].def.face = face; player.actors[0].keys.find(q => q.look).look = Math.abs(((face + 180) % 360 + 360) % 360 - 180) > 65 ? 'depan' : 'kamera'; }
  if (paused && !rec) player.tick(t, 0, cam); else { t += dt; if (rec && t >= rec.end) return stopRec(); if (t > period()) t = 0; player.seek(t, cam); }
  draw();
}
function pointer() {
  const c = $('c'), P = new Map(); let pinch = 0;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || S.play) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = Math.min(2.2, Math.max(.6, zoom * d / pinch)); pinch = d; return; } face += dx * .55; tilt = Math.min(55, Math.max(-6, tilt + dy * .25)); });
  const up = e => { P.delete(e.pointerId); pinch = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(2.2, Math.max(.6, zoom * Math.exp(-e.deltaY * .001))); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: () => face -= 15, ArrowRight: () => face += 15, ArrowUp: () => tilt = Math.min(55, tilt + 5), ArrowDown: () => tilt = Math.max(-6, tilt - 5), '+': () => zoom = Math.min(2.2, zoom * 1.1), '-': () => zoom = Math.max(.6, zoom / 1.1) }[e.key]; if (k) { e.preventDefault(); k(); } });
}

/* ---------- keadaan ---------- */
let toastT; const say = m => { $('status').textContent = m; $('status').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('status').classList.remove('on'), 3200); };
const keep = () => { try { localStorage.setItem(LS, JSON.stringify({ spec: S.spec, saved: S.saved, scene: S.scene })); } catch { /* penyimpanan tidak tersedia */ } };
function commit() { const now = JSON.stringify(S.spec); if (now === last) return; undo.push(last); if (undo.length > 80) undo.shift(); redo = []; last = now; keep(); buttons(); }
function buttons() { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; $('jeda').innerHTML = paused ? '<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8.500 5.500v13M15.500 5.500v13"/></svg>'; const l = paused ? 'Putar gerak' : 'Jeda gerak'; $('jeda').setAttribute('aria-label', l); $('jeda').title = l; for (const b of $('kamera').children) { b.setAttribute('aria-pressed', String(b.dataset.v === S.view)); b.disabled = S.play; } }
function jump(from, to) { if (!from.length) return; to.push(last); last = from.pop(); S.spec = JSON.parse(last); $('nama').value = S.spec.name; keep(); dirty = true; buttons(); panel(); }
function use(spec, msg) { S.spec = normalize(spec).spec; $('nama').value = S.spec.name; S.play = false; commit(); dirty = true; buttons(); panel(); if (msg) say(msg); }
function set(p, v) { put(S.spec, p, v); S.play = false; dirty = true; buttons(); }

/* ---------- kontrol ---------- */
const chips = (opts, cur, pick, label) => h('div', { class: 'chips', role: 'group', 'aria-label': label }, ...Object.entries(opts).map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); pick(v); } }, n)));
function swatches(cur, list, live, done, label) {
  const box = h('div', { class: 'sw', role: 'group', 'aria-label': label }); const mark = c => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === c)));
  for (const c of list) box.append(h('button', { type: 'button', 'data-c': c, 'aria-label': c, title: c, onclick: () => { live(c); done(); mark(c); inp.value = c; } }, h('i', { style: `--c:${c}` })));
  const inp = h('input', { type: 'color', 'aria-label': `${label}: warna lain`, oninput: e => { live(e.target.value); mark(e.target.value); }, onchange: done }); inp.value = cur; box.append(h('label', {}, 'Lain', inp)); mark(cur); return box;
}
function field(p) {
  const n = NAMES[p], v = get(S.spec, p), id = 'f-' + p.replace('.', '-');
  if (OPTIONS[p]) return h('fieldset', { class: 'f', id }, h('legend', {}, n), chips(Object.fromEntries(OPTIONS[p].map(o => [o, cap(o)])), v, x => { set(p, x); commit(); }, n));
  if (RANGES[p]) { const [a, b] = RANGES[p], pc = x => Math.round((x - a) / (b - a) * 100) + '%', out = h('output', { for: id }, pc(v)); const i = h('input', { type: 'range', id, min: String(a), max: String(b), step: '0.01', oninput: e => { const x = +e.target.value; set(p, x); out.textContent = pc(x); }, onchange: commit }); i.value = v; return h('div', { class: 'f' }, h('label', { for: id }, n, out), i); }
  return h('fieldset', { class: 'f', id }, h('legend', {}, n), swatches(v, SW[p] ?? CLOTH, x => set(p, x), commit, n));
}
const row = (...k) => h('div', { class: 'row' }, ...k), btn = (n, f, main) => h('button', { type: 'button', class: main ? 'main' : '', onclick: f }, n);
const PAGES = {
  karakter: box => {
    if (sample) { const q = h('textarea', { id: 'ask', rows: 3, placeholder: 'Contoh: ibu penjual jamu, ceria, pakai kebaya batik hijau' }), er = h('p', { class: 'err', role: 'alert' }); box.append(h('div', { class: 'f' }, h('label', { for: 'ask' }, 'Ceritakan karakternya'), q, row(btn('Buatkan', e => askSpec(q.value, e.currentTarget, er), 1)), er)); }
    box.append(h('h3', {}, 'Mulai dari contoh'), h('div', { class: 'chips' }, ...Object.entries(chars).map(([, c]) => btn(c.name, () => use(clone(c))))));
    box.append(h('h3', {}, 'Tersimpan di perangkat ini')); if (!S.saved.length) box.append(h('p', { class: 'hint' }, 'Belum ada. Tekan Simpan di atas untuk menyimpan karakter yang sedang dibuka.'));
    else box.append(h('ul', { class: 'list' }, ...S.saved.map((s, i) => h('li', {}, btn(s.name, () => use(clone(s))), btn('Hapus', () => { const x = S.saved.splice(i, 1)[0]; keep(); panel(); say(`${x.name} dihapus`); })))));
    const m = h('div'); output(m); box.append(m);
  },
  gerak: box => box.append(h('fieldset', { class: 'f' }, h('legend', {}, 'Gerak'), chips(Object.fromEntries(Object.entries(MOTIONS).map(([k, m]) => [k, m.label])), S.move, v => { S.move = v; S.play = false; buttons(); restart(); }, 'Gerak')), h('fieldset', { class: 'f' }, h('legend', {}, 'Ekspresi'), chips(Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, m.label])), S.mood, v => { S.mood = v; S.play = false; buttons(); restart(); }, 'Ekspresi')), setField()),
  adegan: box => {
    const ta = h('textarea', { class: 'code', id: 'naskah', spellcheck: false, 'aria-label': 'Naskah adegan', oninput: e => { S.scene = e.target.value; keep(); } }), er = h('p', { class: 'err', role: 'alert' }); ta.value = S.scene;
    if (sample) { const q = h('textarea', { id: 'askscene', rows: 3, placeholder: 'Contoh: dia masuk dari kiri, kaget melihat kamera, lalu joget' }); box.append(h('div', { class: 'f' }, h('label', { for: 'askscene' }, 'Ceritakan adegannya'), q, row(btn('Tuliskan', e => askScene(q.value, e.currentTarget, ta, er), 1)))); }
    box.append(h('div', { class: 'f' }, h('label', { for: 'naskah' }, 'Naskah'), ta, row(btn('Putar adegan', () => playScene(ta.value, er), !sample), btn('Contoh dua pemain', () => { ta.value = S.scene = wantScene; keep(); playScene(ta.value, er); }), S.play ? btn('Kembali ke karakter', () => { S.play = false; restart(); buttons(); panel(); }) : null), er, h('p', { class: 'hint' }, 'Karakter yang sedang dibuka bernama "aktif" di dalam naskah. Suara dibuat saat video dirender lewat pipeline.')));
    const m = h('div'); output(m, 1); box.append(m);
  },
  kode: box => { const ta = h('textarea', { class: 'code', id: 'json', spellcheck: false, 'aria-label': 'Kode karakter' }), er = h('p', { class: 'err', role: 'alert' }); ta.value = JSON.stringify(S.spec, null, 2); box.append(h('div', { class: 'f' }, h('label', { for: 'json' }, 'Kode karakter'), ta, row(btn('Terapkan', () => { try { const { spec, notes } = normalize(JSON.parse(ta.value)); use(spec, notes.length ? '' : 'Kode diterapkan'); if (notes.length) document.querySelector('.err').textContent = 'Dibetulkan:\n' + notes.join('\n'); } catch (e) { er.textContent = 'JSON belum benar: ' + e.message; } }, 1), btn('Salin', () => copy(ta.value, ta)), btn('Unduh JSON', () => save(fileName('json'), ta.value))), er)); },
};
const setField = () => h('fieldset', { class: 'f' }, h('legend', {}, 'Latar'), chips(SETS, S.set, v => { S.set = v; S.play = false; rebuild(); buttons(); }, 'Latar'), h('div', { style: 'margin-top:8px' }, swatches(S.setColor, SETC, c => { S.setColor = c; S.play = false; dirty = true; }, () => { }, 'Warna latar')));
function output(box, scene) { const d = player ? (S.play && sceneObj ? sceneObj.duration : MOTIONS[S.move].loop ? 5 : MOTIONS[S.move].dur + .6) : 4; box.append(h('h3', {}, 'Ambil hasilnya'), row(btn('Foto PNG', photo), typeof MediaRecorder !== 'undefined' && $('c').captureStream ? btn(`Rekam video ${Math.round(d)} detik`, () => record(d)) : null)); if (rec === null && record.blob) box.append(row(btn('Simpan video', () => save(fileName(record.ext), record.blob), 1))); if (!scene) box.append(h('p', { class: 'hint' }, 'Video vertikal 720 × 1280 tanpa suara. Yang bersuara dan 1080 × 1920 dibuat lewat pipeline.')); }
function panel(focus) {
  const box = $('isi'), y = box.scrollTop, same = box.dataset.tab === S.tab; box.replaceChildren(h('h2', {}, TABS[S.tab])); box.dataset.tab = S.tab; box.setAttribute('aria-labelledby', 'tab-' + S.tab);
  if (FIELDS[S.tab]) box.append(...FIELDS[S.tab].map(field)); else PAGES[S.tab](box); box.scrollTop = same ? y : 0;
  for (const b of $('tabs').children) { const on = b.dataset.k === S.tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) { b.scrollIntoView({ block: 'nearest', inline: 'center' }); if (focus) b.focus(); } }
}
function go(k, focus) { S.tab = k; if (AUTOVIEW[k] && !S.play) { S.view = AUTOVIEW[k]; zoom = 1; if (k === 'wajah' && Math.abs(face) > 60) face = 0; } buttons(); panel(focus); }

/* ---------- hasil ---------- */
const fileName = ext => (S.spec.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'karakter') + '.' + ext;
async function save(filename, data) {
  if (saver) try { await saver.save({ filename, data }); say('Tersimpan: ' + filename); } catch (e) { say(e.code === 'declined' ? 'Tidak jadi disimpan' : e.code === 'host_unavailable' ? 'Buka studio di browser untuk menyimpan file' : 'File belum bisa disimpan. Coba lagi.'); }
  else if (!window.claude) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.setAttribute('download', filename); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  else say('Penyimpanan file tidak tersedia di tampilan ini');
}
async function copy(txt, ta) { try { await navigator.clipboard.writeText(txt); say('Kode disalin'); } catch { ta.focus(); ta.select(); say('Tekan lama lalu pilih Salin'); } }
function photo() { gl.setPixelRatio(1); gl.setSize(1080, 1350, false); cam.clearViewOffset(); cam.aspect = 1080 / 1350; cam.updateProjectionMatrix(); player.tick(t, 0, cam); draw(); const data = $('c').toDataURL('image/png'); fit(); player.tick(t, 0, cam); draw(); const b = atob(data.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); save(fileName('png'), new Blob([u], { type: 'image/png' })); }
function record(d) {
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x)); if (!type || rec) return say('Browser ini tidak bisa merekam video');
  record.blob = null; gl.setPixelRatio(1); gl.setSize(720, 1280, false); cam.clearViewOffset(); cam.aspect = 720 / 1280; cam.updateProjectionMatrix(); document.body.classList.add('rec'); restart(); draw(); const m = new MediaRecorder($('c').captureStream(30), { mimeType: type, videoBitsPerSecond: 9e6 }), parts = []; m.ondataavailable = e => e.data.size && parts.push(e.data);
  m.onstop = () => { record.ext = type.includes('mp4') ? 'mp4' : 'webm'; record.blob = new Blob(parts, { type: type.split(';')[0] }); rec = null; document.body.classList.remove('rec'); fit(); restart(); panel(); say('Video siap. Tekan Simpan video.'); }; rec = { m, end: d }; m.start(); say('Merekam…');
}
function stopRec() { if (rec.m.state === 'recording') rec.m.stop(); }

/* ---------- adegan dan Claude ---------- */
function playScene(txt, er) { er.textContent = ''; let sc; try { sc = JSON.parse(txt); } catch (e) { er.textContent = 'JSON belum benar: ' + e.message; return; } let bad; try { bad = validate(sc, { ...chars, aktif: S.spec }); } catch { bad = ['Susunan naskahnya tidak dikenali']; } if (bad.length) { er.textContent = 'Perlu dibetulkan:\n' + bad.slice(0, 8).join('\n'); return; } const old = [sceneObj, S.play]; try { sceneObj = sc; S.play = true; restart(); } catch (e) { [sceneObj, S.play] = old; restart(); er.textContent = 'Adegan tidak bisa diputar: ' + e.message; return; } paused = false; buttons(); panel(); }
const OOPS = { rate_limited: 'Claude sedang ramai. Coba lagi sebentar lagi.', refused: 'Claude tidak bisa membuat yang itu. Coba cerita lain.', invalid_json: 'Jawabannya tidak lengkap. Coba lagi.', session_expired: 'Masuk lagi ke Claude, lalu coba lagi.' };
async function ask(prompt, b, er, done) { if (b.disabled) return; const n = b.textContent; b.disabled = true; b.textContent = 'Sedang dibuat…'; er.textContent = ''; try { done(await sample.json(prompt, { cache: false })); } catch (e) { if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e.code)) { sample = null; panel(); say('Fitur Claude tidak aktif di sini'); } else er.textContent = OOPS[e.code] ?? 'Belum berhasil. Coba lagi.'; } b.disabled = false; b.textContent = n; }
const guideSpec = () => 'Pilihan sah:\n' + Object.entries(OPTIONS).map(([k, v]) => `${k}: ${v.join(' | ')}`).join('\n') + '\nAngka (min..max, 1 atau tengah = biasa):\n' + Object.entries(RANGES).map(([k, v]) => `${k}: ${v.join('..')}`).join('\n') + '\nWarna #rrggbb: ' + COLORS.join(', ') + '\nContoh bentuk JSON lengkap:\n' + JSON.stringify(DEFAULT);
const askSpec = (q, b, er) => q.trim() ? ask(`Kamu perancang karakter kartun 3D. Ubah cerita ini menjadi satu spesifikasi karakter.\n${guideSpec()}\nBuat siluetnya khas dan warna bajunya serasi. "name" nama Indonesia yang cocok bila tidak disebut. Karakter asli, jangan meniru karakter berhak cipta atau orang nyata. Balas hanya dengan satu objek JSON berbentuk sama.\n\nCerita: ${q.slice(0, 1500)}`, b, er, o => use(o, 'Karakter baru siap')) : (er.textContent = 'Tulis dulu ceritanya, satu kalimat cukup.');
const askScene = (q, b, ta, er) => q.trim() ? ask(`Tulis naskah adegan animasi untuk karakter 3D sebagai JSON.\nAturan: x ke kanan, z ke arah kamera, satuan kira-kira meter; tinggi karakter sekitar 1,2. Layar vertikal, pemain di x -0.6..0.6 saat diam, masuk dari x ±2.6. face: 0 menghadap kamera, 90 ke kanan. "move": ${Object.entries(MOTIONS).map(([k, m]) => `${k}(${m.loop ? 'berulang' : m.dur + ' dtk'})`).join(', ')}. "mood": ${Object.keys(MOODS).join(', ')}. Berjalan: {"t","to":[x,z],"dur"} dengan laju sekitar 0.9 per detik, tambah "move":"lari" untuk 2 per detik. look: "kamera", "depan" atau id pemain. say: kalimat pendek, sekitar 6 suku kata per detik. shot: ${Object.keys(SHOTS).join(', ')}; on: id atau "semua". set.name: ${Object.keys(SETS).join(', ')}. sound.music: ceria, santai, tegang.\nKarakter tersedia: aktif (${S.spec.name}), ${Object.keys(chars).join(', ')}. Pakai "aktif" sebagai pemeran utama. Durasi 6 sampai 15 detik bila tidak disebut. Beri ancang-ancang, reaksi, dan 2 sampai 5 sudut kamera.\nContoh bentuk:\n${wantScene}\nBalas hanya dengan satu objek JSON.\n\nCerita: ${q.slice(0, 1500)}`, b, er, o => { ta.value = S.scene = JSON.stringify(o, null, 2); keep(); playScene(ta.value, er); }) : (er.textContent = 'Tulis dulu ceritanya, satu kalimat cukup.');

/* ---------- mulai ---------- */
async function start(data = {}) {
  let old = {}; try { old = JSON.parse(localStorage.getItem(LS)) ?? {}; } catch { /* kosong */ } old = { ...old, ...data };
  try { const js = u => fetch(u).then(r => r.json()), ids = ['raka', 'sekar', 'oyen', 'pakjoko', 'butini', 'buratna', 'kakap', 'mutiara', 'bimo']; const [sc, ...cs] = await Promise.all([fetch('scenes/halo.json').then(r => r.text()), ...ids.map(i => js(`characters/${i}.json`))]); chars = Object.fromEntries(ids.map((i, n) => [i, cs[n]])); wantScene = sc.trim(); } catch { /* studio tetap jalan tanpa contoh */ }
  S.spec = normalize(old.spec ?? chars.raka ?? DEFAULT).spec; S.saved = Array.isArray(old.saved) ? old.saved.map(x => normalize(x).spec) : []; S.scene = typeof old.scene === 'string' && old.scene ? old.scene : wantScene; last = JSON.stringify(S.spec); $('nama').value = S.spec.name;
  for (const [k, n] of Object.entries(TABS)) $('tabs').append(h('button', { role: 'tab', type: 'button', id: 'tab-' + k, 'data-k': k, 'aria-controls': 'isi', onclick: () => go(k) }, n));
  $('tabs').addEventListener('keydown', e => { const ks = Object.keys(TABS), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(ks[(ks.indexOf(S.tab) + d + ks.length) % ks.length], 1); } });
  for (const [v, n] of Object.entries(VIEWS)) $('kamera').append(h('button', { type: 'button', 'data-v': v, onclick: () => { S.view = v; zoom = 1; buttons(); } }, n));
  $('undo').onclick = () => jump(undo, redo); $('redo').onclick = () => jump(redo, undo); $('acak').onclick = () => use(randomSpec(Math.floor(Math.random() * 1e6)));
  $('simpan').onclick = () => { const i = S.saved.findIndex(x => x.name === S.spec.name); if (i >= 0) S.saved[i] = clone(S.spec); else S.saved.unshift(clone(S.spec)); keep(); if (S.tab === 'karakter') panel(); say(`${S.spec.name} tersimpan di perangkat ini`); };
  $('nama').oninput = e => { S.spec.name = e.target.value.trim() || 'Tanpa nama'; }; $('nama').onchange = () => { commit(); if (S.tab === 'kode') panel(); }; $('jeda').onclick = () => { paused = !paused; buttons(); };
  addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); e.shiftKey ? jump(redo, undo) : jump(undo, redo); } });
  panel(); buttons();
  try { gl = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: false }); } catch { $('pesan').textContent = 'Perangkat ini tidak menyediakan WebGL, jadi karakter 3D tidak bisa ditampilkan. Coba browser lain.'; return; }
  stage = new Stage(gl); cam = new THREE.PerspectiveCamera(28, 1, .05, 80); fit(); new ResizeObserver(() => { fit(); if (player) { player.tick(t, 0, cam); draw(); } }).observe($('c').parentElement); pointer(); rebuild(paused ? .8 : 0); $('pesan').hidden = true; panel(); requestAnimationFrame(loop);
  window.claude?.hot?.snapshot?.(() => ({ spec: S.spec, saved: S.saved, scene: S.scene }));
  window.claude?.use?.('downloads').then(d => { saver = d; }); window.claude?.use?.('sample').then(s => { sample = s; if (s && ['karakter', 'adegan'].includes(S.tab) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) panel(); });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
