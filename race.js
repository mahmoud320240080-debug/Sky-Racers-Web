/* ===== YOUSSEF: race logic, AI, HUD, menus, score, boosts, tunnels, pilots, sound, minimap, difficulty =====
   Uses window.game from index.html (Mahmoud's part). */
const G = window.game, THREE = G.THREE, { scene, plane, cam, PLANES } = G;
const css = h => '#' + h.toString(16).padStart(6, '0');

/* ---------- Track: circuit of checkpoints (change N / R freely) ---------- */
const R = 220, N = 12, RING_R = 16;
const LAP_OPTIONS = [2, 3, 5];
let LAPS = (() => { try { const v = +localStorage.getItem('skyracers_laps'); return LAP_OPTIONS.includes(v) ? v : 2; } catch (e) { return 2; } })();
const STEP = 2 * Math.PI / N;
const trackPos = th => new THREE.Vector3(-R + R * Math.cos(th), 22 + 10 * Math.sin(3 * th), -R * Math.sin(th));
const trackTan = th => trackPos(th + 0.01).sub(trackPos(th - 0.01)).normalize();
const cps = [];
for (let k = 0; k < N; k++) {
  const th = (k + 1) * STEP, p = trackPos(th);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.9, 8, 40), new THREE.MeshBasicMaterial({ color: 0x3399ff }));
  ring.position.copy(p); ring.lookAt(p.clone().add(trackTan(th))); scene.add(ring);
  cps.push({ p, ring });
}
const seg = cps.map((c, k) => c.p.distanceTo(k ? cps[k - 1].p : trackPos(0)));

/* ---------- Obstacles: 40 from index.html + 20 extra for Hard ---------- */
G.obstacles.forEach((o, i) => {
  const th = (i + 0.5) * 2 * Math.PI / G.obstacles.length;
  const off = (i % 2 ? 1 : -1) * (18 + Math.random() * 14);
  o.position.copy(trackPos(th)).add(new THREE.Vector3(Math.cos(th), (Math.random() - .5) * 14, -Math.sin(th)).multiplyScalar(off));
});
const obTier = G.obstacles.map((o, i) => i % 2 === 0 ? 1 : 2);       // tier 1 = Easy+, 2 = Normal+, 3 = Hard only
{
  const mat = new THREE.MeshLambertMaterial({ color: 0xcc2222 });
  for (let i = 0; i < 20; i++) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), mat);
    const th = (i + 0.5) * 2 * Math.PI / 20;
    const off = (i % 2 ? -1 : 1) * (16 + Math.random() * 14);
    o.position.copy(trackPos(th)).add(new THREE.Vector3(Math.cos(th), (Math.random() - .5) * 14, -Math.sin(th)).multiplyScalar(off));
    scene.add(o); G.obstacles.push(o); obTier.push(3);
  }
}
const obOrig = G.obstacles.map(o => o.position.clone());
const prog = (passed, p) => passed + 1 - Math.min(1, p.distanceTo(cps[passed % N].p) / seg[passed % N]);

/* ---------- Boost zones ---------- */
const BOOST_R = 11, BOOST_TIME = 2;
const boosts = [];
for (let k = 0; k < N; k += 2) {
  const th = (k + 0.5) * STEP, p = trackPos(th);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(BOOST_R, 0.8, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff8800 })));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(BOOST_R, 36),
    new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
  g.position.copy(p); g.lookAt(p.clone().add(trackTan(th))); scene.add(g);
  boosts.push({ p, g, cd: 0 });
}

/* ---------- Tunnels ---------- */
const TUNNEL_R = 12;
function makeTunnel(from, to, count) {
  const geo = new THREE.TorusGeometry(TUNNEL_R, 0.6, 6, 28);
  for (let i = 0; i < count; i++) {
    const th = (from + (to - from) * i / (count - 1)) * STEP, p = trackPos(th);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xaa55ff : 0x55ddff }));
    m.position.copy(p); m.lookAt(p.clone().add(trackTan(th))); scene.add(m);
  }
}
makeTunnel(3.1, 3.9, 16);
makeTunnel(9.1, 9.9, 16);

