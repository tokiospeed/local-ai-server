// BUILDING A LOCAL AI HOME SERVER — cinematic assembly + interactive inspection
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';

import {
  buildBox, buildChassis, buildGlassPanel, buildMotherboard, buildCPU, buildRAMStick,
  buildGPU, buildNVME, buildPSU, buildAIORadiator, buildCPUBlock, buildCoolantTubes, buildCables, makeFan, MATS,
} from './components.js';
import { audio } from './audio.js';

// keep cinematic timing locked to the wall clock even on slow frames
gsap.ticker.lagSmoothing(0);

/* ============================================================
   RENDERER / SCENE / CAMERA
============================================================ */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
const BG_BRIGHT = new THREE.Color(0xe9e8e6), BG_DARK = new THREE.Color(0x05070c);
scene.background = BG_BRIGHT.clone();
scene.fog = new THREE.Fog(BG_BRIGHT.clone(), 3.4, 8.6);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 30);
const START_CAM = { x: 2.05, y: 1.38, z: 2.35 };
const camRig = { px: START_CAM.x, py: START_CAM.y, pz: START_CAM.z, tx: 0, ty: 0.30, tz: 0 };
camera.position.set(camRig.px, camRig.py, camRig.pz);
camera.lookAt(0, 0.3, 0);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

// studio lighting
const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
keyLight.position.set(-2.6, 3.2, 1.9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5; keyLight.shadow.camera.far = 8;
keyLight.shadow.camera.left = -1.3; keyLight.shadow.camera.right = 1.3;
keyLight.shadow.camera.top = 1.6; keyLight.shadow.camera.bottom = -1.0;
keyLight.shadow.bias = -0.00015; keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xcfe2ff, 0.7);
fillLight.position.set(2.6, 1.6, 1.6); scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0xa9c9ff, 1.5);
rimLight.position.set(0.6, 2.5, -2.6); scene.add(rimLight);
// soft fill aimed into the case interior (the open side faces -x)
const innerFill = new THREE.DirectionalLight(0xdfe8f0, 2.2);
innerFill.position.set(-2.3, 1.15, 1.45); scene.add(innerFill);
// warm bounce inside the case so the PCB and sockets read
const innerBounce = new THREE.PointLight(0xfff1de, 0.85, 2.4, 2);
innerBounce.position.set(-0.02, 0.35, 0.02); scene.add(innerBounce);
const hemi = new THREE.HemisphereLight(0xffffff, 0xb8b4ac, 0.55);
scene.add(hemi);
// interior accent lights (ramp up at power-on)
const innerGlow = new THREE.PointLight(0x2fb4e6, 0, 1.7, 2);
innerGlow.position.set(0.0, 0.335, 0.03); scene.add(innerGlow);
const rearGlow = new THREE.PointLight(0x2277ff, 0, 1.2, 2);
rearGlow.position.set(0, 0.42, -0.18); scene.add(rearGlow);

// floor
const FLOOR_BRIGHT = new THREE.Color(0xe3e2e6), FLOOR_DARK = new THREE.Color(0x0a0c10);
const floorMat = new THREE.MeshStandardMaterial({ color: FLOOR_BRIGHT.clone(), roughness: 0.92, metalness: 0.0 });
const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), floorMat);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* ============================================================
   BUILD THE WORLD
============================================================ */
const world = new THREE.Group();
scene.add(world);

const box3d = buildBox();
world.add(box3d);

const chassis = buildChassis();
chassis.position.y = -0.36;       // hidden inside the box at boot
world.add(chassis);

const glassInner = buildGlassPanel();          // inner panel (timeline animates this)
const GLASS_CLOSED = new THREE.Vector3(-0.1148, 0.272, 0);
glassInner.position.copy(GLASS_CLOSED);
// panel dissolve helper: k = 1 fully visible, 0 gone
const panelFade = { p: 0 };
function setPanelFade(k) {
  for (const e of glassInner.userData.fadeMats) e.mat.opacity = e.base * k;
  glassInner.visible = k > 0.002;
}
const glassOuter = new THREE.Group();          // explode wrapper
glassOuter.add(glassInner);
world.add(glassOuter);

// helper: explodable wrapper (outer = explode offset; inner = animation)
function wrap(finalPos, explodeOffset) {
  const outer = new THREE.Group();
  outer.position.copy(finalPos);
  const inner = new THREE.Group();
  outer.add(inner);
  world.add(outer);
  explodeItems.push({ outer, offset: explodeOffset.clone(), base: finalPos.clone() });
  return { outer, inner };
}
const explodeItems = [];

const BOX = { boardY: 0.340, boardZ: -0.095 };

// --- motherboard (anchor = world pos of board origin)
const boardWrap = wrap(new THREE.Vector3(0.073, BOX.boardY, BOX.boardZ), new THREE.Vector3(0, 0.012, 0));
const board = buildMotherboard();
boardWrap.inner.add(board);

// --- CPU
const cpuWrap = wrap(new THREE.Vector3(0.0657, 0.385, -0.140), new THREE.Vector3(-0.30, 0.10, 0));
const cpu = buildCPU();
cpuWrap.inner.add(cpu);

// --- RAM x4
const ramZ = [-0.065, -0.0535, -0.042, -0.0305];
const ramWraps = ramZ.map((z, i) => {
  const w = wrap(new THREE.Vector3(0.0662, 0.385, z), new THREE.Vector3(-0.155 - i * 0.05, 0.015 * i, 0.012 * i));
  w.inner.add(buildRAMStick());
  return w;
});

