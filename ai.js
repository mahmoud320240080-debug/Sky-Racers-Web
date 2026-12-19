import { THREE, scene, plane, css, N, RING_R, BOOST_R, BOOST_TIME, DIFFS } from './config.js';
import { S } from './state.js';
import { cps, boosts, prog } from './track.js';

/* ---------- Trails (smoke / boost puffs) ---------- */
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

/* ---------- AI plane model + name label (Rahma can swap makeAI for her models) ---------- */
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

export const ais = [
  { name: 'Rival 1', mul: 0.85, color: 0x9b59b6, start: [-14, 20, 10] },
  { name: 'Rival 2', mul: 0.93, color: 0x2ecc71, start: [14, 20, 10] },
  { name: 'Rival 3', mul: 1.00, color: 0xe67e22, start: [0, 20, 22] },
].map(a => {
  const o = makeAI(a.color);
  return { ...a, mesh: o.g, prop: o.prop, dir: new THREE.Vector3(0, 0, -1), passed: 0, finished: false, time: 0,
    boostT: 0, cd: boosts.map(() => 0), trail: makeTrail(25), label: makeLabel(a.name, a.color) };
});

export function resetAIs() {
  ais.forEach(a => {
    a.mesh.position.set(...a.start); a.dir.set(0, 0, -1); a.mesh.rotation.set(0, 0, 0);
    a.passed = 0; a.finished = false; a.time = 0; a.boostT = 0; a.cd.fill(0);
    a.trail.arr.forEach(s => { s.life = 0; s.m.visible = false; });
  });
}

export function place() {
  const me = prog(S.passed, plane.mesh.position); let r = 1;
  for (const a of ais) if ((a.finished ? 1e6 : prog(a.passed, a.mesh.position)) > me) r++;
  return r;
}

export function updateAIs(dt) {
  const D = DIFFS[S.diffName], base = plane.maxSpeed, me = prog(S.passed, plane.mesh.position);
  for (const a of ais) {
    const to = cps[a.passed % N].p.clone().sub(a.mesh.position);
    if (to.length() < RING_R + 10) {
      a.passed++;
      if (a.passed >= N * S.laps && !a.finished && S.state === 'racing') { a.finished = true; a.time = S.raceTime; }
    }
    // AI also uses boost rings when it flies near them
    a.boostT = Math.max(0, a.boostT - dt);
    boosts.forEach((b, i) => {
      a.cd[i] = Math.max(0, a.cd[i] - dt);
      if (a.cd[i] === 0 && a.mesh.position.distanceTo(b.p) < BOOST_R + 12) { a.boostT = BOOST_TIME; a.cd[i] = 3; }
    });
    let speed = base * a.mul * D.ai;
    if (a.boostT > 0) speed *= 1.15;
    const diff = prog(a.passed, a.mesh.position) - me;       // rubber-banding
    speed *= diff > 1 ? D.ahead : diff < -1 ? D.behind : 1;
    a.dir.lerp(to.normalize(), Math.min(1, 2.2 * dt)).normalize();
    a.mesh.position.addScaledVector(a.dir, speed * dt);
    a.mesh.lookAt(a.mesh.position.clone().sub(a.dir));
    a.mesh.updateMatrixWorld();
  }
}

export function updateAIExtras(dt) {                          // trails, spinning props, name labels
  const live = S.state === 'racing' || S.state === 'finished';
  const show = live || S.state === 'countdown';
  for (const a of ais) {
    stepTrail(a.trail, dt, a.mesh, live, a.boostT > 0);
    a.prop.rotation.z += 40 * dt;
    a.label.visible = show;
    a.label.position.copy(a.mesh.position); a.label.position.y += 3.5;
  }
}