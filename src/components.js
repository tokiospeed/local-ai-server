// Procedural hardware construction — every part is real geometry with PBR materials.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cardboardTexture, pcbTexture, meshTexture, psuGrillTexture, gpuBackplateTexture } from './textures.js';
const textureCache = { pcbTexture };

/* ============ shared materials ============ */
export const MATS = {
  blackSteel:  new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.58, metalness: 0.22 }),
  blackMatte:  new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.78, metalness: 0.35 }),
  blackPlastic:new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.62, metalness: 0.05 }),
  darkPlastic: new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.55, metalness: 0.15 }),
  aluminum:    new THREE.MeshStandardMaterial({ color: 0xd4d6da, roughness: 0.32, metalness: 1.0 }),
  brushed:     new THREE.MeshStandardMaterial({ color: 0x9ea2a8, roughness: 0.38, metalness: 1.0 }),
  nickel:      new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.22, metalness: 1.0 }),
  darkAlu:     new THREE.MeshStandardMaterial({ color: 0x3a3c42, roughness: 0.42, metalness: 0.9 }),
  graphite:    new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: 0.45, metalness: 0.75 }),
  gold:        new THREE.MeshStandardMaterial({ color: 0xd8b25c, roughness: 0.28, metalness: 1.0 }),
  copper:      new THREE.MeshStandardMaterial({ color: 0xb0703a, roughness: 0.3, metalness: 1.0 }),
  steelDark:   new THREE.MeshStandardMaterial({ color: 0x2e3138, roughness: 0.35, metalness: 0.9 }),
  pcbEdge:     new THREE.MeshStandardMaterial({ color: 0x0d1116, roughness: 0.6, metalness: 0.3 }),
  cyanEmissive:new THREE.MeshStandardMaterial({ color: 0x0b2027, emissive: 0x35d5ff, emissiveIntensity: 0.0, roughness: 0.4 }),
  warmLED:     new THREE.MeshStandardMaterial({ color: 0x1a0f08, emissive: 0xff5a2a, emissiveIntensity: 0.0, roughness: 0.5 }),
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = recv;
  return m;
}

function rbox(w, h, d, r, mat) {
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
}

/* ============ FANS ============ */
function makeBladeSet(radius) {
  const rotor = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(radius * 0.34, 0);
  bladeShape.quadraticCurveTo(radius * 0.42, radius * 0.36, radius * 0.78, radius * 0.42);
  bladeShape.quadraticCurveTo(radius * 0.98, radius * 0.18, radius * 0.9, -radius * 0.06);
  bladeShape.quadraticCurveTo(radius * 0.6, -radius * 0.12, radius * 0.34, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.0016, bevelEnabled: false });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.5, metalness: 0.3 });
  for (let i = 0; i < 9; i++) {
    const pivot = new THREE.Group();
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    blade.rotation.x = 0.62; // blade pitch
    pivot.add(blade);
    pivot.rotation.z = (i / 9) * Math.PI * 2;
    rotor.add(pivot);
  }
  const hub = mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.36, 0.012, 24), MATS.blackPlastic);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const cap = mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, 0.013, 18), MATS.graphite);
  cap.rotation.x = Math.PI / 2; cap.position.z = 0.001;
  rotor.add(cap);
  return rotor;
}

export function makeFan(radius = 0.0575, frameDepth = 0.024) {
  const g = new THREE.Group();
  // frame
  const frame = rbox(radius * 2.06, radius * 2.06, frameDepth, 0.008, MATS.blackMatte);
  frame.castShadow = true; frame.receiveShadow = true;
  g.add(frame);
  // corner screws
  const so = radius * 0.88;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const s = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, frameDepth + 0.001, 10), MATS.steelDark);
    s.rotation.x = Math.PI / 2; s.position.set(sx * so, sy * so, 0); g.add(s);
  }
  // inner dark ring
  const ring = mesh(new THREE.TorusGeometry(radius * 0.94, 0.0035, 8, 40), MATS.blackPlastic);
  g.add(ring);
  const rotor = makeBladeSet(radius);
  rotor.position.z = frameDepth * 0.18;
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

