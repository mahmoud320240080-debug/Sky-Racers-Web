/* ===== MAHMOUD: camera (3s intro, chase camera, cockpit camera on C) ===== */
import { THREE, camera } from './scene.js';
import { plane } from './plane.js';

export const cam = {
  introTime: 3, t: 0, playIntro: true,
  offset: new THREE.Vector3(0, 4, 10), followSpeed: 5,
  mode: 'chase',
  cockpitOffset: new THREE.Vector3(0, 0.55, -0.7),
};
if (!cam.playIntro) plane.canControl = true;

export function toggleCamera() {
  cam.mode = cam.mode === 'chase' ? 'cockpit' : 'chase';
}

export function updateCamera(dt) {
  plane.mesh.visible = cam.mode !== 'cockpit';
  if (cam.mode === 'cockpit') {
    const pos = plane.mesh.position.clone().add(cam.cockpitOffset.clone().applyQuaternion(plane.mesh.quaternion));
    camera.position.copy(pos);
    camera.quaternion.slerp(plane.mesh.quaternion, 1 - Math.exp(-15 * dt));
    return;
  }

  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(plane.pitch, plane.yaw, 0, 'YXZ'));
  const behind = plane.mesh.position.clone().add(cam.offset.clone().applyQuaternion(q));
  if (cam.playIntro && cam.t < cam.introTime) {
    cam.t += dt;
    const k = Math.min(cam.t / cam.introTime, 1), e = k * k * (3 - 2 * k);
    const front = plane.mesh.position.clone().add(new THREE.Vector3(5, 3, -14).applyQuaternion(q));
    camera.position.lerpVectors(front, behind, e);
    if (cam.t >= cam.introTime) plane.canControl = true;
  } else {
    camera.position.lerp(behind, 1 - Math.exp(-cam.followSpeed * dt));
  }
  camera.lookAt(plane.mesh.position);
}