// Shared with environment.js
G.track = { cps, boosts, R, N, STEP, trackPos };
G.timeOfDay = 0;       // 0 = day, 1 = sunset (environment.js reads it)
G.shake = 0;           // camera shake strength (used by G.afterCamera below)

/* ---------- Difficulty ---------- */
const DIFFS = {
  Easy:   { ai: 0.9,  ahead: 0.85, behind: 1.05, level: 1, mult: 0.8 },
  Normal: { ai: 1.0,  ahead: 0.9,  behind: 1.1,  level: 2, mult: 1 },
  Hard:   { ai: 1.1,  ahead: 1.0,  behind: 1.15, level: 3, mult: 1.25 },
};
let diffName = (() => { try { const v = localStorage.getItem('skyracers_diff'); return DIFFS[v] ? v : 'Normal'; } catch (e) { return 'Normal'; } })();
function applyDifficulty() {
  const lv = DIFFS[diffName].level;
  G.obstacles.forEach((o, i) => {
    const on = obTier[i] <= lv;
    o.visible = on;
    if (on) o.position.copy(obOrig[i]); else o.position.set(0, -500, 0);   // hidden ones can never be hit
  });
}
applyDifficulty();

/* ---------- PILOTS ---------- */
const PILOTS = {
  1: { name: 'Omar',  perk: 'Nitro recharges faster', helmet: 0xe74c3c, stats: { nitroRecharge: 17 }, crash: 150 },
  2: { name: 'Salma', perk: 'Sharper climb & dive',   helmet: 0x2ecc71, stats: { pitchSpeed: 58 },    crash: 150 },
  3: { name: 'Karim', perk: 'Stronger nitro',         helmet: 0xf1c40f, stats: { nitroMultiplier: 1.8, nitroDrain: 38 }, crash: 150 },
  4: { name: 'Nour',  perk: 'Crashes cost half',      helmet: 0x9b59b6, stats: { maxNitro: 120 },     crash: 75 },
};
const PILOT_BASE = { nitroRecharge: 10, nitroDrain: 30, nitroMultiplier: 1.6, pitchSpeed: 40, maxNitro: 100 };
function loadPilot() { try { const v = +localStorage.getItem('skyracers_pilot'); return PILOTS[v] ? v : 1; } catch (e) { return 1; } }
let pilotChoice = loadPilot();

const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshLambertMaterial({ color: 0xffffff }));
helmet.position.set(0, 0.5, -0.3);
const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: 0x111111 }));
visor.position.set(0, 0.52, -0.55);
plane.mesh.add(helmet, visor);

function applyPilot() {
  const pl = PILOTS[pilotChoice];
  Object.assign(plane, PILOT_BASE, pl.stats);
  helmet.material.color.setHex(pl.helmet);
  try { localStorage.setItem('skyracers_pilot', pilotChoice); } catch (e) {}
}
applyPilot();

