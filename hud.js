import { G, plane, css, fmt, R, N } from './config.js';
import { S } from './state.js';
import { trackPos, cps, boosts } from './track.js';
import { ais, place } from './ai.js';
import { liveScore } from './score.js';
import { $h, $aa, $ad } from './ui.js';

/* ---------- Minimap ---------- */
const mapC = document.getElementById('rmap'), mc = mapC.getContext('2d'), MK = 0.27, MC = 85;
const arrEl = document.getElementById('rarr');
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
  const nx = S.passed % N;
  cps.forEach((c, k) => { mc.fillStyle = k === nx ? '#33ff66' : '#3399ff'; mc.beginPath(); mc.arc(mx(c.p.x), my(c.p.z), k === nx ? 5 : 3, 0, 7); mc.fill(); });
  ais.forEach(a => { mc.fillStyle = css(a.color); mc.beginPath(); mc.arc(mx(a.mesh.position.x), my(a.mesh.position.z), 4, 0, 7); mc.fill(); });
  const ang = Math.atan2(-Math.cos(plane.yaw), -Math.sin(plane.yaw));
  mc.save(); mc.translate(mx(plane.mesh.position.x), my(plane.mesh.position.z)); mc.rotate(ang);
  mc.fillStyle = '#fff'; mc.strokeStyle = '#000'; mc.lineWidth = 1.5;
  mc.beginPath(); mc.moveTo(8, 0); mc.lineTo(-6, 5); mc.lineTo(-4, 0); mc.lineTo(-6, -5); mc.closePath(); mc.fill(); mc.stroke();
  mc.restore();
}

/* ---------- Next-checkpoint arrow ---------- */
function updateArrow() {
  const tgt = cps[S.passed % N].p, cam3 = G.camera;
  cam3.updateMatrixWorld();
  const l = cam3.worldToLocal(tgt.clone()), ndc = tgt.clone().project(cam3);
  const onScreen = l.z < 0 && Math.abs(ndc.x) < 0.9 && Math.abs(ndc.y) < 0.9;
  $aa.style.opacity = onScreen ? 0 : 1;
  $aa.style.transform = `rotate(${Math.atan2(l.x, l.y)}rad)`;
  $ad.textContent = Math.round(plane.mesh.position.distanceTo(tgt)) + ' m';
}

/* ---------- Main HUD (called every frame) ---------- */
export function updateHud() {
  const st = S.state;
  const inRace = st === 'racing' || st === 'finished' || st === 'countdown';
  const arrow = st === 'racing' || st === 'countdown';
  mapC.style.display = inRace ? 'block' : 'none';
  arrEl.style.display = arrow ? 'block' : 'none';
  if (inRace) drawMap();
  if (arrow) updateArrow();

  if (!inRace) { $h.innerHTML = ''; return; }
  const lap = Math.min(S.laps, Math.floor(S.passed / N) + 1);
  const shown = st === 'finished' ? S.finalScore : liveScore();
  const status = plane.boostTime > 0 ? '<span class="boostmsg">BOOST!</span>'
    : plane.isNitroActive ? 'NITRO!' : plane.nitroLocked ? 'Recharging...' : 'Nitro';
  $h.innerHTML = `<b>${plane.currentSpeed.toFixed(0)}</b> speed<br>Lap ${lap}/${S.laps} · Place ${place()}/4 · ${fmt(S.raceTime)}<br>Score ${shown} · ${status}<div id="rbar"><span id="rfill" style="width:${(plane.nitroAmount / plane.maxNitro * 100).toFixed(1)}%"></span></div>`;
}