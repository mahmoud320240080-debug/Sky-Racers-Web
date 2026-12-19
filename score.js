import { plane, DIFFS, PILOTS, PLACE_BONUS } from './config.js';
import { S, save } from './state.js';

plane.boostsHit = 0;

export const liveScore = () =>
  Math.max(0, S.passed * 100 + plane.boostsHit * 50 - plane.hits * PILOTS[S.pilot].crash);

const bestKey = () => `skyracers_best_${S.diffName}_${S.laps}`;
export function getBest() { try { return +localStorage.getItem(bestKey()) || 0; } catch (e) { return 0; } }

// Called once when the race ends: fills S.finalScore / S.scoreInfo / S.newBest
export function computeFinalScore() {
  const D = DIFFS[S.diffName];
  const base = liveScore();
  const timeBonus = Math.max(0, Math.round(1500 * S.laps - S.raceTime * 15));
  const placeBonus = PLACE_BONUS[S.finalPlace] || 0;
  S.finalScore = Math.round((base + timeBonus + placeBonus) * D.mult);
  S.scoreInfo = `Checkpoints/boosts/crashes ${base} + Time ${timeBonus} + Place ${placeBonus} · x${D.mult} (${S.diffName}) · Crashes: ${plane.hits} · Boosts: ${plane.boostsHit}`;
  S.newBest = S.finalScore > getBest();
  if (S.newBest) save(bestKey(), S.finalScore);
}