/* ---------- SOUND (all generated with WebAudio, no files needed) ---------- */
const Snd = (() => {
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

/* ---------- Trails (smoke / boost puffs) for the AI planes ---------- */
const puffGeo = new THREE.SphereGeometry(0.3, 6, 6);
const TRAIL_LIFE = 1.2;
function makeTrail(n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; scene.add(m); arr.push({ m, life: 0, vel: new THREE.Vector3() });
  }
  return { arr, idx: 0, acc: 0 };
}
function stepTrail(tr, dt, mesh, emit, boosting) {
  if (emit) {
    tr.acc += dt * (boosting ? 45 : 20);
    while (tr.acc >= 1) {
      tr.acc -= 1;
      const s = tr.arr[tr.idx++ % tr.arr.length];
      s.m.position.set((Math.random() - .5) * .2, 0, 1.9).applyMatrix4(mesh.matrixWorld);
      s.vel.set((Math.random() - .5) * .8, 0.4 + Math.random() * 0.6, 0);
      s.life = TRAIL_LIFE; s.m.visible = true;
      s.m.material.color.setHex(boosting ? 0xffaa33 : 0xd8d8d8);
    }
  } else tr.acc = 0;
  for (const s of tr.arr) {
    if (s.life <= 0) { s.m.visible = false; continue; }
    s.life -= dt; s.m.position.addScaledVector(s.vel, dt);
    const k = Math.max(s.life / TRAIL_LIFE, 0);
    s.m.scale.setScalar(1 + (1 - k) * 3); s.m.material.opacity = k * 0.4;
  }
}

/* ---------- AI opponents ---------- */
function makeAI(color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color });
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 3.6), m);
  const w = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 1.1), m);
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.6), m); t.position.z = 1.3;
  const prop = new THREE.Group(); prop.position.z = -2.0;
  const bm = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, 0.05), bm);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, 0.05), bm); b2.rotation.z = Math.PI / 2;
  prop.add(b1, b2);
  g.add(f, w, t, prop); scene.add(g); return { g, prop };
}
function makeLabel(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 6; x.strokeStyle = '#000'; x.strokeText(text, 128, 34);
  x.fillStyle = css(color); x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, fog: false, depthWrite: false }));
  s.scale.set(16, 4, 1); s.visible = false; scene.add(s); return s;
}
const ais = [
  { name: 'Rival 1', mul: 0.85, color: 0x9b59b6, start: [-14, 20, 10] },
  { name: 'Rival 2', mul: 0.93, color: 0x2ecc71, start: [14, 20, 10] },
  { name: 'Rival 3', mul: 1.00, color: 0xe67e22, start: [0, 20, 22] },
].map(a => {
  const o = makeAI(a.color);
  return { ...a, mesh: o.g, prop: o.prop, dir: new THREE.Vector3(0, 0, -1), passed: 0, finished: false, time: 0,
    boostT: 0, cd: boosts.map(() => 0), trail: makeTrail(25), label: makeLabel(a.name, a.color) };
});

