// Semua bunyi dibuat langsung oleh browser, jadi bebas hak cipta.
export function buatSuara() {
  let ctx = null, keras = null, mati = false;
  const nyalakan = () => {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      keras = ctx.createDynamicsCompressor();
      const g = ctx.createGain(); g.gain.value = 0.5;
      keras.connect(g).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx.state === 'running';
  };
  const nada = (f, mulai, lama, vol = 0.3, bentuk = 'sine', geser = f) => {
    const t = ctx.currentTime + mulai, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = bentuk; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(geser, t + lama);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + lama);
    o.connect(g).connect(keras); o.start(t); o.stop(t + lama + 0.02);
  };
  const BUNYI = {
    // tok-tok kentongan tukang bakso
    pesan: () => { nada(820, 0, 0.07, 0.5, 'triangle', 620); nada(820, 0.13, 0.07, 0.5, 'triangle', 620); },
    // ting-ting sendok ke mangkok
    saji: () => { nada(2350, 0, 0.35, 0.16); nada(3520, 0, 0.2, 0.07); nada(2350, 0.12, 0.4, 0.14); },
    like: () => nada(300, 0, 0.09, 0.05, 'sawtooth', 160),
    follow: () => [523, 659, 784].forEach((f, i) => nada(f, i * 0.09, 0.3, 0.18, 'triangle')),
    share: () => [784, 988].forEach((f, i) => nada(f, i * 0.08, 0.25, 0.15, 'triangle')),
    gift: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, i * 0.1, 0.32, 0.2, 'square', f)),
    kejadian: () => [0, 0.22, 0.44].forEach((m) => { nada(660, m, 0.1, 0.25, 'square'); nada(495, m + 0.1, 0.1, 0.25, 'square'); }),
    bantu: () => nada(990, 0, 0.1, 0.15, 'triangle', 1320),
    berhasil: () => [392, 523, 659, 784, 1047].forEach((f, i) => nada(f, i * 0.11, 0.45, 0.22, 'triangle')),
    gagal: () => [392, 349, 311, 262].forEach((f, i) => nada(f, i * 0.18, 0.35, 0.2, 'triangle')),
  };
  const terakhir = {};
  addEventListener('pointerdown', nyalakan);
  addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') mati = !mati; else nyalakan(); });
  return (nama) => {
    if (mati || !BUNYI[nama] || !nyalakan()) return;
    const kini = ctx.currentTime;
    if (kini - (terakhir[nama] ?? -1) < 0.12) return; // live ramai tidak boleh jadi bising
    terakhir[nama] = kini;
    BUNYI[nama]();
  };
}
