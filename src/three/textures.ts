import * as THREE from 'three';
import { SAFETY_RULES } from '../data/workshopData';

function configureTexture(tex: THREE.CanvasTexture, anisotropy = 8): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWorkshopFloorTexture(anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Clean light epoxy workshop floor
  ctx.fillStyle = '#dde4ec';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle speckled epoxy texture
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(100,116,139,0.08)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Tile grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 7);
  return configureTexture(tex, anisotropy);
}

export function createWoodTexture(baseColor = '#d49a5a', grainColor = '#b77939', anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainColor;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.14 + (i % 3) * 0.06;
    ctx.lineWidth = 1 + (i % 3);
    const y = (i / 42) * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 5, 170, y - Math.cos(i) * 5, 256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Subtle plank seams
  ctx.strokeStyle = 'rgba(92, 54, 20, 0.25)';
  ctx.lineWidth = 2;
  for (let y = 64; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return configureTexture(tex, anisotropy);
}

export function createPegboardTexture(anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#0f172a';
  for (let y = 16; y < 256; y += 24) {
    for (let x = 16; x < 256; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return configureTexture(tex, anisotropy);
}

export function createRulerMarkingsTexture(anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 96);

  // Brushed horizontal sheen
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 14, 512, 22);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';

  for (let i = 0; i <= 30; i++) {
    const x = 22 + (i / 30) * 468;
    const isMajor = i % 5 === 0;
    const h = isMajor ? 28 : 16;
    ctx.fillRect(x - 1, 0, 2, h);
    if (isMajor) {
      ctx.fillText(String(i), x, 48);
    }
    // Bottom edge mm ticks
    ctx.fillRect(x - 0.75, 96 - (isMajor ? 20 : 12), 1.5, isMajor ? 20 : 12);
  }

  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('STAINLESS 30 CM', 256, 74);

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy);
}

export function createTapeBladeTexture(anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 64);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 20; i++) {
    const x = 16 + (i / 20) * 480;
    const h = i % 2 === 0 ? 22 : 12;
    ctx.fillRect(x - 1, 0, 2, h);
    if (i % 2 === 0 && i > 0) {
      ctx.fillText(String(i), x, 46);
    }
  }

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy);
}

export function createSafetySignTexture(anisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Crisp slate frame & white board
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(18, 18, 988, 604);

  // Amber safety header band
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(18, 18, 988, 94);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px Kanit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ป้ายความปลอดภัยในห้องปฏิบัติการงานช่าง (ม.1)', 512, 78);

  // 6 safety rules in 2 columns
  ctx.textAlign = 'left';
  SAFETY_RULES.forEach((rule, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 48 + col * 476;
    const y = 152 + row * 150;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, 444, 128);
    ctx.strokeRect(x, y, 444, 128);

    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(rule.number, x + 16, y + 40);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px Kanit, sans-serif';
    ctx.fillText(rule.title, x + 64, y + 40);

    ctx.fillStyle = '#475569';
    ctx.font = '20px "IBM Plex Sans Thai", sans-serif';
    // Simple 2-line wrap
    const text = rule.desc;
    const mid = Math.min(36, text.length);
    ctx.fillText(text.slice(0, mid), x + 18, y + 78);
    if (text.length > mid) {
      ctx.fillText(text.slice(mid, mid + 38), x + 18, y + 106);
    }
  });

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy);
}

export function createBannerSignTexture(
  title: string,
  subtitle: string,
  bgColor = '#0284c7',
  anisotropy = 8
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = bgColor;
  ctx.fillRect(14, 14, 996, 228);

  // Subtle diagonal hazard stripe accent along bottom
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(14, 224, 996, 18);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Kanit, sans-serif';
  ctx.fillText(title, 512, 118);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '500 32px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(subtitle, 512, 180);

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy);
}

export function createNametagTexture(
  text: string,
  subtitle?: string,
  accentColor = '#0284c7'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = subtitle ? 112 : 80;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark pill backing
  const r = 18;
  const w = canvas.width - 16;
  const h = canvas.height - 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.roundRect(8, 8, w, h, r);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Kanit, "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(text, canvas.width / 2, subtitle ? 50 : 52);

  if (subtitle) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 22px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 86);
  }

  return configureTexture(new THREE.CanvasTexture(canvas), 4);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
