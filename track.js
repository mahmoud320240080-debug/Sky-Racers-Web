import { G, THREE, scene, R, N, STEP, RING_R, BOOST_R, BOOST_STEP, TUNNEL_R, DIFFS } from './config.js';
import { S } from './state.js';

/* ---------- Track ---------- */
export const trackPos = th => new THREE.Vector3(-R + R * Math.cos(th), 22 + 10 * Math.sin(3 * th), -R * Math.sin(th));
export const trackTan = th => trackPos(th + 0.01).sub(trackPos(th - 0.01)).normalize();

export const cps = [];
for (let k = 0; k < N; k++) {
  const th = (k + 1) * STEP, p = trackPos(th);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.9, 8, 40), new THREE.MeshBasicMaterial({ color: 0x3399ff }));
  ring.position.copy(p); ring.lookAt(p.clone().add(trackTan(th))); scene.add(ring);
  cps.push({ p, ring });
}
const seg = cps.map((c, k) => c.p.distanceTo(k ? cps[k - 1].p : trackPos(0)));
export const prog = (passed, p) => passed + 1 - Math.min(1, p.distanceTo(cps[passed % N].p) / seg[passed % N]);

export function colorRings(next) {
  cps.forEach((c, k) => c.ring.material.color.setHex(k === next ? 0x33ff66 : k === N - 1 ? 0xffd700 : 0x3399ff));
}

/* ---------- Obstacles: 40 from index.html + 20 extra for Hard ---------- */
G.obstacles.forEach((o, i) => {
  const th = (i + 0.5) * 2 * Math.PI / G.obstacles.length;
  const off = (i % 2 ? 1 : -1) * (18 + Math.random() * 14);
  o.position.copy(trackPos(th)).add(new THREE.Vector3(Math.cos(th), (Math.random() - .5) * 14, -Math.sin(th)).multiplyScalar(off));
});
const obTier = G.obstacles.map((o, i) => i % 2 === 0 ? 1 : 2);   // 1 = Easy+, 2 = Normal+, 3 = Hard only
{
  const mat = new THREE.MeshLambertMaterial({ color: 0xcc2222 });
  for (let i = 0; i < 20; i++) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), mat);
    const th = (i + 0.5) * 2 * Math.PI / 20;
    const off = (i % 2 ? -1 : 1) * (16 + Math.random() * 14);
    o.position.copy(trackPos(th)).add(new THREE.Vector3(Math.cos(th), (Math.random() - .5) * 14, -Math.sin(th)).multiplyScalar(off));
    scene.add(o); G.obstacles.push(o); obTier.push(3);
  }
}
const obOrig = G.obstacles.map(o => o.position.clone());

export function applyDifficulty() {
  const lv = DIFFS[S.diffName].level;
  G.obstacles.forEach((o, i) => {
    const on = obTier[i] <= lv;
    o.visible = on;
    if (on) o.position.copy(obOrig[i]); else o.position.set(0, -500, 0);   // hidden ones can never be hit
  });
}
applyDifficulty();

/* ---------- Boost zones ---------- */
export const boosts = [];
for (let k = 0; k < N; k += BOOST_STEP) {
  const th = (k + 0.5) * STEP, p = trackPos(th);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(BOOST_R, 0.8, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff8800 })));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(BOOST_R, 36),
    new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
  g.position.copy(p); g.lookAt(p.clone().add(trackTan(th))); scene.add(g);
  boosts.push({ p, g, cd: 0 });
}

/* ---------- Tunnels ---------- */
function makeTunnel(from, to, count) {
  const geo = new THREE.TorusGeometry(TUNNEL_R, 0.6, 6, 28);
  for (let i = 0; i < count; i++) {
    const th = (from + (to - from) * i / (count - 1)) * STEP, p = trackPos(th);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xaa55ff : 0x55ddff }));
    m.position.copy(p); m.lookAt(p.clone().add(trackTan(th))); scene.add(m);
  }
}
makeTunnel(3.1, 3.9, 16);
makeTunnel(9.1, 9.9, 16);

/* ---------- Shared with environment.js ---------- */
G.track = { cps, boosts, R, N, STEP, trackPos };
G.timeOfDay = 0;       // 0 = day, 1 = sunset
G.shake = 0;           // camera shake strength