/* ---------- UI ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#rh{position:fixed;left:15px;top:10px;color:#fff;font:600 18px/1.6 sans-serif;text-shadow:0 1px 3px #000;pointer-events:none}
#rh b{font-size:34px}#rbar{width:220px;height:14px;background:#0006;border:2px solid #fff;margin-top:4px}
#rfill{display:block;height:100%;background:#3ab0ff}
#rc{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:800 120px sans-serif;text-shadow:0 4px 12px #000;pointer-events:none}
#rmap{position:fixed;left:15px;bottom:15px;width:170px;height:170px;background:#0008;border:2px solid #fff;border-radius:12px;display:none;pointer-events:none}
#rarr{position:fixed;top:14px;left:50%;transform:translateX(-50%);text-align:center;color:#fff;font:700 18px sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;display:none}
#rarra{font-size:38px;line-height:1;color:#33ff66}
#rflash{position:fixed;inset:0;background:radial-gradient(transparent 40%,#f00 130%);opacity:0;pointer-events:none}
#ro{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:9px;background:#000a;color:#fff;font-family:sans-serif;text-align:center;overflow:hidden}
#ro.on{display:flex}#ro h1{margin:0;font-size:48px}#ro p{margin:0}#ro .row{display:flex;gap:10px;align-items:center;justify-content:center}
#ro button{font:600 18px sans-serif;padding:10px 22px;border:2px solid #fff;border-radius:8px;background:#1d6fd6;color:#fff;cursor:pointer}
#ro button.sel{background:#f1c40f;color:#000}#ro small{display:block;font-weight:400;font-size:13px}
#ro button.sw{width:34px;height:34px;padding:0;border-radius:50%}
#ro button.sw.sel{border-color:#f1c40f;box-shadow:0 0 0 3px #f1c40f}
#ro button.auto{padding:6px 12px;font-size:14px}
#ro button.pil{padding:8px 14px;font-size:16px}
#ro button.sm{padding:6px 18px;font-size:15px}
#ro table{border-collapse:collapse;font-size:20px}#ro td{padding:4px 18px}
#ro .score{font-size:26px;font-weight:700;color:#f1c40f}
#ro .res{display:flex;flex-direction:column;align-items:center;gap:12px;position:relative}
#ro .pav{position:relative;width:84px;height:84px;border-radius:50%;border:4px solid #fff;box-sizing:border-box}
#ro .pav:after{content:'';position:absolute;left:14px;right:14px;top:34px;height:20px;border-radius:12px;background:#111}
#ro .trophy{font-size:64px;line-height:1}
#ro .res.win h1{color:#f1c40f;animation:pop .7s cubic-bezier(.2,1.6,.4,1) both}
#ro .res.win .pav,#ro .res.win .trophy{animation:hop .55s ease-in-out infinite alternate}
#ro .res.lose .pav{animation:sway 1.6s ease-in-out infinite alternate}
#ro .confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#ro .cf{position:absolute;top:-24px;width:10px;height:16px;animation:cfall linear infinite}
@keyframes pop{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes hop{to{transform:translateY(-22px) rotate(8deg)}}
@keyframes sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
@keyframes cfall{to{transform:translateY(110vh) rotate(720deg)}}
.boostmsg{color:#ff9d1c;font-weight:800}
</style>`);
document.body.insertAdjacentHTML('beforeend',
  '<div id="rh"></div><canvas id="rmap" width="170" height="170"></canvas>' +
  '<div id="rarr"><div id="rarra">▲</div><div id="rarrd"></div></div><div id="rflash"></div>' +
  '<div id="rc"></div><div id="ro" class="on"></div>');
const helpEl = document.getElementById('help');
if (helpEl) helpEl.insertAdjacentHTML('beforeend', '<br>N: sound on/off');
const $h = document.getElementById('rh'), $c = document.getElementById('rc'), $o = document.getElementById('ro');
const $f = document.getElementById('rflash'), $aa = document.getElementById('rarra'), $ad = document.getElementById('rarrd');

let state = 'menu', resumeState = 'racing', choice = 2, raceTime = 0, cdTime = 3, passed = 0, finalPlace = 0, anim = 0;
let colorChoice = null, finalScore = 0, scoreInfo = '', newBest = false;
let lastCd = 0, lastHits = 0, lastBoosts = 0, lastNitro = false, flashA = 0;
const COLORS = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6, 0xff8800, 0xffffff, 0x222222];
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const ord = n => ['', '1st', '2nd', '3rd', '4th'][n];

/* ---------- Score (best score is saved per difficulty + laps) ---------- */
const PLACE_BONUS = [0, 3000, 2000, 1000, 0];
const liveScore = () => Math.max(0, passed * 100 + plane.boostsHit * 50 - plane.hits * PILOTS[pilotChoice].crash);
const bestKey = () => `skyracers_best_${diffName}_${LAPS}`;
function getBest() { try { return +localStorage.getItem(bestKey()) || 0; } catch (e) { return 0; } }
function saveBest(s) { try { localStorage.setItem(bestKey(), s); } catch (e) {} }
plane.boostsHit = 0;

/* ---------- Winner confetti ---------- */
const CONFETTI_COLORS = ['#f1c40f', '#e74c3c', '#3498db', '#2ecc71', '#ff8800', '#ffffff'];
function confettiHtml() {
  let s = '';
  for (let i = 0; i < 70; i++) {
    const c = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    s += `<i class="cf" style="left:${(Math.random() * 100).toFixed(1)}%;background:${c};animation-duration:${(2.5 + Math.random() * 2.5).toFixed(2)}s;animation-delay:${(Math.random() * 2).toFixed(2)}s"></i>`;
  }
  return `<div class="confetti">${s}</div>`;
}

