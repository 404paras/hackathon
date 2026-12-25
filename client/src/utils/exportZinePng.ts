import type { ZinePage } from '../types';

const PANEL_COLORS = ['#FFE866', '#A7F3D0', '#DDD6FE', '#FFE1D9'];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : last;
  }
  return lines;
}

/**
 * Renders a crisp Neo-Brutalist 4-panel BrainArcade Study Zine PNG using HTML5 Canvas
 * and triggers a clean browser file download.
 */
export function exportZinePng(topicTitle: string, zine: ZinePage): void {
  const W = 1200;
  const H = 1360;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Graph-grid cream canvas
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // 2. Outer Zine Card Frame
  const pad = 42;
  ctx.fillStyle = '#111111';
  drawRoundedRect(ctx, pad + 8, pad + 8, W - pad * 2, H - pad * 2, 24);
  ctx.fill();

  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 24);
  ctx.fill();
  ctx.stroke();

  // 3. Masthead Banner
  const mX = pad + 28;
  const mY = pad + 28;
  const mW = W - (pad + 28) * 2;
  const mH = 185;

  ctx.fillStyle = '#FFE866';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, mX, mY, mW, mH, 16);
  ctx.fill();
  ctx.stroke();

  // Masthead pill
  ctx.fillStyle = '#111111';
  drawRoundedRect(ctx, mX + 22, mY + 20, 275, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFE866';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText('★ BRAINARCADE STUDY ZINE', mX + 38, mY + 42);

  // Issue tag
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  const issueLabel = `ISSUE · ${topicTitle.toUpperCase().slice(0, 32)}`;
  const issueW = ctx.measureText(issueLabel).width;
  ctx.fillText(issueLabel, mX + mW - issueW - 22, mY + 42);

  // Zine Title
  ctx.fillStyle = '#111111';
  ctx.font = '800 34px "Space Grotesk", system-ui, sans-serif';
  const titleLines = wrapText(ctx, zine.zineTitle, mW - 44, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, mX + 22, mY + 95 + i * 38);
  });

  // Strip Summary
  ctx.fillStyle = '#222222';
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  const sumLines = wrapText(ctx, zine.stripSummary, mW - 44, 2);
  sumLines.forEach((line, i) => {
    ctx.fillText(line, mX + 22, mY + 150 + i * 22);
  });

  // 4. 2x2 Comic Panels
  const gridY = mY + mH + 26;
  const gap = 24;
  const pW = (mW - gap) / 2;
  const pH = 465;

  zine.panels.slice(0, 4).forEach((panel, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const px = mX + col * (pW + gap);
    const py = gridY + row * (pH + gap);

    // Offset shadow
    ctx.fillStyle = '#111111';
    drawRoundedRect(ctx, px + 6, py + 6, pW, pH, 16);
    ctx.fill();

    // Panel Card
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, px, py, pW, pH, 16);
    ctx.fill();
    ctx.stroke();

    // Header Bar
    ctx.save();
    drawRoundedRect(ctx, px, py, pW, pH, 16);
    ctx.clip();
    ctx.fillStyle = PANEL_COLORS[idx % PANEL_COLORS.length];
    ctx.fillRect(px, py, pW, 56);
    ctx.beginPath();
    ctx.moveTo(px, py + 56);
    ctx.lineTo(px + pW, py + 56);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#111111';
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#111111';
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.fillText(`PANEL 0${panel.panelNumber ?? idx + 1}`, px + 18, py + 34);

    ctx.font = '800 18px "Space Grotesk", system-ui, sans-serif';
    const pTitle = wrapText(ctx, panel.panelTitle, pW - 140, 1)[0] ?? '';
    const pTitleW = ctx.measureText(pTitle).width;
    ctx.fillText(pTitle, px + pW - pTitleW - 18, py + 35);

    // Visual Direction Box
    const vY = py + 74;
    const vH = 98;
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, px + 18, vY, pW - 36, vH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#444444';
    ctx.font = 'italic 15px "DM Sans", system-ui, sans-serif';
    const vLines = wrapText(ctx, `Scene: ${panel.visualDirection}`, pW - 60, 4);
    vLines.forEach((l, li) => ctx.fillText(l, px + 30, vY + 26 + li * 20));

    // Speech Bubble
    const bY = vY + vH + 18;
    const bH = 162;
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, px + 18, bY, pW - 36, bH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#111111';
    ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
    const bLines = wrapText(ctx, `“${panel.speechBubble}”`, pW - 64, 5);
    bLines.forEach((l, li) => ctx.fillText(l, px + 32, bY + 34 + li * 26));

    // Bottom Takeaway Strip
    const tY = py + pH - 76;
    ctx.fillStyle = '#111111';
    drawRoundedRect(ctx, px + 18, tY, pW - 36, 56, 12);
    ctx.fill();

    ctx.fillStyle = '#FFE866';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    const tLines = wrapText(ctx, `★ ${panel.takeawayLine}`, pW - 64, 2);
    tLines.forEach((l, li) => ctx.fillText(l, px + 32, tY + 24 + li * 20));
  });

  // 5. Footer Watermark
  ctx.fillStyle = '#555555';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(
    'BrainArcade · Powered by Sarvam AI · Mastered & Collected',
    mX,
    H - pad - 20
  );

  // Trigger download
  const slug = topicTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const link = document.createElement('a');
  link.download = `brainarcade-zine-${slug || 'issue'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