// --- GPU
const gpuWrap = wrap(new THREE.Vector3(0.042, 0.2835, -0.115), new THREE.Vector3(-0.185, -0.012, 0));
const gpu = buildGPU();
gpuWrap.inner.add(gpu);

// --- NVMe x2
const nvme0 = wrap(new THREE.Vector3(0.0666, 0.330, -0.133), new THREE.Vector3(-0.095, 0.018, -0.030));
nvme0.inner.add(buildNVME());
const nvme1 = wrap(new THREE.Vector3(0.0666, 0.292, -0.133), new THREE.Vector3(-0.095, -0.022, 0.032));
nvme1.inner.add(buildNVME());

// --- PSU
const psuWrap = wrap(new THREE.Vector3(0, 0.056, -0.196), new THREE.Vector3(-0.24, 0, 0.02));
const psu = buildPSU();
psuWrap.inner.add(psu);

// --- Cooling: radiator (+3 fans), rear fan, CPU block, tubes
// top-mounted 360 rad: long axis along z, fans slung underneath pushing up through it
const radWrap = wrap(new THREE.Vector3(0, 0.4975, -0.02), new THREE.Vector3(0, 0.03, 0));
const radiator = buildAIORadiator();
radiator.rotation.x = Math.PI / 2;          // long axis (was Y) -> now along Z
radWrap.inner.add(radiator);
const radFans = [];
for (const fz of [-0.125, 0, 0.125]) {
  const fan = makeFan(0.055, 0.024);
  fan.rotation.x = -Math.PI / 2;             // face upward
  fan.position.set(0, -0.0265, fz);
  radWrap.inner.add(fan);
  radFans.push(fan);
}
const rearFanWrap = wrap(new THREE.Vector3(0, 0.425, -0.249), new THREE.Vector3(-0.17, 0.06, -0.03));
const rearFan = makeFan(0.055, 0.024);
rearFanWrap.inner.add(rearFan);

const blockWrap = wrap(new THREE.Vector3(0.0555, 0.385, -0.140), new THREE.Vector3(-0.28, 0.09, 0));
const block = buildCPUBlock();
blockWrap.inner.add(block);

const tubesWrap = wrap(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.045, 0.05));
const tubes = buildCoolantTubes();
tubesWrap.inner.add(tubes);

// --- cables (no explode transform; fade instead)
const cables = buildCables();
world.add(cables);

// collect fans for spin-up
const allFans = [
  ...radFans.map(f => ({ rotor: f.userData.rotor, dir: 1, speed: 0, target: 0 })),
  { rotor: rearFan.userData.rotor, dir: -1, speed: 0, target: 0 },
  ...gpu.userData.fans.map((f, i) => ({ rotor: f.userData.rotor, dir: i % 2 ? 1 : -1, speed: 0, target: 0 })),
];

/* ============================================================
   MOOD (bright studio ↔ dark room)
============================================================ */
const mood = { t: 0 };
function applyMood(t) {
  const bg = BG_BRIGHT.clone().lerp(BG_DARK, t);
  scene.background.copy(bg);
  scene.fog.color.copy(bg);
  scene.fog.near = THREE.MathUtils.lerp(3.4, 2.3, t);
  scene.fog.far = THREE.MathUtils.lerp(8.6, 6.2, t);
  floorMat.color.copy(FLOOR_BRIGHT).lerp(FLOOR_DARK, t);
  hemi.intensity = THREE.MathUtils.lerp(0.55, 0.10, t);
  keyLight.intensity = THREE.MathUtils.lerp(3.1, 0.9, t);
  fillLight.intensity = THREE.MathUtils.lerp(0.85, 0.25, t);
  rimLight.intensity = THREE.MathUtils.lerp(1.5, 1.1, t);
  innerFill.intensity = THREE.MathUtils.lerp(2.2, 0.45, t);
  innerBounce.intensity = THREE.MathUtils.lerp(0.85, 0.15, t);
  scene.environmentIntensity = THREE.MathUtils.lerp(0.65, 0.16, t);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(1.12, 1.0, t);
}

/* ============================================================
   POWER STATE (emissives, glow lights, spin-up)
============================================================ */
const powerState = { on: false };
const emissives = [
  { mat: chassis.userData.powerRing.material, on: 2.6, off: 0.06 },
  { mat: chassis.userData.frontAccent.material, on: 1.8, off: 0.0 },
  { mat: chassis.userData.shroudAccent.material, on: 1.6, off: 0.0 },
  { mat: gpu.userData.edgeStrip.material, on: 2.2, off: 0.0 },
  { mat: gpu.userData.logo.material, on: 2.4, off: 0.0 },
  { mat: block.userData.logo.material, on: 3.0, off: 0.0 },
  { mat: board.userData.debugLed.material, on: 0.0, off: 1.4 }, // red debug on -> dark when booted
];
ramWraps.forEach(w => {
  const bar = w.inner.children[0].userData.lightBar;
  emissives.push({ mat: bar.material, on: 1.6, off: 0.0 });
});
function setPower(on) {
  powerState.on = on;
  document.body.classList.toggle('dark', on);
  for (const e of emissives) e.mat.emissiveIntensity = on ? e.on : e.off;
  innerGlow.intensity = on ? 1.0 : 0;
  rearGlow.intensity = on ? 1.9 : 0;
  for (const f of allFans) f.target = on ? 1 : 0;
  if (on) { audio.startAmbient(); } else { audio.stopAmbient(); }
}

