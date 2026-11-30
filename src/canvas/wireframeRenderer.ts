import { StyleCard } from '../types/atlas';

export interface WireframeRenderTheme {
  bg: string;
  surface: string;
  primary: string;
  secondary: string;
  ink: string;
  muted: string;
  materialType: StyleCard['materialType'] | 'neutral';
  layoutType: StyleCard['layoutType'] | 'neutral';
}

export const DEFAULT_WIREFRAME_THEME: WireframeRenderTheme = {
  bg: '#0E1117',
  surface: '#171C26',
  primary: '#F59E0B',
  secondary: '#38BDF8',
  ink: '#E6EAF2',
  muted: '#5A657A',
  materialType: 'neutral',
  layoutType: 'neutral',
};

export function styleCardToRenderTheme(style: StyleCard): WireframeRenderTheme {
  return {
    bg: style.palette[0],
    surface: style.palette[1],
    primary: style.palette[2],
    secondary: style.palette[3],
    ink: style.layoutType === 'pop-collage' ? '#F4EFE6' : '#F1F5F9',
    muted: 'rgba(226, 232, 240, 0.36)',
    materialType: style.materialType,
    layoutType: style.layoutType,
  };
}

// Easing helpers
function easeOutExpo(x: number): number {
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function phaseProgress(t: number, start: number, end: number): number {
  if (t <= start) return 0;
  if (t >= end) return 1;
  return (t - start) / (end - start);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: WireframeRenderTheme,
  timeSec: number
) {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid
  const step = theme.materialType === 'swiss-grid' ? 24 : 28;
  ctx.save();
  ctx.strokeStyle =
    theme.materialType === 'swiss-grid'
      ? 'rgba(255,255,255,0.08)'
      : 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;

  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  // Swiss corner registration marks
  if (theme.materialType === 'swiss-grid' || theme.materialType === 'neutral') {
    const m = 10;
    const len = 7;
    ctx.strokeStyle =
      theme.materialType === 'swiss-grid' ? theme.primary : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    // TL
    ctx.moveTo(m, m + len);
    ctx.lineTo(m, m);
    ctx.lineTo(m + len, m);
    // TR
    ctx.moveTo(w - m - len, m);
    ctx.lineTo(w - m, m);
    ctx.lineTo(w - m, m + len);
    // BL
    ctx.moveTo(m, h - m - len);
    ctx.lineTo(m, h - m);
    ctx.lineTo(m + len, h - m);
    // BR
    ctx.moveTo(w - m - len, h - m);
    ctx.lineTo(w - m, h - m);
    ctx.lineTo(w - m, h - m - len);
    ctx.stroke();
  }

  // Apple Keynote frosted specular sheen
  if (theme.materialType === 'frosted-glass') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.15, 8, w * 0.5, h * 0.35, w * 0.72);
    grad.addColorStop(0, `${theme.primary}2A`);
    grad.addColorStop(0.6, `${theme.surface}40`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
  }

  // Pop halftone dots background
  if (theme.materialType === 'halftone-pop') {
    ctx.fillStyle = `${theme.primary}22`;
    for (let y = 12; y < h; y += 16) {
      for (let x = 12; x < w; x += 16) {
        ctx.beginPath();
        ctx.arc(x + ((y / 16) % 2) * 8, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle CRT phosphor sweep bar
  if (theme.materialType === 'crt-scanline') {
    const sweepY = ((timeSec * 42) % (h + 40)) - 20;
    const sweepGrad = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
    sweepGrad.addColorStop(0, 'transparent');
    sweepGrad.addColorStop(0.5, `${theme.primary}1F`);
    sweepGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, sweepY - 18, w, 36);
  }

  ctx.restore();
}

function drawMaterialOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: WireframeRenderTheme
) {
  ctx.save();
  if (theme.materialType === 'crt-scanline') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.5);
    }
    ctx.strokeStyle = `${theme.primary}66`;
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  } else if (theme.materialType === 'halftone-pop') {
    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }
  ctx.restore();
}