/* ---------- Screens ---------- */
function showMenu() {
  state = 'menu'; G.paused = false; resetRace(); $c.textContent = '';
  const btns = [1, 2, 3].map(i => `<button data-plane="${i}" class="${i === choice ? 'sel' : ''}">${PLANES[i].name}<small>Speed ${PLANES[i].speed} · Handling ${PLANES[i].handling}</small></button>`).join('');
  const sws = COLORS.map(c => `<button data-color="${c}" class="sw ${c === colorChoice ? 'sel' : ''}" style="background:${css(c)}"></button>`).join('');
  const pils = Object.keys(PILOTS).map(i => `<button data-pilot="${i}" class="pil ${+i === pilotChoice ? 'sel' : ''}">${PILOTS[i].name}<small>${PILOTS[i].perk}</small></button>`).join('');
  const diffs = Object.keys(DIFFS).map(d => `<button data-diff="${d}" class="sm ${d === diffName ? 'sel' : ''}">${d}</button>`).join('');
  const laps = LAP_OPTIONS.map(n => `<button data-laps="${n}" class="sm ${n === LAPS ? 'sel' : ''}">${n}</button>`).join('');
  $o.innerHTML = `<h1>SKY RACERS</h1><p>Choose your plane</p><div class="row">${btns}</div>
    <p>Choose your pilot</p><div class="row">${pils}</div>
    <p>Plane color</p><div class="row">${sws}<button data-color="auto" class="auto ${colorChoice === null ? 'sel' : ''}">Default</button></div>
    <p>Difficulty</p><div class="row">${diffs}</div>
    <p>Laps</p><div class="row">${laps}</div>
    <p>${LAPS} laps · ${N} checkpoints · ${diffName} · Best score: ${getBest()}</p>
    <div class="row"><button data-act="start">Start Race</button><button data-act="exit">Exit</button></div>`;
  $o.classList.add('on');
}
function showPause() {
  $o.innerHTML = `<h1>PAUSED</h1><button data-act="resume">Resume</button><button data-act="restart">Restart</button><button data-act="menu">Main Menu</button>`;
  $o.classList.add('on');
}
function showResults() {
  const win = finalPlace === 1, pl = PILOTS[pilotChoice];
  const rows = [{ n: 'You (' + pl.name + ')', t: raceTime }, ...ais.map(a => ({ n: a.name, t: a.finished ? a.time : null }))]
    .sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9))
    .map((r, i) => `<tr><td>${i + 1}</td><td>${r.n}</td><td>${r.t === null ? 'still racing' : fmt(r.t)}</td></tr>`).join('');
  const msg = win ? `Pilot ${pl.name} is the champion!` : finalPlace === 4 ? 'Better luck next time!' : 'Nice flying! Try again for 1st.';
  $o.innerHTML = `${win ? confettiHtml() : ''}
    <div class="res ${win ? 'win' : 'lose'}">
      ${win ? '<div class="trophy">🏆</div>' : ''}
      <div class="pav" style="background:${css(pl.helmet)}"></div>
      <h1>${win ? 'YOU WIN!' : 'FINISHED: ' + ord(finalPlace)}</h1>
      <p>${msg}</p>
      <table>${rows}</table>
      <div class="score">Score: ${finalScore}${newBest ? ' · NEW BEST!' : ''}</div><small>${scoreInfo}</small>
      <div class="row"><button data-act="restart">Race Again</button><button data-act="menu">Main Menu</button></div>
    </div>`;
  $o.classList.add('on');
}
function showExit() {
  state = 'exit'; resetRace();
  $o.innerHTML = `<h1>THANKS FOR PLAYING!</h1><p>Sky Racers · Mahmoud, Youssef, Rahma</p>
    <div class="row"><button data-act="menu">Back to Menu</button></div>`;
  $o.classList.add('on');
  try { window.close(); } catch (e) {}
}
function pauseGame() {
  if (state !== 'racing' && state !== 'countdown') return;
  resumeState = state; state = 'paused'; G.paused = true; showPause();
}
function resumeGame() {
  G.paused = false; state = resumeState; $o.classList.remove('on');
}
$o.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  Snd.click();
  if (b.dataset.plane) { choice = +b.dataset.plane; G.selectPlane(choice); showMenu(); }
  else if (b.dataset.pilot) { pilotChoice = +b.dataset.pilot; applyPilot(); showMenu(); }
  else if (b.dataset.diff) {
    diffName = b.dataset.diff; try { localStorage.setItem('skyracers_diff', diffName); } catch (er) {}
    applyDifficulty(); showMenu();
  }
  else if (b.dataset.laps) {
    LAPS = +b.dataset.laps; try { localStorage.setItem('skyracers_laps', LAPS); } catch (er) {}
    showMenu();
  }
  else if (b.dataset.color !== undefined) {
    colorChoice = b.dataset.color === 'auto' ? null : +b.dataset.color;
    G.setColor(colorChoice); showMenu();
  }
  else if (b.dataset.act === 'start' || b.dataset.act === 'restart') startRace();
  else if (b.dataset.act === 'resume') resumeGame();
  else if (b.dataset.act === 'menu') showMenu();
  else if (b.dataset.act === 'exit') showExit();
});
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'paused') resumeGame(); else pauseGame();
  } else if (e.code === 'Enter' && state === 'menu') startRace();
  else if (e.code === 'KeyN') Snd.toggle();
});

