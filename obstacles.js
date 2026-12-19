/* ===== Obstacles + collision (track.js moves them onto the track) ===== */
import { THREE, scene } from './scene.js';
import { plane } from './plane.js';
export const obstacles = [];
const obMat = new THREE.MeshLambertMaterial({ color: 0xcc2222 });
for (let i = 0; i < 40; i++) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), obMat);
  o.position.set((Math.random() - .5) * 80, 8 + Math.random() * 30, -80 - i * 40);
  scene.add(o); obstacles.push(o);
}

export function checkObstacles(dt) {
  plane.hitCooldown -= dt;
  if (plane.hitCooldown > 0) return;
  for (const o of obstacles) {
    if (o.position.distanceTo(plane.mesh.position) < 3.8) {
      plane.currentSpeed *= 0.4; plane.hitCooldown = 1; plane.hits++; break;
    }
  }
}