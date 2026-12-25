export type ProfileCardFormat = 'landscape' | 'story';
export type ProfileCardTheme = 'midnight' | 'zine' | 'mint';

export interface ProfileCardData {
  name: string;
  fieldOfStudy: string;
  level: string;
  streakCount: number;
  totalXp: number;
  masteredCount: number;
  quizAccuracy: number;
  stamps: string[];
  zinesCollected: number;
  trackTitle?: string;
  trackCompleted?: number;
  trackTotal?: number;
}

export interface LearnerRank {
  title: string;
  emoji: string;
  tone: string;
  nextRankTitle: string | null;
  minXp: number;
  nextXp: number;
}

/**
 * Computes a playful Arcade Rank plus XP progress toward the next rank tier.
 */
export function computeLearnerRank(totalXp: number, masteredCount: number): LearnerRank {
  if (totalXp >= 800 || masteredCount >= 8) {
    return {
      title: 'Arcade Grandmaster',
      emoji: '👑',
      tone: '#FFE866',
      nextRankTitle: null,
      minXp: 800,
      nextXp: 800,
    };
  }
  if (totalXp >= 400 || masteredCount >= 4) {
    return {
      title: 'Zine Legend',
      emoji: '⚡',
      tone: '#A7F3D0',
      nextRankTitle: 'Arcade Grandmaster',
      minXp: 400,
      nextXp: 800,
    };
  }
  if (totalXp >= 150 || masteredCount >= 2) {
    return {
      title: 'Concept Crafter',
      emoji: '🛠️',
      tone: '#DDD6FE',
      nextRankTitle: 'Zine Legend',
      minXp: 150,
      nextXp: 400,
    };
  }
  if (totalXp >= 40 || masteredCount >= 1) {
    return {
      title: 'Arcade Challenger',
      emoji: '🕹️',
      tone: '#FFE1D9',
      nextRankTitle: 'Concept Crafter',
      minXp: 40,
      nextXp: 150,
    };
  }
  return {
    title: 'Spark Seeker',
    emoji: '✨',
    tone: '#FFE866',
    nextRankTitle: 'Arcade Challenger',
    minXp: 0,
    nextXp: 40,
  };
}

interface ThemePalette {
  bg: string;
  dotColor: string;
  cardBg: string;
  cardBorder: string;
  shadowColor: string;
  ink: string;
  muted: string;
  hairline: string;
  accentPrimary: string;
  accentSecondary: string;
  pillBg: string;
  pillInk: string;
  barTrack: string;
  barFill: string;
  sealColors: Array<{ fill: string; ring: string; ink: string }>;
}

