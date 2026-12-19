/* ===== Temporary debug text (race.js turns it off with plane.showDebugText = false) ===== */
import { plane } from './plane.js';

const hud = document.getElementById('hud');

export function updateHud() {
  if (!plane.showDebugText) { hud.textContent = ''; return; }
  hud.textContent = `Plane: ${plane.name}\nSpeed: ${plane.currentSpeed.toFixed(1)}\nNitro: ${plane.nitroAmount.toFixed(0)}` +
    (plane.isNitroActive ? '\nNITRO ON!' : '');
}