/* ===== RAHMA: environment (sky, ground, mountains, trees, clouds, neon, floating structures, day->sunset) =====
   Uses window.game from index.html. Track = circle, radius 220, center (-220, 0, 0).
   Keep game.obstacles alive (race.js positions them). Plane nose points to -Z. */
const G = window.game, THREE = G.THREE, scene = G.scene;

/* ---------- seeded random (same world every time) ---------- */
let seed = 12345;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + (b - a) * rnd();

const CENTER = new THREE.Vector2(-220, 0);     // track center (x, z)
const TRACK_R = 220;
const distFromCenter = (x, z) => Math.hypot(x - CENTER.x, z - CENTER.y);

/* ---------- sky + fog + light ---------- */
scene.background = new THREE.Color(0x8fcdf0);
scene.fog = new THREE.Fog(0xbfe3f5, 250, 1900);

const sunBall = new THREE.Mesh(
  new THREE.SphereGeometry(40, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false })
);
sunBall.position.set(900, 700, -900);
scene.add(sunBall);

/* ---------- ground: recolor the old one, remove the grid ---------- */
const toRemove = [];
scene.traverse(o => {
  if (o.isGridHelper) toRemove.push(o);
  if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.material.color.setHex(0x5fa65a);
});
toRemove.forEach(o => scene.remove(o));

/* ---------- runway at the start line ---------- */
const runway = new THREE.Mesh(
  new THREE.BoxGeometry(24, 0.2, 260),
  new THREE.MeshLambertMaterial({ color: 0x3a3a3a })
);
runway.position.set(0, 0.1, -90);
scene.add(runway);
for (let i = 0; i < 12; i++) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.25, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  line.position.set(0, 0.15, 20 - i * 22);
  scene.add(line);
}

/* ---------- mountains (far from the track) ---------- */
const rockMat = new THREE.MeshLambertMaterial({ color: 0x7a7468, flatShading: true });
const snowMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
for (let i = 0; i < 40; i++) {
  const ang = rnd() * Math.PI * 2;
  const dist = range(550, 1500);
  const x = CENTER.x + Math.cos(ang) * dist, z = CENTER.y + Math.sin(ang) * dist;
  const h = range(120, 330), r = h * range(0.55, 0.9);
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
  m.position.set(x, h / 2, z);
  m.rotation.y = rnd() * Math.PI;
  scene.add(m);
  if (h > 190) {                                   // snow cap
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.3, 7), snowMat);
    cap.position.set(x, h * 0.85, z);
    cap.rotation.y = m.rotation.y;
    scene.add(cap);
  }
}

/* ---------- trees (instanced = fast) ---------- */
const TREES = 500;
const trunks = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.5, 0.7, 4, 6),
  new THREE.MeshLambertMaterial({ color: 0x6b4a2b }), TREES);
const leaves = new THREE.InstancedMesh(
  new THREE.ConeGeometry(3, 9, 7),
  new THREE.MeshLambertMaterial({ color: 0x2f7d3a, flatShading: true }), TREES);
const dummy = new THREE.Object3D();
let placed = 0;
while (placed < TREES) {
  const x = range(-1100, 700), z = range(-900, 900);
  const d = distFromCenter(x, z);
  if (d > TRACK_R - 40 && d < TRACK_R + 40) continue;     // keep the track edge clear
  if (Math.abs(x) < 30 && z > -240 && z < 60) continue;    // keep the runway clear
  const s = range(0.8, 1.9);
  dummy.rotation.set(0, 0, 0);
  dummy.scale.setScalar(s);
  dummy.position.set(x, 2 * s, z); dummy.updateMatrix(); trunks.setMatrixAt(placed, dummy.matrix);
  dummy.position.set(x, 4 * s + 4.5 * s, z); dummy.updateMatrix(); leaves.setMatrixAt(placed, dummy.matrix);
  placed++;
}
scene.add(trunks, leaves);

