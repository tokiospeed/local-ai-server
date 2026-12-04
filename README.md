# BUILDING A LOCAL AI HOME SERVER

A cinematic, fully interactive 3D simulation of assembling a local AI inference workstation — from the factory shipping carton to a fully operational private AI node. Built with vanilla Three.js, custom GLSL-free PBR materials, and zero model files: **every component is procedural geometry.**

![The finished machine](docs/hero.png)

![Exploded view and boot screen](docs/exploded.png)

> Boot it with a click. Watch a $4,000 pile of silicon assemble itself. Then take it apart with the exploded view.

## Quick start

```bash
npm install
npm start          # serves http://localhost:8080
```

Open http://localhost:8080 and press **BEGIN ASSEMBLY ▷**.

No build step, no bundler — plain ES modules + an import map. Requires a WebGL2-capable browser.

## What you get

**The cinematic (≈36 s)** — skip it or let it play:

1. **Unboxing** — studio camera drifts onto a shipping carton; flaps fold open, the tower rises out of the foam.
2. **Chassis reveal** — tempered-glass side panel slides out and dissolves; engineering callouts annotate the tray, GPU clearance, PSU bay, radiator and cable channel.
3. **Motherboard** flies in and seats onto six brass standoffs.
4. **CPU** — retention lever lifts, IHS-engraved WX-3990 drops in, lever locks with a click.
5. **Memory** — 4× DDR5-6400 click in one after another.
6. **GPU** — AXION Vector X1 spins down the rail and seats into the reinforced x16 slot; bracket screws torqued.
7. **Storage** — dual Gen5 NVMe drives + heatsinks.
8. **Power** — 1200 W Titanium PSU slides home through the rear service hatch; ATX / EPS / 2× 12VHPWR cables dress in.
9. **Cooling** — roof panel slides back, the 360 mm radiator drops in, tubes connect, the roof closes.
10. **Power-on** — studio fades to black, the ring lights cyan, fans spool up, RAM light-bars ignite, and the boot console prints:

```
[OK] Hardware detection complete
[OK] GPU accelerator detected
[OK] System memory initialized
[OK] NVMe storage mounted
[OK] Linux server environment ready
[OK] NVIDIA driver initialized
[OK] Local inference runtime started
[OK] Ollama service running
[OK] Local AI endpoint available
```

**LOCAL AI SERVER ONLINE — 100% LOCAL INFERENCE.**

**Then it's yours to play with:**

| Control | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll / pinch | Zoom |
| Click a part | Inspect it — name, role, full spec sheet |
| `EXPLODE` | Exploded isometric — every assembly floats apart in place |
| `AUTO-ASSEMBLE` | Skip the unboxing, jump straight to the build |
| `❚❚ / ▶` | Pause / resume the cinematic |
| `RESET` | Back to the sealed carton |
| `E` | Toggle exploded view |
| `Space` | Play / pause |

## Hardware inside (all fictional, all measured in meters)

ATX tower · AXION X870E-W board (PCB with scanned traces) · WX-3990 16-core · 128 GB DDR5-6400 · AXION Vector X1 24 GB GDDR7 (3× axial fans) · 2× 4 TB Gen5 NVMe · 1200 W Titanium modular PSU · 360 mm top AIO + 120 mm rear exhaust · 128 GB addressable light bars.

Everything is procedural: PCB traces, fan blades, VRM fins, knurled retention arms, PSU honeycomb grill, cardboard with inkjet-printed freight label, barcodes and handling stamps — no external 3D assets, textures, or audio. Sound is synthesized live with the Web Audio API (cardboard thump, relay clicks, ratcheting screwdriver, coil-whine-ish fan spin-up, low infrasonic mains hum).

## Tech

- **three.js r187** — WebGLRenderer, ACES filmic tone mapping, PCF soft shadows, `PCFShadowMap`, PMREM room environment for reflections.
- **GSAP 3** — single master timeline drives camera, every part's flight path, panel roof, mood lighting, and boot-console timing.
- **Canvas-generated textures** — PCB, cardboard, PSU label, barcodes, mesh grilles.
- **Performance** — capped pixel ratio (1.75), single shadow-casting light, instanced nothing (scene is naturally light: ~60k tris), zero postprocessing passes.

## Project layout

```
index.html          boot screen + HUD + import map
styles.css          HUD / boot console / info panel styling
src/main.js         scene, camera rig, timeline, interaction, selection
src/components.js   all procedural hardware builders
src/textures.js     canvas-generated textures (PCB, cardboard, PSU…)
src/audio.js        synthesized Web Audio SFX + fan/coil hum
docs/               screenshots
```

## Notes

- Best experienced full-screen with sound on. Headphones recommended.
- Tested in Chrome/Edge/Safari (WebGL2). On a real GPU it renders at 60 fps; on SwiftShader (CI) it runs in slow motion.
- `window.__tl` exposes the GSAP timeline for debugging.