/* ============ CARD-BOARD BOX ============ */
export function buildBox() {
  const g = new THREE.Group();
  const printed = cardboardTexture(true);
  const plain = cardboardTexture(false);
  const matP = new THREE.MeshStandardMaterial({ map: printed, roughness: 0.85, metalness: 0.0, transparent: true });
  const matI = new THREE.MeshStandardMaterial({ map: plain, color: 0xb9a07e, roughness: 0.92, transparent: true });
  const W = 0.37, H = 0.60, D = 0.63, T = 0.008;

  const mkSide = (w, h, d, mat, x, y, z) => {
    const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  // walls
  mkSide(W, H, T, matP, 0, H / 2, D / 2 - T / 2);          // front
  mkSide(W, H, T, matI, 0, H / 2, -D / 2 + T / 2);         // back
  mkSide(T, H, D, matI, W / 2 - T / 2, H / 2, 0);          // right
  mkSide(T, H, D, matP, -W / 2 + T / 2, H / 2, 0);         // left
  mkSide(W, T, D, matI, 0, T / 2, 0);                      // bottom

  // foam corner blocks inside
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.95, transparent: true });
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const foam = mesh(new RoundedBoxGeometry(0.1, 0.16, 0.1, 2, 0.02), foamMat, fx * (W / 2 - 0.055), 0.085, fz * (D / 2 - 0.055));
    foam.castShadow = false; g.add(foam);
  }

  // flaps: two long (front/back) hinged at top edges, two short (sides)
  const flapLong = new THREE.BoxGeometry(W, T, D / 2);
  const flapShort = new THREE.BoxGeometry(T, T, D); // unused shape; side flaps span depth
  const mkFlap = (geo, hingeX, hingeY, hingeZ, sign, axis) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, hingeY, hingeZ);
    const m = new THREE.Mesh(geo, matP);
    m.castShadow = true;
    // offset so it extends from hinge toward center when closed
    if (axis === 'x') m.position.set(0, 0, sign * (geo.parameters.depth / 2));
    else m.position.set(sign * (geo.parameters.width / 2), 0, 0);
    pivot.add(m);
    g.add(pivot);
    return pivot;
  };
  const flapFront = mkFlap(flapLong, 0, H, D / 2 - T / 2, -1, 'x');
  const flapBack = mkFlap(flapLong.clone(), 0, H, -D / 2 + T / 2, +1, 'x');
  const flapLeft = new THREE.Group(); flapLeft.position.set(-W / 2 + T / 2, H, 0);
  const flapLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.004, T, D), matI);
  flapLeftMesh.position.set((W / 4), 0, 0); flapLeftMesh.castShadow = true; flapLeft.add(flapLeftMesh); g.add(flapLeft);
  const flapRight = new THREE.Group(); flapRight.position.set(W / 2 - T / 2, H, 0);
  const flapRightMesh = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.004, T, D), matI);
  flapRightMesh.position.set(-W / 4, 0, 0); flapRightMesh.castShadow = true; flapRight.add(flapRightMesh); g.add(flapRight);

  g.userData = { flapFront, flapBack, flapLeft, flapRight, W, H, D };
  return g;
}

/* ============ CHASSIS ============ */
export function buildChassis() {
  const g = new THREE.Group();
  const W = 0.23, H = 0.52, D = 0.54, FOOT = 0.012;
  const bodyY = FOOT + H / 2; // center of chassis body
  const xL = -W / 2, xR = W / 2;

  // right (solid) side panel
  const right = mesh(new THREE.BoxGeometry(0.006, H, D), MATS.blackSteel, xR - 0.003, bodyY, 0);
  g.add(right);
  // top panel with vent slots (texture-free: thin slats)
  // top panel — removable assembly (slides back for radiator mounting)
  const roof = new THREE.Group();
  const roofSlab = mesh(new THREE.BoxGeometry(W, 0.006, D), MATS.blackSteel, 0, FOOT + H - 0.003, 0);
  roofSlab.castShadow = true; roof.add(roofSlab);
  const topTrim = mesh(new THREE.BoxGeometry(W - 0.03, 0.003, 0.006), new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.5, metalness: 0.6 }), 0, FOOT + H - 0.008, D / 2 - 0.012);
  topTrim.castShadow = false; roof.add(topTrim);
  for (let i = 0; i < 9; i++) {
    const slot = mesh(new THREE.BoxGeometry(0.012, 0.0022, 0.30), MATS.blackMatte, -0.056 + i * 0.014, FOOT + H + 0.0002, 0.015);
    slot.castShadow = false; roof.add(slot);
  }
  g.add(roof);
  g.userData.roof = roof;
  // bottom panel
  const bottom = mesh(new THREE.BoxGeometry(W, 0.006, D), MATS.blackSteel, 0, FOOT + 0.003, 0);
  g.add(bottom);
  // tray (motherboard mounting plate)
  const tray = mesh(new THREE.BoxGeometry(0.005, H - 0.03, D - 0.03), new THREE.MeshStandardMaterial({ color: 0x22252d, roughness: 0.55, metalness: 0.65 }), 0.0885, bodyY, 0);
  g.add(tray);
  // cable grommet channel (gap lip)
  const grommet = mesh(new THREE.BoxGeometry(0.014, 0.09, D - 0.08), MATS.graphite, 0.0855, 0.30, 0);
  grommet.castShadow = false; g.add(grommet);

  // rear panel — segmented so the PSU bay is a real service opening
  const rearZ = -D / 2 + 0.0025;
  const rearMat = MATS.blackSteel;
  // left + right slabs flanking the PSU opening (opening x: -0.076..+0.076, y: 0..0.100)
  const rL = mesh(new THREE.BoxGeometry(0.039, H, 0.005), rearMat, -(W / 2 - 0.0195), bodyY, rearZ);
  g.add(rL);
  const rR = mesh(new THREE.BoxGeometry(0.039, H, 0.005), rearMat, (W / 2 - 0.0195), bodyY, rearZ);
  g.add(rR);
  const rTop = mesh(new THREE.BoxGeometry(W, H - 0.100, 0.005), rearMat, 0, 0.100 + (H - 0.100) / 2, rearZ);
  g.add(rTop);
  // opening lip (folded steel flange)
  const lip = mesh(new THREE.BoxGeometry(0.152, 0.004, 0.008), MATS.graphite, 0, 0.100, rearZ);
  lip.castShadow = false; g.add(lip);
  // rear: rear-fan grill recess + PCIe covers
  const fanRecess = mesh(new THREE.CylinderGeometry(0.0635, 0.0635, 0.004, 28), MATS.blackMatte, 0, 0.40, -D / 2 - 0.0005);
  fanRecess.rotation.x = Math.PI / 2; g.add(fanRecess);
  // PCIe slot covers
  for (let i = 0; i < 7; i++) {
    const cover = mesh(new THREE.BoxGeometry(0.155, 0.016, 0.0012), MATS.graphite, 0.012, 0.228 + i * 0.0207, -D / 2 - 0.0008);
    cover.castShadow = false; g.add(cover);
  }
  // I/O recess
  const ioRecess = mesh(new THREE.BoxGeometry(0.082, 0.135, 0.002), MATS.blackMatte, 0.070, 0.385, -D / 2 - 0.0006);
  ioRecess.castShadow = false; g.add(ioRecess);

  // front panel — perforated mesh + side accent strip
  const front = mesh(new THREE.BoxGeometry(W, H, 0.007), MATS.blackSteel, 0, bodyY, D / 2 - 0.0035);
  g.add(front);
  const meshPlane = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.05, H - 0.06),
    new THREE.MeshStandardMaterial({ map: meshTexture(), roughness: 0.45, metalness: 0.7, envMapIntensity: 1.15 }));
  meshPlane.position.set(0, bodyY, D / 2 + 0.0004); g.add(meshPlane);
  const accent = mesh(new THREE.BoxGeometry(0.004, H - 0.10, 0.002),
    new THREE.MeshStandardMaterial({ color: 0x11141a, emissive: 0x18e0ff, emissiveIntensity: 0.0, roughness: 0.4 }),
    -W / 2 + 0.017, bodyY, D / 2 + 0.0006);
  accent.castShadow = false; g.add(accent);
  g.userData.frontAccent = accent;

  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const foot = mesh(new THREE.CylinderGeometry(0.013, 0.015, FOOT, 16), MATS.blackPlastic, sx * (W / 2 - 0.03), FOOT / 2, sz * (D / 2 - 0.03));
    g.add(foot);
  }

  // motherboard standoffs (brass) on the tray face, board facing -x
  for (const sy of [0.234, 0.340, 0.446]) for (const sz of [-0.145, 0.045]) {
    const s = mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.006, 6), MATS.gold, 0.0845, sy, sz);
    s.rotation.z = Math.PI / 2;
    g.add(s);
  }

  // PSU shroud (front-bottom)
  const shroud = mesh(new THREE.BoxGeometry(W - 0.014, 0.155, 0.255), new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.78, metalness: 0.2 }), 0, FOOT + 0.0775, D / 2 - 0.135);
  g.add(shroud);
  const shroudLip = mesh(new THREE.BoxGeometry(W - 0.012, 0.004, 0.255), new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.55, metalness: 0.55 }), 0, FOOT + 0.157, D / 2 - 0.135);
  shroudLip.castShadow = false; g.add(shroudLip);
  // shroud accent groove
  const groove = mesh(new THREE.BoxGeometry(W - 0.012, 0.0016, 0.0018), MATS.cyanGlowMaterial || new THREE.MeshStandardMaterial({ color: 0x0a0f14, emissive: 0x18e0ff, emissiveIntensity: 0 }), 0, FOOT + 0.152, D / 2 + 0.0002);
  groove.castShadow = false; g.add(groove);
  g.userData.shroudAccent = groove;

  // power button on top front
  const btnBase = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.0022, 24), MATS.darkPlastic, 0.055, FOOT + H + 0.0004, 0.185);
  roof.add(btnBase);
  const btnRingMat = new THREE.MeshStandardMaterial({ color: 0x0c1418, emissive: 0x29e6ff, emissiveIntensity: 0.06, roughness: 0.4 });
  const btnRing = mesh(new THREE.TorusGeometry(0.0072, 0.0016, 10, 28), btnRingMat, 0.055, FOOT + H + 0.0016, 0.185);
  btnRing.rotation.x = Math.PI / 2; btnRing.castShadow = false; roof.add(btnRing);
  g.userData.powerRing = btnRing;

  return g;
}

