import * as THREE from 'three';
import { GLYPH_CHARS } from './config.js';

export const ATLAS_GRID = 8; // 8x8 = 64 crisp glyph cells

/**
 * High-DPI monospace glyph atlas for the Hybrid & Pure-ASCII shader layers.
 * Generous padding avoids linear-filter neighbor bleeding.
 */
export function createGlyphAtlas() {
  const cellSize = 128;
  const size = cellSize * ATLAS_GRID;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  GLYPH_CHARS.forEach((ch, idx) => {
    const col = idx % ATLAS_GRID;
    const row = Math.floor(idx / ATLAS_GRID);
    const cx = col * cellSize + cellSize * 0.5;
    const cy = row * cellSize + cellSize * 0.53;

    ctx.save();
    if (ch === '·') {
      const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 22);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch === '*') {
      ctx.font = '600 94px "JetBrains Mono", ui-monospace, monospace';
      ctx.shadowColor = 'rgba(255,255,255,0.5)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('*', cx, cy + 8);
    } else if (ch === '♥') {
      ctx.font = '700 84px ui-sans-serif, system-ui, sans-serif';
      ctx.shadowColor = 'rgba(255,255,255,0.45)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('♥', cx, cy + 2);
    } else {
      ctx.font = '600 86px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.shadowColor = 'rgba(255,255,255,0.22)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ch, cx, cy);
      ctx.shadowBlur = 0;
      ctx.fillText(ch, cx, cy);
    }
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates crisp textured die-cut matte card stock textures for the hanging gift tag.
 * Front shows customizable recipient name + tiny botanical flourish; back reveals @bhas_krrr.
 */
export function createTagTexture(text, theme, side = 'front') {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich charcoal-plum cotton card stock gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#140e12');
  bg.addColorStop(0.5, '#0d090c');
  bg.addColorStop(1, '#120b10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Cotton fiber paper grain
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = `rgba(255,248,240,${(Math.random() * 0.032).toFixed(4)})`;
    ctx.fillRect(x, y, Math.random() < 0.3 ? 3 : 1.5, 1.5);
  }

  // Outer gilded border
  const pad = 22;
  const r = 44;
  ctx.strokeStyle = theme.trimCol || theme.ribbonHi;
  ctx.lineWidth = 6.5;
  roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, r);
  ctx.stroke();

  // Inner embossed hairline
  ctx.strokeStyle = 'rgba(255,244,234,0.34)';
  ctx.lineWidth = 2.2;
  roundRect(ctx, pad + 18, pad + 18, w - (pad + 18) * 2, h - (pad + 18) * 2, r - 14);
  ctx.stroke();

  // Corner delicate diamond dots
  const corners = [
    [pad + 46, pad + 46], [w - pad - 46, pad + 46],
    [pad + 46, h - pad - 46], [w - pad - 46, h - pad - 46],
  ];
  ctx.fillStyle = theme.trimCol || theme.ribbonHi;
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Brass / satin grommet eyelet
  const gx = 96;
  const gy = h * 0.5;
  ctx.fillStyle = '#030203';
  ctx.beginPath();
  ctx.arc(gx, gy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = theme.trimCol || theme.ribbonHi;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx, gy, 20, -Math.PI * 0.85, Math.PI * 0.15);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (side === 'front') {
    const label = (text || 'for you').trim();
    const fontSize = label.length > 16 ? 70 : label.length > 11 ? 86 : 106;
    ctx.font = `italic 400 30px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = 'rgba(255,240,232,0.52)';
    ctx.fillText('— tap to open note —', w * 0.555, h * 0.25);

    ctx.font = `500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 16;
    ctx.fillStyle = theme.ribbonHi;
    ctx.fillText(label, w * 0.555, h * 0.54);
    ctx.shadowBlur = 0;
    ctx.fillText(label, w * 0.555, h * 0.54);

    // Subtle botanical rule below name
    ctx.strokeStyle = theme.trimCol || theme.ribbonHi;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.77);
    ctx.lineTo(w * 0.75, h * 0.77);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.accent;
    ctx.font = '400 26px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('♥', w * 0.555, h * 0.77);
  } else {
    ctx.font = 'italic 400 40px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(255,242,232,0.58)';
    ctx.fillText('crafted with ♥ by', w * 0.545, h * 0.35);

    ctx.font = '600 74px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = theme.accentSoft;
    ctx.fillText('@bhas_krrr', w * 0.545, h * 0.60);
    ctx.shadowBlur = 0;
    ctx.fillText('@bhas_krrr', w * 0.545, h * 0.60);

    ctx.font = '400 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(255,242,232,0.42)';
    ctx.fillText('eternal bouquet · webgl', w * 0.545, h * 0.79);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
