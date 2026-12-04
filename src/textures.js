// Procedural canvas textures — keeps the whole experience self-contained.
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function tex(c, { srgb = true, aniso = 8, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/* ---------------- Cardboard ---------------- */
export function cardboardTexture(withPrint = true) {
  const c = canvas(1024, 1024), g = c.getContext('2d');
  g.fillStyle = '#a97c50'; g.fillRect(0, 0, 1024, 1024);
  // fibrous noise
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024;
    g.fillStyle = `rgba(${60 + Math.random() * 60 | 0},${40 + Math.random() * 40 | 0},${20 + Math.random() * 26 | 0},${0.05 + Math.random() * 0.12})`;
    g.fillRect(x, y, 1 + Math.random() * 22, 1 + Math.random() * 2);
  }
  // corrugation hint stripes
  for (let x = 0; x < 1024; x += 7) {
    g.fillStyle = 'rgba(70,48,26,0.10)';
    g.fillRect(x, 0, 2, 1024);
  }
  if (withPrint) {
    // packing tape
    g.fillStyle = 'rgba(84,64,38,0.55)';
    g.fillRect(0, 452, 1024, 120);
    // tape shine
    const tg = g.createLinearGradient(0, 452, 0, 572);
    tg.addColorStop(0, 'rgba(255,235,200,0.18)');
    tg.addColorStop(0.5, 'rgba(255,235,200,0.02)');
    tg.addColorStop(1, 'rgba(255,235,200,0.14)');
    g.fillStyle = tg; g.fillRect(0, 452, 1024, 120);
    // shipping label
    g.save();
    g.translate(512, 268);
    g.rotate(-0.012);
    g.fillStyle = '#efeadf';
    g.fillRect(-300, -150, 600, 285);
    g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-300, -150, 600, 285);
    g.fillStyle = '#0e0e0e';
    g.fillRect(-300, -150, 600, 52);
    g.fillStyle = '#f2ede2';
    g.font = '700 34px "Courier New", monospace';
    g.fillText('AXION // FREIGHT', -282, -114);
    g.fillStyle = '#0e0e0e';
    g.font = '700 44px "Courier New", monospace';
    g.fillText('LOCAL AI', -282, -42);
    g.fillText('COMPUTING SYSTEM', -282, 12);
    g.font = '600 25px "Courier New", monospace';
    g.fillText('HOME SERVER BUILD — 001', -282, 58);
    g.font = '400 17px "Courier New", monospace';
    g.fillStyle = '#333';
    g.fillText('NET WT 18.4 KG · HANDLE WITH CARE', -282, 96);
    // fake barcode
    let bx = -238;
    for (let i = 0; i < 44; i++) {
      const w = [2, 3, 5, 8][(Math.random() * 4) | 0];
      g.fillRect(bx, 48, w, 46);
      bx += w + 3 + Math.random() * 3;
      if (bx > 240) break;
    }
    g.restore();
    // fragile stamp
    g.save();
    g.translate(258, 740); g.rotate(-0.09);
    g.strokeStyle = 'rgba(150,34,28,0.85)'; g.lineWidth = 6;
    g.strokeRect(-118, -40, 236, 80);
    g.fillStyle = 'rgba(150,34,28,0.85)';
    g.font = '700 44px "Courier New", monospace';
    g.textAlign = 'center'; g.fillText('FRAGILE', 0, 14);
    g.restore();
    // this-way-up arrows
    g.strokeStyle = 'rgba(30,24,16,0.75)'; g.lineWidth = 7; g.lineJoin = 'round';
    for (const ax of [120, 210]) {
      g.beginPath(); g.moveTo(ax, 880); g.lineTo(ax, 800); g.moveTo(ax - 26, 826); g.lineTo(ax, 792); g.lineTo(ax + 26, 826); g.stroke();
    }
  }
  return tex(c);
}

