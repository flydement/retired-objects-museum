/**
 * 年度退役回顾纪念卡（1200×1500 竖版海报画布）。
 */
const Catalog = window.MuseumCatalog;

const PALETTES = {
  day: {
    bgTop: '#F7F9FA',
    bgMid: '#EFF3F5',
    bgBot: '#E4EAEF',
    frameOuter: 'rgba(28, 36, 40, 0.2)',
    frameInner: 'rgba(93, 115, 128, 0.35)',
    ink: '#1C2428',
    inkSoft: '#3C474D',
    muted: '#667178',
    accent: '#5D7380',
    cinnabar: '#C44536',
    cinnabarWash: 'rgba(196, 69, 54, 0.08)',
    cardBg: 'rgba(255, 255, 255, 0.72)',
    cardBorder: 'rgba(28, 36, 40, 0.12)',
    line: 'rgba(28, 36, 40, 0.12)',
    speckle: '28,36,40',
    sealFleck: '#EFF3F5'
  },
  night: {
    bgTop: '#171F2A',
    bgMid: '#121822',
    bgBot: '#0D121A',
    frameOuter: 'rgba(237, 242, 244, 0.2)',
    frameInner: 'rgba(169, 193, 205, 0.32)',
    ink: '#EDF2F4',
    inkSoft: '#D5DFE4',
    muted: '#9EB0BA',
    accent: '#A9C1CD',
    cinnabar: '#E86250',
    cinnabarWash: 'rgba(232, 98, 80, 0.14)',
    cardBg: 'rgba(26, 35, 47, 0.84)',
    cardBorder: 'rgba(237, 242, 244, 0.14)',
    line: 'rgba(237, 242, 244, 0.12)',
    speckle: '237,242,244',
    sealFleck: '#121822'
  }
};

const CAT_COLORS = {
  器物: '#8AA0AE',
  数码: '#6D9080',
  衣物: '#D08978',
  纸墨: '#7D93A3',
  纪念: '#7F8F78',
  厨具: '#6F8F98',
  玩具: '#C48B9A',
  出行: '#7F93A8',
  运动: '#8AA86A'
};