/* ---------- Race flow ---------- */
function colorRings(next) {
  cps.forEach((c, k) => c.ring.material.color.setHex(k === next ? 0x33ff66 : k === N - 1 ? 0xffd700 : 0x3399ff));
}
function resetRace() {
  const p = plane;
  p.mesh.position.set(0, 20, 0); p.mesh.rotation.set(0, 0, 0);
  p.yaw = p.pitch = p.roll = 0; p.currentSpeed = 0; p.nitroAmount = p.maxNitro; p.nitroLocked = false;
  p.hitCooldown = 0; p.hits = 0; p.boostsHit = 0; p.boostTime = 0; p.canControl = false;
  cam.t = 0; passed = 0; raceTime = 0;
  lastHits = 0; lastBoosts = 0; lastNitro = false; lastCd = 0; flashA = 0; G.shake = 0;
  boosts.forEach(b => b.cd = 0);
  ais.forEach(a => {
    a.mesh.position.set(...a.start); a.dir.set(0, 0, -1); a.mesh.rotation.set(0, 0, 0);
    a.passed = 0; a.finished = false; a.time = 0; a.boostT = 0; a.cd.fill(0);
    a.trail.arr.forEach(s => { s.life = 0; s.m.visible = false; });
  });
  colorRings(0);
}
function startRace() {
  resetRace(); G.paused = false; state = 'countdown'; cdTime = 3; $o.classList.remove('on');
}
function place() {
  const me = prog(passed, plane.mesh.position); let r = 1;
  for (const a of ais) if ((a.finished ? 1e6 : prog(a.passed, a.mesh.position)) > me) r++;
  return r;
}
function updateAIs(dt) {
  const D = DIFFS[diffName], base = plane.maxSpeed, me = prog(passed, plane.mesh.position);
  for (const a of ais) {
    const to = cps[a.passed % N].p.clone().sub(a.mesh.position);
    if (to.length() < RING_R + 10) {
      a.passed++;
      if (a.passed >= N * LAPS && !a.finished && state === 'racing') { a.finished = true; a.time = raceTime; }
    }
    // AI also uses boost rings when it flies near them
    a.boostT = Math.max(0, a.boostT - dt);
    boosts.forEach((b, i) => {
      a.cd[i] = Math.max(0, a.cd[i] - dt);
      if (a.cd[i] === 0 && a.mesh.position.distanceTo(b.p) < BOOST_R + 12) { a.boostT = BOOST_TIME; a.cd[i] = 3; }
    });
    let speed = base * a.mul * D.ai;
    if (a.boostT > 0) speed *= 1.3;
    const diff = prog(a.passed, a.mesh.position) - me;       // rubber-banding
    speed *= diff > 1 ? D.ahead : diff < -1 ? D.behind : 1;
    a.dir.lerp(to.normalize(), Math.min(1, 2.2 * dt)).normalize();
    a.mesh.position.addScaledVector(a.dir, speed * dt);
    a.mesh.lookAt(a.mesh.position.clone().sub(a.dir));
    a.mesh.updateMatrixWorld();
  }
}
function updateAIExtras(dt) {                                 // trails, spinning props, name labels
  const live = state === 'racing' || state === 'finished';
  const show = live || state === 'countdown';
  for (const a of ais) {
    stepTrail(a.trail, dt, a.mesh, live, a.boostT > 0);
    a.prop.rotation.z += 40 * dt;
    a.label.visible = show;
    a.label.position.copy(a.mesh.position); a.label.position.y += 3.5;
  }
}
function updateBoosts(dt) {
  for (const b of boosts) {
    b.cd = Math.max(0, b.cd - dt);
    if (state === 'racing' && b.cd === 0 && plane.mesh.position.distanceTo(b.p) < BOOST_R + 3) {
      plane.boostTime = BOOST_TIME; plane.boostsHit++; b.cd = 1.5;
    }
  }
}
function finish() {
  state = 'finished'; finalPlace = 1 + ais.filter(a => a.finished).length;
  const D = DIFFS[diffName];
  const base = liveScore(), timeBonus = Math.max(0, Math.round(1500 * LAPS - raceTime * 15)), placeBonus = PLACE_BONUS[finalPlace] || 0;
  finalScore = Math.round((base + timeBonus + placeBonus) * D.mult);
  scoreInfo = `Checkpoints/boosts/crashes ${base} + Time ${timeBonus} + Place ${placeBonus} · x${D.mult} (${diffName}) · Crashes: ${plane.hits} · Boosts: ${plane.boostsHit}`;
  newBest = finalScore > getBest();
  if (newBest) saveBest(finalScore);
  if (finalPlace === 1) Snd.win(); else Snd.lose();
  showResults();
}