/* tempered glass side panel — separate so it can float away */
export function buildGlassPanel() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfeef2, metalness: 0, roughness: 0.05,
    transparent: true, opacity: 0.11, clearcoat: 1, clearcoatRoughness: 0.04,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.472, 0.502), glassMat);
  glass.castShadow = false; glass.receiveShadow = false;
  g.add(glass);
  // edge frame (thin black border, like bonded glass)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.45, metalness: 0.75, transparent: true });
  const t = 0.006;
  const edges = [
    [0.0046, t, 0.502, 0, 0.236, 0], [0.0046, t, 0.502, 0, -0.236, 0],
    [0.0046, 0.472, t, 0, 0, 0.248], [0.0046, 0.472, t, 0, 0, -0.248],
  ];
  for (const [w, h, d, x, y, z] of edges) {
    const e = mesh(new THREE.BoxGeometry(w, h, d), frameMat, x, y, z);
    e.castShadow = false; g.add(e);
  }
  // corner screws
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x2e3138, roughness: 0.35, metalness: 0.9, transparent: true });
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.005, 12), screwMat, -0.003, sy * 0.225, sz * 0.237);
    s.rotation.z = Math.PI / 2; g.add(s);
  }
  g.userData.glassMesh = glass;
  g.userData.fadeMats = [
    { mat: glassMat, base: 0.11 },
    { mat: frameMat, base: 1 },
    { mat: screwMat, base: 1 },
  ];
  return g;
}

