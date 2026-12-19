import { LAP_OPTIONS, DIFFS, PILOTS } from './config.js';

const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
export const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

// One shared object: every file reads and writes S.something
export const S = {
  state: 'menu', resumeState: 'racing',
  choice: 2, colorChoice: null,
  raceTime: 0, cdTime: 3, passed: 0, anim: 0,
  finalPlace: 0, finalScore: 0, scoreInfo: '', newBest: false,
  laps: LAP_OPTIONS.includes(+read('skyracers_laps')) ? +read('skyracers_laps') : 2,
  diffName: DIFFS[read('skyracers_diff')] ? read('skyracers_diff') : 'Normal',
  pilot: PILOTS[+read('skyracers_pilot')] ? +read('skyracers_pilot') : 1,
};