/* ---------------- Motherboard PCB ---------------- */
export function pcbTexture() {
  const c = canvas(1024, 820), g = c.getContext('2d');
  g.fillStyle = '#181d24'; g.fillRect(0, 0, 1024, 820);
  // subtle tonal patches
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,255,255,${0.015 + Math.random() * 0.02})`;
    g.fillRect(Math.random() * 1024, Math.random() * 820, 60 + Math.random() * 200, 40 + Math.random() * 120);
  }
  // copper traces
  g.lineWidth = 1.6;
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${150 + Math.random() * 70 | 0},${120 + Math.random() * 50 | 0},65,${0.34 + Math.random() * 0.28})`;
    g.beginPath();
    let x = Math.random() * 1024, y = Math.random() * 820;
    g.moveTo(x, y);
    const segs = 2 + (Math.random() * 4 | 0);
    for (let s = 0; s < segs; s++) {
      if (Math.random() < 0.5) x += (Math.random() - 0.5) * 320; else y += (Math.random() - 0.5) * 240;
      g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = 'rgba(190,150,80,0.5)';
    g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill();
  }
  // vias / solder dots grid-ish
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(200,205,215,${0.12 + Math.random() * 0.25})`;
    g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 820, 1.6, 0, 7); g.fill();
  }
  // subtle silkscreen frame lines only (no text — orientation-proof)
  g.strokeStyle = 'rgba(215,225,232,0.20)';
  g.lineWidth = 2;
  g.strokeRect(28, 28, 968, 764);
  g.strokeRect(44, 44, 180, 90);
  return tex(c);
}

/* ---------------- Front mesh (perforation) ---------------- */
export function meshTexture() {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#101215'; g.fillRect(0, 0, 512, 512);
  for (let y = 8; y < 512; y += 16) {
    for (let x = 8; x < 512; x += 16) {
      const off = (y / 16) % 2 ? 8 : 0;
      g.fillStyle = '#04060a';
      g.beginPath(); g.arc(x + off, y, 4.6, 0, 7); g.fill();
      g.fillStyle = 'rgba(150,170,190,0.28)';
      g.beginPath(); g.arc(x + off - 1.2, y - 1.4, 1.6, 0, 7); g.fill();
    }
  }
  return tex(c, { repeat: [1, 1] });
}

/* ---------------- PSU rear grill ---------------- */
export function psuGrillTexture() {
  const c = canvas(512, 320), g = c.getContext('2d');
  g.fillStyle = '#16181b'; g.fillRect(0, 0, 512, 320);
  const cx = 150, cy = 160;
  for (let r = 12; r < 150; r += 12) {
    g.strokeStyle = '#2c2f34'; g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(160,170,180,0.16)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, r + 3, 0, Math.PI * 2); g.stroke();
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
    g.strokeStyle = '#2c2f34'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 148, cy + Math.sin(a) * 148); g.stroke();
  }
  // power inlet + switch drawn as dark sockets
  g.fillStyle = '#05060a'; g.fillRect(330, 90, 130, 74);
  g.fillStyle = '#0c0e12'; g.fillRect(330, 186, 130, 46);
  g.strokeStyle = '#2c2f34'; g.lineWidth = 4; g.strokeRect(330, 90, 130, 74); g.strokeRect(330, 186, 130, 46);
  return tex(c);
}

/* ---------------- GPU backplate ---------------- */
export function gpuBackplateTexture() {
  const c = canvas(1024, 512), g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#2a2d33'); grad.addColorStop(0.5, '#1d2025'); grad.addColorStop(1, '#23262c');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  // brushed diagonal streaks
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 512;
    g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y - 120 + Math.random() * 240); g.stroke();
  }
  // chevron cutouts
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 10;
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.moveTo(80 + i * 200, 400); g.lineTo(190 + i * 200, 250); g.lineTo(300 + i * 200, 400); g.stroke();
  }
  g.fillStyle = '#c8ccd4';
  g.font = '700 44px "Helvetica", sans-serif';
  g.fillText('AXION', 60, 92);
  g.font = '300 26px "Helvetica", sans-serif';
  g.fillStyle = '#8b939e';
  g.fillText('VECTOR X1  ·  24GB GDDR7', 60, 132);
  g.font = '400 15px "Helvetica", sans-serif';
  g.fillStyle = '#5d646e';
  g.fillText('LOCAL INFERENCE ACCELERATOR', 60, 460);
  return tex(c);
}

/* ---------------- Soft round shadow blob (for under-glow accents) ---------------- */
export function radialGlowTexture() {
  const c = canvas(256, 256), g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, 'rgba(91,224,255,0.85)');
  grad.addColorStop(0.4, 'rgba(91,224,255,0.25)');
  grad.addColorStop(1, 'rgba(91,224,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  return tex(c);
}