/* ============ MOTHERBOARD ============ */
export function buildMotherboard() {
  const g = new THREE.Group(); // origin = board center; children relative
  const W = 0.305, H = 0.244, T = 0.0016;
  const { pcbTexture } = textureCache;
  const pcbTex = pcbTexture();
  const pcbBack = pcbTexture();
  pcbBack.wrapS = THREE.RepeatWrapping; pcbBack.repeat.x = -1; pcbBack.offset.x = 1;
  const pcbFaceBack = new THREE.MeshStandardMaterial({ map: pcbBack, roughness: 0.55, metalness: 0.25 });
  const pcbEdge = MATS.pcbEdge;
  const board = new THREE.Mesh(new THREE.BoxGeometry(T, H, W), [pcbEdge, pcbFaceBack, pcbEdge, pcbEdge, pcbEdge, pcbEdge]);
  board.receiveShadow = true; board.castShadow = true; g.add(board);
  // edge connector glint
  const edge = mesh(new THREE.BoxGeometry(T * 0.6, H, W), MATS.pcbEdge, 0.0006, 0, 0);
  edge.castShadow = false; g.add(edge);

  const F = -T / 2 - 0.0001;      // component face (toward -x)
  const out = (d) => F - d;       // protrude toward -x

  // --- CPU socket ---
  const socket = new THREE.Group();
  socket.position.set(out(0.002), 0.045, -0.045);
  const socketBase = mesh(new THREE.BoxGeometry(0.004, 0.048, 0.048), MATS.darkPlastic);
  socket.add(socketBase);
  const socketFrame = mesh(new THREE.BoxGeometry(0.0016, 0.054, 0.054), MATS.brushed, -0.0026, 0, 0);
  socket.add(socketFrame);
  // load plate (animates) — pivot at top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-0.0035, 0.026, 0); // hinge along top edge
  const lid = mesh(new THREE.BoxGeometry(0.0012, 0.048, 0.044), MATS.brushed, 0, -0.024, 0);
  lidPivot.add(lid);
  lidPivot.rotation.z = 0; // closed
  socket.add(lidPivot);
  // retention lever
  const lever = new THREE.Group();
  lever.position.set(-0.004, 0.026, 0.027);
  const leverRod = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.052, 8), MATS.nickel, 0, -0.024, 0);
  lever.add(leverRod);
  const leverKnob = mesh(new THREE.SphereGeometry(0.0024, 10, 8), MATS.blackPlastic, 0, -0.05, 0);
  lever.add(leverKnob);
  lever.rotation.z = 0;
  socket.add(lever);
  socket.userData = { lidPivot, lever };
  g.add(socket);
  g.userData.socket = socket;

  // --- VRM heatsinks (finned) ---
  const mkFins = (w, h, d, n) => {
    const grp = new THREE.Group();
    grp.add(mesh(new THREE.BoxGeometry(w, h, d), MATS.darkAlu, 0, 0, 0));
    for (let i = 0; i < n; i++) {
      const fin = mesh(new THREE.BoxGeometry(w + 0.0012, h * 0.9, 0.0016), MATS.graphite, 0, 0, -d / 2 + (i + 0.5) * (d / n));
      grp.add(fin);
    }
    return grp;
  };
  const vrmTop = mkFins(0.016, 0.020, 0.096, 9);
  vrmTop.position.set(out(0.011), 0.1035, -0.045); g.add(vrmTop);
  const vrmLeft = mkFins(0.016, 0.052, 0.020, 6);
  vrmLeft.position.set(out(0.011), 0.045, -0.088); g.add(vrmLeft);

  // chokes
  for (let i = 0; i < 6; i++) {
    g.add(mesh(new THREE.BoxGeometry(0.006, 0.008, 0.008), MATS.graphite, out(0.004), 0.082, -0.085 + i * 0.0165));
  }
  // capacitors
  const capGeo = new THREE.CylinderGeometry(0.0031, 0.0031, 0.010, 12);
  const capSpots = [[0.075, -0.095], [0.075, -0.072], [0.075, 0.0], [0.075, 0.028], [0.062, -0.0625], [0.028, -0.085], [0.012, -0.085], [0.095, -0.03], [0.095, 0.005], [0.02, 0.055], [0.095, 0.055], [-0.015, 0.085]];
  for (const [cy, cz] of capSpots) {
    const c = mesh(capGeo, MATS.steelDark, out(0.005), cy, cz);
    c.rotation.z = Math.PI / 2; g.add(c);
  }

  // --- DIMM slots x4 ---
  const dimmZ = [0.030, 0.0415, 0.053, 0.0645];
  g.userData.dimmZ = dimmZ;
  for (const dz of dimmZ) {
    // low-profile slot connector at the bottom of the stick + end latches
    g.add(mesh(new THREE.BoxGeometry(0.0045, 0.016, 0.0034), MATS.blackPlastic, out(0.0024), -0.0245, dz));
    for (const end of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.006, 0.009, 0.004), MATS.darkPlastic, out(0.0022), -0.016, dz + end * 0.069));
    }
  }

  // --- PCIe slots ---
  // x16 reinforced (steel)
  const x16 = new THREE.Group();
  x16.add(mesh(new THREE.BoxGeometry(0.009, 0.0075, 0.092), MATS.brushed, out(0.0042), 0, 0));
  x16.add(mesh(new THREE.BoxGeometry(0.010, 0.004, 0.010), MATS.graphite, out(0.0042), 0.0055, 0.047)); // retention clip
  x16.position.set(0, -0.114, -0.075); // world y ≈ .226, world z ≈ -.170
  g.add(x16);
  // x1 slot above
  g.add(mesh(new THREE.BoxGeometry(0.007, 0.006, 0.026), MATS.blackPlastic, out(0.0035), -0.079, -0.148));
  // legacy x16 (wired x4) lower
  g.add(mesh(new THREE.BoxGeometry(0.007, 0.006, 0.092), MATS.blackPlastic, out(0.0035), -0.079, 0.065)); // secondary x16, x4 electrical

  // --- M.2 standoff screws (board side) ---
  for (const my of [-0.010, -0.048]) for (const mz of [-0.070, -0.006]) {
    const s = mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.0022, 8), MATS.steelDark, out(0.0012), my, mz);
    s.rotation.z = Math.PI / 2; g.add(s);
  }

  // --- chipset heatsink ---
  g.add(mesh(new THREE.BoxGeometry(0.007, 0.052, 0.062), MATS.graphite, out(0.004), -0.095, 0.055));
  g.add(mesh(new THREE.BoxGeometry(0.002, 0.02, 0.02), MATS.darkAlu, out(0.008), -0.095, 0.055));

  // --- rear I/O cluster (toward board rear edge, -z) ---
  const io = new THREE.Group();
  const ioY = [0.075, 0.045];
  // USB stacks
  for (const [iy, iz] of [[0.062, -0.132], [0.028, -0.132], [0.062, -0.105], [0.028, -0.105]]) {
    io.add(mesh(new THREE.BoxGeometry(0.016, 0.015, 0.018), MATS.brushed, out(0.009), iy, iz - 0.0));
  }
  // ethernet + displayport row
  io.add(mesh(new THREE.BoxGeometry(0.018, 0.016, 0.016), MATS.darkPlastic, out(0.009), 0.095, -0.118));
  io.add(mesh(new THREE.BoxGeometry(0.02, 0.007, 0.017), MATS.graphite, out(0.0095), 0.118, -0.118));
  // audio jacks
  const jackCols = [0x2a7de0, 0x3ddc84, 0xe04a3a];
  jackCols.forEach((c, i) => {
    const j = mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.014, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }), out(0.007), 0.10 + i * 0.0, -0.078 + i * 0.0125);
    j.rotation.z = Math.PI / 2; io.add(j);
  });
  // antenna posts
  for (const dz of [0, 0.011]) {
    const a = mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.02, 8), MATS.gold, out(0.011), 0.088, -0.076 + dz);
    a.rotation.z = Math.PI / 2; io.add(a);
  }
  // BIOS flash button + clear CMOS
  io.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 10), MATS.steelDark, out(0.0022), -0.005, -0.115).rotateZ(Math.PI / 2));
  io.position.set(0, 0, 0);
  g.add(io);

  // --- 24-pin ATX power (front edge) ---
  g.add(mesh(new THREE.BoxGeometry(0.013, 0.058, 0.013), MATS.blackPlastic, out(0.0075), 0.030, 0.133));
  // --- EPS 8-pin (top rear corner) ---
  g.add(mesh(new THREE.BoxGeometry(0.013, 0.018, 0.022), MATS.blackPlastic, out(0.0075), 0.108, -0.128));

  // --- debug LED ---
  const dbg = mesh(new THREE.BoxGeometry(0.0016, 0.004, 0.008), MATS.warmLED.clone(), out(0.001), -0.062, 0.118);
  dbg.castShadow = false; g.add(dbg);
  g.userData.debugLed = dbg;

  // screw holes (dark dots)
  for (const [sy, sz] of [[0.105, 0.133], [-0.105, 0.133], [0.105, -0.133], [-0.105, -0.133], [0, 0], [0.11, 0]]) {
    const hole = mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 10), MATS.blackMatte, out(0.0002), sy, sz);
    hole.rotation.z = Math.PI / 2; hole.castShadow = false; g.add(hole);
  }

  return g;
}

