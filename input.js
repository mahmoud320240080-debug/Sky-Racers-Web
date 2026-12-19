/* ===== Input: keyboard + mouse ===== */
export const keys = new Set();

// Mouse works like a joystick: distance from the screen center = how hard you steer.
export const mouse = { x: 0, y: 0, enabled: true };

// main.js fills these in, so this file doesn't need to import the plane or the camera
export const hooks = {
  canControl: () => false,
  selectPlane() {},
  toggleCamera() {},
};

export const axis = (pos, neg) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
export const deadzone = v => Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88;
export const rad = d => d * Math.PI / 180;

addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys.add(e.code);
  if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) hooks.selectPlane(e.code.slice(-1));
  if (e.code === 'KeyM') { mouse.enabled = !mouse.enabled; mouse.x = mouse.y = 0; }
  if (e.code === 'KeyC') hooks.toggleCamera();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouse.x = mouse.y = 0; });
addEventListener('mousemove', e => {
  if (!hooks.canControl()) return;
  mouse.x = (e.clientX / innerWidth - 0.5) * 2;     // -1 (left) .. 1 (right)
  mouse.y = (e.clientY / innerHeight - 0.5) * 2;    // -1 (top)  .. 1 (bottom)
});