/* ============================================================
   CAMERA RIG + EXPLODE
============================================================ */
function applyRig() {
  camera.position.set(camRig.px, camRig.py, camRig.pz);
  camera.lookAt(camRig.tx, camRig.ty, camRig.tz);
}
let cineActive = true;      // timeline owns the camera while true
let explodeOn = false;
function setExplode(on) {
  explodeOn = on;
  for (const item of explodeItems) {
    const t = on ? item.offset : new THREE.Vector3(0, 0, 0);
    gsap.to(item.outer.position, {
      x: item.base.x + t.x, y: item.base.y + t.y, z: item.base.z + t.z,
      duration: 1.15, ease: 'power3.inOut',
    });
  }
  gsap.to(cables.userData.sleeve, { opacity: on ? 0.06 : 1, duration: 0.6 });
  document.getElementById('btnExplode').setAttribute('aria-pressed', String(on));
}

/* ============================================================
   RENDER LOOP
============================================================ */
const clock = new THREE.Clock();
let selected = null;
let selectionBox = null;
function setSelectionBox(root) {
  if (selectionBox) { scene.remove(selectionBox); selectionBox.geometry.dispose(); selectionBox.material.dispose(); selectionBox = null; }
  if (!root) return;
  selectionBox = new THREE.BoxHelper(root, 0x35d5ff);
  selectionBox.material.depthTest = false;
  selectionBox.material.transparent = true;
  selectionBox.renderOrder = 999;
  scene.add(selectionBox);
}

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.3, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 0.35;
controls.maxDistance = 4.2;
controls.maxPolarAngle = 1.53;
controls.autoRotateSpeed = 0.7;
controls.enabled = false;

/* ============================================================
   DOM refs
============================================================ */
const $ = (s) => document.querySelector(s);
const stepperEl = $('#stepper');
const banner = $('#stageBanner');
const labelsEl = $('#labels');
const bootPanel = $('#bootPanel');
const bootLines = $('#bootLines');
const bootFinal = $('#bootFinal');
const infoPanel = $('#infoPanel');

const STAGES = [
  { t: 0,    label: 'CHASSIS' },
  { t: 9.0,  label: 'BOARD' },
  { t: 10.7, label: 'CPU' },
  { t: 13.2, label: 'MEMORY' },
  { t: 14.9, label: 'GPU' },
  { t: 17.3, label: 'STORAGE' },
  { t: 18.5, label: 'PSU' },
  { t: 20.9, label: 'COOLING' },
  { t: 28.0, label: 'ONLINE' },
];
stepperEl.innerHTML = STAGES.map((s, i) =>
  `<div class="step" data-i="${i}"><div class="dot"></div><div class="lbl">${s.label}</div></div>`).join('');
const stepEls = [...stepperEl.children];
let currentStep = -1;
function updateStepper(time) {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) if (time >= STAGES[i].t) idx = i;
  if (idx !== currentStep) {
    currentStep = idx;
    stepEls.forEach((el, i) => {
      el.classList.toggle('active', i === idx);
      el.classList.toggle('done', i < idx);
    });
  }
}

const stageTitle = document.getElementById('stageTitle');
const stageSub = document.getElementById('stageSub');
function showBanner(title, sub = '') { stageTitle.textContent = title; stageSub.textContent = sub; banner.classList.add('on'); }
function hideBanner() { banner.classList.remove('on'); }

/* floating engineering labels */
const LABEL_DEFS = [
  { text: 'MOTHERBOARD TRAY', sub: '6× M3 BRASS STANDOFFS', pos: new THREE.Vector3(0.0, 0.245, 0.10) },
  { text: 'CABLE GROMMET', sub: 'ROUTING CHANNEL → REAR', pos: new THREE.Vector3(0.088, 0.425, 0.135) },
  { text: 'GPU CLEARANCE', sub: '3.4-SLOT · 360MM MAX', pos: new THREE.Vector3(0.0, 0.295, 0.205) },
  { text: 'PSU BAY', sub: 'UP TO 160MM DEEP', pos: new THREE.Vector3(0.0, 0.075, -0.155) },
  { text: '360MM TOP RADIATOR', sub: '3× 120 PWM · PUSH-UP EXHAUST', pos: new THREE.Vector3(0.0, 0.545, 0.05) },
];
const labelEls = LABEL_DEFS.map(d => {
  const el = document.createElement('div');
  el.className = 'eng-label';
  el.innerHTML = `<b>${d.text}</b><span>${d.sub}</span>`;
  labelsEl.appendChild(el);
  return el;
});
let labelsOn = false;
const projV = new THREE.Vector3();
function updateLabels() {
  for (let i = 0; i < LABEL_DEFS.length; i++) {
    const el = labelEls[i];
    if (!labelsOn) { el.style.opacity = 0; continue; }
    projV.copy(LABEL_DEFS[i].pos).project(camera);
    const visible = projV.z < 1 && projV.z > -1;
    if (!visible) { el.style.opacity = 0; continue; }
    el.style.left = `${(projV.x * 0.5 + 0.5) * innerWidth}px`;
    el.style.top = `${(-projV.y * 0.5 + 0.5) * innerHeight}px`;
    el.style.opacity = 1;
  }
}
function setLabels(on) { labelsOn = on; }

