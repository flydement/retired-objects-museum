/**
 * 纪念门票画布。从页面脚本里调用，不依赖整页状态。
 */
const Catalog = window.MuseumCatalog;

const PALETTES = {
  day: {
    bgStops: ['#F7F9FA', '#EEF2F4', '#E3E9EC'],
    speckleA: '28,27,24',
    speckleB: '158,123,59',
    fiber: 'rgba(158, 123, 59, 0.06)',
    frameOuter: 'rgba(28, 27, 24, 0.22)',
    frameInner: 'rgba(158, 123, 59, 0.46)',
    perf: 'rgba(28, 27, 24, 0.34)',
    ink: '#1C1B18',
    inkSoft: '#2F2D28',
    muted: '#6C6860',
    accent: '#5E7380',
    divider: 'rgba(28, 27, 24, 0.16)',
    dividerSoft: 'rgba(28, 27, 24, 0.14)',
    rowLine: 'rgba(28, 27, 24, 0.08)',
    artBg: '#F7F9F9',
    artBorder: 'rgba(28, 27, 24, 0.22)',
    matBg: '#F4F7F8',
    matBorder: 'rgba(28, 27, 24, 0.1)',
    stripBg: 'rgba(158, 123, 59, 0.1)',
    stripAccent: '#5E7380',
    sealRed: '#B83B28',
    sealWash: 'rgba(184, 59, 40, 0.045)',
    sealBorder: 'rgba(184, 59, 40, 0.88)',
    sealInner: 'rgba(184, 59, 40, 0.65)',
    sealSub: 'rgba(184, 59, 40, 0.82)',
    sealFleck: '#F4F7F8',
    barcode: '#1C1B18',
    serial: '#413F3A',
    outline: 'rgba(28, 27, 24, 0.28)'
  },
  night: {
    bgStops: ['#18202B', '#131A24', '#0E131B'],
    speckleA: '237,242,244',
    speckleB: '169,193,205',
    fiber: 'rgba(169, 193, 205, 0.08)',
    frameOuter: 'rgba(237, 242, 244, 0.22)',
    frameInner: 'rgba(169, 193, 205, 0.42)',
    perf: 'rgba(237, 242, 244, 0.3)',
    ink: '#EDF2F4',
    inkSoft: '#D5DFE4',
    muted: '#9EB0BA',
    accent: '#A9C1CD',
    divider: 'rgba(237, 242, 244, 0.16)',
    dividerSoft: 'rgba(237, 242, 244, 0.14)',
    rowLine: 'rgba(237, 242, 244, 0.1)',
    artBg: '#1D2633',
    artBorder: 'rgba(237, 242, 244, 0.2)',
    matBg: '#D7E0E5',
    matBorder: 'rgba(237, 242, 244, 0.18)',
    stripBg: 'rgba(169, 193, 205, 0.12)',
    stripAccent: '#E15A48',
    sealRed: '#E86250',
    sealWash: 'rgba(232, 98, 80, 0.1)',
    sealBorder: 'rgba(232, 98, 80, 0.92)',
    sealInner: 'rgba(232, 98, 80, 0.7)',
    sealSub: 'rgba(232, 98, 80, 0.86)',
    sealFleck: '#131A24',
    barcode: '#DCE5EA',
    serial: '#B9C8D0',
    outline: 'rgba(237, 242, 244, 0.24)'
  }
};