const THEMES: Record<ProfileCardTheme, ThemePalette> = {
  midnight: {
    bg: '#101014',
    dotColor: 'rgba(255, 232, 102, 0.14)',
    cardBg: '#191920',
    cardBorder: '#FFE866',
    shadowColor: '#FF6B4A',
    ink: '#FFFFFF',
    muted: '#A1A1AA',
    hairline: 'rgba(255,255,255,0.14)',
    accentPrimary: '#FFE866',
    accentSecondary: '#FF6B4A',
    pillBg: '#272730',
    pillInk: '#FFE866',
    barTrack: '#2A2A35',
    barFill: '#A7F3D0',
    sealColors: [
      { fill: '#A7F3D0', ring: '#065F46', ink: '#065F46' },
      { fill: '#FFE866', ring: '#78350F', ink: '#78350F' },
      { fill: '#DDD6FE', ring: '#5B21B6', ink: '#5B21B6' },
      { fill: '#FFE1D9', ring: '#9A3412', ink: '#9A3412' },
    ],
  },
  zine: {
    bg: '#FFFDF5',
    dotColor: 'rgba(17, 17, 17, 0.1)',
    cardBg: '#FFFFFF',
    cardBorder: '#111111',
    shadowColor: '#111111',
    ink: '#111111',
    muted: '#555555',
    hairline: 'rgba(17,17,17,0.14)',
    accentPrimary: '#FFE866',
    accentSecondary: '#FF6B4A',
    pillBg: '#FFFDF5',
    pillInk: '#111111',
    barTrack: '#F3EFE0',
    barFill: '#FF6B4A',
    sealColors: [
      { fill: '#A7F3D0', ring: '#065F46', ink: '#065F46' },
      { fill: '#FFE866', ring: '#78350F', ink: '#78350F' },
      { fill: '#DDD6FE', ring: '#5B21B6', ink: '#5B21B6' },
      { fill: '#FFE1D9', ring: '#9A3412', ink: '#9A3412' },
    ],
  },
  mint: {
    bg: '#A7F3D0',
    dotColor: 'rgba(17, 17, 17, 0.11)',
    cardBg: '#FFFDF5',
    cardBorder: '#111111',
    shadowColor: '#111111',
    ink: '#111111',
    muted: '#3F4A46',
    hairline: 'rgba(17,17,17,0.14)',
    accentPrimary: '#FFE866',
    accentSecondary: '#FF6B4A',
    pillBg: '#FFFFFF',
    pillInk: '#111111',
    barTrack: '#D1FAE5',
    barFill: '#111111',
    sealColors: [
      { fill: '#FFE866', ring: '#78350F', ink: '#78350F' },
      { fill: '#DDD6FE', ring: '#5B21B6', ink: '#5B21B6' },
      { fill: '#FFE1D9', ring: '#9A3412', ink: '#9A3412' },
      { fill: '#A7F3D0', ring: '#065F46', ink: '#065F46' },
    ],
  },
};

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

function drawPosterFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  border: string,
  shadowColor: string,
  shadow = 10,
  borderWidth = 4
) {
  if (shadow > 0) {
    ctx.fillStyle = shadowColor;
    drawRoundedRect(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.strokeStyle = border;
  ctx.lineWidth = borderWidth;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapTwoLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let curr = '';
  for (const word of words) {
    const test = curr ? `${curr} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      curr = test;
    } else {
      if (curr) lines.push(curr);
      curr = word;
      if (lines.length === 1) break;
    }
  }
  if (curr && lines.length < 2) lines.push(curr);
  return lines.map((l) => truncateText(ctx, l, maxWidth));
}

function drawDotGridBackground(ctx: CanvasRenderingContext2D, W: number, H: number, p: ThemePalette) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = p.dotColor;
  const step = 26;
  for (let x = 14; x < W; x += step) {
    for (let y = 14; y < H; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draws an authentic circular double-ring rubber Mastery Seal onto the canvas. */
function drawCircularSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  title: string,
  palette: { fill: string; ring: string; ink: string },
  angleRad: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  // Offset ink drop shadow
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(4, 4, radius, 0, Math.PI * 2);
  ctx.fill();

  // Outer filled circle
  ctx.fillStyle = palette.fill;
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner dashed seal ring
  ctx.strokeStyle = palette.ring;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, radius - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Top micro-header
  ctx.fillStyle = palette.ink;
  ctx.font = `800 ${Math.max(9, Math.round(radius * 0.14))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('★ MASTERED ★', 0, -radius * 0.44);

  // Centered wrapped topic title
  ctx.fillStyle = '#111111';
  const titleFontSize = Math.max(12, Math.round(radius * 0.21));
  ctx.font = `800 ${titleFontSize}px "Space Grotesk", system-ui, sans-serif`;
  const lines = wrapTwoLines(ctx, title, radius * 1.45);
  if (lines.length === 1) {
    ctx.fillText(lines[0], 0, 5);
  } else {
    ctx.fillText(lines[0], 0, -titleFontSize * 0.35);
    ctx.fillText(lines[1], 0, titleFontSize * 0.85);
  }

  // Bottom star badge
  ctx.fillStyle = palette.ink;
  ctx.font = `800 ${Math.max(9, Math.round(radius * 0.14))}px "JetBrains Mono", monospace`;
  ctx.fillText('SEALED', 0, radius * 0.62);

  ctx.textAlign = 'left';
  ctx.restore();
}

function buildProfileCardCanvas(
  data: ProfileCardData,
  format: ProfileCardFormat,
  theme: ProfileCardTheme = 'midnight'
): HTMLCanvasElement {
  const isStory = format === 'story';
  const W = isStory ? 1080 : 1200;
  const H = isStory ? 1350 : 675;
  const p = THEMES[theme];

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rank = computeLearnerRank(data.totalXp, data.masteredCount);
  const initials =
    data.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'B';

  // 1. Background with dot texture
  drawDotGridBackground(ctx, W, H, p);

  // 2. Main Collectible Poster Frame
  const pad = isStory ? 48 : 34;
  drawPosterFrame(ctx, pad, pad, W - pad * 2, H - pad * 2, 28, p.cardBg, p.cardBorder, p.shadowColor, 10, 4);

  const innerX = pad + 40;
  const innerW = W - (pad + 40) * 2;
  const topY = pad + 32;

  // 3. Top Editorial Pass Header (with custom Brain+Spark emblem)
  drawPosterFrame(ctx, innerX, topY, 44, 44, 11, '#FFE866', '#111111', '#111111', 3, 2.5);
  // Twin coral & mint lobes + center bolt
  ctx.save();
  ctx.fillStyle = '#FF6B4A';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(innerX + 16, topY + 22, 8.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#A7F3D0';
  ctx.beginPath();
  ctx.arc(innerX + 28, topY + 22, 8.5, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(innerX + 24, topY + 9);
  ctx.lineTo(innerX + 16, topY + 23);
  ctx.lineTo(innerX + 22, topY + 23);
  ctx.lineTo(innerX + 20, topY + 36);
  ctx.lineTo(innerX + 29, topY + 21);
  ctx.lineTo(innerX + 23, topY + 21);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.ink;
  ctx.font = '800 24px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('Brain', innerX + 58, topY + 25);
  const bw = ctx.measureText('Brain').width;
  ctx.fillStyle = p.accentSecondary;
  ctx.fillText('Arcade', innerX + 58 + bw, topY + 25);

  ctx.fillStyle = p.muted;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('PLAYER PASS // 2025', innerX + 58, topY + 42);

  // Rank Badge top-right
  const rankLabel = `${rank.emoji} ${rank.title.toUpperCase()}`;
  ctx.font = '800 13px "JetBrains Mono", monospace';
  const rankW = Math.min(340, ctx.measureText(rankLabel).width + 36);
  drawPosterFrame(ctx, innerX + innerW - rankW, topY + 4, rankW, 38, 19, rank.tone, '#111111', '#111111', 3, 2.5);
  ctx.fillStyle = '#111111';
  ctx.fillText(rankLabel, innerX + innerW - rankW + 18, topY + 28);

  // Divider line
  ctx.strokeStyle = p.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, topY + 62);
  ctx.lineTo(innerX + innerW, topY + 62);
  ctx.stroke();

  // 4. Hero Identity + XP Rank Bar
  const heroY = topY + (isStory ? 90 : 82);
  const avatarSize = isStory ? 116 : 92;
  drawPosterFrame(ctx, innerX, heroY, avatarSize, avatarSize, 24, p.accentSecondary, '#111111', '#111111', 5, 3);
  ctx.fillStyle = '#111111';
  ctx.font = `800 ${isStory ? 46 : 38}px "Space Grotesk", system-ui, sans-serif`;
  const initW = ctx.measureText(initials).width;
  ctx.fillText(initials, innerX + (avatarSize - initW) / 2, heroY + avatarSize / 2 + (isStory ? 16 : 13));

  const idX = innerX + avatarSize + 26;
  const idMaxW = innerW - avatarSize - 26;

  ctx.fillStyle = p.ink;
  ctx.font = `800 ${isStory ? 50 : 44}px "Space Grotesk", system-ui, sans-serif`;
  ctx.fillText(truncateText(ctx, data.name, idMaxW), idX, heroY + (isStory ? 46 : 40));

  const subLine = data.trackTitle
    ? `${data.trackTitle} · ${data.level.toUpperCase()}`
    : `${data.fieldOfStudy} · ${data.level.toUpperCase()}`;
  ctx.fillStyle = p.muted;
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, subLine, idMaxW), idX, heroY + (isStory ? 74 : 66));

  // XP Progress Bar
  const barY = heroY + (isStory ? 92 : 80);
  const barW = Math.min(idMaxW, isStory ? idMaxW : 460);
  const xpPct =
    rank.nextRankTitle === null
      ? 1
      : Math.max(0.08, Math.min(1, (data.totalXp - rank.minXp) / Math.max(1, rank.nextXp - rank.minXp)));

  ctx.fillStyle = p.barTrack;
  drawRoundedRect(ctx, idX, barY, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = p.barFill;
  drawRoundedRect(ctx, idX, barY, Math.round(barW * xpPct), 14, 7);
  ctx.fill();

  ctx.fillStyle = p.muted;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  const xpCaption = rank.nextRankTitle
    ? `${data.totalXp} / ${rank.nextXp} XP -> ${rank.nextRankTitle}`
    : `${data.totalXp} XP · MAX RANK UNLOCKED`;
  ctx.fillText(xpCaption, idX, barY + 30);

  // 5. High-Impact Editorial Stat Strip (clean hairlines, giant numbers!)
  const statsY = heroY + avatarSize + (isStory ? 56 : 36);
  const statsH = isStory ? 140 : 104;
  ctx.fillStyle = p.pillBg;
  ctx.strokeStyle = p.hairline;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, innerX, statsY, innerW, statsH, 18);
  ctx.fill();
  ctx.stroke();

  const stats = [
    { value: `${data.streakCount}d`, label: 'STREAK', color: '#FF6B4A' },
    { value: `${data.totalXp}`, label: 'TOTAL XP', color: '#A7F3D0' },
    { value: `${data.masteredCount}`, label: 'SEALS', color: '#FFE866' },
    { value: `${data.quizAccuracy}%`, label: 'ACCURACY', color: '#DDD6FE' },
  ];

  const colW = innerW / 4;
  stats.forEach((st, i) => {
    const cx = innerX + colW * i + colW / 2;
    if (i > 0) {
      ctx.strokeStyle = p.hairline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(innerX + colW * i, statsY + 20);
      ctx.lineTo(innerX + colW * i, statsY + statsH - 20);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = theme === 'midnight' ? st.color : p.ink;
    ctx.font = `800 ${isStory ? 44 : 38}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillText(st.value, cx, statsY + (isStory ? 74 : 56));

    ctx.fillStyle = p.muted;
    ctx.font = '800 12px "JetBrains Mono", monospace';
    ctx.fillText(st.label, cx, statsY + (isStory ? 108 : 84));
  });
  ctx.textAlign = 'left';

  // 6. Mastery Seal Passport Showcase (Authentic Circular Seals!)
  const sealHeaderY = statsY + statsH + (isStory ? 54 : 36);
  ctx.fillStyle = p.ink;
  ctx.font = '800 14px "JetBrains Mono", monospace';
  const trackSummary =
    data.trackTotal && data.trackTotal > 0
      ? ` · TRACK ${data.trackCompleted ?? 0}/${data.trackTotal}`
      : '';
  ctx.fillText(
    `★ MASTERY PASSPORT (${data.stamps.length} SEALS${trackSummary})`,
    innerX,
    sealHeaderY
  );

  if (data.stamps.length === 0) {
    ctx.fillStyle = p.muted;
    ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(
      'First circular ★ MASTERED ★ seal incoming — 60s at a time!',
      innerX,
      sealHeaderY + 64
    );
  } else if (isStory) {
    // 2 rows x 3 circular seals on Story poster
    const shown = data.stamps.slice(0, 6);
    const radius = 112;
    const cols = 3;
    const gapX = (innerW - cols * radius * 2) / (cols + 1);
    shown.forEach((title, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = innerX + gapX + radius + col * (radius * 2 + gapX);
      const cy = sealHeaderY + 145 + row * (radius * 2 + 44);
      const angle = idx % 2 === 0 ? -0.07 : 0.06;
      drawCircularSeal(ctx, cx, cy, radius, title, p.sealColors[idx % p.sealColors.length], angle);
    });
  } else {
    // 1 sleek horizontal showcase of up to 5 circular seals on Landscape poster
    const shown = data.stamps.slice(0, 5);
    const count = Math.max(shown.length, 1);
    const radius = shown.length >= 5 ? 78 : 84;
    const spacing = innerW / Math.max(count, 4);
    const startX = innerX + (innerW - spacing * (count - 1)) / 2;
    const cy = sealHeaderY + 104;
    shown.forEach((title, idx) => {
      const cx = count === 1 ? innerX + radius + 12 : startX + idx * spacing;
      const angle = idx % 2 === 0 ? -0.06 : 0.05;
      drawCircularSeal(ctx, cx, cy, radius, title, p.sealColors[idx % p.sealColors.length], angle);
    });
  }

  // 7. Clean Editorial Footer
  const footerY = H - pad - 24;
  ctx.fillStyle = p.muted;
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('MASTER A NEW SKILL STEP BY STEP · POWERED BY SARVAM AI', innerX, footerY);

  const handle = 'BRAINARCADE.AI';
  const hw = ctx.measureText(handle).width;
  ctx.fillStyle = theme === 'midnight' ? p.accentPrimary : p.ink;
  ctx.fillText(handle, innerX + innerW - hw, footerY);

  return canvas;
}

/** Returns a PNG data URL for live preview inside `ProfileModal`. */
export function renderProfileCardDataUrl(
  data: ProfileCardData,
  format: ProfileCardFormat,
  theme: ProfileCardTheme = 'midnight'
): string {
  return buildProfileCardCanvas(data, format, theme).toDataURL('image/png');
}

/** Triggers a clean PNG download of the BrainArcade Learner Card. */
export function downloadProfileCardPng(
  data: ProfileCardData,
  format: ProfileCardFormat,
  theme: ProfileCardTheme = 'midnight'
): void {
  const canvas = buildProfileCardCanvas(data, format, theme);
  const slug = data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const link = document.createElement('a');
  link.download = `brainarcade-pass-${slug || 'learner'}-${theme}-${format}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Shares the PNG card via Web Share API when supported, or copies a crisp summary.
 */
export async function shareProfileCard(
  data: ProfileCardData,
  format: ProfileCardFormat,
  theme: ProfileCardTheme = 'midnight'
): Promise<'shared' | 'copied'> {
  const rank = computeLearnerRank(data.totalXp, data.masteredCount);
  const shareText = `🕹️ My BrainArcade Player Pass (${rank.emoji} ${rank.title})\n🔥 ${data.streakCount}-day streak · ⚡ ${data.totalXp} XP · ★ ${data.masteredCount} Mastery Seals · 🎯 ${data.quizAccuracy}% Accuracy\nPowered by Sarvam AI`;

  const canvas = buildProfileCardCanvas(data, format, theme);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

  if (blob && typeof navigator !== 'undefined' && 'share' in navigator) {
    const file = new File([blob], `brainarcade-pass-${theme}-${format}.png`, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (d: ShareData) => boolean;
    };
    try {
      if (!nav.canShare || nav.canShare({ files: [file] })) {
        await navigator.share({
          title: `${data.name}'s BrainArcade Player Pass`,
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fall back to clipboard copy
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareText);
  }
  return 'copied';
}