/* ============================================================
   SELECTION & INFO PANEL
============================================================ */
const COMPONENT_INFO = {
  chassis: { kicker: 'CHASSIS // AXION TOWER X1', title: 'AXION Tower X1', desc: 'Hand-finished matte-steel tower with 4mm tempered-glass side panel, mesh front intake and full acoustic damping. Designed for sustained 400W+ radiator load without whisper from the office desk.', specs: [['VOLUME', '62 L'], ['PANEL', '4MM TEMPERED GLASS'], ['LAYOUT', 'ATX / E-ATX'], ['RAD SUPPORT', '360 FRONT + 120 REAR']] },
  motherboard: { kicker: 'MAINBOARD // X870E', title: 'AXION X870E-W', desc: '16+2+1 phase digital VRM with dual-FET stages, PCB-embedded power plane and server-grade 10-layer stackup. Tooling for 700W boost transients without droop.', specs: [['SOCKET', 'sTR5'], ['VRM', '16+2+1 · 90A SPS'], ['MEMORY', '4× DDR5-8400'], ['EXPANSION', 'PCIe 5.0 x16 + 2× M.2']] },
  cpu: { kicker: 'PROCESSOR // 16-CORE', title: 'AXION WX-3990', desc: '16-core / 32-thread workstation silicon, 5.4 GHz boost, 128MB of L3 cache. Built for token-parallel inference and speculative decoding workloads.', specs: [['CORES', '16C / 32T'], ['BOOST', '5.4 GHZ'], ['CACHE', '128MB L3'], ['TDP', '350W']] },
  memory: { kicker: 'MEMORY // DDR5 ECC', title: '128GB DDR5-6400', desc: 'Four 32GB UDIMMs of low-latency DDR5 with on-die ECC and aluminum spreaders. Enough headroom to keep a 70B-class quantized model resident alongside the OS and KV cache.', specs: [['CAPACITY', '4 × 32GB = 128GB'], ['SPEED', 'DDR5-6400 CL32'], ['PROFILE', 'EXPO / XMP 3.0'], ['ECC', 'ON-DIE + LINK ECC']] },
  gpu: { kicker: 'ACCELERATOR // VECTOR X1', title: 'AXION Vector X1 · 24GB', desc: 'The heart of the build. 24GB of GDDR7 on a 384-bit bus feeds a dual-cluster inference engine; triple axial fans keep it pinned at boost for model after model, token after token.', specs: [['VRAM', '24GB GDDR7 · 384-BIT'], ['BANDWIDTH', '1.6 TB/S'], ['BOOST', '2.6 GHZ'], ['INTERFACE', 'PCIe 5.0 x16 · 12V-2x6']] },
  storage: { kicker: 'STORAGE // GEN5 NVME', title: '2× 4TB Gen5 NVMe', desc: 'Dual Gen5 drives in direct-to-CPU slots — one for models and weights, one for KV-cache scratch and datasets. 14 GB/s sequential, no stutter mid-generation.', specs: [['CAPACITY', '2 × 4TB'], ['INTERFACE', 'PCIe 5.0 x4'], ['SEQ READ', '14,000 MB/s'], ['ENDURANCE', '2,800 TBW']] },
  psu: { kicker: 'POWER // 1200W TITANIUM', title: 'AXION 1200W Titanium', desc: '80+ Titanium full-bridge design with native 12VHPWR, near-silent zero-RPM fan curve, and enough headroom to light both GPU and CPU flat out without breaking a sweat.', specs: [['RATING', '1200W · 80+ TITANIUM'], ['MODULARITY', 'FULL · 12VHPWR'], ['RAIL', '+12V @ 100A'], ['FAN', '0-RPM BELOW 40% LOAD']] },
  cooling: { kicker: 'THERMAL // 360MM AIO', title: 'Cryo 360 AIO + 120 Rear', desc: '38mm aluminum radiator, micro-skived copper cold plate, and three P12 PWM fans in push configuration. CPU stays under 72°C during sustained batch inference.', specs: [['RADIATOR', '360 × 38MM'], ['COLD PLATE', 'COPPER, SKIVED FIN'], ['FANS', '3× 120MM PWM + 1× REAR'], ['NOISE', '< 28 dBA TYPICAL']] },
};
const selectRoots = new Map();
function tagSelectable(root, id) { root.traverse(o => { o.userData.selectRoot = root; }); root.userData.selectId = id; selectRoots.set(root, id); }
tagSelectable(board, 'motherboard'); tagSelectable(cpuWrap.outer, 'cpu');
ramWraps.forEach(w => tagSelectable(w.outer, 'memory'));
tagSelectable(gpuWrap.outer, 'gpu'); tagSelectable(nvme0.outer, 'storage'); tagSelectable(nvme1.outer, 'storage');
tagSelectable(psuWrap.outer, 'psu');
tagSelectable(radWrap.outer, 'cooling'); tagSelectable(rearFanWrap.outer, 'cooling'); tagSelectable(blockWrap.outer, 'cooling'); tagSelectable(tubesWrap.outer, 'cooling');
tagSelectable(chassis, 'chassis'); tagSelectable(glassOuter, 'chassis');

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;
canvas.addEventListener('pointerdown', (e) => { downPos = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dx = e.clientX - downPos[0], dy = e.clientY - downPos[1];
  downPos = null;
  if (dx * dx + dy * dy > 36) return; // it was a drag
  pick(e);
});

// glass is click-through so parts inside the case can be inspected
glassOuter.traverse(o => { o.userData.noPick = true; });
function pick(e) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(world.children, true);
  for (const hit of hits) {
    if (hit.object.userData.noPick) continue;
    let o = hit.object;
    while (o && !o.userData.selectId) o = o.parent;
    if (o) { selectComponent(o); return; }
  }
  deselect();
}

