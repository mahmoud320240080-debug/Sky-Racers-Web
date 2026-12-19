import { G, plane } from './config.js';
import { S } from './state.js';
import { Snd } from './sound.js';
import { $f } from './ui.js';

let lastHits = 0, lastBoosts = 0, lastNitro = false, flashA = 0;

export function resetEffects() {
  lastHits = 0; lastBoosts = 0; lastNitro = false; flashA = 0; G.shake = 0;
}

// Sounds + screen effects triggered by events (crash, boost, nitro)
export function updateEffects(dt) {
  if (plane.hits > lastHits) { Snd.crash(); G.shake = 1.2; flashA = 0.55; }
  lastHits = plane.hits;
  if (plane.boostsHit > lastBoosts) Snd.boost();
  lastBoosts = plane.boostsHit;
  if (plane.isNitroActive && !lastNitro) Snd.nitro();
  lastNitro = plane.isNitroActive;
  if (flashA > 0) { flashA = Math.max(0, flashA - dt * 1.6); $f.style.opacity = flashA; }
}

/* Camera shake (index.html calls this right after the camera update) */
G.afterCamera = dt => {
  const s = G.shake + (plane.boostTime > 0 ? 0.06 : 0);
  if (s > 0.002) {
    G.camera.position.x += (Math.random() - .5) * s;
    G.camera.position.y += (Math.random() - .5) * s;
  }
  G.shake *= Math.exp(-6 * dt);
};