/* ---------- Minimap + next-checkpoint arrow ---------- */
const mapC = document.getElementById('rmap'), mc = mapC.getContext('2d'), MK = 0.27, MC = 85;
const mx = x => Math.max(6, Math.min(164, MC + (x + R) * MK));
const my = z => Math.max(6, Math.min(164, MC + z * MK));
const mapPts = [];
for (let i = 0; i <= 96; i++) { const p = trackPos(i / 96 * 2 * Math.PI); mapPts.push([mx(p.x), my(p.z)]); }
function drawMap() {
  mc.clearRect(0, 0, 170, 170);
  mc.lineJoin = 'round'; mc.beginPath();
  mapPts.forEach((p, i) => i ? mc.lineTo(p[0], p[1]) : mc.moveTo(p[0], p[1]));
  mc.strokeStyle = '#ffffff55'; mc.lineWidth = 5; mc.stroke();
  boosts.forEach(b => { mc.fillStyle = '#ff8800'; mc.beginPath(); mc.arc(mx(b.p.x), my(b.p.z), 2.5, 0, 7); mc.fill(); });
  const nx = passed % N;
  cps.forEach((c, k) => { mc.fillStyle = k === nx ? '#33ff66' : '#3399ff'; mc.beginPath(); mc.arc(mx(c.p.x), my(c.p.z), k === nx ? 5 : 3, 0, 7); mc.fill(); });
  ais.forEach(a => { mc.fillStyle = css(a.color); mc.beginPath(); mc.arc(mx(a.mesh.position.x), my(a.mesh.position.z), 4, 0, 7); mc.fill(); });
  const ang = Math.atan2(-Math.cos(plane.yaw), -Math.sin(plane.yaw));
  mc.save(); mc.translate(mx(plane.mesh.position.x), my(plane.mesh.position.z)); mc.rotate(ang);
  mc.fillStyle = '#fff'; mc.strokeStyle = '#000'; mc.lineWidth = 1.5;
  mc.beginPath(); mc.moveTo(8, 0); mc.lineTo(-6, 5); mc.lineTo(-4, 0); mc.lineTo(-6, -5); mc.closePath(); mc.fill(); mc.stroke();
  mc.restore();
}
function updateArrow() {
  const tgt = cps[passed % N].p, cam3 = G.camera;
  cam3.updateMatrixWorld();
  const l = cam3.worldToLocal(tgt.clone()), ndc = tgt.clone().project(cam3);
  const onScreen = l.z < 0 && Math.abs(ndc.x) < 0.9 && Math.abs(ndc.y) < 0.9;
  $aa.style.opacity = onScreen ? 0 : 1;
  $aa.style.transform = `rotate(${Math.atan2(l.x, l.y)}rad)`;
  $ad.textContent = Math.round(plane.mesh.position.distanceTo(tgt)) + ' m';
}

/* ---------- Camera shake (index.html calls this right after the camera update) ---------- */
G.afterCamera = dt => {
  const s = G.shake + (plane.boostTime > 0 ? 0.06 : 0);
  if (s > 0.002) {
    G.camera.position.x += (Math.random() - .5) * s;
    G.camera.position.y += (Math.random() - .5) * s;
  }
  G.shake *= Math.exp(-6 * dt);
};