function selectComponent(root) {
  const id = root.userData.selectId;
  if (!id || !COMPONENT_INFO[id]) return;
  selected = root;
  setSelectionBox(root);
  const info = COMPONENT_INFO[id];
  $('#ipKicker').textContent = info.kicker;
  $('#ipTitle').textContent = info.title;
  $('#ipDesc').textContent = info.desc;
  $('#ipSpecs').innerHTML = info.specs.map(([k, v]) => `<div class="k">${k}</div><div class="v">${v}</div>`).join('');
  infoPanel.classList.add('on'); infoPanel.setAttribute('aria-hidden', 'false');
  bootPanel.classList.remove('on'); // make room in the HUD
  audio.uiTick();

  // camera focus (only when timeline is not driving the camera)
  if (!cineActive) {
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dist = Math.max(0.34, size * 1.5);
    const dir = camera.position.clone().sub(center).normalize();
    if (dir.lengthSq() < 0.01) dir.set(-0.6, 0.5, 1).normalize();
    const target = center.clone().addScaledVector(dir, dist);
    gsap.to(camera.position, { x: target.x, y: target.y, z: target.z, duration: 1.1, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: center.x, y: center.y, z: center.z, duration: 1.1, ease: 'power3.inOut' });
  }
}

function deselect() {
  selected = null;
  setSelectionBox(null);
  infoPanel.classList.remove('on');
  infoPanel.setAttribute('aria-hidden', 'true');
}
$('#ipClose').addEventListener('click', deselect);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') deselect(); });

/* ============================================================
   CINEMATIC TIMELINE
============================================================ */
// staged (hidden) positions for build flight-ins
const staged = [
  [boardWrap.inner,  new THREE.Vector3(-1.5, 0.68, 0.85), new THREE.Euler(0, 0.7, 0.15)],
  [cpuWrap.inner,    new THREE.Vector3(-0.95, 0.42, 0.52), new THREE.Euler(0.9, 0.7, 0.4)],
  ...ramWraps.map((w, i) => [w.inner, new THREE.Vector3(-0.72 - i * 0.15, 0.62 + i * 0.07, 0.5 - i * 0.14), new THREE.Euler(0.2, 0.5 - i * 0.3, 0.25)]),
  [gpuWrap.inner,    new THREE.Vector3(-1.15, 0.30, 0.50), new THREE.Euler(0.15, 2.0, 0.12)],
  [nvme0.inner,      new THREE.Vector3(-0.50, 0.16, 0.34), new THREE.Euler(0.4, 0.4, 0.3)],
  [nvme1.inner,      new THREE.Vector3(-0.33, 0.34, 0.44), new THREE.Euler(-0.3, -0.5, -0.25)],
  [psuWrap.inner,    new THREE.Vector3(0, 0, -1.55), new THREE.Euler(0, 0, 0)],
  [radWrap.inner,    new THREE.Vector3(0, 0.95, -0.02), new THREE.Euler(0, 0, 0)],
  [rearFanWrap.inner,new THREE.Vector3(-1.15, 0.22, 0.52), new THREE.Euler(0.4, 0.3, 0)],
  [blockWrap.inner,  new THREE.Vector3(-0.65, 0.35, 0.30), new THREE.Euler(-0.3, 0.6, 0.2)],
];
for (const [obj] of staged) obj.visible = false;
for (const [obj, p, r] of staged) { obj.position.copy(p); obj.rotation.copy(r); }
cables.visible = false;
cables.userData.sleeve.opacity = 0;
tubesWrap.inner.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = 0; } });
board.userData.socket.userData.lidPivot.rotation.z = 0;
setPower(false);
applyMood(0);

const tl = gsap.timeline({
  paused: true,
  defaults: { ease: 'power2.inOut' },
  onUpdate: () => updateStepper(tl.time()),
  onComplete: () => {
    cineActive = false;
    controls.enabled = true;
    controls.autoRotate = true;
    document.body.classList.add('cine-off');
    hideBanner();
    setStepperDone();
    gsap.delayedCall(7, () => bootPanel.classList.remove('on'));
  },
});

window.__tl = tl; // debug/testing handle
window.__scene = scene;

function setStepperDone() {
  stepEls.forEach(el => { el.classList.add('done'); el.classList.remove('active'); });
}
const camTo = (t, v) => tl.to(camRig, { px: v[0], py: v[1], pz: v[2], tx: v[3], ty: v[4], tz: v[5], duration: t, ease: 'power2.inOut' });
const showAt = (obj, time) => tl.set(obj, { visible: true }, time);
const hideAt = (obj, time) => tl.set(obj, { visible: false }, time);
const sfx = (fn, time) => tl.call(() => audio[fn] && audio[fn](), null, time);

