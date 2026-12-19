import { THREE, plane, PILOTS, PILOT_BASE } from './config.js';
import { S, save } from './state.js';

export const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshLambertMaterial({ color: 0xffffff }));
helmet.position.set(0, 0.5, -0.3);
const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: 0x111111 }));
visor.position.set(0, 0.52, -0.55);
plane.mesh.add(helmet, visor);

export function applyPilot() {
  const pl = PILOTS[S.pilot];
  Object.assign(plane, PILOT_BASE, pl.stats);
  helmet.material.color.setHex(pl.helmet);
  save('skyracers_pilot', S.pilot);
}
applyPilot();