export function renderWireframeMotion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  renderKey: string,
  timeSec: number,
  theme: WireframeRenderTheme = DEFAULT_WIREFRAME_THEME,
  customLabel?: string
) {
  drawBackdrop(ctx, w, h, theme, timeSec);

  const cycle = 2.6;
  const t = (timeSec % cycle) / cycle; // 0 -> 1
  const cx = w / 2;
  const cy = h / 2;
  const scale = Math.min(w / 280, h / 160);

  ctx.save();

  switch (renderKey.toUpperCase()) {
    case 'M01': {
      // 底部遮罩渐现 (Bottom Mask Reveal)
      const pIn = easeOutExpo(phaseProgress(t, 0.04, 0.44));
      const pOut = easeInOutCubic(phaseProgress(t, 0.82, 0.97));
      const vis = pIn * (1 - pOut);

      const lineY = cy + 16 * scale;
      const maxTextW = w * 0.78;
      const lineHalfW = Math.min(92 * scale, maxTextW / 2);

      // Subtle persistent guide rail so frame never feels blank
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - lineHalfW, lineY);
      ctx.lineTo(cx + lineHalfW, lineY);
      ctx.stroke();

      // Active accent mask baseline
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - lineHalfW, lineY);
      ctx.lineTo(cx - lineHalfW + lineHalfW * 2 * clamp01(pIn * 1.25), lineY);
      ctx.stroke();

      // Dynamic text auto-fit (never chops words in half)
      const labelText = (customLabel && customLabel.trim()) || 'MOTION ATLAS';
      let fontSize = Math.round(21 * scale);
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Noto Sans SC", sans-serif`;
      const measured = ctx.measureText(labelText).width;
      if (measured > maxTextW && measured > 0) {
        fontSize = Math.max(11, Math.floor((fontSize * maxTextW) / measured));
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Noto Sans SC", sans-serif`;
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, lineY);
      ctx.clip();

      const offsetY = (1 - vis) * 34 * scale;
      ctx.globalAlpha = clamp01(vis * 1.5);
      ctx.fillStyle = theme.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(labelText, cx, lineY - 6 * scale + offsetY);
      ctx.restore();

      // Secondary caption wireframe bar below baseline
      ctx.fillStyle = theme.muted;
      ctx.fillRect(cx - 46 * scale, lineY + 10 * scale, 92 * scale * Math.max(0.25, vis), 3 * scale);
      break;
    }

    case 'M02': {
      // 逐字弹性弹出 (Staggered Kinetic Pop)
      const chars = ['K', 'I', 'N', 'E', 'T', 'I', 'C'];
      const spacing = 24 * scale;
      const startX = cx - ((chars.length - 1) * spacing) / 2;
      const fadeOut = 1 - phaseProgress(t, 0.82, 0.96);

      chars.forEach((ch, idx) => {
        const localStart = 0.05 + idx * 0.055;
        const p = phaseProgress(t, localStart, localStart + 0.22);
        const s = p > 0 ? Math.max(0, easeOutBack(p)) * fadeOut : 0;
        const yOff = (1 - clamp01(p)) * 18 * scale;

        ctx.save();
        ctx.translate(startX + idx * spacing, cy + yOff);
        ctx.scale(s, s);
        ctx.fillStyle = idx === 0 || idx === 6 ? theme.primary : theme.ink;
        ctx.font = `700 ${Math.round(21 * scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
      break;
    }

    case 'M03': {
      // 扫光荧光高亮 (Highlighter Sweep)
      const sweep = easeOutExpo(phaseProgress(t, 0.14, 0.56));
      const fade = 1 - phaseProgress(t, 0.84, 0.97);
      const boxW = 178 * scale;
      const boxH = 34 * scale;
      const bx = cx - boxW / 2;
      const by = cy - boxH / 2;

      // Highlight sweep rectangle
      ctx.fillStyle = theme.primary;
      ctx.globalAlpha = 0.88 * fade;
      ctx.fillRect(bx, by, boxW * sweep, boxH);
      ctx.globalAlpha = 1;

      // Specular leading edge
      if (sweep > 0.02 && sweep < 0.98) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx + boxW * sweep - 2, by - 3 * scale, 2.5, boxH + 6 * scale);
      }

      // Text
      ctx.font = `700 ${Math.round(16 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = sweep > 0.45 && fade > 0.4 ? '#0B0D10' : theme.ink;
      ctx.fillText('KEY HIGHLIGHT', cx, cy + 1);

      // Context wireframe lines
      ctx.fillStyle = theme.muted;
      ctx.fillRect(bx, by - 16 * scale, boxW * 0.65, 3 * scale);
      ctx.fillRect(bx, by + boxH + 12 * scale, boxW * 0.82, 3 * scale);
      break;
    }

    case 'M04': {
      // 居中双向展开 (Center Bilateral Split)
      const open = easeOutExpo(phaseProgress(t, 0.08, 0.52)) * (1 - phaseProgress(t, 0.8, 0.96));
      const halfSpan = 88 * scale * open;

      // Center vertical divider
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28 * scale * clamp01(open * 1.6));
      ctx.lineTo(cx, cy + 28 * scale * clamp01(open * 1.6));
      ctx.stroke();

      // Left clipped block
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - halfSpan - 6, cy - 26 * scale, halfSpan + 6, 52 * scale);
      ctx.clip();
      ctx.fillStyle = theme.ink;
      ctx.font = `700 ${Math.round(18 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('SWISS', cx - 10 * scale - (1 - open) * 32 * scale, cy);
      ctx.restore();

      // Right clipped block
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, cy - 26 * scale, halfSpan + 6, 52 * scale);
      ctx.clip();
      ctx.fillStyle = theme.secondary;
      ctx.font = `700 ${Math.round(18 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('FRAME', cx + 10 * scale + (1 - open) * 32 * scale, cy);
      ctx.restore();
      break;
    }

    case 'C01': {
      // 缓慢推进 (Slow Push-In Dolly)
      const dolly = easeInOutCubic(t);
      const zoom = 1 + dolly * 0.42;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(zoom, zoom);

      // Perspective tunnel frames
      for (let i = 0; i < 3; i++) {
        const fw = (150 - i * 38) * scale;
        const fh = (88 - i * 22) * scale;
        ctx.strokeStyle = i === 2 ? theme.primary : 'rgba(226,232,240,0.28)';
        ctx.lineWidth = i === 2 ? 1.8 : 1;
        ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);
      }

      // Subject focal marker
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Viewfinder HUD
      ctx.fillStyle = theme.primary;
      ctx.font = `500 ${Math.round(9 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillText(`DOLLY ${(1 + dolly * 0.42).toFixed(2)}x`, 16, h - 14);
      break;
    }

    case 'C02': {
      // 急速甩镜 (Whip Pan Snap)
      const whip = easeInOutCubic(phaseProgress(t, 0.3, 0.56));
      const snapBack = easeInOutCubic(phaseProgress(t, 0.78, 0.96));
      const pos = whip - snapBack;
      const velocity = Math.sin(clamp01(phaseProgress(t, 0.3, 0.56)) * Math.PI);

      // Motion blur horizontal streaks during fast whip
      if (velocity > 0.15) {
        ctx.strokeStyle = theme.primary;
        ctx.globalAlpha = velocity * 0.55;
        ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          const ly = (h * (i + 1)) / 8;
          ctx.beginPath();
          ctx.moveTo(16, ly);
          ctx.lineTo(w - 16, ly);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Scene A sliding out left
      const ax = cx - pos * w;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ax - 56 * scale, cy - 34 * scale, 112 * scale, 68 * scale);
      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${Math.round(13 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHOT A', ax, cy);

      // Scene B sliding in from right
      const bx = cx + (1 - pos) * w;
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(bx - 56 * scale, cy - 34 * scale, 112 * scale, 68 * scale);
      ctx.fillStyle = theme.secondary;
      ctx.fillText('SHOT B', bx, cy);
      break;
    }

    case 'C03': {
      // 焦段呼吸 (Focal Breathing Shift)
      const wave = (Math.sin(t * Math.PI * 2 - Math.PI / 2) + 1) / 2; // 0 -> 1 -> 0
      const bgScale = 1.08 - wave * 0.14;
      const fgScale = 0.92 + wave * 0.18;

      // Background plane
      ctx.save();
      ctx.translate(cx - 26 * scale, cy - 10 * scale);
      ctx.scale(bgScale, bgScale);
      ctx.globalAlpha = 0.35 + (1 - wave) * 0.65;
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-42 * scale, -26 * scale, 84 * scale, 52 * scale);
      ctx.font = `500 ${Math.round(10 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = theme.secondary;
      ctx.textAlign = 'center';
      ctx.fillText('BG 35mm', 0, 4);
      ctx.restore();

      // Foreground plane
      ctx.save();
      ctx.translate(cx + 28 * scale, cy + 12 * scale);
      ctx.scale(fgScale, fgScale);
      ctx.globalAlpha = 0.35 + wave * 0.65;
      ctx.fillStyle = theme.surface;
      ctx.fillRect(-44 * scale, -24 * scale, 88 * scale, 48 * scale);
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 2;
      ctx.strokeRect(-44 * scale, -24 * scale, 88 * scale, 48 * scale);
      ctx.font = `600 ${Math.round(10 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = theme.primary;
      ctx.textAlign = 'center';
      ctx.fillText('FG 85mm', 0, 4);
      ctx.restore();
      break;
    }

    case 'D01': {
      // 数字滚动 (Odometer Counter Roll)
      const p = easeOutExpo(phaseProgress(t, 0.08, 0.72));
      const val = Math.round(1284 + p * 7456);
      const formatted = val.toLocaleString('en-US');

      ctx.fillStyle = theme.muted;
      ctx.font = `500 ${Math.round(10 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('GROWTH INDEX', cx, cy - 26 * scale);

      ctx.fillStyle = theme.ink;
      ctx.font = `700 ${Math.round(30 * scale)}px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText(formatted, cx, cy + 2 * scale);

      // Progress baseline bar
      const bw = 136 * scale;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(cx - bw / 2, cy + 26 * scale, bw, 3 * scale);
      ctx.fillStyle = theme.primary;
      ctx.fillRect(cx - bw / 2, cy + 26 * scale, bw * p, 3 * scale);
      break;
    }

    case 'D02': {
      // 柱状图生长 (Bar Chart Growth)
      const heights = [0.42, 0.76, 0.58, 0.95, 0.68];
      const barW = 20 * scale;
      const gap = 12 * scale;
      const totalW = heights.length * barW + (heights.length - 1) * gap;
      const startX = cx - totalW / 2;
      const baseY = cy + 38 * scale;
      const maxH = 74 * scale;

      // Baseline
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX - 10, baseY);
      ctx.lineTo(startX + totalW + 10, baseY);
      ctx.stroke();

      const resetFade = 1 - phaseProgress(t, 0.85, 0.98);

      heights.forEach((hFrac, idx) => {
        const p = easeOutExpo(phaseProgress(t, 0.06 + idx * 0.07, 0.42 + idx * 0.07)) * resetFade;
        const bh = maxH * hFrac * p;
        const bx = startX + idx * (barW + gap);
        ctx.fillStyle = idx === 3 ? theme.primary : idx === 1 ? theme.secondary : 'rgba(226,232,240,0.45)';
        ctx.fillRect(bx, baseY - bh, barW, bh);
      });
      break;
    }

    case 'D03': {
      // 节点连线 (Node Link Trace)
      const nodes = [
        { x: cx - 76 * scale, y: cy + 16 * scale },
        { x: cx - 26 * scale, y: cy - 26 * scale },
        { x: cx + 28 * scale, y: cy + 20 * scale },
        { x: cx + 78 * scale, y: cy - 18 * scale },
      ];
      const totalP = easeInOutCubic(phaseProgress(t, 0.06, 0.76));

      // Draw animated edges
      for (let i = 0; i < nodes.length - 1; i++) {
        const segP = clamp01(totalP * (nodes.length - 1) - i);
        const a = nodes[i];
        const b = nodes[i + 1];
        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (b.x - a.x) * segP, a.y + (b.y - a.y) * segP);
        ctx.stroke();
      }

      // Draw nodes
      nodes.forEach((n, idx) => {
        const active = totalP >= idx / (nodes.length - 1) - 0.05;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 6.5 * scale, 0, Math.PI * 2);
        ctx.fillStyle = active ? theme.primary : theme.surface;
        ctx.fill();
        ctx.strokeStyle = active ? theme.ink : theme.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      break;
    }

    case 'T01': {
      // 斜向擦除 (Diagonal Wipe Cut)
      const wipe = easeInOutCubic(phaseProgress(t, 0.12, 0.62));
      const pad = 26 * scale;
      const rw = w - pad * 2;
      const rh = h - pad * 2;

      // Base frame A
      ctx.fillStyle = theme.surface;
      ctx.fillRect(pad, pad, rw, rh);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.strokeRect(pad, pad, rw, rh);

      // Clipped diagonal wipe frame B
      ctx.save();
      ctx.beginPath();
      const offset = (rw + rh) * wipe;
      ctx.moveTo(pad, pad);
      ctx.lineTo(pad + offset, pad);
      ctx.lineTo(pad + offset - rh * 0.55, pad + rh);
      ctx.lineTo(pad, pad + rh);
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = theme.primary;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(pad, pad, rw, rh);
      ctx.globalAlpha = 1;
      ctx.fillStyle = theme.ink;
      ctx.font = `700 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXT CUT', cx, cy);
      ctx.restore();

      // Diagonal leading edge stroke
      const edgeX = pad + offset;
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.min(pad + rw, edgeX), pad);
      ctx.lineTo(Math.max(pad, edgeX - rh * 0.55), pad + rh);
      ctx.stroke();
      break;
    }

    case 'T02': {
      // 遮罩缩放穿梭 (Portal Mask Zoom)
      const p = easeInOutCubic(phaseProgress(t, 0.1, 0.72));
      const mw = (36 + p * 168) * scale;
      const mh = (22 + p * 92) * scale;

      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 95 * scale, cy - 52 * scale, 190 * scale, 104 * scale);

      ctx.save();
      drawRoundedRect(ctx, cx - mw / 2, cy - mh / 2, mw, mh, 12 * (1 - p * 0.8));
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.clip();

      // Inner target scaling subtly
      ctx.fillStyle = theme.primary;
      ctx.beginPath();
      ctx.arc(cx, cy, (8 + p * 18) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'T03': {
      // 分屏推入 (Split Screen Slide)
      const slide = easeOutExpo(phaseProgress(t, 0.1, 0.55)) * (1 - phaseProgress(t, 0.8, 0.96));
      const halfW = 86 * scale;
      const boxH = 88 * scale;
      const gapOffset = (1 - slide) * 58 * scale;

      // Left half sliding from left
      ctx.fillStyle = theme.surface;
      ctx.fillRect(cx - halfW - 3 * scale - gapOffset, cy - boxH / 2, halfW, boxH);
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - halfW - 3 * scale - gapOffset, cy - boxH / 2, halfW, boxH);

      // Right half sliding from right
      ctx.fillStyle = theme.surface;
      ctx.fillRect(cx + 3 * scale + gapOffset, cy - boxH / 2, halfW, boxH);
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx + 3 * scale + gapOffset, cy - boxH / 2, halfW, boxH);

      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${Math.round(11 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('01', cx - halfW / 2 - 3 * scale - gapOffset, cy);
      ctx.fillText('02', cx + halfW / 2 + 3 * scale + gapOffset, cy);
      break;
    }

    case 'U01': {
      // 悬浮微抬 (Hover Micro-Lift)
      const hover = Math.sin(phaseProgress(t, 0.15, 0.78) * Math.PI);
      const lift = hover * 12 * scale;
      const cardW = 136 * scale;
      const cardH = 66 * scale;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      drawRoundedRect(
        ctx,
        cx - cardW / 2 + lift * 0.35,
        cy - cardH / 2 + 8 * scale + lift * 0.4,
        cardW,
        cardH,
        8 * scale
      );
      ctx.fill();

      // Lifted UI card
      ctx.fillStyle = theme.surface;
      drawRoundedRect(ctx, cx - cardW / 2, cy - cardH / 2 - lift, cardW, cardH, 8 * scale);
      ctx.fill();
      ctx.strokeStyle = hover > 0.35 ? theme.primary : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = hover > 0.35 ? 2 : 1;
      ctx.stroke();

      // Inner wireframe text bars
      ctx.fillStyle = theme.ink;
      ctx.fillRect(cx - cardW / 2 + 14 * scale, cy - cardH / 2 - lift + 18 * scale, 54 * scale, 6 * scale);
      ctx.fillStyle = theme.muted;
      ctx.fillRect(cx - cardW / 2 + 14 * scale, cy - cardH / 2 - lift + 34 * scale, 96 * scale, 4 * scale);

      // Cursor pointer
      const curX = cx + 28 * scale - hover * 10 * scale;
      const curY = cy + 16 * scale - lift * 0.6;
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX + 12 * scale, curY + 7 * scale);
      ctx.lineTo(curX + 5 * scale, curY + 9 * scale);
      ctx.lineTo(curX + 2 * scale, curY + 15 * scale);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'U02': {
      // 弹窗展开 (Modal Spring Expand)
      const pIn = phaseProgress(t, 0.1, 0.48);
      const pOut = phaseProgress(t, 0.78, 0.95);
      const s = pIn > 0 ? Math.max(0, easeOutBack(pIn)) * (1 - pOut) : 0;

      // Dimmed backdrop wireframe
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeRect(24, 20, w - 48, h - 40);

      // Modal box
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.35 + 0.65 * s, 0.35 + 0.65 * s);
      ctx.globalAlpha = clamp01(s * 1.4);

      const mw = 148 * scale;
      const mh = 80 * scale;
      ctx.fillStyle = theme.surface;
      drawRoundedRect(ctx, -mw / 2, -mh / 2, mw, mh, 10 * scale);
      ctx.fill();
      ctx.strokeStyle = theme.secondary;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Header bar + button wireframe
      ctx.fillStyle = theme.ink;
      ctx.fillRect(-mw / 2 + 14 * scale, -mh / 2 + 16 * scale, 64 * scale, 6 * scale);
      ctx.fillStyle = theme.muted;
      ctx.fillRect(-mw / 2 + 14 * scale, -mh / 2 + 32 * scale, 112 * scale, 4 * scale);
      ctx.fillStyle = theme.primary;
      drawRoundedRect(ctx, mw / 2 - 48 * scale, mh / 2 - 24 * scale, 34 * scale, 12 * scale, 3 * scale);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'U03': {
      // 列表级联 (List Cascade Entrance)
      const rows = 4;
      const rowW = 166 * scale;
      const rowH = 17 * scale;
      const gap = 7 * scale;
      const totalH = rows * rowH + (rows - 1) * gap;
      const startY = cy - totalH / 2;
      const fadeOut = 1 - phaseProgress(t, 0.82, 0.96);

      for (let i = 0; i < rows; i++) {
        const p = easeOutExpo(phaseProgress(t, 0.06 + i * 0.08, 0.36 + i * 0.08));
        const xOff = (1 - p) * 28 * scale;
        const y = startY + i * (rowH + gap);

        ctx.save();
        ctx.globalAlpha = p * fadeOut;
        ctx.fillStyle = theme.surface;
        drawRoundedRect(ctx, cx - rowW / 2 + xOff, y, rowW, rowH, 4 * scale);
        ctx.fill();
        ctx.strokeStyle = i === 0 ? theme.primary : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Bullet square + text bar
        ctx.fillStyle = i === 0 ? theme.primary : theme.secondary;
        ctx.fillRect(cx - rowW / 2 + xOff + 8 * scale, y + 5 * scale, 7 * scale, 7 * scale);
        ctx.fillStyle = theme.ink;
        ctx.fillRect(
          cx - rowW / 2 + xOff + 22 * scale,
          y + 6.5 * scale,
          (95 - i * 12) * scale,
          4 * scale
        );
        ctx.restore();
      }
      break;
    }

    default: {
      // Generic smooth wireframe reveal fallback
      const p = easeOutExpo(phaseProgress(t, 0.08, 0.55)) * (1 - phaseProgress(t, 0.82, 0.96));
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 72 * scale * p, cy - 26 * scale, 144 * scale * p, 52 * scale);
      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${Math.round(13 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customLabel || renderKey, cx, cy);
      break;
    }
  }

  ctx.restore();
  drawMaterialOverlay(ctx, w, h, theme);
}