/* ---- ACT 1 · UNBOX (0 – 5s) ---- */
tl.set('#fader', { opacity: 1 }, 0);
tl.to('#fader', { opacity: 0, duration: 1.15, ease: 'power2.out' }, 0.15);
tl.fromTo('.title-card', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 0.4);
camTo(5.2, [1.06, 0.78, 1.66, 0, 0.26, 0]);
// flap opening
tl.to([box3d.userData.flapFront.rotation], { x: 2.08, duration: 1.15, ease: 'power2.inOut' }, 2.0);
tl.to([box3d.userData.flapBack.rotation],  { x: -2.08, duration: 1.15, ease: 'power2.inOut' }, 2.14);
tl.to([box3d.userData.flapLeft.rotation],  { z: 2.02, duration: 1.15, ease: 'power2.inOut' }, 2.28);
tl.to([box3d.userData.flapRight.rotation], { z: -2.02, duration: 1.15, ease: 'power2.inOut' }, 2.42);
sfx('boxOpen', 2.1);
// chassis rises from the carton
tl.set(chassis, { visible: true }, 3.05);
tl.to(chassis.position, { y: 0, duration: 1.55, ease: 'power2.inOut' }, 3.05);
sfx('chassisLift', 3.1);
// box dissolves
const boxMats = [];
box3d.traverse(o => { if (o.material) { o.material.transparent = true; boxMats.push(o.material); } });
tl.to(boxMats, { opacity: 0, duration: 0.9, ease: 'power1.in' }, 4.35);
tl.set(box3d, { visible: false }, 5.4);
// title card out
tl.to('.title-card', { opacity: 0, y: -16, duration: 0.7, ease: 'power2.in' }, 4.35);

/* ---- ACT 2 · CHASSIS REVEAL (5 – 9s) ---- */
tl.call(() => showBanner('ACT 01 — THE CHASSIS', 'AXION TOWER X1 · TEMPERED GLASS · STEEL'), null, 5.0);
camTo(2.5, [-1.72, 0.60, 0.95, 0, 0.27, -0.01]);                    // sweep to face the open side
camTo(2.3, [-1.30, 0.58, 1.46, 0, 0.27, 0]);                     // slow orbit right
tl.call(() => setLabels(true), null, 5.6);
tl.to(glassInner.position, { x: GLASS_CLOSED.x - 0.46, y: GLASS_CLOSED.y + 0.02, duration: 1.15, ease: 'power2.inOut' }, 5.35);
sfx('glassSlide', 5.4);
// panel dissolves out of the scene while the build happens
tl.to(panelFade, { p: 1, duration: 0.8, ease: 'power2.in', onUpdate: () => setPanelFade(1 - panelFade.p) }, 6.7);
tl.call(() => { setLabels(false); hideBanner(); }, null, 8.6);

/* ---- ACT 3 · ASSEMBLY (9 – 23s) ---- */
// 9.0 motherboard
tl.call(() => showBanner('STAGE 01 — MOTHERBOARD', 'AXION X870E-W · 16+2+1 VRM · PCIE 5.0'), null, 8.95);
showAt(boardWrap.inner, 9.0);
camTo(2.0, [-1.02, 0.60, 1.24, 0.05, 0.33, -0.03]);
tl.to(boardWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.35, ease: 'power3.inOut' }, 9.0);
tl.to(boardWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 1.35, ease: 'power3.inOut' }, 9.0);
sfx('metalSeat', 10.32);

// 10.8 CPU
tl.call(() => showBanner('CPU — PROCESSING CORE', 'AXION WX-3990 · 16C/32T · 5.4 GHZ · 128MB L3'), null, 10.75);
camTo(1.5, [-0.44, 0.565, 0.27, 0.062, 0.386, -0.14]);
const socket = board.userData.socket.userData;
sfx('retentionClick', 10.95);
tl.to(socket.lever.rotation, { z: 0.95, duration: 0.28, ease: 'power2.out' }, 10.95);
tl.to(socket.lidPivot.rotation, { z: 2.02, duration: 0.55, ease: 'power2.inOut' }, 11.15);
sfx('retentionClick', 11.18);
showAt(cpuWrap.inner, 11.7);
tl.to(cpuWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.0, ease: 'power3.inOut' }, 11.7);
tl.to(cpuWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 1.0, ease: 'power3.out' }, 11.7);
sfx('metalSeat', 12.62);
tl.to(socket.lidPivot.rotation, { z: 0, duration: 0.42, ease: 'power2.inOut' }, 12.72);
sfx('retentionClick', 12.78);
tl.to(socket.lever.rotation, { z: 0, duration: 0.3, ease: 'power2.in' }, 13.12);
sfx('retentionClick', 13.4);

// 13.6 memory
tl.call(() => showBanner('DDR5 SYSTEM MEMORY', '4 × 32GB DDR5-6400 CL32 ECC · 128GB'), null, 13.55);
camTo(1.3, [-0.86, 0.55, 0.46, 0.05, 0.375, -0.048]);
ramWraps.forEach((w, i) => {
  const t0 = 13.65 + i * 0.34;
  showAt(w.inner, t0);
  tl.to(w.inner.position, { x: 0, y: 0, z: 0, duration: 0.72, ease: 'power3.out' }, t0);
  tl.to(w.inner.rotation, { x: 0, y: 0, z: 0, duration: 0.72, ease: 'power3.out' }, t0);
  sfx('ramClick', t0 + 0.66);
});

// 15.2 GPU
tl.call(() => showBanner('GPU ACCELERATOR', 'LOCAL AI INFERENCE · AXION VECTOR X1 · 24GB GDDR7'), null, 15.1);
camTo(1.7, [-1.34, 0.64, 0.72, 0, 0.28, -0.1]);
showAt(gpuWrap.inner, 15.25);
tl.to(gpuWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.45, ease: 'power3.inOut' }, 15.25);
tl.to(gpuWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 1.45, ease: 'power2.out' }, 15.25);
sfx('gpuSeat', 16.62);
sfx('screwTighten', 16.95);

