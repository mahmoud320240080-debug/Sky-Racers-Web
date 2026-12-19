export const G = window.game;
export const THREE = G.THREE;
export const { scene, plane, cam, PLANES } = G;

export const css = h => '#' + h.toString(16).padStart(6, '0');
export const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const ord = n => ['', '1st', '2nd', '3rd', '4th'][n];

/* Track */
export const R = 220, N = 12, RING_R = 16;
export const STEP = 2 * Math.PI / N;
export const LAP_OPTIONS = [2, 3, 5];

/* Boost zones: BOOST_STEP = a ring every N checkpoints (4 = 3 rings, 3 = 4 rings, 2 = 6 rings) */
export const BOOST_R = 11, BOOST_TIME = 1.2, BOOST_STEP = 4;
export const TUNNEL_R = 12;

export const DIFFS = {
  Easy:   { ai: 0.9,  ahead: 0.85, behind: 1.05, level: 1, mult: 0.8 },
  Normal: { ai: 1.0,  ahead: 0.9,  behind: 1.1,  level: 2, mult: 1 },
  Hard:   { ai: 1.1,  ahead: 1.0,  behind: 1.15, level: 3, mult: 1.25 },
};

export const PILOTS = {
  1: { name: 'Omar',  perk: 'Nitro recharges faster', helmet: 0xe74c3c, stats: { nitroRecharge: 17 }, crash: 150 },
  2: { name: 'Salma', perk: 'Sharper climb & dive',   helmet: 0x2ecc71, stats: { pitchSpeed: 58 },    crash: 150 },
  3: { name: 'Karim', perk: 'Stronger nitro',         helmet: 0xf1c40f, stats: { nitroMultiplier: 1.8, nitroDrain: 38 }, crash: 150 },
  4: { name: 'Nour',  perk: 'Crashes cost half',      helmet: 0x9b59b6, stats: { maxNitro: 120 },     crash: 75 },
};
export const PILOT_BASE = { nitroRecharge: 10, nitroDrain: 30, nitroMultiplier: 1.6, pitchSpeed: 40, maxNitro: 100 };

export const COLORS = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6, 0xff8800, 0xffffff, 0x222222];
export const PLACE_BONUS = [0, 3000, 2000, 1000, 0];