/* ---------- Called every frame by index.html ---------- */
G.update = dt => {
  plane.showDebugText = false;
  if (state === 'paused') { Snd.engine(0, 1, false, false); Snd.setMusic(null); return; }
  plane.canControl = state === 'racing';
  if (state === 'menu' || state === 'exit') plane.currentSpeed = 0;

  Snd.setMusic(state === 'menu' || state === 'exit' ? 'menu' : state === 'countdown' || state === 'racing' ? 'race' : null);
  Snd.engine(plane.currentSpeed, plane.maxSpeed, state === 'countdown' || state === 'racing' || state === 'finished', plane.isNitroActive || plane.boostTime > 0);

  const todTarget = (state === 'racing' || state === 'finished') ? Math.min(1, passed / (N * LAPS)) : 0;
  G.timeOfDay += (todTarget - G.timeOfDay) * Math.min(1, dt * 2);

  anim += dt;
  boosts.forEach((b, i) => b.g.scale.setScalar(1 + 0.07 * Math.sin(anim * 6 + i)));
  helmet.position.y = (state === 'finished' && finalPlace === 1) ? 0.5 + Math.abs(Math.sin(anim * 8)) * 0.3 : 0.5;

  // sound + effects triggered by events
  if (plane.hits > lastHits) { Snd.crash(); G.shake = 1.2; flashA = 0.55; }
  lastHits = plane.hits;
  if (plane.boostsHit > lastBoosts) Snd.boost();
  lastBoosts = plane.boostsHit;
  if (plane.isNitroActive && !lastNitro) Snd.nitro();
  lastNitro = plane.isNitroActive;
  if (flashA > 0) { flashA = Math.max(0, flashA - dt * 1.6); $f.style.opacity = flashA; }

  if (state === 'countdown') {
    cdTime -= dt;
    const n = Math.max(1, Math.ceil(cdTime));
    $c.textContent = n;
    if (n !== lastCd) { lastCd = n; Snd.beep(false); }
    if (cdTime <= 0) {
      state = 'racing'; $c.textContent = 'GO!'; Snd.beep(true);
      setTimeout(() => { if ($c.textContent === 'GO!') $c.textContent = ''; }, 800);
    }
  }
  if (state === 'racing') {
    raceTime += dt;
    updateBoosts(dt);
    const c = cps[passed % N];
    if (plane.mesh.position.distanceTo(c.p) < RING_R + 4) {
      passed++; colorRings(passed % N);
      if (passed >= N * LAPS) finish(); else Snd.chime();
    }
  }
  if (state === 'racing' || state === 'finished') updateAIs(dt);
  updateAIExtras(dt);
  if (state === 'finished') plane.currentSpeed *= Math.max(0, 1 - dt * 1.5);

  const inRace = state === 'racing' || state === 'finished' || state === 'countdown';
  mapC.style.display = inRace ? 'block' : 'none';
  document.getElementById('rarr').style.display = (state === 'racing' || state === 'countdown') ? 'block' : 'none';
  if (inRace) drawMap();
  if (state === 'racing' || state === 'countdown') updateArrow();

  if (inRace) {
    const lap = Math.min(LAPS, Math.floor(passed / N) + 1);
    const shown = state === 'finished' ? finalScore : liveScore();
    const status = plane.boostTime > 0 ? '<span class="boostmsg">BOOST!</span>'
      : plane.isNitroActive ? 'NITRO!' : plane.nitroLocked ? 'Recharging...' : 'Nitro';
    $h.innerHTML = `<b>${plane.currentSpeed.toFixed(0)}</b> speed<br>Lap ${lap}/${LAPS} · Place ${place()}/4 · ${fmt(raceTime)}<br>Score ${shown} · ${status}<div id="rbar"><span id="rfill" style="width:${(plane.nitroAmount / plane.maxNitro * 100).toFixed(1)}%"></span></div>`;
  } else {
    $h.innerHTML = '';
  }
};

showMenu();