import { G, css, fmt, ord, PLANES, PILOTS, DIFFS, LAP_OPTIONS, COLORS, N } from './config.js';
import { S, save } from './state.js';
import { Snd } from './sound.js';
import { applyPilot } from './pilots.js';
import { applyDifficulty } from './track.js';
import { ais } from './ai.js';
import { getBest } from './score.js';

// race.js fills these in (so ui.js doesn't need to import race.js)
export const actions = { reset() {}, start() {} };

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

export const $h = document.getElementById('rh'), $c = document.getElementById('rc'), $o = document.getElementById('ro');
export const $f = document.getElementById('rflash'), $aa = document.getElementById('rarra'), $ad = document.getElementById('rarrd');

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
export function showMenu() {
  S.state = 'menu'; G.paused = false; actions.reset(); $c.textContent = '';
  const btns = [1, 2, 3].map(i => `<button data-plane="${i}" class="${i === S.choice ? 'sel' : ''}">${PLANES[i].name}<small>Speed ${PLANES[i].speed} · Handling ${PLANES[i].handling}</small></button>`).join('');
  const sws = COLORS.map(c => `<button data-color="${c}" class="sw ${c === S.colorChoice ? 'sel' : ''}" style="background:${css(c)}"></button>`).join('');
  const pils = Object.keys(PILOTS).map(i => `<button data-pilot="${i}" class="pil ${+i === S.pilot ? 'sel' : ''}">${PILOTS[i].name}<small>${PILOTS[i].perk}</small></button>`).join('');
  const diffs = Object.keys(DIFFS).map(d => `<button data-diff="${d}" class="sm ${d === S.diffName ? 'sel' : ''}">${d}</button>`).join('');
  const laps = LAP_OPTIONS.map(n => `<button data-laps="${n}" class="sm ${n === S.laps ? 'sel' : ''}">${n}</button>`).join('');
  $o.innerHTML = `<h1>SKY RACERS</h1><p>Choose your plane</p><div class="row">${btns}</div>
    <p>Choose your pilot</p><div class="row">${pils}</div>
    <p>Plane color</p><div class="row">${sws}<button data-color="auto" class="auto ${S.colorChoice === null ? 'sel' : ''}">Default</button></div>
    <p>Difficulty</p><div class="row">${diffs}</div>
    <p>Laps</p><div class="row">${laps}</div>
    <p>${S.laps} laps · ${N} checkpoints · ${S.diffName} · Best score: ${getBest()}</p>
    <div class="row"><button data-act="start">Start Race</button><button data-act="exit">Exit</button></div>`;
  $o.classList.add('on');
}
export function showPause() {
  $o.innerHTML = `<h1>PAUSED</h1><button data-act="resume">Resume</button><button data-act="restart">Restart</button><button data-act="menu">Main Menu</button>`;
  $o.classList.add('on');
}
export function showResults() {
  const win = S.finalPlace === 1, pl = PILOTS[S.pilot];
  const rows = [{ n: 'You (' + pl.name + ')', t: S.raceTime }, ...ais.map(a => ({ n: a.name, t: a.finished ? a.time : null }))]
    .sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9))
    .map((r, i) => `<tr><td>${i + 1}</td><td>${r.n}</td><td>${r.t === null ? 'still racing' : fmt(r.t)}</td></tr>`).join('');
  const msg = win ? `Pilot ${pl.name} is the champion!` : S.finalPlace === 4 ? 'Better luck next time!' : 'Nice flying! Try again for 1st.';
  $o.innerHTML = `${win ? confettiHtml() : ''}
    <div class="res ${win ? 'win' : 'lose'}">
      ${win ? '<div class="trophy">🏆</div>' : ''}
      <div class="pav" style="background:${css(pl.helmet)}"></div>
      <h1>${win ? 'YOU WIN!' : 'FINISHED: ' + ord(S.finalPlace)}</h1>
      <p>${msg}</p>
      <table>${rows}</table>
      <div class="score">Score: ${S.finalScore}${S.newBest ? ' · NEW BEST!' : ''}</div><small>${S.scoreInfo}</small>
      <div class="row"><button data-act="restart">Race Again</button><button data-act="menu">Main Menu</button></div>
    </div>`;
  $o.classList.add('on');
}
function showExit() {
  S.state = 'exit'; actions.reset();
  $o.innerHTML = `<h1>THANKS FOR PLAYING!</h1><p>Sky Racers · Mahmoud, Youssef, Rahma</p>
    <div class="row"><button data-act="menu">Back to Menu</button></div>`;
  $o.classList.add('on');
  try { window.close(); } catch (e) {}
}
function pauseGame() {
  if (S.state !== 'racing' && S.state !== 'countdown') return;
  S.resumeState = S.state; S.state = 'paused'; G.paused = true; showPause();
}
function resumeGame() {
  G.paused = false; S.state = S.resumeState; $o.classList.remove('on');
}

/* ---------- Input ---------- */
$o.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  Snd.click();
  if (b.dataset.plane) { S.choice = +b.dataset.plane; G.selectPlane(S.choice); showMenu(); }
  else if (b.dataset.pilot) { S.pilot = +b.dataset.pilot; applyPilot(); showMenu(); }
  else if (b.dataset.diff) { S.diffName = b.dataset.diff; save('skyracers_diff', S.diffName); applyDifficulty(); showMenu(); }
  else if (b.dataset.laps) { S.laps = +b.dataset.laps; save('skyracers_laps', S.laps); showMenu(); }
  else if (b.dataset.color !== undefined) {
    S.colorChoice = b.dataset.color === 'auto' ? null : +b.dataset.color;
    G.setColor(S.colorChoice); showMenu();
  }
  else if (b.dataset.act === 'start' || b.dataset.act === 'restart') actions.start();
  else if (b.dataset.act === 'resume') resumeGame();
  else if (b.dataset.act === 'menu') showMenu();
  else if (b.dataset.act === 'exit') showExit();
});
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (S.state === 'paused') resumeGame(); else pauseGame();
  } else if (e.code === 'Enter' && S.state === 'menu') actions.start();
  else if (e.code === 'KeyN') Snd.toggle();
});