/* ============ CPU ============ */
export function buildCPU() {
  const g = new THREE.Group();
  // thickness along x; broad face (and engraving) faces -x toward the glass
  const substrate = new THREE.Mesh(new RoundedBoxGeometry(0.0022, 0.0445, 0.0445, 2, 0.001),
    new THREE.MeshStandardMaterial({ color: 0x14302a, roughness: 0.5, metalness: 0.2 }));
  substrate.castShadow = true;
  g.add(substrate);
  const ihsTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#d9dce1'); grad.addColorStop(0.5, '#a9adb5'); grad.addColorStop(1, '#cdd1d7');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(60,63,70,0.9)'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = '#3c4048'; ctx.font = '700 34px Helvetica'; ctx.textAlign = 'center';
    ctx.fillText('AXION', 128, 108);
    ctx.font = '500 20px Helvetica'; ctx.fillStyle = '#565b64';
    ctx.fillText('WX-3990 · 16-CORE', 128, 148);
    ctx.font = '400 15px Helvetica'; ctx.fillText('5.4 GHz', 128, 178);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  // material order: +x, -x, +y, -y, +z, -z — engraving on the -x (glass-facing) face
  const ihs = new THREE.Mesh(new RoundedBoxGeometry(0.0022, 0.0385, 0.0385, 2, 0.0012),
    [MATS.nickel, new THREE.MeshStandardMaterial({ map: ihsTex, roughness: 0.28, metalness: 0.95 }), MATS.nickel, MATS.nickel, MATS.nickel, MATS.nickel]);
  ihs.position.x = -0.0021;
  ihs.castShadow = true;
  g.add(ihs);
  return g;
}

