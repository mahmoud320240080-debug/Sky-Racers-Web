/* ===== MAHMOUD: the plane (model, state, movement, nitro) ===== */
import { THREE, scene } from './scene.js';
import { PLANES } from './planeData.js';
import { keys, mouse, axis, deadzone, rad } from './input.js';

export const plane = {
  mesh: new THREE.Group(),
  // Names below are read by race.js / hud.js / effects.js. Don't rename.
  currentSpeed: 0, maxSpeed: 30, acceleration: 10, turnSpeed: 60,
  pitchSpeed: 40, maxPitch: 45, maxBank: 35, bankSmooth: 5,
  nitroAmount: 100, maxNitro: 100, nitroDrain: 30, nitroRecharge: 10, nitroMultiplier: 1.6,
  isNitroActive: false, nitroLocked: false,
  boostTime: 0,
  canControl: false,
  showDebugText: true,
  yaw: 0, pitch: 0, roll: 0, hitCooldown: 0, hits: 0, name: 'Balanced',
};

/* ---- Model (placeholder shapes, nose points to -Z) ---- */
const bodyMat = new THREE.MeshPhongMaterial({ color: 0x3498db, specular: 0xffffff, shininess: 80 });
const dark = new THREE.MeshPhongMaterial({ color: 0x333333, specular: 0x888888, shininess: 40 });
const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3, 12), bodyMat); fus.rotation.x = Math.PI / 2;
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 12), dark); nose.rotation.x = -Math.PI / 2; nose.position.z = -2;
const wings = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 1.1), bodyMat); wings.position.z = -0.2;
const tail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.6), bodyMat); tail.position.z = 1.3;
const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.6), dark); fin.position.set(0, 0.4, 1.3);
plane.mesh.add(fus, nose, wings, tail, fin);

/* ---- Propeller (spins faster with speed) ---- */
const prop = new THREE.Group(); prop.position.z = -2.6;
const bladeMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.05), bladeMat);
const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.05), bladeMat); blade2.rotation.z = Math.PI / 2;
const propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
prop.add(blade1, blade2, propDisc);
plane.mesh.add(prop);

plane.mesh.position.set(0, 20, 0);
plane.mesh.rotation.order = 'YXZ';
scene.add(plane.mesh);

/* ---- Plane choice + color ---- */
let currentPlaneId = 2, customColor = null;
export function selectPlane(id) {
  const s = PLANES[id]; if (!s) return;
  currentPlaneId = +id;
  plane.maxSpeed = s.speed; plane.acceleration = s.acceleration; plane.turnSpeed = s.handling;
  plane.name = s.name; bodyMat.color.setHex(customColor ?? s.color);
}
export function setColor(hex) { customColor = hex; selectPlane(currentPlaneId); }
selectPlane(2);

/* ---- Movement (called every frame) ---- */
export function updatePlane(dt) {
  const p = plane;
  const ctrl = p.canControl;
  if (!ctrl) mouse.x = mouse.y = 0;

  // Nitro: when it runs out it stays locked until the bar is full again
  if (p.nitroAmount <= 0) p.nitroLocked = true;
  else if (p.nitroAmount >= p.maxNitro) p.nitroLocked = false;
  const wantNitro = ctrl && keys.has('ShiftLeft') && !p.nitroLocked;
  p.isNitroActive = wantNitro;
  p.nitroAmount += (wantNitro ? -p.nitroDrain : p.nitroRecharge) * dt;
  p.nitroAmount = THREE.MathUtils.clamp(p.nitroAmount, 0, p.maxNitro);

  p.boostTime = Math.max(0, p.boostTime - dt);
  const fast = wantNitro || p.boostTime > 0;

  // Speed
  let throttle = ctrl ? axis('KeyW', 'KeyS') : 0;
  if (fast) throttle = 1;
  const limit = fast ? p.maxSpeed * p.nitroMultiplier : p.maxSpeed;
  const accel = fast ? p.acceleration * 3 : p.acceleration;
  p.currentSpeed += throttle * accel * dt;
  if (p.currentSpeed > limit) p.currentSpeed = Math.max(limit, p.currentSpeed - p.acceleration * 2 * dt);
  p.currentSpeed = Math.max(p.currentSpeed, 0);

  // Turn (keyboard + mouse)
  const mx = mouse.enabled ? deadzone(mouse.x) : 0;
  const my = mouse.enabled ? deadzone(mouse.y) : 0;
  const turn = ctrl ? THREE.MathUtils.clamp(axis('KeyD', 'KeyA') + mx, -1, 1) : 0;
  p.yaw -= rad(turn * p.turnSpeed * dt);

  // Climb / dive
  const pitchIn = ctrl ? THREE.MathUtils.clamp(axis('ArrowUp', 'ArrowDown') - my, -1, 1) : 0;
  p.pitch += rad(pitchIn * p.pitchSpeed * dt);
  p.pitch = THREE.MathUtils.clamp(p.pitch, -rad(p.maxPitch), rad(p.maxPitch));

  // Banking
  const targetRoll = -turn * rad(p.maxBank);
  p.roll += (targetRoll - p.roll) * Math.min(1, p.bankSmooth * dt);

  p.mesh.rotation.set(p.pitch, p.yaw, p.roll);
  p.mesh.translateZ(-p.currentSpeed * dt);
  if (p.mesh.position.y < 1.5) p.mesh.position.y = 1.5;
  p.mesh.updateMatrixWorld();

  // Propeller spin
  prop.rotation.z += (15 + p.currentSpeed * 0.9) * dt;
  propDisc.material.opacity = Math.min(0.3, 0.08 + p.currentSpeed / 200);
}