function createSeededRandom(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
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

function loadImageSafe(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
  const lines = [];
  let current = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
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
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Traces the die-cut physical museum ticket silhouette with rounded corners
 * and semicircular punch notches on left, right, and top/bottom of the tear-off line.
 */
function traceTicketPath(ctx, w, h, stubX, cornerR, notchR) {
  const midY = h / 2;
  ctx.beginPath();
  ctx.moveTo(cornerR, 0);
  ctx.lineTo(stubX - notchR, 0);
  ctx.arc(stubX, 0, notchR, Math.PI, 0, true);
  ctx.lineTo(w - cornerR, 0);
  ctx.quadraticCurveTo(w, 0, w, cornerR);
  ctx.lineTo(w, midY - notchR);
  ctx.arc(w, midY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(w, h - cornerR);
  ctx.quadraticCurveTo(w, h, w - cornerR, h);
  ctx.lineTo(stubX + notchR, h);
  ctx.arc(stubX, h, notchR, 0, Math.PI, true);
  ctx.lineTo(cornerR, h);
  ctx.quadraticCurveTo(0, h, 0, h - cornerR);
  ctx.lineTo(0, midY + notchR);
  ctx.arc(0, midY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(0, cornerR);
  ctx.quadraticCurveTo(0, 0, cornerR, 0);
  ctx.closePath();
}

function drawVermilionSeal(ctx, cx, cy, rand, palette) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);

  const size = 116;
  const half = size / 2;

  ctx.fillStyle = palette.sealWash;
  ctx.fillRect(-half, -half, size, size);

  ctx.strokeStyle = palette.sealBorder;
  ctx.lineWidth = 4;
  ctx.strokeRect(-half, -half, size, size);

  ctx.strokeStyle = palette.sealInner;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);

  ctx.fillStyle = palette.sealRed;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('已温柔', 0, -18);
  ctx.font = '700 26px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('退 役', 0, 14);

  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.sealSub;
  ctx.fillText('ARCHIVED', 0, 39);

  ctx.fillStyle = palette.sealFleck;
  for (let i = 0; i < 42; i++) {
    const fx = (rand() - 0.5) * size;
    const fy = (rand() - 0.5) * size;
    const r = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVintageBarcode(ctx, x, y, w, h, seedStr, color) {
  const rand = createSeededRandom(seedStr + '-barcode');
  ctx.save();
  ctx.fillStyle = color;
  let cursor = x;
  const endX = x + w;
  while (cursor < endX - 2) {
    const barW = rand() > 0.62 ? 4 : rand() > 0.3 ? 2.2 : 1.2;
    const gapW = rand() > 0.68 ? 4.2 : 2.1;
    if (cursor + barW <= endX) {
      const barH = h - (rand() > 0.85 ? 5 : 0);
      ctx.fillRect(cursor, y, barW, barH);
    }
    cursor += barW + gapW;
  }
  ctx.restore();
}

export async function drawTicket(canvas, exhibit, options = {}) {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (_) {
      // Proceed with available system fallback fonts
    }
  }

  const palette = options.theme === 'night' ? PALETTES.night : PALETTES.day;
  const ctx = canvas.getContext('2d');
  const W = 1600;
  const H = 680;
  const STUB_X = 1152;
  const CORNER_R = 14;
  const NOTCH_R = 26;

  const rand = createSeededRandom(`${exhibit.catalogNo}-${exhibit.name}`);
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);

  ctx.clearRect(0, 0, W, H);
  ctx.save();

  // 1. Clip to die-cut physical ticket silhouette
  traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
  ctx.clip();

  // 2. Archival cotton paper or moonlit ink paper gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, palette.bgStops[0]);
  bgGrad.addColorStop(0.55, palette.bgStops[1]);
  bgGrad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper speckles & fine fibers
  for (let i = 0; i < 650; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const alpha = 0.025 + rand() * 0.04;
    ctx.fillStyle = rand() > 0.45 ? `rgba(${palette.speckleA},${alpha})` : `rgba(${palette.speckleB},${alpha})`;
    ctx.fillRect(px, py, 1.3, 1.3);
  }
  ctx.strokeStyle = palette.fiber;
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 40; i++) {
    const fx = rand() * W;
    const fy = rand() * H;
    const len = 8 + rand() * 18;
    const ang = rand() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 3. Double architectural museum frames (Main body & Stub)
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 28, STUB_X - 64, H - 56);

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1;
  ctx.strokeRect(44, 36, STUB_X - 80, H - 72);

  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(STUB_X + 28, 28, W - STUB_X - 64, H - 56);

  // 4. Vertical tear-off perforation line
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = palette.perf;
  ctx.lineWidth = 1.6;
  ctx.moveTo(STUB_X, NOTCH_R + 6);
  ctx.lineTo(STUB_X, H - NOTCH_R - 6);
  ctx.stroke();
  ctx.restore();

  // 5. Main Ticket Header
  ctx.fillStyle = palette.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = '600 22px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('旧物退役博物馆  ·  温柔告别馆', 68, 82);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText('MUSEUM OF RETIRED OBJECTS  /  COMMEMORATIVE PASS', 68, 105);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accent;
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(exhibit.catalogNo, STUB_X - 58, 88);

  // Header divider hairline
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, 124);
  ctx.lineTo(STUB_X - 58, 124);
  ctx.stroke();

  // 6. Framed Specimen Artwork (Photo or Bespoke Still-Life SVG)
  const artX = 68;
  const artY = 152;
  const artW = 326;
  const artH = 344;

  ctx.fillStyle = palette.artBg;
  ctx.fillRect(artX, artY, artW, artH);
  ctx.strokeStyle = palette.artBorder;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(artX, artY, artW, artH);

  const innerPad = 16;
  const matX = artX + innerPad;
  const matY = artY + innerPad;
  const matW = artW - innerPad * 2;
  const matH = artH - 64;

  ctx.fillStyle = palette.matBg;
  ctx.fillRect(matX, matY, matW, matH);
  ctx.strokeStyle = palette.matBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(matX, matY, matW, matH);

  const imgSrc = exhibit.photoDataUrl
    ? exhibit.photoDataUrl
    : Catalog.svgToDataUrl(Catalog.getIllustrationById(exhibit.illustrationId).svg);
  const loadedImg = await loadImageSafe(imgSrc);

  if (loadedImg) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(matX + 1, matY + 1, matW - 2, matH - 2);
    ctx.clip();

    if (exhibit.photoDataUrl) {
      const scale = Math.max(matW / loadedImg.width, matH / loadedImg.height);
      const drawW = loadedImg.width * scale;
      const drawH = loadedImg.height * scale;
      const drawX = matX + (matW - drawW) / 2;
      const drawY = matY + (matH - drawH) / 2;
      ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
    } else {
      const pad = 16;
      const scale = Math.min((matW - pad * 2) / loadedImg.width, (matH - pad * 2) / loadedImg.height);
      const drawW = loadedImg.width * scale;
      const drawH = loadedImg.height * scale;
      const drawX = matX + (matW - drawW) / 2;
      const drawY = matY + (matH - drawH) / 2;
      ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
    }
    ctx.restore();
  }

  // Caption inside mat frame
  ctx.fillStyle = palette.muted;
  ctx.textAlign = 'center';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText(`SPECIMEN ${exhibit.catalogNo}  ·  ${exhibit.category}`, artX + artW / 2, artY + artH - 18);

  // 7. Right Editorial Text Column in Main Ticket
  const colX = 434;
  const colMaxW = STUB_X - colX - 66;

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.accent;
  ctx.font = '500 15px "Noto Sans SC", sans-serif';
  ctx.fillText(`馆藏分类：${exhibit.category}   ·   告别去向：${exhibit.destination}`, colX, 178);

  ctx.fillStyle = palette.ink;
  ctx.font = '600 36px "Noto Serif SC", "Songti SC", serif';
  const titleLines = wrapTextLines(ctx, exhibit.name, colMaxW, 2);
  let cursorY = 230;
  titleLines.forEach((line) => {
    ctx.fillText(line, colX, cursorY);
    cursorY += 48;
  });

  // Service Timeline Strip
  const barY = cursorY + 4;
  ctx.fillStyle = palette.stripBg;
  ctx.fillRect(colX, barY, colMaxW, 44);
  ctx.fillStyle = palette.stripAccent;
  ctx.fillRect(colX, barY, 4, 44);

  ctx.fillStyle = palette.ink;
  ctx.font = '500 17px "JetBrains Mono", "Noto Sans SC", monospace';
  ctx.fillText(
    `${exhibit.startYear} — ${exhibit.endYear}   |   服役 ${dur.yearsLabel}（${dur.daysLabel}）`,
    colX + 18,
    barY + 28
  );

  // Poignant Farewell Eulogy Quote
  const quoteTop = barY + 80;
  ctx.fillStyle = palette.muted;
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText('FAREWELL NOTE · 退役感言', colX, quoteTop);

  ctx.fillStyle = palette.inkSoft;
  ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
  const eulogyLines = wrapTextLines(ctx, `“${exhibit.eulogy}”`, colMaxW - 24, 4);
  let qY = quoteTop + 36;
  eulogyLines.forEach((line) => {
    ctx.fillText(line, colX, qY);
    qY += 34;
  });

  // 8. Main Ticket Footer Strip
  ctx.strokeStyle = palette.dividerSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, H - 96);
  ctx.lineTo(STUB_X - 58, H - 96);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '400 14px "Noto Serif SC", serif';
  ctx.fillText('物尽其用，温柔道别 · 凭此券留念一段安静陪伴的岁月', 68, H - 62);

  ctx.textAlign = 'right';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText(`ARCHIVED ${exhibit.retiredAt}`, STUB_X - 58, H - 62);

  // 9. Vermilion Seal Stamp overlapping lower right of main ticket
  drawVermilionSeal(ctx, STUB_X - 134, H - 186, rand, palette);

  // 10. Right Tear-Off Stub
  const stubLeft = STUB_X + 54;
  const stubRight = W - 58;
  const stubCenter = (stubLeft + stubRight) / 2;
  const stubInnerW = stubRight - stubLeft;

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accent;
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('ARCHIVE STUB · 纪念副券', stubCenter, 76);

  ctx.fillStyle = palette.ink;
  ctx.font = '500 42px "JetBrains Mono", monospace';
  ctx.fillText(exhibit.catalogNo, stubCenter, 134);

  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(stubLeft, 158);
  ctx.lineTo(stubRight, 158);
  ctx.stroke();

  ctx.font = '500 15px "Noto Serif SC", serif';
  const stubNameLines = wrapTextLines(ctx, exhibit.name, stubInnerW - 56, 1);
  const metaRows = [
    ['品名', stubNameLines[0] || exhibit.name],
    ['分类', exhibit.category],
    ['服役', `${exhibit.startYear}–${exhibit.endYear}`],
    ['时长', dur.yearsLabel],
    ['去向', exhibit.destination],
    ['日期', exhibit.retiredAt]
  ];

  let rowY = 200;
  metaRows.forEach(([label, val]) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.muted;
    ctx.font = '400 14px "Noto Sans SC", sans-serif';
    ctx.fillText(label, stubLeft, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.ink;
    ctx.font = '500 15px "Noto Serif SC", serif';
    ctx.fillText(val, stubRight, rowY);

    ctx.strokeStyle = palette.rowLine;
    ctx.beginPath();
    ctx.moveTo(stubLeft, rowY + 14);
    ctx.lineTo(stubRight, rowY + 14);
    ctx.stroke();

    rowY += 42;
  });

  // Vintage deterministic barcode
  const barcodeY = 468;
  drawVintageBarcode(ctx, stubLeft + 6, barcodeY, stubInnerW - 12, 86, `${exhibit.catalogNo}-${exhibit.retiredAt}`, palette.barcode);

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.serial;
  ctx.font = '400 13px "JetBrains Mono", monospace';
  const serialCode = `MRO-${exhibit.endYear}-${exhibit.catalogNo.replace('NO.', '')}-FAREWELL`;
  ctx.fillText(serialCode, stubCenter, barcodeY + 108);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 12px "Noto Serif SC", serif';
  ctx.fillText('旧物退役博物馆印制', stubCenter, H - 56);

  ctx.restore();

  // Outer subtle outline around die-cut ticket silhouette
  ctx.save();
  traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function ticketFilename(exhibit) {
  const safeName = exhibit.name.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20);
  return `旧物退役纪念门票_${exhibit.catalogNo}_${safeName}.png`;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('无法生成纪念门票图片。'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const parts = dataUrl.split(',');
      const binary = atob(parts[1] || '');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Keep the commemorative ticket on the visitor's device.
 * Prefers the system share sheet when files can be shared (common on phones),
 * otherwise falls back to a Blob download.
 * @returns {Promise<'shared'|'downloaded'|'aborted'>}
 */
export async function saveTicketPng(canvas, exhibit) {
  const filename = ticketFilename(exhibit);
  const blob = await canvasToBlob(canvas);
  const file = typeof File === 'function'
    ? new File([blob], filename, { type: 'image/png' })
    : null;

  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `${exhibit.catalogNo} · ${exhibit.name}`,
        text: `旧物退役博物馆纪念门票 · ${exhibit.name}`
      });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'aborted';
    }
  }

  triggerDownload(blob, filename);
  return 'downloaded';
}