// 17.4 storage
tl.call(() => showBanner('NVME STORAGE', 'LOCAL MODEL LIBRARY · 2 × 4TB GEN5 · 14GB/S'), null, 17.35);
camTo(1.15, [-0.47, 0.42, 0.14, 0.062, 0.315, -0.133]);
showAt(nvme0.inner, 17.45);
showAt(nvme1.inner, 17.85);
tl.to(nvme0.inner.position, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power3.inOut' }, 17.45);
tl.to(nvme0.inner.rotation, { x: 0, y: 0, z: 0, duration: 0.7 }, 17.45);
tl.to(nvme1.inner.position, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power3.inOut' }, 17.85);
tl.to(nvme1.inner.rotation, { x: 0, y: 0, z: 0, duration: 0.7 }, 17.85);
sfx('screwTighten', 18.2);
sfx('screwTighten', 18.6);

// 18.6 PSU
tl.call(() => showBanner('POWER SUPPLY', '1200W 80+ TITANIUM · FULLY MODULAR'), null, 18.5);
camTo(1.4, [-0.92, 0.42, 0.62, 0, 0.1, -0.16]);
showAt(psuWrap.inner, 18.6);
tl.to(psuWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.1, ease: 'power3.inOut' }, 18.6);
sfx('metalSeat', 19.65);
sfx('screwTighten', 19.75);
// cables dress in
tl.set(cables, { visible: true }, 19.9);
tl.to(cables.userData.sleeve, { opacity: 1, duration: 0.9, onUpdate() { this.targets()[0].transparent = true; } }, 19.95);
sfx('cablePlug', 20.1); sfx('cablePlug', 20.35); sfx('cablePlug', 20.6);

// 20.7 cooling — roof slides back, radiator drops in, roof closes again
tl.call(() => showBanner('LIQUID COOLING', '360MM AIO TOP-MOUNT + 120MM REAR EXHAUST'), null, 20.7);
camTo(1.4, [-0.78, 0.88, 0.85, 0, 0.36, -0.02]);
sfx('glassSlide', 20.75);
tl.to(chassis.userData.roof.position, { y: 0.012, duration: 0.28, ease: 'power2.out' }, 20.75);
tl.to(chassis.userData.roof.position, { z: -0.335, duration: 0.62, ease: 'power2.inOut' }, 21.0);
showAt(radWrap.inner, 21.15);
tl.to(radWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.25, ease: 'power2.inOut' }, 21.15);
tl.to(radWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 1.25 }, 21.15);
showAt(rearFanWrap.inner, 21.0);
tl.to(rearFanWrap.inner.position, { x: 0, y: 0, z: 0, duration: 1.1, ease: 'power3.inOut' }, 21.0);
tl.to(rearFanWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 1.1 }, 21.0);
showAt(blockWrap.inner, 21.35);
tl.to(blockWrap.inner.position, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'power3.inOut' }, 21.35);
tl.to(blockWrap.inner.rotation, { x: 0, y: 0, z: 0, duration: 0.9 }, 21.35);
const tubeMats = [];
tubesWrap.inner.traverse(o => { if (o.material) tubeMats.push(o.material); });
tl.to(tubeMats, { opacity: 1, duration: 0.9, stagger: 0.12 }, 22.3);
sfx('metalSeat', 22.3);
// roof slides shut once the radiator is seated
tl.to(chassis.userData.roof.position, { z: 0, duration: 0.62, ease: 'power2.inOut' }, 22.65);
tl.to(chassis.userData.roof.position, { y: 0, duration: 0.28, ease: 'power2.in' }, 23.27);
sfx('glassSlide', 22.7);
// fans burst to verify spin, settle
tl.call(() => allFans.forEach(f => (f.target = 0.75)), null, 22.4);
tl.call(() => allFans.forEach(f => (f.target = 0)), null, 24.1);

/* ---- ACT 4 · INTERNAL REVEAL (23 – 27s) ---- */
tl.call(() => showBanner('ACT 02 — INTERNAL SURVEY', 'MACRO PASS · EVERY SUBSYSTEM'), null, 23.0);
camTo(1.5, [-1.02, 0.66, 0.95, 0, 0.3, 0.0]);
camTo(1.15, [-0.62, 0.44, 0.47, 0.052, 0.27, -0.11]);   // GPU macro
camTo(1.0, [-0.55, 0.52, 0.33, 0.066, 0.385, -0.14]);    // CPU / block macro
camTo(1.35, [-1.22, 0.72, 1.30, 0, 0.28, 0]);            // pull back wide

/* ---- ACT 5 · GLASS CLOSE + POWER (27.5 – 31s) ---- */
camTo(1.3, [-1.34, 0.72, 1.42, 0, 0.29, 0]);
// panel materializes back before closing
tl.call(() => { panelFade.p = 1; setPanelFade(0.001); }, null, 27.35);
tl.to(panelFade, { p: 0, duration: 0.55, ease: 'power2.out', onUpdate: () => setPanelFade(1 - panelFade.p) }, 27.4);
tl.to(glassInner.position, { x: GLASS_CLOSED.x, y: GLASS_CLOSED.y, duration: 1.25, ease: 'power2.inOut' }, 27.75);
sfx('glassSlide', 27.8);
tl.call(() => { showBanner('ACT 03 — POWER ON', 'FIRST SIGNS OF LIFE'); }, null, 29.1);
tl.to(mood, { t: 1, duration: 1.8, ease: 'sine.inOut', onUpdate: () => applyMood(mood.t) }, 29.15);
sfx('powerOn', 29.35);
tl.call(() => setPower(true), null, 29.45);
sfx('fanSpinUp', 29.5);
camTo(2.6, [-1.12, 0.56, 1.22, 0, 0.28, 0]);

