/* ===== Particles: nitro/boost flame + smoke trail of the player's plane ===== */
import { THREE, scene } from './scene.js';
import { plane } from './plane.js';

/* ---------- Nitro / boost flame ---------- */
const flameGeo = new THREE.SphereGeometry(0.18, 6, 6);
const flames = [];
for (let i = 0; i < 50; i++) {
  const m = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.visible = false; scene.add(m); flames.push({ m, life: 0, vel: new THREE.Vector3() });
}
let flameIdx = 0;
export function updateFlames(dt) {
  if (plane.isNitroActive || plane.boostTime > 0) {
    for (let n = 0; n < 2; n++) {
      const f = flames[flameIdx++ % flames.length];
      const back = new THREE.Vector3(0, 0, 1.8).applyMatrix4(plane.mesh.matrixWorld);
      f.m.position.copy(back).add(new THREE.Vector3((Math.random() - .5) * .3, (Math.random() - .5) * .3, 0));
      f.vel.set(0, 0, 8 + Math.random() * 4).applyQuaternion(plane.mesh.quaternion);
      f.life = 0.4; f.m.visible = true; f.m.scale.setScalar(1);
    }
  }
  for (const f of flames) {
    if (f.life <= 0) { f.m.visible = false; continue; }
    f.life -= dt; f.m.position.addScaledVector(f.vel, dt);
    const k = Math.max(f.life / 0.4, 0);
    f.m.scale.setScalar(k + 0.1); f.m.material.opacity = k;
    f.m.material.color.setHex(k > 0.5 ? 0xffcc33 : 0xff4400);
  }
}

/* ---------- Smoke trail (light gray puffs behind the plane) ---------- */
const smokeGeo = new THREE.SphereGeometry(0.3, 6, 6);
const smoke = [];
for (let i = 0; i < 60; i++) {
  const m = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0, depthWrite: false }));
  m.visible = false; scene.add(m); smoke.push({ m, life: 0, vel: new THREE.Vector3() });
}
let smokeIdx = 0, smokeAcc = 0;
const SMOKE_LIFE = 1.4;
export function updateSmoke(dt) {
  if (plane.currentSpeed > 3) {
    smokeAcc += dt * 30;                                   // ~30 puffs per second
    while (smokeAcc >= 1) {
      smokeAcc -= 1;
      const s = smoke[smokeIdx++ % smoke.length];
      const back = new THREE.Vector3((Math.random() - .5) * .2, 0, 1.9).applyMatrix4(plane.mesh.matrixWorld);
      s.m.position.copy(back);
      s.vel.set((Math.random() - .5) * .8, 0.4 + Math.random() * 0.6, 0);
      s.life = SMOKE_LIFE; s.m.visible = true;
    }
  } else smokeAcc = 0;
  for (const s of smoke) {
    if (s.life <= 0) { s.m.visible = false; continue; }
    s.life -= dt; s.m.position.addScaledVector(s.vel, dt);
    const k = Math.max(s.life / SMOKE_LIFE, 0);
    s.m.scale.setScalar(1 + (1 - k) * 4);                  // grows as it fades
    s.m.material.opacity = k * 0.35;
  }
}