/* ============ DDR5 stick ============ */
export function buildRAMStick() {
  const g = new THREE.Group(); // origin at stick center; y = length axis
  const pcb = mesh(new THREE.BoxGeometry(0.002, 0.133, 0.032), new THREE.MeshStandardMaterial({ color: 0x141a20, roughness: 0.5, metalness: 0.3 }), 0, 0, 0);
  g.add(pcb);
  // heat spreaders both faces
  for (const s of [-1, 1]) {
    const sp = mesh(new THREE.BoxGeometry(0.0032, 0.118, 0.029), MATS.darkAlu, 0, 0.004, 0);
    sp.position.x = s * 0.0026; g.add(sp);
    // angled fin accents
    for (let i = 0; i < 4; i++) {
      const fin = mesh(new THREE.BoxGeometry(0.0008, 0.095, 0.0035), MATS.graphite, s * 0.0044, 0.004, -0.0105 + i * 0.007);
      g.add(fin);
    }
  }
  // top light bar
  const bar = mesh(new THREE.BoxGeometry(0.0082, 0.0042, 0.030), new THREE.MeshStandardMaterial({ color: 0x101418, emissive: 0x35d5ff, emissiveIntensity: 0.0, roughness: 0.4 }), 0, 0.0695, 0);
  bar.castShadow = false; g.add(bar);
  g.userData.lightBar = bar;
  // gold contact edge
  const contacts = mesh(new THREE.BoxGeometry(0.0022, 0.010, 0.0305), MATS.gold, 0, -0.0615, 0);
  g.add(contacts);
  return g;
}

/* ============ GPU ============ */
export function buildGPU() {
  const g = new THREE.Group(); // origin at card center; length along z, faces ±x
  const L = 0.30, H = 0.125, T = 0.046;
  // PCB
  const pcb = mesh(new THREE.BoxGeometry(0.0018, H - 0.012, L - 0.01), new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.5, metalness: 0.3 }), 0.014, 0, 0);
  g.add(pcb);
  // cooler shroud (outer face toward -x)
  const shroud = new THREE.Mesh(new RoundedBoxGeometry(0.040, H, L, 3, 0.008), MATS.blackMatte);
  shroud.position.x = -0.008; shroud.castShadow = true; shroud.receiveShadow = true;
  g.add(shroud);
  // angular design ribs on shroud
  for (let i = -1; i <= 1; i++) {
    const rib = mesh(new THREE.BoxGeometry(0.0022, H * 0.7, 0.006), MATS.graphite, -0.0285, 0, i * 0.093);
    rib.rotation.x = 0; g.add(rib);
  }
  // backplate (outer, +x side hugs board — visible from other side)
  const plateTex = gpuBackplateTexture();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.0035, H - 0.006, L - 0.004),
    [MATS.graphite, MATS.graphite, MATS.graphite, MATS.graphite,
     new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.85 }),
     MATS.graphite]);
  plate.position.x = 0.0265; plate.castShadow = true; g.add(plate);
  // fans x3 on -x face
  const fans = [];
  for (let i = -1; i <= 1; i++) {
    const fan = makeFan(0.0375, 0.02);
    fan.rotation.y = -Math.PI / 2;      // face -x
    fan.position.set(-0.0295, 0.012, i * 0.0985);
    g.add(fan); fans.push(fan);
    const ring = mesh(new THREE.TorusGeometry(0.0395, 0.0024, 8, 32), MATS.steelDark, -0.0305, 0.012, i * 0.0985);
    ring.rotation.y = Math.PI / 2; g.add(ring);
  }
  // heatsink fin stack visible at ends
  for (const e of [-1, 1]) {
    const finBlock = mesh(new THREE.BoxGeometry(0.030, H - 0.02, 0.008), MATS.brushed, -0.004, 0, e * (L / 2 - 0.004));
    g.add(finBlock);
  }
  // emissive edge strip (top long edge, faces +y) + logo dot facing glass
  const strip = mesh(new THREE.BoxGeometry(0.0022, 0.004, L - 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0b0e12, emissive: 0x37d8ff, emissiveIntensity: 0.0, roughness: 0.4 }),
    0.008, H / 2 - 0.004, 0);
  strip.castShadow = false; g.add(strip); g.userData.edgeStrip = strip;
  const logo = mesh(new THREE.BoxGeometry(0.0015, 0.016, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x0b0e12, emissive: 0x37d8ff, emissiveIntensity: 0.0, roughness: 0.4 }),
    -0.0305, 0.047, -L / 2 + 0.035);
  logo.castShadow = false; g.add(logo); g.userData.logo = logo;
  // backplate VRAM hints (small rectangles) — subtle
  // PCIe connector (gold fingers) on bottom edge
  const fingers = mesh(new THREE.BoxGeometry(0.0016, 0.008, 0.088), MATS.gold, 0.014, -H / 2 - 0.002, -0.055);
  g.add(fingers);
  // rear bracket (at -z end) with DP/HDMI cutouts faked as dark insets
  const bracket = mesh(new THREE.BoxGeometry(0.016, H + 0.008, 0.0016), MATS.brushed, 0.004, 0.004, -L / 2 - 0.001);
  g.add(bracket);
  for (let i = 0; i < 3; i++) {
    const dp = mesh(new THREE.BoxGeometry(0.011, 0.0045, 0.0018), MATS.blackMatte, 0.004, 0.028 - i * 0.0175, -L / 2 - 0.002);
    dp.castShadow = false; g.add(dp);
  }
  const hdmi = mesh(new THREE.BoxGeometry(0.013, 0.0055, 0.0018), MATS.blackMatte, 0.004, -0.036, -L / 2 - 0.002);
  hdmi.castShadow = false; g.add(hdmi);
  // 2 screws on bracket
  for (const sy of [-1, 1]) {
    const s = mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 10), MATS.steelDark, 0.004, sy * (H / 2 - 0.006), -L / 2 - 0.0022);
    s.rotation.x = Math.PI / 2; g.add(s);
  }
  // 12VHPWR power connector on top edge (toward +y, front half)
  const pwr = mesh(new THREE.BoxGeometry(0.016, 0.008, 0.016), MATS.blackPlastic, 0.004, H / 2 + 0.002, 0.055);
  g.add(pwr);
  g.userData.fans = fans;
  g.userData.topEdgeY = H / 2;
  return g;
}