/* ---------- clouds (above the race altitude, they drift slowly) ---------- */
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
const clouds = [];
for (let i = 0; i < 45; i++) {
  const c = new THREE.Group();
  const puffs = 4 + Math.floor(rnd() * 3);
  for (let k = 0; k < puffs; k++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(range(10, 22), 10, 8), cloudMat);
    p.position.set(k * 14 - puffs * 7, range(-3, 4), range(-8, 8));
    p.scale.y = 0.6;
    c.add(p);
  }
  c.position.set(range(-1300, 800), range(80, 170), range(-1000, 1000));
  c.userData.speed = range(1.5, 4);
  scene.add(c); clouds.push(c);
}

/* ---------- floating structures: islands + neon towers around the track ---------- */
const grassMat = new THREE.MeshLambertMaterial({ color: 0x4f9d4f, flatShading: true });
const dirtMat = new THREE.MeshLambertMaterial({ color: 0x8a6a4a, flatShading: true });
const towerMat = new THREE.MeshLambertMaterial({ color: 0x555a66, flatShading: true });
const floaters = [];                                // { obj, baseY, phase }

function makeIsland(r) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, 3, 9), grassMat);
  const bottom = new THREE.Mesh(new THREE.ConeGeometry(r * 0.95, r * 1.1, 9), dirtMat);
  bottom.rotation.x = Math.PI; bottom.position.y = -1.5 - r * 0.55;
  g.add(top, bottom);
  const n = 1 + Math.floor(rnd() * 3);              // a few small trees on top
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * r * 0.6;
    const t = new THREE.Mesh(new THREE.ConeGeometry(2, 6, 7), new THREE.MeshLambertMaterial({ color: 0x2f7d3a, flatShading: true }));
    t.position.set(Math.cos(a) * d, 4.5, Math.sin(a) * d);
    g.add(t);
  }
  return g;
}
function makeTower(h, neon) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(3, 4.5, h, 8), towerMat);
  body.position.y = h / 2;
  const glow = new THREE.Mesh(new THREE.TorusGeometry(5, 0.6, 6, 24), new THREE.MeshBasicMaterial({ color: neon }));
  glow.rotation.x = Math.PI / 2; glow.position.y = h;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), new THREE.MeshBasicMaterial({ color: neon }));
  tip.position.y = h + 3;
  g.add(body, glow, tip);
  return g;
}
const NEON = [0xff2bd6, 0x2bffea, 0xffe92b, 0x7c4dff];
const okSpot = (x, z) => !(Math.abs(x) < 60 && z > -260 && z < 80);   // keep away from the runway

let nIsl = 0;
while (nIsl < 14) {                                 // floating islands: inside and outside the circle
  const ang = rnd() * Math.PI * 2;
  const inside = nIsl % 2 === 0;
  const dist = inside ? range(95, 140) : range(320, 420);
  const x = CENTER.x + Math.cos(ang) * dist, z = CENTER.y + Math.sin(ang) * dist;
  if (!okSpot(x, z)) continue;
  const isl = makeIsland(range(18, 34));
  const y = range(45, 120);
  isl.position.set(x, y, z);
  isl.rotation.y = rnd() * Math.PI;
  scene.add(isl); floaters.push({ obj: isl, baseY: y, phase: rnd() * 6 });
  nIsl++;
}
let nTow = 0;
while (nTow < 8) {                                  // neon towers standing on the ground
  const ang = rnd() * Math.PI * 2;
  const dist = nTow % 2 ? range(100, 140) : range(320, 400);
  const x = CENTER.x + Math.cos(ang) * dist, z = CENTER.y + Math.sin(ang) * dist;
  if (!okSpot(x, z)) continue;
  const tw = makeTower(range(60, 130), NEON[nTow % NEON.length]);
  tw.position.set(x, 0, z);
  scene.add(tw);
  nTow++;
}

