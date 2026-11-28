import * as THREE from 'three';

export type FaceMood = 'happy' | 'excited' | 'warning' | 'proud';

export interface FaceScreenController {
  texture: THREE.CanvasTexture;
  update: (
    time: number,
    mood: FaceMood,
    isSpeaking: boolean,
    blinkAmount: number,
  ) => void;
  dispose: () => void;
}

export function createFaceScreenController(
  maxAnisotropy: number,
): FaceScreenController {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastKey = '';

  const update = (
    time: number,
    mood: FaceMood,
    isSpeaking: boolean,
    blinkAmount: number,
  ) => {
    // Quantize time slightly to avoid redundant canvas redraws when completely idle
    const mouthStep = isSpeaking ? Math.floor(time * 14) : 0;
    const blinkStep = Math.round(blinkAmount * 10);
    const key = `${mood}-${isSpeaking ? 1 : 0}-${mouthStep}-${blinkStep}`;
    if (key === lastKey) return;
    lastKey = key;

    const isWarning = mood === 'warning';
    const primary = isWarning ? '#F59E0B' : '#38BDF8';
    const glow = isWarning ? 'rgba(245, 158, 11, 0.35)' : 'rgba(56, 189, 248, 0.35)';
    const bgTop = isWarning ? '#1C100B' : '#08182E';
    const bgBottom = isWarning ? '#0F0906' : '#040C18';

    // Deep OLED screen background
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle scanline texture
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let y = 0; y < 256; y += 6) {
      ctx.fillRect(0, y, 512, 2);
    }

    // Soft radial visor aura
    const aura = ctx.createRadialGradient(256, 128, 20, 256, 128, 240);
    aura.addColorStop(0, glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 512, 256);

    // Friendly glowing cheeks in non-warning moods
    if (!isWarning) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(96, 166, 28, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(416, 166, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.beginPath();
      ctx.ellipse(96, 166, 26, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(416, 166, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle corner telemetry arc so the visor looks alive
    ctx.strokeStyle = primary;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 36);
    ctx.lineTo(28, 20);
    ctx.lineTo(48, 20);
    ctx.moveTo(484, 36);
    ctx.lineTo(484, 20);
    ctx.lineTo(464, 20);
    ctx.moveTo(28, 220);
    ctx.lineTo(28, 236);
    ctx.lineTo(48, 236);
    ctx.moveTo(484, 220);
    ctx.lineTo(484, 236);
    ctx.lineTo(464, 236);
    ctx.stroke();
    ctx.globalAlpha = 1;

    texture.needsUpdate = true;
  };

  update(0, 'happy', false, 0);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}

export function createLabFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle terrazzo speckles
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    ctx.fillStyle =
      i % 3 === 0 ? '#CBD5E1' : i % 3 === 1 ? '#BAE6FD' : '#E2E8F0';
    ctx.beginPath();
    ctx.arc(px, py, (i % 3) + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clean laboratory architectural tile lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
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
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoccerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#1E293B';
  const drawHex = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const x = col * 92 + (row % 2 === 0 ? 22 : 68);
      const y = row * 72 + 28;
      drawHex(x, y, 21);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLabWallScreenTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Subtle heartbeat accent along bottom
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 224);
  ctx.lineTo(150, 224);
  ctx.lineTo(170, 206);
  ctx.lineTo(188, 240);
  ctx.lineTo(208, 194);
  ctx.lineTo(226, 232);
  ctx.lineTo(244, 224);
  ctx.lineTo(488, 224);
  ctx.stroke();

  // Motivating Health Slogans
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('SAĞLAM OL!', 28, 52);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('• Sağlam qidalan, təmiz su iç!', 28, 102);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('• Hər gün idman et, vaxtında yat!', 28, 144);

  ctx.fillStyle = '#FCD34D';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('• Pis vərdişlərdən uzaq dur!', 28, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWarningChartTexture(
  title: string,
  metricLabel: string,
  fillRatio: number,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141B2D';
  ctx.fillRect(0, 0, 512, 320);

  // Border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 300);

  // Warning header band
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fillRect(16, 16, 480, 74);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(title, 34, 62);

  // Metric label
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(metricLabel, 34, 146);

  // Progress / Impact bar track
  ctx.fillStyle = '#27324A';
  ctx.beginPath();
  ctx.roundRect(34, 176, 444, 34, 17);
  ctx.fill();

  // Fill bar
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(34, 176, Math.max(40, 444 * fillRatio), 34, 17);
  ctx.fill();

  // Simple trend line
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(40, 240);
  ctx.lineTo(170, 248);
  ctx.lineTo(310, 272);
  ctx.lineTo(465, 290);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