/* ============ NVMe SSD (drive + heatsink plate + screws as one assembly) ============ */
export function buildNVME() {
  const g = new THREE.Group(); // card along z, components facing -x
  const pcb = mesh(new THREE.BoxGeometry(0.0012, 0.022, 0.080), new THREE.MeshStandardMaterial({ color: 0x10202c, roughness: 0.45, metalness: 0.3 }), 0, 0, 0);
  g.add(pcb);
  g.add(mesh(new THREE.BoxGeometry(0.0012, 0.011, 0.011), MATS.graphite, -0.0011, 0, -0.024));
  g.add(mesh(new THREE.BoxGeometry(0.0012, 0.008, 0.013), MATS.blackMatte, -0.0011, 0, 0.000));
  g.add(mesh(new THREE.BoxGeometry(0.0012, 0.008, 0.013), MATS.blackMatte, -0.0011, 0, 0.022));
  g.add(mesh(new THREE.BoxGeometry(0.0013, 0.008, 0.012), MATS.gold, 0.0008, -0.006, 0.0455));
  // heatsink plate hovering just off the components
  const plate = mesh(new THREE.BoxGeometry(0.0032, 0.0235, 0.078), MATS.darkAlu, -0.0032, 0, 0);
  g.add(plate);
  g.add(mesh(new THREE.BoxGeometry(0.0011, 0.007, 0.064), MATS.graphite, -0.0052, 0, 0));
  for (const mz of [-0.033, 0.033]) {
    const screw = mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.0024, 8), MATS.steelDark, -0.0052, 0, mz);
    screw.rotation.z = Math.PI / 2; g.add(screw);
  }
  return g;
}

/* ============ PSU ============ */
export function buildPSU() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.150, 0.086, 0.140, 2, 0.004), MATS.blackSteel);
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  // top vent honeycomb hint (grid of dark slots)
  for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 6; iz++) {
    const v = mesh(new THREE.BoxGeometry(0.009, 0.0012, 0.0065), MATS.blackMatte, -0.056 + ix * 0.016, 0.0432, -0.045 + iz * 0.017);
    v.castShadow = false; g.add(v);
  }
  // side spec sticker (facing -x glass)
  const stickerTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e8e6e0'; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#111'; ctx.font = '700 44px Helvetica'; ctx.fillText('AXION', 26, 58);
    ctx.font = '700 30px Helvetica'; ctx.fillText('1200W 80+ TITANIUM', 26, 108);
    ctx.font = '400 19px Helvetica'; ctx.fillStyle = '#333';
    ctx.fillText('100-240V~  15A  50/60Hz', 26, 148);
    ctx.fillText('+12V ⎓ 100A   +5V/+3.3V ⎓ 25A', 26, 180);
    ctx.fillStyle = '#b3222a'; ctx.fillRect(26, 200, 150, 34);
    ctx.fillStyle = '#fff'; ctx.font = '700 20px Helvetica'; ctx.fillText('FULL MODULAR', 40, 224);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.062), new THREE.MeshStandardMaterial({ map: stickerTex, roughness: 0.6 }));
  sticker.rotation.y = -Math.PI / 2; sticker.position.set(-0.0752, 0.005, 0); g.add(sticker);
  // modular connector panel (front face +z)
  const panel = mesh(new THREE.BoxGeometry(0.13, 0.068, 0.004), MATS.blackMatte, 0, 0, 0.0698);
  panel.castShadow = false; g.add(panel);
  const connRows = [[-0.038, 0.014, 0.036, 0.024], [0.012, 0.014, 0.022, 0.024], [-0.038, -0.020, 0.05, 0.018], [0.03, -0.020, 0.026, 0.018]];
  for (const [cx, cy, cw, ch] of connRows) {
    const c = mesh(new THREE.BoxGeometry(cw, ch, 0.004), MATS.darkPlastic, cx, cy, 0.0715);
    c.castShadow = false; g.add(c);
    // pin holes hint
    const pins = mesh(new THREE.BoxGeometry(cw - 0.008, ch - 0.008, 0.001), MATS.blackMatte, cx, cy, 0.0736);
    pins.castShadow = false; g.add(pins);
  }
  // fan grill on bottom (facing -y)
  const grill = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.002, 24), MATS.blackMatte, 0, -0.0435, 0);
  g.add(grill);
  // rear face: PSU exhaust grill + power inlet + switch (faces -z, out the back)
  const rearTex = psuGrillTexture();
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(0.146, 0.084),
    new THREE.MeshStandardMaterial({ map: rearTex, roughness: 0.6, metalness: 0.5 }));
  rear.position.set(0, 0, -0.0702);
  rear.rotation.y = Math.PI;
  g.add(rear);
  return g;
}

