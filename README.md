# Sky Racers

A real-time 3D arcade air-racing game that runs in the browser. Pick a plane and a pilot, fly through the checkpoint rings, use boost zones and nitro, and beat three AI rivals to the finish line.

**Play online:** https://mahmoud320240080-debug.github.io/Sky-Racers-Web/

**Course:** CSC317 (Computer Graphics) | **Team:** TEAM_NAME

## Team

| Name | Student ID | Main responsibility |
|---|---|---|
| Mahmoud amgad mostafa | 320240080 | Plane physics, controls (keyboard + mouse), camera, nitro, particles |
| Youssef hesham mostafa | 320240093 | Race logic, AI opponents, HUD, menus, score, sound, minimap |
| Rahma Hamada Youssef  | 320220210 | Environment (sky, ground, mountains, trees, clouds), models |

## Objective

Complete all laps by passing every checkpoint ring in order. Finish ahead of the three rivals and earn the highest score. The next ring is highlighted green and the last one is gold.

**Score** = checkpoints (+100 each) + boost zones (+50 each) - crashes (-150 each, or -75 for pilot Nour), plus a time bonus and a place bonus (3000 / 2000 / 1000 for 1st / 2nd / 3rd), multiplied by the difficulty (Easy x0.8, Normal x1, Hard x1.25). The best score is saved per difficulty and lap count in the browser.

## Controls

| Input | Action |
|---|---|
| W / S | Speed up / slow down |
| A / D | Turn left / right |
| Up / Down arrows | Climb / dive |
| Mouse | Steer like a joystick (distance from screen center = steering strength) |
| M | Mouse steering on / off |
| Left Shift | Nitro (when it runs out it recharges fully before it can be used again) |
| C | Switch camera (third-person chase / cockpit) |
| 1 / 2 / 3 | Choose plane |
| Enter | Start race (from the menu) |
| Esc or P | Pause / resume |
| N | Sound on / off |
| Mouse clicks | Menu buttons (plane, pilot, color, difficulty, laps) |

## Features

- 3 planes with different speed, acceleration and handling
- 4 pilots with different perks (faster nitro recharge, sharper climb, stronger nitro, cheaper crashes)
- 8 plane colors
- 3 difficulty levels (AI speed, number of obstacles, score multiplier) and 2 / 3 / 5 laps
- 3 AI rivals with rubber-banding, boost usage, spinning propellers, smoke trails and name labels
- Boost zones (orange rings) and tunnels (rows of glowing rings)
- Minimap, next-checkpoint arrow with distance, speed / lap / place / time HUD
- Cameras: intro fly-around, smooth third-person follow camera, and a cockpit camera (press C), with shake on crashes and boosts
- Sound and music generated in code with the Web Audio API (no audio files)
- Winner screen with confetti and trophy animation

## Graphics Techniques

- **Lighting:** hemisphere light plus a directional (sun) light; Lambert (diffuse) shading on the planes, obstacles and scenery
- **Camera:** perspective camera with model / view / projection handled by Three.js; intro camera path, smooth follow camera (exponential smoothing), cockpit camera, crash shake
- **Materials:** Lambert, Basic (unlit rings), transparent and additive-blended materials (nitro flame, smoke, boost zone discs), flat-shaded rocks, canvas-generated textures for name labels
- **Animation / physics-like effects:** acceleration and drag, banking when turning, pitch limits, collision slowdown, nitro particle flame, smoke trails, spinning propellers, drifting clouds, pulsing boost rings
- **Environment:** sky color, fog, sun, ground, runway, mountains, instanced trees and clouds

## How to Run

The game uses ES modules, so it must be served over HTTP. Opening `index.html` by double-clicking will not work. An internet connection is needed because Three.js is loaded from a CDN.

### Option 1: VS Code Live Server
1. Install [VS Code](https://code.visualstudio.com/) and the **Live Server** extension.
2. Clone or download this repository and open the folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python
```bash
git clone https://github.com/mahmoud320240080-debug/Sky-Racers-Web.git
cd Sky-Racers-Web
python -m http.server 8000
```
Then open http://localhost:8000 in Chrome, Edge or Firefox.

### Option 3: GitHub Pages
Open the "Play online" link at the top.

If the page looks outdated after an update, hard refresh with **Ctrl + F5**.

## Project Structure

All files sit next to `index.html`. `index.html` only holds the page and CSS; the code is split into ES modules.

### Core engine (builds `window.game`)

| File | Purpose |
|---|---|
| `index.html` | Page, CSS, import map for Three.js, and script loading |
| `main.js` | Entry point: creates `window.game` and runs the main loop |
| `scene.js` | Renderer, scene, camera object, lights, ground |
| `planeData.js` | Stats of the 3 planes |
| `input.js` | Keyboard and mouse input |
| `plane.js` | Plane model, propeller, movement, nitro |
| `particles.js` | Nitro flame and smoke trail of the player's plane |
| `obstacles.js` | Obstacles and collision |
| `camera.js` | Intro, chase and cockpit cameras |
| `debugHud.js` | Temporary debug text (turned off by the race HUD) |

### Race and game logic

| File | Purpose |
|---|---|
| `race.js` | Race flow and per-frame update |
| `config.js` | All constants and settings (track, boost, difficulty, pilots, colors) |
| `state.js` | Shared game state and saved settings |
| `track.js` | Checkpoint rings, obstacles placement, boost zones, tunnels |
| `pilots.js` | Pilot perks and helmet |
| `ai.js` | AI rivals, trails, labels, race position |
| `score.js` | Score calculation and best score |
| `effects.js` | Camera shake, crash flash, event sounds |
| `sound.js` | Web Audio sound effects and music |
| `ui.js` | Menus, pause, results and exit screens |
| `hud.js` | HUD, minimap, next-checkpoint arrow |

### Environment

| File | Purpose |
|---|---|
| `environment.js` | Sky, ground, mountains, trees, clouds |

## Tools

- JavaScript (ES modules), HTML, CSS
- [Three.js](https://threejs.org/) r160 (WebGL)
- Web Audio API
- Git, GitHub, GitHub Desktop, VS Code


