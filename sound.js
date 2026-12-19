/* All sounds generated with WebAudio, no files needed */
export const Snd = (() => {
  let ctx = null, master = null, noiseBuf = null, engOsc = null, engFilt = null, engGain = null;
  let on = true, mode = null, timer = null, step = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const MENU = { lead: [57, 60, 64, 67, 64, 60, 62, 65, 69, 72, 69, 65], bass: [45, 45, 48, 43], ms: 240, vol: 0.05 };
  const RACE = { lead: [62, 65, 69, 74, 69, 65, 64, 67, 71, 76, 71, 67], bass: [38, 38, 41, 36], ms: 170, vol: 0.045 };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = on ? 0.6 : 0; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 55;
      engFilt = ctx.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 300;
      engGain = ctx.createGain(); engGain.gain.value = 0;
      engOsc.connect(engFilt); engFilt.connect(engGain); engGain.connect(master); engOsc.start();
      restart();
    } catch (e) { ctx = null; }
  }
  function tone(f, dur, type = 'sine', vol = 0.2, delay = 0, slide = null) {
    if (!ctx) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, f1, f2) {
    if (!ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }
  function restart() {
    clearInterval(timer); timer = null;
    if (!ctx || !mode) return;
    const M = mode === 'menu' ? MENU : RACE; step = 0;
    timer = setInterval(() => {
      if (!ctx) return;
      const i = step++;
      tone(hz(M.lead[i % M.lead.length]), 0.2, 'square', M.vol);
      if (i % 4 === 0) tone(hz(M.bass[((i / 4) | 0) % M.bass.length]), 0.5, 'triangle', M.vol * 2.2);
    }, M.ms);
  }
  return {
    init,
    setMusic(m) { if (m === mode) return; mode = m; restart(); },
    toggle() { on = !on; if (master) master.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.05); return on; },
    engine(sp, max, active, fast) {
      if (!ctx) return;
      const t = ctx.currentTime, r = Math.min(1, sp / (max || 1));
      engOsc.frequency.setTargetAtTime(50 + r * 70 + (fast ? 25 : 0), t, 0.08);
      engFilt.frequency.setTargetAtTime(250 + r * 500, t, 0.1);
      engGain.gain.setTargetAtTime(active ? 0.05 + r * 0.07 : 0, t, 0.12);
    },
    click() { tone(520, 0.06, 'square', 0.08); },
    beep(go) { tone(go ? 880 : 440, go ? 0.45 : 0.18, 'square', 0.15); },
    chime() { tone(660, 0.12, 'sine', 0.2); tone(990, 0.2, 'sine', 0.18, 0.09); },
    boost() { noise(0.6, 0.35, 400, 3000); tone(300, 0.5, 'sawtooth', 0.08, 0, 900); },
    nitro() { noise(0.4, 0.25, 300, 2000); },
    crash() { noise(0.5, 0.6, 1200, 80); tone(110, 0.4, 'sawtooth', 0.3, 0, 40); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 'square', 0.14, i * 0.14)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, i * 0.22)); },
  };
})();
addEventListener('pointerdown', Snd.init);
addEventListener('keydown', Snd.init);