/* ============ AIO CPU cooler ============ */
export function buildAIORadiator() {
  const g = new THREE.Group(); // origin at radiator center; long axis Y; faces ±z
  const rad = mesh(new RoundedBoxGeometry(0.124, 0.360, 0.027, 2, 0.004), MATS.darkAlu);
  g.add(rad);
  // fin texture via thin slats on both faces
  for (let i = 0; i < 24; i++) {
    const y = -0.165 + i * 0.0144;
    const fin = mesh(new THREE.BoxGeometry(0.118, 0.0018, 0.0285), MATS.graphite, 0, y, 0);
    fin.castShadow = false; g.add(fin);
  }
  // end tanks
  for (const e of [-1, 1]) {
    const tank = mesh(new THREE.BoxGeometry(0.128, 0.034, 0.030), MATS.aluminum, 0, e * 0.183, 0);
    g.add(tank);
  }
  // fill port
  const fill = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 10), MATS.nickel, 0.03, 0.183, 0.016);
  fill.rotation.x = Math.PI / 2; g.add(fill);
  // brand plate
  const plate = mesh(new THREE.BoxGeometry(0.06, 0.012, 0.001), MATS.darkAlu, 0, 0, 0.0142);
  plate.castShadow = false; g.add(plate);
  return g;
}

export function buildCPUBlock() {
  const g = new THREE.Group();
  // cold plate (nickel) + copper base
  g.add(mesh(new THREE.BoxGeometry(0.046, 0.0035, 0.046), MATS.copper, 0, -0.008, 0));
  g.add(mesh(new THREE.BoxGeometry(0.048, 0.0022, 0.048), MATS.nickel, 0, -0.0045, 0));
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.047, 0.016, 0.047, 3, 0.006), MATS.blackMatte);
  housing.position.y = 0.004; housing.castShadow = true; g.add(housing);
  // top cap + logo glow
  const cap = mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.002, 28), MATS.darkAlu, 0, 0.0128, 0);
  g.add(cap);
  const logo = mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0024, 24),
    new THREE.MeshStandardMaterial({ color: 0x0a1418, emissive: 0x35e0ff, emissiveIntensity: 0.0, roughness: 0.35 }), 0, 0.0132, 0);
  logo.castShadow = false; g.add(logo);
  g.userData.logo = logo;
  // tube fittings (front side, two ports)
  for (const s of [-1, 1]) {
    const fit = mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.010, 12), MATS.brushed, 0, 0.004, s * 0.011 + (s > 0 ? 0.012 : -0.012));
    fit.rotation.x = Math.PI / 2; g.add(fit);
  }
  return g;
}

/* ============ Tubes (AIO) ============ */
export function buildCoolantTubes() {
  // two parallel short tubes: CPU block -> rear end-tank of the top-mounted radiator
  const g = new THREE.Group();
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.55, metalness: 0.1 });
  const start = [v3(0.049, 0.402, -0.128), v3(0.049, 0.402, -0.152)];
  const end = [v3(0.030, 0.482, -0.185), v3(-0.012, 0.482, -0.185)];
  for (let i = 0; i < 2; i++) {
    const mid1 = v3(0.047 - i * 0.012, 0.445, -0.150 - i * 0.012);
    const mid2 = v3(0.038 - i * 0.014, 0.472, -0.172 - i * 0.004);
    const curve = new THREE.CatmullRomCurve3([start[i], mid1, mid2, end[i]]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0072, 12, false), tubeMat);
    tube.castShadow = true; g.add(tube);
    for (const p of [start[i], end[i]]) {
      const collar = mesh(new THREE.CylinderGeometry(0.0092, 0.0092, 0.008, 12), MATS.brushed, p.x, p.y, p.z);
      collar.rotation.x = Math.PI / 2.6;
      g.add(collar);
    }
  }
  return g;
}

/* ============ Cables ============ */
export function buildCables() {
  const g = new THREE.Group();
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.62, metalness: 0.1, transparent: true });
  const mk = (pts, r) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => v3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 10, false), sleeve);
    tube.castShadow = true; g.add(tube);
    return curve;
  };
  // 24-pin ATX: PSU top → board 24-pin
  mk([[0.052, 0.098, -0.118], [0.045, 0.175, -0.075], [0.028, 0.265, -0.01], [0.030, 0.345, 0.033], [0.052, 0.372, 0.036]], 0.0105);
  // EPS 8-pin: PSU → top rear of board
  mk([[-0.030, 0.100, -0.115], [-0.052, 0.23, -0.155], [-0.040, 0.355, -0.215], [0.028, 0.428, -0.222], [0.062, 0.443, -0.222]], 0.0085);
  // PCIe 8-pin #1 (GPU)
  mk([[0.018, 0.098, -0.118], [0.010, 0.20, -0.10], [0.018, 0.315, -0.055], [0.028, 0.352, -0.040]], 0.0088);
  // PCIe 8-pin #2 (GPU)
  mk([[0.033, 0.098, -0.112], [0.028, 0.205, -0.085], [0.030, 0.315, -0.020], [0.033, 0.352, -0.005]], 0.0088);
  // small front-panel USB3 lead
  mk([[0.062, 0.095, -0.115], [0.075, 0.17, -0.05], [0.066, 0.26, 0.02], [0.058, 0.30, 0.045]], 0.006);
  // connector housings at ends
  const conn = (x, y, z, w = 0.02, h = 0.012, d = 0.012) => {
    const c = mesh(new THREE.BoxGeometry(w, h, d), MATS.blackPlastic, x, y, z);
    g.add(c);
  };
  conn(0.055, 0.372, 0.036, 0.016, 0.03, 0.02);
  conn(0.062, 0.443, -0.222, 0.02, 0.012, 0.016);
  conn(0.028, 0.352, -0.040, 0.018, 0.011, 0.016);
  conn(0.033, 0.352, -0.005, 0.018, 0.011, 0.016);
  g.userData.sleeve = sleeve;
  return g;
}