/* ---------- neon glow on the checkpoints and boost rings ---------- */
const glows = [];                                   // { mesh, src, base }
if (G.track) {
  G.track.cps.forEach(c => {                        // glow follows the ring color (blue / green / gold)
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(16, 2.4, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x3399ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    c.ring.add(glow);
    glows.push({ mesh: glow, src: c.ring.material, base: 0.28 });
  });
  G.track.boosts.forEach(b => {                     // orange glow on boost rings
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(11, 2, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    b.g.add(glow);
    glows.push({ mesh: glow, src: null, base: 0.3 });
  });
}

/* ---------- day -> sunset lighting (G.timeOfDay: 0 = day, 1 = sunset, set by race.js) ---------- */
let hemi = null, dirLight = null;
scene.traverse(o => { if (o.isHemisphereLight) hemi = o; if (o.isDirectionalLight) dirLight = o; });

const DAY = {
  sky: new THREE.Color(0x8fcdf0), fog: new THREE.Color(0xbfe3f5), sunBall: new THREE.Color(0xfff2b0),
  sunLight: new THREE.Color(0xffffff), hemiSky: new THREE.Color(0xffffff),
  sunPos: new THREE.Vector3(900, 700, -900), sunI: 1.5, hemiI: 1.0,
};
const DUSK = {
  sky: new THREE.Color(0xf0925a), fog: new THREE.Color(0xffc48a), sunBall: new THREE.Color(0xff6a1f),
  sunLight: new THREE.Color(0xffa561), hemiSky: new THREE.Color(0xffd2a8),
  sunPos: new THREE.Vector3(900, 130, -900), sunI: 1.1, hemiI: 0.65,
};
function applyTimeOfDay(k) {
  scene.background.lerpColors(DAY.sky, DUSK.sky, k);
  scene.fog.color.lerpColors(DAY.fog, DUSK.fog, k);
  sunBall.material.color.lerpColors(DAY.sunBall, DUSK.sunBall, k);
  sunBall.position.lerpVectors(DAY.sunPos, DUSK.sunPos, k);
  if (dirLight) {
    dirLight.color.lerpColors(DAY.sunLight, DUSK.sunLight, k);
    dirLight.intensity = DAY.sunI + (DUSK.sunI - DAY.sunI) * k;
    dirLight.position.copy(sunBall.position).normalize().multiplyScalar(300);
  }
  if (hemi) {
    hemi.color.lerpColors(DAY.hemiSky, DUSK.hemiSky, k);
    hemi.intensity = DAY.hemiI + (DUSK.hemiI - DAY.hemiI) * k;
  }
}

/* ---------- animation loop (clouds drift, islands bob, neon pulses, lighting) ---------- */
let last = performance.now();
(function drift(now) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  const t = now / 1000;
  for (const c of clouds) {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 900) c.position.x = -1400;
  }
  for (const f of floaters) f.obj.position.y = f.baseY + Math.sin(t * 0.8 + f.phase) * 2.5;
  glows.forEach((g, i) => {
    if (g.src) g.mesh.material.color.copy(g.src.color);
    g.mesh.material.opacity = g.base * (0.7 + 0.3 * Math.sin(t * 4 + i));
  });
  applyTimeOfDay(G.timeOfDay || 0);
  requestAnimationFrame(drift);
})(last);

/* ---------- shared with the team ---------- */
G.env = { clouds, runway, rockMat, cloudMat, floaters };

/* ---------- WHEN YOUR MODELS ARE READY (glTF from Blender) ----------
   Put plane.glb in a folder named models/, then use GLTFLoader:
   import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
   new GLTFLoader().load('models/plane.glb', gltf => {
     G.plane.mesh.clear();             // remove the placeholder shapes
     gltf.scene.rotation.y = Math.PI;  // only if the model's nose points to +Z
     G.plane.mesh.add(gltf.scene);
   });
   (Needs the file to be type="module" and Live Server / GitHub Pages.) */