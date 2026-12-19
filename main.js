/* ===== Entry point: builds window.game and runs the main loop =====
   race.js and environment.js (loaded after this file) read window.game. */
import { THREE, scene, camera, renderer } from './scene.js';
import { PLANES } from './planeData.js';
import { mouse, hooks } from './input.js';
import { plane, selectPlane, setColor, updatePlane } from './plane.js';
import { obstacles, checkObstacles } from './obstacles.js';
import { updateFlames, updateSmoke } from './particles.js';
import { cam, updateCamera, toggleCamera } from './camera.js';
import { updateHud } from './debugHud.js';

// Connect input to the plane and camera
hooks.canControl = () => plane.canControl;
hooks.selectPlane = selectPlane;
hooks.toggleCamera = toggleCamera;

/* ---------- Shared with race.js / environment.js (must exist before the loop starts) ---------- */
window.game = { THREE, scene, camera, plane, cam, obstacles, PLANES, selectPlane, setColor, mouse };

/* ---------- Loop ---------- */
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (window.game.update) window.game.update(dt);          // race.js
  if (!window.game.paused) {
    updatePlane(dt);
    checkObstacles(dt);
    updateFlames(dt);
    updateSmoke(dt);
    updateCamera(dt);
    if (window.game.afterCamera) window.game.afterCamera(dt);   // camera shake (effects.js)
  }
  updateHud();
  renderer.render(scene, camera);
});