/* ---- ACT 6 · BOOT (30.4 – 36s) ---- */
tl.call(() => { hideBanner(); bootPanel.classList.add('on'); }, null, 30.5);
const BOOT_LINES = [
  'Hardware detection complete',
  'GPU accelerator detected',
  'System memory initialized',
  'NVMe storage mounted',
  'Linux server environment ready',
  'NVIDIA driver initialized',
  'Local inference runtime started',
  'Ollama service running',
  'Local AI endpoint available',
];
BOOT_LINES.forEach((line, i) => {
  tl.call(() => {
    const div = document.createElement('div');
    div.className = 'bl';
    div.innerHTML = `<span class="ok">[OK]</span> ${line}`;
    bootLines.appendChild(div);
    audio.uiTick();
  }, null, 30.7 + i * 0.42);
});
tl.call(() => { bootFinal.classList.add('on'); audio.chime(); }, null, 34.7);
camTo(4.5, [-1.38, 0.66, 1.42, 0, 0.3, 0]);
tl.call(() => setStepperDone(), null, 35.2);
tl.set({}, {}, 36.2); // span

/* ============================================================
   UI WIRING
============================================================ */
let started = false;
const btnPlay = $('#btnPlay'), icoPlay = $('#icoPlay'), icoPause = $('#icoPause'), playLabel = $('#playLabel');
const btnAssemble = $('#btnAssemble');

function syncPlayButton(paused) {
  icoPlay.style.display = paused ? 'block' : 'none';
  icoPause.style.display = paused ? 'none' : 'block';
  playLabel.textContent = paused ? 'PLAY' : 'PAUSE';
}
btnPlay.addEventListener('click', () => {
  if (!started) return;
  if (tl.paused()) { tl.play(); cineActive = true; controls.enabled = false; cineActive = true; syncPlayButton(false); }
  else { tl.pause(); cineActive = false; controls.enabled = true; syncPlayButton(true); }
});
$('#btnAssemble').addEventListener('click', () => {
  if (!started) return;
  if (tl.time() < 8.9) {
    tl.seek(8.9, true); // jump to assembly, suppress constructor sfx spam
    tl.play();
    cineActive = true; controls.enabled = false;
    syncPlayButton(false);
  }
});
$('#btnExplode').addEventListener('click', () => {
  if (!started) return;
  setExplode(!explodeOn);
  audio.uiTick();
});
$('#btnReset').addEventListener('click', () => { window.location.reload(); });

const soundBtn = $('#soundToggle');
let soundOn = true;
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  audio.setEnabled(soundOn);
  $('#sndOn').style.display = soundOn ? 'block' : 'none';
  $('#sndOff').style.display = soundOn ? 'none' : 'block';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
});

window.addEventListener('keydown', (e) => {
  if (!started) return;
  if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
  else if (e.key === 'e' || e.key === 'E') $('#btnExplode').click();
});

/* idle camera drift behind the start screen */
let idleT = 0;

/* ============================================================
   MAIN LOOP
============================================================ */
let frame = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  frame++;
  if (!started) {
    idleT += dt;
    const a = idleT * 0.22;
    camRig.px = Math.cos(a) * 2.55;
    camRig.pz = Math.sin(a) * 2.55;
    camRig.py = 1.18 + Math.sin(idleT * 0.4) * 0.14;
    camRig.tx = 0; camRig.ty = 0.3; camRig.tz = 0;
    applyRig();
  } else if (cineActive) {
    applyRig();
  } else {
    controls.update();
  }
  for (const f of allFans) {
    const target = f.target * 15;
    f.speed += (target - f.speed) * Math.min(1, dt * 1.6);
    if (f.speed > 0.01) f.rotor.rotation.z += f.dir * f.speed * dt;
  }
  if (selected && selectionBox) {
    selectionBox.update();
    selectionBox.material.opacity = 0.65 + Math.sin(performance.now() * 0.005) * 0.3;
  }
  updateLabels();
  updateStepper(tl.time());
  // AUTO-ASSEMBLE is only meaningful before the build is underway
  btnAssemble.disabled = tl.time() >= 8.9;
  renderer.render(scene, camera);
}

/* ============================================================
   RESIZE
============================================================ */
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ============================================================
   START SEQUENCE
============================================================ */
const startBtn = $('#btnStart');
const loadFill = $('#loadFill');
const loadStatus = $('#loadStatus');
const bootScreen = $('#boot');

// simulate staged asset "linking" while first frame renders
let prog = 0;
const progTimer = setInterval(() => {
  prog = Math.min(prog + 6 + Math.random() * 16, 96);
  loadFill.style.width = prog + '%';
}, 90);

requestAnimationFrame(() => {
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  clearInterval(progTimer);
  loadFill.style.width = '100%';
  loadStatus.textContent = 'RENDER PIPELINE READY';
  startBtn.disabled = false;
  startBtn.textContent = 'BEGIN ASSEMBLY  ▸';
});

startBtn.addEventListener('click', () => {
  if (startBtn.disabled) return;
  audio.ensure();
  audio.setEnabled(soundOn);
  bootScreen.classList.add('done');
  started = true;
  cineActive = true;
  controls.enabled = false;
  syncPlayButton(false);
  tl.play(0);
});

loop();
