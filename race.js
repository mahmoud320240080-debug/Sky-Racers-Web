/* ===== Entry point: race flow + main update loop =====
   index.html loads this file; it imports everything else. */
import { G, plane, cam, N, RING_R, BOOST_R, BOOST_TIME } from './config.js';
import { S } from './state.js';
import { Snd } from './sound.js';
import { boosts, cps, colorRings } from './track.js';
import { ais, resetAIs, updateAIs, updateAIExtras } from './ai.js';
import { helmet } from './pilots.js';
import { computeFinalScore } from './score.js';
import { resetEffects, updateEffects } from './effects.js';
import { actions, showMenu, showResults, $c } from './ui.js';
import { updateHud } from './hud.js';

let lastCd = 0;

function resetRace() {
  const p = plane;
  p.mesh.position.set(0, 20, 0); p.mesh.rotation.set(0, 0, 0);
  p.yaw = p.pitch = p.roll = 0; p.currentSpeed = 0; p.nitroAmount = p.maxNitro; p.nitroLocked = false;
  p.hitCooldown = 0; p.hits = 0; p.boostsHit = 0; p.boostTime = 0; p.canControl = false;
  cam.t = 0; S.passed = 0; S.raceTime = 0; lastCd = 0;
  boosts.forEach(b => b.cd = 0);
  resetAIs();
  resetEffects();
  colorRings(0);
}
function startRace() {
  resetRace(); G.paused = false; S.state = 'countdown'; S.cdTime = 3;
  document.getElementById('ro').classList.remove('on');
}
function updateBoosts(dt) {
  for (const b of boosts) {
    b.cd = Math.max(0, b.cd - dt);
    if (S.state === 'racing' && b.cd === 0 && plane.mesh.position.distanceTo(b.p) < BOOST_R + 3) {
      plane.boostTime = BOOST_TIME; plane.boostsHit++; b.cd = 1.5;
    }
  }
}
function finish() {
  S.state = 'finished'; S.finalPlace = 1 + ais.filter(a => a.finished).length;
  computeFinalScore();
  if (S.finalPlace === 1) Snd.win(); else Snd.lose();
  showResults();
}

/* ---------- Called every frame by index.html ---------- */
G.update = dt => {
  plane.showDebugText = false;
  if (S.state === 'paused') { Snd.engine(0, 1, false, false); Snd.setMusic(null); return; }
  plane.canControl = S.state === 'racing';
  if (S.state === 'menu' || S.state === 'exit') plane.currentSpeed = 0;

  Snd.setMusic(S.state === 'menu' || S.state === 'exit' ? 'menu' : S.state === 'countdown' || S.state === 'racing' ? 'race' : null);
  Snd.engine(plane.currentSpeed, plane.maxSpeed, S.state === 'countdown' || S.state === 'racing' || S.state === 'finished', plane.isNitroActive || plane.boostTime > 0);

  const todTarget = (S.state === 'racing' || S.state === 'finished') ? Math.min(1, S.passed / (N * S.laps)) : 0;
  G.timeOfDay += (todTarget - G.timeOfDay) * Math.min(1, dt * 2);

  S.anim += dt;
  boosts.forEach((b, i) => b.g.scale.setScalar(1 + 0.07 * Math.sin(S.anim * 6 + i)));
  helmet.position.y = (S.state === 'finished' && S.finalPlace === 1) ? 0.5 + Math.abs(Math.sin(S.anim * 8)) * 0.3 : 0.5;

  updateEffects(dt);

  if (S.state === 'countdown') {
    S.cdTime -= dt;
    const n = Math.max(1, Math.ceil(S.cdTime));
    $c.textContent = n;
    if (n !== lastCd) { lastCd = n; Snd.beep(false); }
    if (S.cdTime <= 0) {
      S.state = 'racing'; $c.textContent = 'GO!'; Snd.beep(true);
      setTimeout(() => { if ($c.textContent === 'GO!') $c.textContent = ''; }, 800);
    }
  }
  if (S.state === 'racing') {
    S.raceTime += dt;
    updateBoosts(dt);
    const c = cps[S.passed % N];
    if (plane.mesh.position.distanceTo(c.p) < RING_R + 4) {
      S.passed++; colorRings(S.passed % N);
      if (S.passed >= N * S.laps) finish(); else Snd.chime();
    }
  }
  if (S.state === 'racing' || S.state === 'finished') updateAIs(dt);
  updateAIExtras(dt);
  if (S.state === 'finished') plane.currentSpeed *= Math.max(0, 1 - dt * 1.5);

  updateHud();
};

actions.reset = resetRace;
actions.start = startRace;
showMenu();