/* ===== Scene, renderer, camera object, lights, ground ===== */
import * as THREE from 'three';
export { THREE };

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 150, 900);

export const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 2000);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* Lights */
scene.add(new THREE.HemisphereLight(0xffffff, 0x446644, 1.0));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(100, 200, 50);
scene.add(sun);

/* Ground (environment.js recolors it and removes the grid) */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x4c9a4c }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
const grid = new THREE.GridHelper(6000, 300, 0x2f6f2f, 0x3f853f);
grid.position.y = 0.05;
scene.add(grid);