function createSeededRandom(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function next() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
  const lines = [];
  let current = '';
  for (let i = 0; i < chars.length; i += 1) {
    const test = current + chars[i];
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = chars[i];
      if (lines.length === maxLines) {
        let last = lines[maxLines - 1];
        while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
          last = last.slice(0, -1);
        }
        lines[maxLines - 1] = last + '…';
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function drawArchiveSeal(ctx, cx, cy, rand, palette) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.11);
  const size = 108;
  const half = size / 2;
  ctx.fillStyle = palette.cinnabarWash;
  ctx.fillRect(-half, -half, size, size);
  ctx.strokeStyle = palette.cinnabar;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(-half, -half, size, size);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);
  ctx.fillStyle = palette.cinnabar;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('馆 藏', 0, -16);
  ctx.fillText('年 鉴', 0, 14);
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillText('ANNUAL', 0, 38);
  ctx.fillStyle = palette.sealFleck;
  for (let i = 0; i < 34; i += 1) {
    const fx = (rand() - 0.5) * size;
    const fy = (rand() - 0.5) * size;
    ctx.beginPath();
    ctx.arc(fx, fy, 0.7 + rand() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export async function drawAnnualReport(canvas, exhibits, options = {}) {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (_) {
      /* fallback fonts */
    }
  }

  const palette = options.theme === 'night' ? PALETTES.night : PALETTES.day;
  const yearLabel = options.year && options.year !== 'all' ? `${options.year} 年度退役回顾` : '全部馆藏年鉴';
  const subCode = options.year && options.year !== 'all' ? `ANNUAL ARCHIVE · ${options.year}` : 'COMPLETE COLLECTION CHRONICLE';
  const ctx = canvas.getContext('2d');
  const W = 1200;
  const H = 1500;
  const rand = createSeededRandom(`${yearLabel}-${exhibits.length}`);

  ctx.clearRect(0, 0, W, H);

  // Background paper
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(0.5, palette.bgMid);
  grad.addColorStop(1, palette.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Paper grain
  for (let i = 0; i < 550; i += 1) {
    const alpha = 0.02 + rand() * 0.035;
    ctx.fillStyle = `rgba(${palette.speckle}, ${alpha})`;
    ctx.fillRect(rand() * W, rand() * H, 1.4, 1.4);
  }

  // Outer & inner museum border
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  const left = 96;
  const right = W - 96;
  const contentW = right - left;

  // Header
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.accent;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(subCode, left, 126);

  ctx.fillStyle = palette.ink;
  ctx.font = '600 50px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(yearLabel, left, 192);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('旧物退役博物馆 · 温柔告别馆', left, 232);

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(left, 260);
  ctx.lineTo(right, 260);
  ctx.stroke();

  // Compute aggregates
  const totalCount = exhibits.length;
  const totalYears = exhibits.reduce((sum, item) => sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years, 0);
  const totalTributes = exhibits.reduce((sum, item) => sum + (item.tributes || 0), 0);
  const destMap = new Map();
  exhibits.forEach((item) => {
    destMap.set(item.destination, (destMap.get(item.destination) || 0) + 1);
  });
  let topDest = '—';
  let topDestCount = 0;
  destMap.forEach((count, key) => {
    if (count > topDestCount) {
      topDestCount = count;
      topDest = key;
    }
  });

  // 4-column stat cards
  const stats = [
    { val: String(totalCount), label: '退役旧物（件）' },
    { val: String(totalYears), label: '累计服役（年）' },
    { val: String(totalTributes), label: '收到致敬（次）' },
    { val: topDest, label: '最常去向' }
  ];
  const cardGap = 18;
  const cardW = (contentW - cardGap * 3) / 4;
  const cardY = 294;
  const cardH = 128;

  stats.forEach((st, idx) => {
    const cx = left + idx * (cardW + cardGap);
    drawRoundedRect(ctx, cx, cardY, cardW, cardH, 16);
    ctx.fillStyle = palette.cardBg;
    ctx.fill();
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = idx === 0 ? palette.cinnabar : palette.ink;
    ctx.textAlign = 'left';
    ctx.font = idx === 3
      ? '600 30px "Noto Serif SC", "Songti SC", serif'
      : '500 42px "JetBrains Mono", monospace';
    ctx.fillText(st.val, cx + 22, cardY + 66);

    ctx.fillStyle = palette.muted;
    ctx.font = '400 16px "Noto Sans SC", sans-serif';
    ctx.fillText(st.label, cx + 22, cardY + 102);
  });

  // Category ribbon
  const catCounts = Catalog.CATEGORIES
    .filter((cat) => cat !== '全部')
    .map((cat) => ({ cat, count: exhibits.filter((item) => item.category === cat).length }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  const ribbonTop = 468;
  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('CATEGORY SPECTRUM · 馆藏气色', left, ribbonTop);

  const barY = ribbonTop + 20;
  const barH = 18;
  if (catCounts.length && totalCount > 0) {
    ctx.save();
    drawRoundedRect(ctx, left, barY, contentW, barH, 9);
    ctx.clip();
    let curX = left;
    catCounts.forEach((entry, idx) => {
      const segW = idx === catCounts.length - 1 ? right - curX : Math.round((entry.count / totalCount) * contentW);
      ctx.fillStyle = CAT_COLORS[entry.cat] || palette.accent;
      ctx.fillRect(curX, barY, Math.max(4, segW), barH);
      curX += segW;
    });
    ctx.restore();

    let legX = left;
    let legY = barY + 48;
    ctx.font = '400 16px "Noto Sans SC", sans-serif';
    catCounts.slice(0, 6).forEach((entry) => {
      const label = `${entry.cat} ${entry.count}`;
      const w = ctx.measureText(label).width + 34;
      if (legX + w > right) {
        legX = left;
        legY += 28;
      }
      ctx.fillStyle = CAT_COLORS[entry.cat] || palette.accent;
      ctx.beginPath();
      ctx.arc(legX + 6, legY - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.inkSoft;
      ctx.fillText(label, legX + 18, legY);
      legX += w;
    });
  }

  // Longest-serving highlight card
  let best = exhibits[0] || null;
  exhibits.forEach((item) => {
    if (!best) {
      best = item;
      return;
    }
    const y1 = item.endYear - item.startYear;
    const y2 = best.endYear - best.startYear;
    if (y1 > y2 || (y1 === y2 && item.tributes > best.tributes)) best = item;
  });

  const spotY = 588;
  const spotH = 236;
  drawRoundedRect(ctx, left, spotY, contentW, spotH, 18);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = palette.cinnabar;
  ctx.fillRect(left, spotY + 24, 5, spotH - 48);

  if (best) {
    const dur = Catalog.computeServiceDuration(best.startYear, best.endYear);
    ctx.fillStyle = palette.accent;
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(`LONGEST COMPANION · 服役最久  /  ${best.catalogNo}`, left + 30, spotY + 46);

    ctx.fillStyle = palette.ink;
    ctx.font = '600 32px "Noto Serif SC", "Songti SC", serif';
    const bestTitle = wrapLines(ctx, best.name, contentW - 60, 1)[0] || best.name;
    ctx.fillText(bestTitle, left + 30, spotY + 94);

    ctx.fillStyle = palette.muted;
    ctx.font = '400 17px "JetBrains Mono", "Noto Sans SC", monospace';
    ctx.fillText(`${best.startYear} — ${best.endYear} · 服役 ${dur.yearsLabel}（${dur.daysLabel}）· ${best.destination}`, left + 30, spotY + 130);

    ctx.fillStyle = palette.inkSoft;
    ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
    const quoteLines = wrapLines(ctx, `“${best.eulogy}”`, contentW - 60, 2);
    let qy = spotY + 174;
    quoteLines.forEach((line) => {
      ctx.fillText(line, left + 30, qy);
      qy += 32;
    });
  } else {
    ctx.fillStyle = palette.muted;
    ctx.font = '400 22px "Noto Serif SC", serif';
    ctx.fillText('这一年暂时还没有退役记录。', left + 32, spotY + 124);
  }

  // Curated object index (up to 5 items)
  const listTop = 876;
  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(`CURATED LEDGER · 收录清单（展示前 ${Math.min(5, totalCount)} / ${totalCount} 件）`, left, listTop);

  let rowY = listTop + 44;
  exhibits.slice(0, 5).forEach((item) => {
    const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.accent;
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText(item.catalogNo, left, rowY);

    ctx.fillStyle = palette.ink;
    ctx.font = '600 22px "Noto Serif SC", "Songti SC", serif';
    const shortName = wrapLines(ctx, item.name, contentW - 340, 1)[0] || item.name;
    ctx.fillText(shortName, left + 104, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.muted;
    ctx.font = '400 16px "JetBrains Mono", "Noto Sans SC", monospace';
    ctx.fillText(`${item.startYear}–${item.endYear} · ${dur.yearsLabel} · ${item.category}`, right, rowY);

    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, rowY + 20);
    ctx.lineTo(right, rowY + 20);
    ctx.stroke();
    rowY += 66;
  });

  // Footer & Vermilion Seal
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = '400 18px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('物尽其用，温柔道别 · 感谢每一件安静陪伴过我们的旧物', left, H - 122);

  const now = new Date();
  const stampDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText(`PRINTED ${stampDate} · MUSEUM OF RETIRED OBJECTS`, left, H - 90);

  drawArchiveSeal(ctx, right - 68, H - 142, rand, palette);
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('无法生成年度回顾图片。'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const binary = atob((dataUrl.split(',')[1]) || '');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

export async function saveAnnualPng(canvas, year) {
  const tag = year && year !== 'all' ? `${year}年度` : '全部馆藏';
  const filename = `旧物退役博物馆_${tag}回顾卡.png`;
  const blob = await canvasToBlob(canvas);
  const file = typeof File === 'function' ? new File([blob], filename, { type: 'image/png' }) : null;

  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `旧物退役博物馆 · ${tag}回顾`,
        text: `旧物退役博物馆 · ${tag}回顾卡`
      });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'aborted';
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
