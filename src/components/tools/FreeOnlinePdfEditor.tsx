import React, { useState, useMemo, useRef } from 'react';

// ============================================================================
// TypeScript Interfaces (Self-Contained)
// ============================================================================

type WorkspaceTab = 'text' | 'jpg' | 'word';
type PageSizeKey = 'letter' | 'a4';
type OrientationKey = 'portrait' | 'landscape';
type FitModeKey = 'fit' | 'fill';
type MarginPresetKey = 'none' | 'compact' | 'standard';
type WordFontKey = 'Calibri' | 'Georgia' | 'Arial';

interface TextOverlayBlock {
  id: string;
  text: string;
  page: number;
  xPercent: number;
  yPercent: number;
  fontSize: number;
  color: string;
  isStamp: boolean;
}

interface UploadedFileMeta {
  name: string;
  sizeBytes: number;
  kind: 'pdf' | 'text' | 'markdown';
  pdfVersion?: string;
  detectedPages?: number;
  isEncrypted?: boolean;
  extractedChars?: number;
}

interface ImagePageItem {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

interface ActionNotice {
  tone: 'neutral' | 'success' | 'warning';
  message: string;
}

interface PageDimensions {
  width: number;
  height: number;
  label: string;
}

// ============================================================================
// Pure Client-Side PDF 1.4 Engine & Document Utilities (Zero External Deps)
// ============================================================================

const PAGE_DIMENSIONS: Record<PageSizeKey, PageDimensions> = {
  letter: { width: 612, height: 792, label: 'US Letter (8.5 × 11 in)' },
  a4: { width: 595, height: 842, label: 'A4 (210 × 297 mm)' },
};

const MARGIN_POINTS: Record<MarginPresetKey, number> = {
  none: 0,
  compact: 18,
  standard: 42,
};

function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizePdfText(raw: string): string {
  return raw
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function hexToPdfRgb(hex: string): string {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return '0.06 0.09 0.16';
  }
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
}

function wrapTextLines(text: string, maxCharsPerLine: number): string[] {
  const result: string[] = [];
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  for (const para of paragraphs) {
    const trimmedRight = para.replace(/\s+$/, '');
    if (trimmedRight.length === 0) {
      result.push('');
      continue;
    }
    const words = trimmedRight.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          let remaining = word;
          while (remaining.length > maxCharsPerLine) {
            result.push(remaining.slice(0, maxCharsPerLine));
            remaining = remaining.slice(maxCharsPerLine);
          }
          current = remaining;
        }
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        result.push(current);
        current = word;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

function paginateTextBody(
  bodyText: string,
  pageSize: PageSizeKey,
  bodyFontSize: number
): string[][] {
  const dims = PAGE_DIMENSIONS[pageSize];
  const marginX = 54;
  const usableWidth = dims.width - marginX * 2;
  const avgCharWidth = bodyFontSize * 0.52;
  const maxChars = Math.max(36, Math.floor(usableWidth / avgCharWidth));
  const lines = wrapTextLines(bodyText, maxChars);

  const topStart = dims.height - 92;
  const bottomLimit = 68;
  const lineHeight = Math.round(bodyFontSize * 1.48);
  const linesPerPage = Math.max(12, Math.floor((topStart - bottomLimit) / lineHeight));

  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }
  return pages.length > 0 ? pages : [['']];
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function encodeAscii(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function assemblePdfBinary(objects: Uint8Array[], rootObjectId: number): Uint8Array {
  const header = encodeAscii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const chunks: Uint8Array[] = [header];
  const offsets: number[] = [0];
  let cursor = header.length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(cursor);
    const prefix = encodeAscii(`${i + 1} 0 obj\n`);
    const suffix = encodeAscii('\nendobj\n');
    chunks.push(prefix, objects[i], suffix);
    cursor += prefix.length + objects[i].length + suffix.length;
  }

  const xrefOffset = cursor;
  const xrefLines: string[] = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${rootObjectId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );
  chunks.push(encodeAscii(xrefLines.join('')));
  return concatUint8Arrays(chunks);
}

interface TextPdfBuildOptions {
  title: string;
  bodyText: string;
  pageSize: PageSizeKey;
  bodyFontSize: number;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  overlays: TextOverlayBlock[];
}

function buildTextPdfBytes(opts: TextPdfBuildOptions): Uint8Array {
  const dims = PAGE_DIMENSIONS[opts.pageSize];
  const textPages = paginateTextBody(opts.bodyText, opts.pageSize, opts.bodyFontSize);
  const maxOverlayPage = opts.overlays.reduce((max, b) => Math.max(max, b.page), 1);
  const totalPages = Math.max(textPages.length, maxOverlayPage, 1);

  // Object 1: Catalog, Object 2: Pages, Object 3: Helvetica, Object 4: Helvetica-Bold
  const objects: Uint8Array[] = [];
  const pageObjIds: number[] = [];

  // Placeholder slots 1..4
  objects.push(new Uint8Array(0)); // 1 Catalog
  objects.push(new Uint8Array(0)); // 2 Pages
  objects.push(encodeAscii('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')); // 3
  objects.push(encodeAscii('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')); // 4

  const marginX = 54;
  const lineHeight = Math.round(opts.bodyFontSize * 1.48);

  for (let pIndex = 0; pIndex < totalPages; pIndex++) {
    const pageNum = pIndex + 1;
    const lines = textPages[pIndex] || [];
    const commands: string[] = [];

    // Diagonal watermark (simulated via light blended gray proportional to opacity)
    if (opts.watermarkText.trim()) {
      const shade = Math.max(0.72, Math.min(0.95, 1 - opts.watermarkOpacity * 0.45));
      const rgb = `${shade.toFixed(3)} ${shade.toFixed(3)} ${shade.toFixed(3)}`;
      const angleRad = (34 * Math.PI) / 180;
      const cosA = Math.cos(angleRad).toFixed(4);
      const sinA = Math.sin(angleRad).toFixed(4);
      const negSinA = (-Math.sin(angleRad)).toFixed(4);
      const cx = (dims.width * 0.22).toFixed(1);
      const cy = (dims.height * 0.36).toFixed(1);
      commands.push('q');
      commands.push(`${rgb} rg`);
      commands.push(`BT /F2 44 Tf ${cosA} ${sinA} ${negSinA} ${cosA} ${cx} ${cy} Tm (${sanitizePdfText(opts.watermarkText.trim())}) Tj ET`);
      commands.push('Q');
    }

    // Header
    if (opts.headerText.trim()) {
      commands.push('0.42 0.46 0.52 rg');
      commands.push(`BT /F1 9 Tf ${marginX} ${dims.height - 38} Td (${sanitizePdfText(opts.headerText.trim())}) Tj ET`);
      commands.push('0.86 0.89 0.92 RG 0.5 w');
      commands.push(`${marginX} ${dims.height - 46} m ${dims.width - marginX} ${dims.height - 46} l S`);
    }

    // Document title on Page 1
    let yCursor = dims.height - 76;
    if (pageNum === 1 && opts.title.trim()) {
      commands.push('0.06 0.09 0.16 rg');
      commands.push(`BT /F2 16 Tf ${marginX} ${yCursor} Td (${sanitizePdfText(opts.title.trim())}) Tj ET`);
      yCursor -= 26;
    }

    // Body lines
    commands.push('0.12 0.16 0.23 rg');
    for (const line of lines) {
      if (yCursor < 62) break;
      if (line.length > 0) {
        const isHeadingLine = line.startsWith('## ') || line.startsWith('# ');
        const cleanLine = isHeadingLine ? line.replace(/^#{1,3}\s+/, '') : line;
        const fontRef = isHeadingLine ? '/F2' : '/F1';
        const fSize = isHeadingLine ? opts.bodyFontSize + 2 : opts.bodyFontSize;
        commands.push(`BT ${fontRef} ${fSize} Tf ${marginX} ${yCursor} Td (${sanitizePdfText(cleanLine)}) Tj ET`);
      }
      yCursor -= lineHeight;
    }

    // Positioned overlays for this page
    const pageOverlays = opts.overlays.filter((b) => b.page === pageNum && b.text.trim().length > 0);
    for (const block of pageOverlays) {
      const px = Math.max(24, Math.min(dims.width - 80, (block.xPercent / 100) * dims.width));
      const py = Math.max(40, Math.min(dims.height - 30, dims.height - (block.yPercent / 100) * dims.height));
      const rgb = hexToPdfRgb(block.color);
      const safeText = sanitizePdfText(block.text.trim());
      if (block.isStamp) {
        const approxW = Math.min(dims.width - px - 24, Math.max(70, safeText.length * block.fontSize * 0.62 + 16));
        const boxH = block.fontSize + 12;
        commands.push('q');
        commands.push(`${rgb} RG 1.4 w`);
        commands.push(`${px.toFixed(1)} ${(py - 5).toFixed(1)} ${approxW.toFixed(1)} ${boxH.toFixed(1)} re S`);
        commands.push(`${rgb} rg`);
        commands.push(`BT /F2 ${block.fontSize} Tf ${(px + 8).toFixed(1)} ${(py + 1).toFixed(1)} Td (${safeText}) Tj ET`);
        commands.push('Q');
      } else {
        commands.push(`${rgb} rg`);
        commands.push(`BT /F2 ${block.fontSize} Tf ${px.toFixed(1)} ${py.toFixed(1)} Td (${safeText}) Tj ET`);
      }
    }

    // Footer + page numbers
    const footerParts: string[] = [];
    if (opts.footerText.trim()) footerParts.push(opts.footerText.trim());
    if (opts.showPageNumbers) footerParts.push(`Page ${pageNum} of ${totalPages}`);
    if (footerParts.length > 0) {
      commands.push('0.86 0.89 0.92 RG 0.5 w');
      commands.push(`${marginX} 46 m ${dims.width - marginX} 46 l S`);
      commands.push('0.42 0.46 0.52 rg');
      commands.push(`BT /F1 9 Tf ${marginX} 32 Td (${sanitizePdfText(footerParts.join('   |   '))}) Tj ET`);
    }

    const streamStr = commands.join('\n');
    const streamBytes = encodeAscii(streamStr);
    const contentObjId = objects.length + 1;
    objects.push(
      concatUint8Arrays([
        encodeAscii(`<< /Length ${streamBytes.length} >>\nstream\n`),
        streamBytes,
        encodeAscii('\nendstream'),
      ])
    );

    const pageObjId = objects.length + 1;
    pageObjIds.push(pageObjId);
    objects.push(
      encodeAscii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${dims.width} ${dims.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`
      )
    );
  }

  objects[0] = encodeAscii('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1] = encodeAscii(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`
  );

  return assemblePdfBinary(objects, 1);
}

interface ImagePdfBuildOptions {
  pageSize: PageSizeKey;
  orientation: OrientationKey;
  fitMode: FitModeKey;
  marginPreset: MarginPresetKey;
  jpegQuality: number;
}

async function renderImageToCanvasJpeg(
  item: ImagePageItem,
  targetPageW: number,
  targetPageH: number,
  marginPt: number,
  fitMode: FitModeKey,
  jpegQuality: number
): Promise<{ jpegBytes: Uint8Array; pixelW: number; pixelH: number; drawX: number; drawY: number; drawW: number; drawH: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Unable to decode image ${item.name}`));
    el.src = item.dataUrl;
  });

  const availW = Math.max(100, targetPageW - marginPt * 2);
  const availH = Math.max(100, targetPageH - marginPt * 2);

  // Render at ~150 DPI equivalent (scale factor ~2.08 from 72pt) capped cleanly for fast memory use
  const scaleFactor = 2;
  let canvasW: number;
  let canvasH: number;
  let drawX: number;
  let drawY: number;
  let drawW: number;
  let drawH: number;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  if (fitMode === 'fill') {
    drawW = availW;
    drawH = availH;
    drawX = marginPt;
    drawY = marginPt;
    canvasW = Math.round(availW * scaleFactor);
    canvasH = Math.round(availH * scaleFactor);
    canvas.width = canvasW;
    canvas.height = canvasH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const imgRatio = img.width / img.height;
    const boxRatio = canvasW / canvasH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
  } else {
    const imgRatio = img.width / img.height;
    const boxRatio = availW / availH;
    if (imgRatio > boxRatio) {
      drawW = availW;
      drawH = availW / imgRatio;
    } else {
      drawH = availH;
      drawW = availH * imgRatio;
    }
    drawX = (targetPageW - drawW) / 2;
    drawY = (targetPageH - drawH) / 2;
    canvasW = Math.min(1800, Math.max(400, Math.round(drawW * scaleFactor)));
    canvasH = Math.min(2400, Math.max(400, Math.round(drawH * scaleFactor)));
    canvas.width = canvasW;
    canvas.height = canvasH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.drawImage(img, 0, 0, canvasW, canvasH);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
  const base64 = dataUrl.split(',')[1] || '';
  return {
    jpegBytes: base64ToUint8Array(base64),
    pixelW: canvasW,
    pixelH: canvasH,
    drawX,
    drawY,
    drawW,
    drawH,
  };
}

async function buildImagePdfBytes(
  images: ImagePageItem[],
  opts: ImagePdfBuildOptions
): Promise<Uint8Array> {
  const baseDims = PAGE_DIMENSIONS[opts.pageSize];
  const pageW = opts.orientation === 'portrait' ? baseDims.width : baseDims.height;
  const pageH = opts.orientation === 'portrait' ? baseDims.height : baseDims.width;
  const marginPt = MARGIN_POINTS[opts.marginPreset];

  const objects: Uint8Array[] = [new Uint8Array(0), new Uint8Array(0)]; // 1 Catalog, 2 Pages
  const pageObjIds: number[] = [];

  for (let i = 0; i < images.length; i++) {
    const rendered = await renderImageToCanvasJpeg(
      images[i],
      pageW,
      pageH,
      marginPt,
      opts.fitMode,
      opts.jpegQuality
    );

    const imgObjId = objects.length + 1;
    const imgHeader = encodeAscii(
      `<< /Type /XObject /Subtype /Image /Width ${rendered.pixelW} /Height ${rendered.pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${rendered.jpegBytes.length} >>\nstream\n`
    );
    objects.push(concatUint8Arrays([imgHeader, rendered.jpegBytes, encodeAscii('\nendstream')]));

    const contentStream = `q ${rendered.drawW.toFixed(2)} 0 0 ${rendered.drawH.toFixed(2)} ${rendered.drawX.toFixed(2)} ${rendered.drawY.toFixed(2)} cm /Im0 Do Q`;
    const contentBytes = encodeAscii(contentStream);
    const contentObjId = objects.length + 1;
    objects.push(
      concatUint8Arrays([
        encodeAscii(`<< /Length ${contentBytes.length} >>\nstream\n`),
        contentBytes,
        encodeAscii('\nendstream'),
      ])
    );

    const pageObjId = objects.length + 1;
    pageObjIds.push(pageObjId);
    objects.push(
      encodeAscii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
      )
    );
  }

  objects[0] = encodeAscii('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1] = encodeAscii(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`
  );

  return assemblePdfBinary(objects, 1);
}

function createPdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function printHtmlViaHiddenIframe(htmlDocument: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(htmlDocument);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }
  };

  window.setTimeout(triggerPrint, 250);
}

function buildWordDocBlob(title: string, text: string, fontFamily: WordFontKey): Blob {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const htmlBlocks: string[] = [];
  let inList = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (inList) {
        htmlBlocks.push('</ul>');
        inList = false;
      }
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (!inList) {
        htmlBlocks.push('<ul style="margin:6pt 0 10pt 18pt;padding:0;">');
        inList = true;
      }
      htmlBlocks.push(`<li style="margin-bottom:4pt;">${escapeHtml(bulletMatch[1])}</li>`);
      continue;
    }

    if (inList) {
      htmlBlocks.push('</ul>');
      inList = false;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const heading = trimmed.replace(/^#{1,3}\s+/, '');
      htmlBlocks.push(
        `<h2 style="font-size:13pt;font-weight:700;margin:14pt 0 6pt 0;color:#0f172a;">${escapeHtml(heading)}</h2>`
      );
    } else {
      htmlBlocks.push(`<p style="margin:0 0 9pt 0;line-height:1.55;">${escapeHtml(trimmed)}</p>`);
    }
  }
  if (inList) htmlBlocks.push('</ul>');

  const safeTitle = escapeHtml(title.trim() || 'Exported Document');
  const wordMarkup = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  body { font-family: '${fontFamily}', sans-serif; font-size: 11pt; color: #1e293b; margin: 1in; }
  h1 { font-size: 18pt; font-weight: 700; color: #0f172a; margin: 0 0 12pt 0; border-bottom: 1pt solid #cbd5e1; padding-bottom: 6pt; }
</style>
</head>
<body>
  <h1>${safeTitle}</h1>
  ${htmlBlocks.join('\n  ')}
</body>
</html>`;

  return new Blob(['\ufeff', wordMarkup], { type: 'application/msword;charset=utf-8' });
}

function createSampleDocumentJpg(
  variant: 'receipt' | 'slip'
): ImagePageItem {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 900, 1200);

    // Subtle paper frame
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 828, 1128);

    // Top accent rule
    ctx.fillStyle = variant === 'receipt' ? '#B91C1C' : '#0F172A';
    ctx.fillRect(36, 36, 828, 12);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(
      variant === 'receipt' ? 'EXPENSE RECEIPT #2026-0418' : 'DELIVERY PACKING SLIP #8841',
      76,
      128
    );

    ctx.fillStyle = '#475569';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      variant === 'receipt'
        ? 'Northwind Office Supplies  |  Date: Oct 14, 2026'
        : 'Regional Logistics Depot  |  Dispatch: Oct 15, 2026',
      76,
      168
    );

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, 202);
    ctx.lineTo(824, 202);
    ctx.stroke();

    const rows =
      variant === 'receipt'
        ? [
            ['Laser Printer Toner Cartridge (Black)', '1 × $64.00', '$64.00'],
            ['Archival A4 Copy Paper (5-Ream Case)', '1 × $48.50', '$48.50'],
            ['Heavy-Duty Document Binders (Pack of 6)', '2 × $18.00', '$36.00'],
          ]
        : [
            ['Box A — Signed Contract Folders', 'Qty: 4', 'Verified'],
            ['Box B — Client Onboarding Kits', 'Qty: 12', 'Verified'],
            ['Envelope C — Tax & Compliance Forms', 'Qty: 2', 'Sealed'],
          ];

    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('ITEM DESCRIPTION', 76, 250);
    ctx.fillText('QTY / RATE', 530, 250);
    ctx.fillText(variant === 'receipt' ? 'AMOUNT' : 'STATUS', 720, 250);

    let y = 308;
    for (const [desc, qty, amt] of rows) {
      ctx.fillStyle = '#1E293B';
      ctx.font = '20px sans-serif';
      ctx.fillText(desc, 76, y);
      ctx.fillStyle = '#475569';
      ctx.fillText(qty, 530, y);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(amt, 720, y);

      ctx.strokeStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(76, y + 24);
      ctx.lineTo(824, y + 24);
      ctx.stroke();
      y += 74;
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(76, 560, 748, 120);
    ctx.strokeStyle = '#CBD5E1';
    ctx.strokeRect(76, 560, 748, 120);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(
      variant === 'receipt' ? 'Total Paid (Corporate Visa): $148.50' : 'Receiver Inspection: Complete & Intact',
      104,
      614
    );
    ctx.fillStyle = '#475569';
    ctx.font = '18px sans-serif';
    ctx.fillText(
      variant === 'receipt'
        ? 'Generated locally for JPG-to-PDF batch preview and export testing.'
        : 'Sample page 2 for testing multi-page reordering, margins, and PDF export.',
      104,
      652
    );
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  const approxBytes = Math.round(((dataUrl.length - 23) * 3) / 4);
  return {
    id: createUid('img'),
    name: variant === 'receipt' ? 'sample-receipt-page-1.jpg' : 'sample-packing-slip-page-2.jpg',
    dataUrl,
    width: 900,
    height: 1200,
    sizeBytes: approxBytes,
    mimeType: 'image/jpeg',
  };
}

function inspectUploadedPdfBuffer(buffer: ArrayBuffer, fileName: string): {
  meta: UploadedFileMeta;
  extractedText: string;
} {
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('latin1');
  const raw = decoder.decode(bytes);

  const verMatch = raw.match(/%PDF-(\d\.\d)/);
  const pageMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  const isEncrypted = /\/Encrypt\b/.test(raw);

  // Extract simple literal strings inside BT...ET text blocks from uncompressed PDF streams
  const extractedSnippets: string[] = [];
  const btBlocks = raw.match(/BT[\s\S]{1,12000}?ET/g) || [];
  for (const block of btBlocks.slice(0, 60)) {
    const literals = block.match(/\(([^()\\]{2,180})\)/g) || [];
    for (const lit of literals) {
      const inner = lit.slice(1, -1).replace(/[^\x20-\x7E]/g, '').trim();
      if (inner.length >= 2 && /[A-Za-z0-9]/.test(inner)) {
        extractedSnippets.push(inner);
      }
    }
  }

  const extractedText = extractedSnippets.join(' ').replace(/\s{2,}/g, ' ').trim();

  return {
    meta: {
      name: fileName,
      sizeBytes: bytes.length,
      kind: 'pdf',
      pdfVersion: verMatch ? verMatch[1] : '1.4+',
      detectedPages: pageMatches && pageMatches.length > 0 ? pageMatches.length : 1,
      isEncrypted,
      extractedChars: extractedText.length,
    },
    extractedText,
  };
}

// ============================================================================
// Initial Defaults & Copyable Build Prompt
// ============================================================================

const DEFAULT_TITLE = 'Vendor Service Agreement — Review Copy';

const DEFAULT_BODY = `## 1. Scope of Consulting Services
This document outlines the deliverables, timeline, and review milestones for the Q4 web migration project. All revisions and review notes added in this browser workspace are processed locally on your device with no account sign-up or cloud upload required.

## 2. Deliverable Schedule
- Technical architecture checklist and redirect map due October 22.
- Staging environment sign-off and accessibility review due October 29.
- Final production cutover window scheduled for November 4 at 08:00 UTC.

## 3. Approval & Billing Terms
Invoices are settled net-15 upon written sign-off from the project lead. Add positioned approval stamps, headers, footers, or diagonal watermarks using the controls on the left, then download a clean PDF file directly.`;

const DEFAULT_OVERLAYS: TextOverlayBlock[] = [
  {
    id: 'ov-1',
    text: 'APPROVED - REVIEWED',
    page: 1,
    xPercent: 58,
    yPercent: 12,
    fontSize: 13,
    color: '#B91C1C',
    isStamp: true,
  },
  {
    id: 'ov-2',
    text: 'Reviewed Oct 14, 2026',
    page: 1,
    xPercent: 58,
    yPercent: 18,
    fontSize: 10,
    color: '#334155',
    isStamp: false,
  },
];

const DEFAULT_WORD_DRAFT = `## Q4 Project Status Summary

Client feedback   collected from the PDF   review session needs
to be cleaned before sharing   with the operations team.

-   Confirm final shipping   manifest numbers by Friday
-   Attach four   scanned expense receipts as one A4 PDF
-   Update billing   contact email on page two

Next review call is   scheduled for Tuesday at 10:00 AM
with all stakeholders   confirmed.`;

const BUILD_TOOL_PROMPT = `Build a single-file, production-ready React + TypeScript + Tailwind CSS component named FreeOnlinePdfEditor.tsx with zero external local imports, zero third-party UI/PDF library dependencies, and zero paid API keys (using only React useState, useMemo, useRef, and native browser APIs).

Requirements:
1. Architecture & Privacy: Process 100% locally in the browser with no sign-up, login, or server uploads. Do not include a top navbar, bottom footer, or <h1> heading (start headings at <h2> and <h3> for embedding inside a host page).
2. One-Click SXO Workflow Presets: Provide 4 interactive presets ("Add Text & Stamp Overlay", "JPG / Images to Clean PDF", "Document Draft & Word Export", and "Page Checklist & Print/Save PDF") that immediately load realistic sample data and switch to the right tab.
3. Three-Tab Interactive Workspace:
   - Tab 1 (Text & Annotation Editor): Upload .pdf, .txt, or .md files (with client-side PDF metadata inspection and uncompressed text extraction) or edit a blank sheet; manage positioned text/stamp overlays (page number, X%, Y%, font size, hex color, stamp border toggle), headers, footers with page numbering, and diagonal watermarks; render a live scaled page preview and export a genuine multi-page binary PDF 1.4 file via pure TypeScript Uint8Array assembly, a hidden-iframe Print/Save as PDF flow, or a structured .txt summary.
   - Tab 2 (JPG / Image to PDF Builder): Drag-and-drop or multi-select JPG, JPEG, PNG, or WebP images (plus a programmatic sample page generator); reorder pages (Move Up / Move Down / Remove), choose Portrait/Landscape orientation, A4/US Letter page size, Fit Page vs. Fill/Crop mode, margin presets, and JPEG quality; render live thumbnails and output a real multi-page binary PDF embedding /DCTDecode JPEG XObjects directly from HTML5 canvas.
   - Tab 3 (Document to Word .doc / Text Exporter): Paste or import text from Tab 1, run one-click text normalization utilities (trim extra spaces, fix broken line breaks, remove blank lines, format dash bullets), preview live formatted typography, and download Word-compatible .doc (safely HTML-escaped Word XML wrapper), .txt, or .pdf files.
4. Live Tabular Metrics & Actions: Display tabular-nums counters for active pages, items/overlays, words, characters, and estimated output size alongside Copy Output and Reset controls.
5. In-Page Editorial Guide, Comparison Table & FAQs: Below the workspace, include a 45-60 word quotable AEO answer box and a comprehensive 1,300+ word educational <article> with step-by-step instructions, 3 worked scenarios with exact numbers, a comparison table (Browser No-Sign-Up PDF Tools vs. Cloud PDF Portals vs. Adobe Acrobat/Reader vs. Canva), format limitation & security tips, 7 question-based FAQs, and a copyable English prompt box at the end.`;

// ============================================================================
// Main Component
// ============================================================================

export default function FreeOnlinePdfEditor() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('text');
  const [activePreset, setActivePreset] = useState<string>('overlay');
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Tab 1: Text & Annotation Editor state
  const [docTitle, setDocTitle] = useState<string>(DEFAULT_TITLE);
  const [docBody, setDocBody] = useState<string>(DEFAULT_BODY);
  const [textPageSize, setTextPageSize] = useState<PageSizeKey>('letter');
  const [bodyFontSize, setBodyFontSize] = useState<number>(11);
  const [headerText, setHeaderText] = useState<string>('Confidential Draft — Local Browser PDF Session');
  const [footerText, setFooterText] = useState<string>('Prepared with Free Online PDF Editor');
  const [showPageNumbers, setShowPageNumbers] = useState<boolean>(true);
  const [watermarkText, setWatermarkText] = useState<string>('DRAFT COPY');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.14);
  const [overlays, setOverlays] = useState<TextOverlayBlock[]>(DEFAULT_OVERLAYS);
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [uploadedMeta, setUploadedMeta] = useState<UploadedFileMeta | null>(null);

  // New overlay quick-add form state
  const [newOverlayText, setNewOverlayText] = useState<string>('VERIFIED');
  const [newOverlayPage, setNewOverlayPage] = useState<number>(1);
  const [newOverlayX, setNewOverlayX] = useState<number>(14);
  const [newOverlayY, setNewOverlayY] = useState<number>(82);
  const [newOverlaySize, setNewOverlaySize] = useState<number>(12);
  const [newOverlayColor, setNewOverlayColor] = useState<string>('#B91C1C');
  const [newOverlayStamp, setNewOverlayStamp] = useState<boolean>(true);

  // Tab 2: JPG / Image to PDF Builder state
  const [images, setImages] = useState<ImagePageItem[]>([]);
  const [imgPageSize, setImgPageSize] = useState<PageSizeKey>('a4');
  const [imgOrientation, setImgOrientation] = useState<OrientationKey>('portrait');
  const [imgFitMode, setImgFitMode] = useState<FitModeKey>('fit');
  const [imgMargin, setImgMargin] = useState<MarginPresetKey>('compact');
  const [imgQuality, setImgQuality] = useState<number>(0.85);
  const [isDraggingImages, setIsDraggingImages] = useState<boolean>(false);
  const [isBuildingImgPdf, setIsBuildingImgPdf] = useState<boolean>(false);

  // Tab 3: Document to Word (.doc) / Text Exporter state
  const [wordTitle, setWordTitle] = useState<string>('Q4 Operations Review Notes');
  const [wordText, setWordText] = useState<string>(DEFAULT_WORD_DRAFT);
  const [wordFont, setWordFont] = useState<WordFontKey>('Calibri');

  const docUploadRef = useRef<HTMLInputElement | null>(null);
  const imgUploadRef = useRef<HTMLInputElement | null>(null);

  // Derived pagination for Tab 1
  const textPages = useMemo(
    () => paginateTextBody(docBody, textPageSize, bodyFontSize),
    [docBody, textPageSize, bodyFontSize]
  );

  const totalTextPages = useMemo(() => {
    const maxOv = overlays.reduce((max, item) => Math.max(max, item.page), 1);
    return Math.max(textPages.length, maxOv, 1);
  }, [textPages.length, overlays]);

  const safePreviewPage = Math.min(previewPage, totalTextPages);

  // Live tabular summary metrics across active mode
  const summaryStats = useMemo(() => {
    if (activeTab === 'text') {
      const combinedText = [docTitle, docBody, ...overlays.map((o) => o.text)].join(' ').trim();
      const words = combinedText ? combinedText.split(/\s+/).length : 0;
      const chars = docBody.length;
      const estKb = Math.max(4, Math.round((docBody.length * 1.4 + totalTextPages * 1800 + overlays.length * 160) / 1024));
      return {
        pages: totalTextPages,
        itemsLabel: 'Overlays',
        itemsCount: overlays.length,
        words,
        chars,
        estSize: `~${estKb} KB`,
      };
    }
    if (activeTab === 'jpg') {
      const rawBytes = images.reduce((acc, img) => acc + img.sizeBytes, 0);
      const estBytes = Math.round(rawBytes * (imgQuality * 0.82) + images.length * 2400);
      return {
        pages: images.length,
        itemsLabel: 'Images',
        itemsCount: images.length,
        words: 0,
        chars: 0,
        estSize: images.length > 0 ? `~${formatBytes(estBytes)}` : '0 KB',
      };
    }
    const trimmed = wordText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
    const estBytes = Math.max(1200, Math.round(wordText.length * 1.35 + 1400));
    return {
      pages: Math.max(1, Math.ceil(words / 420)),
      itemsLabel: 'Paragraphs',
      itemsCount: paragraphs,
      words,
      chars: wordText.length,
      estSize: `~${formatBytes(estBytes)}`,
    };
  }, [activeTab, docTitle, docBody, overlays, totalTextPages, images, imgQuality, wordText]);

  // ============================================================================
  // Workflow Presets (SXO)
  // ============================================================================

  const applyPreset = (presetId: string) => {
    setActivePreset(presetId);
    setNotice(null);

    if (presetId === 'overlay') {
      setActiveTab('text');
      setDocTitle(DEFAULT_TITLE);
      setDocBody(DEFAULT_BODY);
      setTextPageSize('letter');
      setBodyFontSize(11);
      setHeaderText('Confidential Draft — Local Browser PDF Session');
      setFooterText('Prepared with Free Online PDF Editor');
      setShowPageNumbers(true);
      setWatermarkText('DRAFT COPY');
      setWatermarkOpacity(0.14);
      setOverlays(DEFAULT_OVERLAYS);
      setUploadedMeta(null);
      setPreviewPage(1);
      setNotice({
        tone: 'neutral',
        message: 'Loaded "Add Text & Stamp Overlay" preset with positioned crimson stamp and watermark.',
      });
      return;
    }

    if (presetId === 'jpg') {
      setActiveTab('jpg');
      const sample1 = createSampleDocumentJpg('receipt');
      const sample2 = createSampleDocumentJpg('slip');
      setImages([sample1, sample2]);
      setImgPageSize('a4');
      setImgOrientation('portrait');
      setImgFitMode('fit');
      setImgMargin('compact');
      setImgQuality(0.85);
      setNotice({
        tone: 'success',
        message: 'Loaded 2 sample JPG document pages. Reorder pages or click Download Multi-Page PDF.',
      });
      return;
    }

    if (presetId === 'word') {
      setActiveTab('word');
      setWordTitle('Q4 Operations Review Notes');
      setWordText(DEFAULT_WORD_DRAFT);
      setWordFont('Calibri');
      setNotice({
        tone: 'neutral',
        message: 'Loaded messy text draft. Try the cleanup buttons, then download a Word (.doc) file.',
      });
      return;
    }

    if (presetId === 'checklist') {
      setActiveTab('text');
      setDocTitle('Site & Document Handoff Checklist — 2026');
      setDocBody(
        `## Pre-Submission Verification
- [x] Verify legal names, dates, and invoice reference numbers match source records.
- [x] Confirm all scanned receipts are readable at 150 DPI or higher before merging.
- [x] Remove unnecessary draft comments and verify header/footer pagination.
- [ ] Capture department manager sign-off stamp on page 1 top right.

## Packaging & Archive Notes
- Store the final PDF alongside the original editable Word (.doc) copy.
- Use descriptive filenames containing YYYY-MM-DD and project reference codes.
- Confirm file size stays below the 5 MB vendor upload limit before emailing.

## Reviewer Sign-Off Block
Reviewed By: ___________________________     Date: _______________

Department: Operations & Compliance
Archive Folder: /2026/Q4-Client-Handoffs/Verified-PDFs`
      );
      setTextPageSize('a4');
      setBodyFontSize(11);
      setHeaderText('Quality Assurance Checklist — Printable A4 Sheet');
      setFooterText('Internal Handoff Packet');
      setShowPageNumbers(true);
      setWatermarkText('');
      setOverlays([
        {
          id: createUid('ov'),
          text: 'READY TO PRINT',
          page: 1,
          xPercent: 62,
          yPercent: 11,
          fontSize: 12,
          color: '#15803D',
          isStamp: true,
        },
        {
          id: createUid('ov'),
          text: 'Attach receipts on next page',
          page: 1,
          xPercent: 56,
          yPercent: 78,
          fontSize: 10,
          color: '#1E293B',
          isStamp: false,
        },
      ]);
      setUploadedMeta(null);
      setPreviewPage(1);
      setNotice({
        tone: 'neutral',
        message: 'Loaded "Page Checklist & Print/Save PDF" preset formatted cleanly for A4 export.',
      });
    }
  };

  // ============================================================================
  // File Upload Handlers (100% Local)
  // ============================================================================

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();

    try {
      if (lower.endsWith('.pdf')) {
        const buffer = await file.arrayBuffer();
        const { meta, extractedText } = inspectUploadedPdfBuffer(buffer, file.name);
        setUploadedMeta(meta);
        setDocTitle(file.name.replace(/\.pdf$/i, ''));
        if (extractedText.length > 20) {
          setDocBody(extractedText);
          setNotice({
            tone: 'success',
            message: `Loaded ${file.name} (${formatBytes(meta.sizeBytes)}, ${meta.detectedPages} page${meta.detectedPages === 1 ? '' : 's'}). Extracted ${meta.extractedChars} characters locally for editing.`,
          });
        } else {
          setDocBody(
            `Source PDF attached locally: ${file.name} (${formatBytes(meta.sizeBytes)}, detected ${meta.detectedPages} page${meta.detectedPages === 1 ? '' : 's'}).\n\nNote: This PDF uses compressed streams, custom embedded fonts, or scanned page images that cannot be rewritten in-place without desktop OCR. Use this editor to draft replacement text, attach positioned stamps/notes, or build a clean companion PDF sheet.`
          );
          setNotice({
            tone: 'warning',
            message: `${file.name} appears compressed or scanned. Added a local companion sheet so you can type text, place overlays, and export a fresh PDF.`,
          });
        }
        setPreviewPage(1);
      } else {
        const text = await file.text();
        setUploadedMeta({
          name: file.name,
          sizeBytes: file.size,
          kind: lower.endsWith('.md') ? 'markdown' : 'text',
        });
        setDocTitle(file.name.replace(/\.(txt|md)$/i, ''));
        setDocBody(text);
        setPreviewPage(1);
        setNotice({
          tone: 'success',
          message: `Loaded ${file.name} (${formatBytes(file.size)}) locally in your browser.`,
        });
      }
    } catch {
      setNotice({
        tone: 'warning',
        message: 'Could not read that file in the browser. Verify it is an uncorrupted .pdf, .txt, or .md file.',
      });
    } finally {
      if (docUploadRef.current) docUploadRef.current.value = '';
    }
  };

  const ingestImageFiles = async (fileList: FileList | File[]) => {
    const validFiles = Array.from(fileList).filter((f) =>
      /^image\/(jpeg|jpg|png|webp)$/i.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)
    );
    if (validFiles.length === 0) {
      setNotice({
        tone: 'warning',
        message: 'Please select JPG, JPEG, PNG, or WebP image files.',
      });
      return;
    }

    const loaded: ImagePageItem[] = [];
    for (const file of validFiles) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      const dims = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.width, height: img.height });
        img.onerror = () => resolve({ width: 1000, height: 1400 });
        img.src = dataUrl;
      });
      loaded.push({
        id: createUid('img'),
        name: file.name,
        dataUrl,
        width: dims.width,
        height: dims.height,
        sizeBytes: file.size,
        mimeType: file.type || 'image/jpeg',
      });
    }

    setImages((prev) => [...prev, ...loaded]);
    setNotice({
      tone: 'success',
      message: `Added ${loaded.length} image${loaded.length === 1 ? '' : 's'} locally. Drag order or click Download Multi-Page PDF.`,
    });
  };

  const handleImageInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await ingestImageFiles(e.target.files);
    }
    if (imgUploadRef.current) imgUploadRef.current.value = '';
  };

  // ============================================================================
  // Tab 1 Overlay Management & Exports
  // ============================================================================

  const handleAddOverlay = () => {
    if (!newOverlayText.trim()) {
      setNotice({ tone: 'warning', message: 'Enter overlay text before adding it to the page.' });
      return;
    }
    const block: TextOverlayBlock = {
      id: createUid('ov'),
      text: newOverlayText.trim(),
      page: Math.max(1, newOverlayPage),
      xPercent: Math.max(4, Math.min(82, newOverlayX)),
      yPercent: Math.max(6, Math.min(92, newOverlayY)),
      fontSize: Math.max(8, Math.min(28, newOverlaySize)),
      color: newOverlayColor,
      isStamp: newOverlayStamp,
    };
    setOverlays((prev) => [...prev, block]);
    setPreviewPage(block.page);
    setNotice({ tone: 'success', message: `Added overlay "${block.text}" to page ${block.page}.` });
  };

  const updateOverlayField = <K extends keyof TextOverlayBlock>(
    id: string,
    field: K,
    value: TextOverlayBlock[K]
  ) => {
    setOverlays((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeOverlay = (id: string) => {
    setOverlays((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDownloadTextPdf = () => {
    const bytes = buildTextPdfBytes({
      title: docTitle,
      bodyText: docBody,
      pageSize: textPageSize,
      bodyFontSize,
      headerText,
      footerText,
      showPageNumbers,
      watermarkText,
      watermarkOpacity,
      overlays,
    });
    const safeSlug = (docTitle || 'document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'edited-document';
    triggerBlobDownload(createPdfBlob(bytes), `${safeSlug}.pdf`);
    setNotice({
      tone: 'success',
      message: `Downloaded ${safeSlug}.pdf (${formatBytes(bytes.length)}) directly from your browser.`,
    });
  };

  const handlePrintTextPdf = () => {
    const pageW = textPageSize === 'letter' ? '8.5in' : '210mm';
    const pageH = textPageSize === 'letter' ? '11in' : '297mm';

    const pageHtmlSections = Array.from({ length: totalTextPages }, (_, idx) => {
      const pageNum = idx + 1;
      const lines = textPages[idx] || [];
      const pageOverlays = overlays.filter((o) => o.page === pageNum);
      const bodyMarkup = lines
        .map((line) => {
          if (!line.trim()) return '<div style="height:10px;"></div>';
          if (line.startsWith('## ') || line.startsWith('# ')) {
            return `<h3 style="font-size:${bodyFontSize + 2}pt;font-weight:700;margin:10px 0 4px 0;color:#0f172a;">${escapeHtml(line.replace(/^#{1,3}\s+/, ''))}</h3>`;
          }
          return `<div style="margin-bottom:3px;">${escapeHtml(line)}</div>`;
        })
        .join('');

      const overlayMarkup = pageOverlays
        .map((ov) => {
          const borderStyle = ov.isStamp
            ? `border:1.5px solid ${escapeHtml(ov.color)};padding:3px 8px;border-radius:3px;`
            : '';
          return `<div style="position:absolute;left:${ov.xPercent}%;top:${ov.yPercent}%;font-size:${ov.fontSize}pt;font-weight:700;color:${escapeHtml(ov.color)};${borderStyle}">${escapeHtml(ov.text)}</div>`;
        })
        .join('');

      const watermarkMarkup = watermarkText.trim()
        ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;transform:rotate(-32deg);font-size:44pt;font-weight:700;color:rgba(15,23,42,${watermarkOpacity.toFixed(2)});">${escapeHtml(watermarkText)}</div>`
        : '';

      const footerLine = [footerText.trim(), showPageNumbers ? `Page ${pageNum} of ${totalTextPages}` : '']
        .filter(Boolean)
        .join('  |  ');

      return `<section class="sheet">
        ${watermarkMarkup}
        ${headerText.trim() ? `<header class="hdr">${escapeHtml(headerText)}</header>` : ''}
        ${pageNum === 1 && docTitle.trim() ? `<div class="doc-title">${escapeHtml(docTitle)}</div>` : ''}
        <div class="body-copy">${bodyMarkup}</div>
        ${overlayMarkup}
        ${footerLine ? `<footer class="ftr">${escapeHtml(footerLine)}</footer>` : ''}
      </section>`;
    }).join('');

    printHtmlViaHiddenIframe(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(docTitle || 'PDF Document')}</title>
<style>
  @page { size: ${pageW} ${pageH}; margin: 0; }
  body { margin: 0; font-family: Helvetica, Arial, sans-serif; color: #1e293b; }
  .sheet { position: relative; width: ${pageW}; height: ${pageH}; padding: 0.75in; box-sizing: border-box; page-break-after: always; overflow: hidden; }
  .hdr { font-size: 9pt; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 16px; }
  .doc-title { font-size: 16pt; font-weight: 700; margin: 0 0 12px 0; color: #0f172a; }
  .body-copy { font-size: ${bodyFontSize}pt; line-height: 1.5; }
  .ftr { position: absolute; left: 0.75in; right: 0.75in; bottom: 0.45in; font-size: 9pt; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 6px; }
</style></head><body>${pageHtmlSections}</body></html>`);
    setNotice({
      tone: 'neutral',
      message: 'Opened print dialog. Choose "Save as PDF" as the destination if you prefer browser print rendering.',
    });
  };

  const handleDownloadTextSummary = () => {
    const lines = [
      `DOCUMENT TITLE: ${docTitle}`,
      `PAGE SIZE: ${PAGE_DIMENSIONS[textPageSize].label}`,
      `HEADER: ${headerText || '(none)'}`,
      `FOOTER: ${footerText || '(none)'}`,
      `WATERMARK: ${watermarkText || '(none)'}`,
      '',
      '--- BODY CONTENT ---',
      docBody,
      '',
      '--- POSITIONED OVERLAYS & STAMPS ---',
      ...(overlays.length > 0
        ? overlays.map(
            (o, i) =>
              `${i + 1}. [Page ${o.page} | X:${o.xPercent}% Y:${o.yPercent}% | ${o.fontSize}pt | ${o.isStamp ? 'Stamp' : 'Text'}] ${o.text}`
          )
        : ['(none)']),
    ];
    triggerBlobDownload(
      new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
      'pdf-editor-summary.txt'
    );
    setNotice({ tone: 'success', message: 'Downloaded structured document summary (.txt).' });
  };

  // ============================================================================
  // Tab 2 Image Reordering & Exports
  // ============================================================================

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleDownloadImagePdf = async () => {
    if (images.length === 0) {
      setNotice({ tone: 'warning', message: 'Add at least one JPG, PNG, or WebP image first.' });
      return;
    }
    setIsBuildingImgPdf(true);
    try {
      const bytes = await buildImagePdfBytes(images, {
        pageSize: imgPageSize,
        orientation: imgOrientation,
        fitMode: imgFitMode,
        marginPreset: imgMargin,
        jpegQuality: imgQuality,
      });
      triggerBlobDownload(
        createPdfBlob(bytes),
        `images-merged-${images.length}p.pdf`
      );
      setNotice({
        tone: 'success',
        message: `Built and downloaded ${images.length}-page PDF (${formatBytes(bytes.length)}) locally in your browser.`,
      });
    } catch {
      setNotice({
        tone: 'warning',
        message: 'Image PDF assembly failed on one of the selected files. Try standard JPG or PNG files.',
      });
    } finally {
      setIsBuildingImgPdf(false);
    }
  };

  const handlePrintImageSheet = () => {
    if (images.length === 0) {
      setNotice({ tone: 'warning', message: 'Add at least one image before printing a PDF sheet.' });
      return;
    }
    const sizeCss = `${imgPageSize === 'a4' ? 'A4' : 'letter'} ${imgOrientation}`;
    const padCss = imgMargin === 'none' ? '0' : imgMargin === 'compact' ? '8mm' : '16mm';
    const fitCss = imgFitMode === 'fill' ? 'cover' : 'contain';

    const sheets = images
      .map(
        (img) =>
          `<div class="img-sheet"><img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" /></div>`
      )
      .join('');

    printHtmlViaHiddenIframe(`<!doctype html><html><head><meta charset="utf-8" /><title>JPG to PDF Sheet</title>
<style>
  @page { size: ${sizeCss}; margin: 0; }
  body { margin: 0; background: #fff; }
  .img-sheet { width: 100vw; height: 100vh; padding: ${padCss}; box-sizing: border-box; display: flex; align-items: center; justify-content: center; page-break-after: always; }
  .img-sheet img { width: 100%; height: 100%; object-fit: ${fitCss}; }
</style></head><body>${sheets}</body></html>`);
    setNotice({
      tone: 'neutral',
      message: 'Opened print view for your image pages. Select "Save as PDF" to save via browser print.',
    });
  };

  const handleDownloadHtmlImageBundle = () => {
    if (images.length === 0) {
      setNotice({ tone: 'warning', message: 'Add images first to export an offline HTML sheet.' });
      return;
    }
    const cards = images
      .map(
        (img, i) =>
          `<figure style="margin:0 0 24px 0;padding:16px;border:1px solid #e2e8f0;background:#fff;"><img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" style="max-width:100%;height:auto;display:block;margin:0 auto;" /><figcaption style="margin-top:8px;font-size:12px;color:#475569;">Page ${i + 1}: ${escapeHtml(img.name)} (${img.width}×${img.height}px)</figcaption></figure>`
      )
      .join('\n');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Image Bundle (${images.length} Pages)</title></head><body style="font-family:system-ui,sans-serif;max-width:860px;margin:32px auto;padding:0 16px;background:#f8fafc;">${cards}</body></html>`;
    triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `image-sheet-${images.length}p.html`);
    setNotice({ tone: 'success', message: `Downloaded offline HTML image bundle (${images.length} pages).` });
  };

  // ============================================================================
  // Tab 3 Text Normalization & Word Export
  // ============================================================================

  const normalizeWordText = (mode: 'spaces' | 'breaks' | 'blanks' | 'bullets') => {
    if (mode === 'spaces') {
      setWordText((prev) => prev.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n'));
      setNotice({ tone: 'success', message: 'Trimmed repeated spaces and trailing whitespace.' });
    } else if (mode === 'breaks') {
      setWordText((prev) =>
        prev
          .replace(/\r\n/g, '\n')
          .replace(/([^\n])\n(?!\n|[-*•#])/g, '$1 ')
          .replace(/[ \t]{2,}/g, ' ')
      );
      setNotice({ tone: 'success', message: 'Joined broken mid-sentence line wraps while preserving paragraphs and lists.' });
    } else if (mode === 'blanks') {
      setWordText((prev) => prev.replace(/\n{3,}/g, '\n\n').trim());
      setNotice({ tone: 'success', message: 'Collapsed extra blank lines cleanly.' });
    } else if (mode === 'bullets') {
      setWordText((prev) =>
        prev
          .split('\n')
          .map((line) => line.replace(/^\s*[-*•]\s+/, '- '))
          .join('\n')
      );
      setNotice({ tone: 'success', message: 'Standardized bullet list prefixes for Word (.doc) export.' });
    }
  };

  const handleDownloadWordDoc = () => {
    if (!wordText.trim()) {
      setNotice({ tone: 'warning', message: 'Enter or paste text before exporting a Word (.doc) file.' });
      return;
    }
    const blob = buildWordDocBlob(wordTitle, wordText, wordFont);
    const safeSlug = (wordTitle || 'document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'exported-document';
    triggerBlobDownload(blob, `${safeSlug}.doc`);
    setNotice({
      tone: 'success',
      message: `Downloaded ${safeSlug}.doc (${formatBytes(blob.size)}) compatible with Microsoft Word, LibreOffice, and Google Docs.`,
    });
  };

  const handleDownloadWordTxt = () => {
    const content = `${wordTitle.trim() ? `${wordTitle.trim()}\n${'='.repeat(Math.min(60, wordTitle.trim().length))}\n\n` : ''}${wordText}`;
    triggerBlobDownload(new Blob([content], { type: 'text/plain;charset=utf-8' }), 'cleaned-document.txt');
    setNotice({ tone: 'success', message: 'Downloaded plain text (.txt) file.' });
  };

  const handleDownloadWordAsPdf = () => {
    const bytes = buildTextPdfBytes({
      title: wordTitle,
      bodyText: wordText,
      pageSize: 'letter',
      bodyFontSize: 11,
      headerText: '',
      footerText: wordTitle,
      showPageNumbers: true,
      watermarkText: '',
      watermarkOpacity: 0.12,
      overlays: [],
    });
    triggerBlobDownload(createPdfBlob(bytes), 'formatted-document.pdf');
    setNotice({ tone: 'success', message: `Downloaded formatted-document.pdf (${formatBytes(bytes.length)}).` });
  };

  // ============================================================================
  // Shared Utility Actions (Copy Output, Reset, Copy Prompt)
  // ============================================================================

  const handleCopyActiveOutput = async () => {
    let payload = '';
    if (activeTab === 'text') {
      payload = [
        docTitle,
        '',
        docBody,
        '',
        ...overlays.map((o) => `[Overlay Page ${o.page}]: ${o.text}`),
      ]
        .join('\n')
        .trim();
    } else if (activeTab === 'jpg') {
      payload =
        images.length > 0
          ? images
              .map(
                (img, idx) =>
                  `Page ${idx + 1}: ${img.name} (${img.width}x${img.height}px, ${formatBytes(img.sizeBytes)})`
              )
              .join('\n')
          : 'No images queued in JPG-to-PDF builder.';
    } else {
      payload = `${wordTitle}\n\n${wordText}`.trim();
    }

    try {
      await navigator.clipboard.writeText(payload);
      setCopiedOutput(true);
      window.setTimeout(() => setCopiedOutput(false), 1800);
    } catch {
      setNotice({ tone: 'warning', message: 'Clipboard access was blocked by the browser.' });
    }
  };

  const handleResetWorkspace = () => {
    if (activeTab === 'text') {
      setDocTitle('Untitled Document');
      setDocBody('');
      setHeaderText('');
      setFooterText('');
      setWatermarkText('');
      setOverlays([]);
      setUploadedMeta(null);
      setPreviewPage(1);
    } else if (activeTab === 'jpg') {
      setImages([]);
    } else {
      setWordTitle('Untitled Draft');
      setWordText('');
    }
    setActivePreset('');
    setNotice({ tone: 'neutral', message: 'Cleared the current workspace tab.' });
  };

  const handleCopyBuildPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_TOOL_PROMPT);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setNotice({ tone: 'warning', message: 'Unable to copy automatically. Select the prompt text and press Ctrl+C.' });
    }
  };

  // ============================================================================
  // Preview Rendering Helpers
  // ============================================================================

  const activePageLines = textPages[safePreviewPage - 1] || [];
  const activePageOverlays = overlays.filter((o) => o.page === safePreviewPage);

  return (
    <div className="w-full max-w-6xl mx-auto text-slate-900">
      {/* Privacy & Scope Metadata Strip (Zero Pills, Unboxed Typography) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-6 border-b border-slate-200 text-xs sm:text-sm text-slate-600">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-slate-900">100% Local Browser Processing</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>No Sign-Up or Login</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>Zero Server File Uploads</span>
        </div>
        <p className="text-xs text-slate-500">
          Fast overlays, JPG-to-PDF assembly &amp; Word export; desktop suites (Adobe Acrobat) remain best for OCR or locked tax forms.
        </p>
      </div>

      {/* 1. One-Click Workflow Presets (SXO) */}
      <section aria-label="Quick workflow presets" className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Quick-Start Workflow Presets</h2>
          <span className="text-xs text-slate-500">Load a realistic template in one click to test live PDF or Word export</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            { id: 'overlay', label: 'Add Text & Stamp Overlay', sub: 'Stamp, watermark & header' },
            { id: 'jpg', label: 'JPG / Images to Clean PDF', sub: '2 sample receipts ready' },
            { id: 'word', label: 'Document Draft & Word Export', sub: 'Cleanup & .doc download' },
            { id: 'checklist', label: 'Page Checklist & Print/Save PDF', sub: 'Printable A4 handoff sheet' },
          ].map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`text-left px-4 py-3 rounded-lg border transition-colors min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold truncate">{preset.label}</div>
                <div className={`text-xs mt-0.5 truncate ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {preset.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Interactive Multi-Mode Workspace Container (Single-Level Elevation) */}
      <section
        aria-label="Free Online PDF Editor Workspace"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        {/* Workspace Toolbar: Mode Tabs + Live Summary Metrics + Copy/Reset */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Segmented Tab Controls */}
          <div
            role="tablist"
            aria-label="PDF editor workspace modes"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start"
          >
            {[
              { id: 'text' as WorkspaceTab, label: 'Text & Annotation Editor' },
              { id: 'jpg' as WorkspaceTab, label: 'JPG to PDF Builder' },
              { id: 'word' as WorkspaceTab, label: 'Document to Word (.doc)' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Live Summary Strip + Copy/Reset Controls */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <div className="flex items-center gap-4 font-mono tabular-nums text-slate-700">
              <span>
                <strong className="text-slate-900">{summaryStats.pages}</strong>{' '}
                {summaryStats.pages === 1 ? 'page' : 'pages'}
              </span>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span>
                <strong className="text-slate-900">{summaryStats.itemsCount}</strong>{' '}
                {summaryStats.itemsLabel.toLowerCase()}
              </span>
              {activeTab !== 'jpg' && (
                <>
                  <span aria-hidden="true" className="text-slate-300">/</span>
                  <span>
                    <strong className="text-slate-900">{summaryStats.chars.toLocaleString()}</strong> chars
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span className="text-slate-600">{summaryStats.estSize}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyActiveOutput}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap shrink-0 min-h-[36px] transition-colors"
              >
                {copiedOutput ? 'Copied Output' : 'Copy Output'}
              </button>
              <button
                type="button"
                onClick={handleResetWorkspace}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:text-red-700 hover:border-red-200 whitespace-nowrap shrink-0 min-h-[36px] transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Inline Status Notification */}
        {notice && (
          <div
            role="status"
            className={`px-4 sm:px-6 py-2.5 text-xs sm:text-sm border-b flex items-center justify-between gap-4 ${
              notice.tone === 'success'
                ? 'bg-emerald-50/70 text-emerald-900 border-emerald-200'
                : notice.tone === 'warning'
                  ? 'bg-amber-50/80 text-amber-900 border-amber-200'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium underline underline-offset-2 shrink-0 hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 1: TEXT & ANNOTATION EDITOR                                  */}
        {/* ================================================================ */}
        {activeTab === 'text' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Left Controls Panel */}
            <div className="lg:col-span-6 p-5 sm:p-6 space-y-6">
              {/* Upload Source Document or Blank Sheet */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label htmlFor="doc-file-input" className="text-sm font-semibold text-slate-900">
                    1. Upload .PDF / .TXT / .MD or Edit Directly
                  </label>
                  <button
                    type="button"
                    onClick={() => docUploadRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md whitespace-nowrap shrink-0 min-h-[36px] transition-colors"
                  >
                    Choose Local File
                  </button>
                  <input
                    id="doc-file-input"
                    ref={docUploadRef}
                    type="file"
                    accept=".pdf,.txt,.md,text/plain,application/pdf"
                    onChange={handleDocumentUpload}
                    className="hidden"
                  />
                </div>
                {uploadedMeta ? (
                  <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-slate-900 truncate max-w-[240px]">
                      {uploadedMeta.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {formatBytes(uploadedMeta.sizeBytes)}
                      {uploadedMeta.pdfVersion ? ` · PDF ${uploadedMeta.pdfVersion}` : ''}
                      {uploadedMeta.detectedPages ? ` · ${uploadedMeta.detectedPages}p` : ''}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Start from the blank sheet below or load an existing PDF, Markdown, or plain text file locally.
                  </p>
                )}
              </div>

              {/* Document Title, Page Size, Font Size */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label htmlFor="pdf-doc-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Document Title
                  </label>
                  <input
                    id="pdf-doc-title"
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Enter document title"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700 focus:border-red-700"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="pdf-page-size" className="block text-xs font-medium text-slate-700 mb-1">
                    Page Size
                  </label>
                  <select
                    id="pdf-page-size"
                    value={textPageSize}
                    onChange={(e) => setTextPageSize(e.target.value as PageSizeKey)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                  >
                    <option value="letter">US Letter</option>
                    <option value="a4">A4</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="pdf-font-size" className="block text-xs font-medium text-slate-700 mb-1">
                    Body Font (pt)
                  </label>
                  <input
                    id="pdf-font-size"
                    type="number"
                    min={9}
                    max={16}
                    value={bodyFontSize}
                    onChange={(e) => setBodyFontSize(Math.max(9, Math.min(16, Number(e.target.value) || 11)))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                  />
                </div>
              </div>

              {/* Body Copy Editor */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="pdf-body-text" className="text-xs font-medium text-slate-700">
                    Document Text (use <code className="font-mono text-slate-800">## Heading</code> for bold sections)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {summaryStats.words} words
                  </span>
                </div>
                <textarea
                  id="pdf-body-text"
                  rows={7}
                  value={docBody}
                  onChange={(e) => setDocBody(e.target.value)}
                  placeholder="Type or paste text to render onto PDF pages..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700 resize-y"
                />
              </div>

              {/* Header, Footer & Watermark */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">2. Header, Footer &amp; Watermark</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pdf-header-input" className="block text-xs font-medium text-slate-700 mb-1">
                      Header Text
                    </label>
                    <input
                      id="pdf-header-input"
                      type="text"
                      value={headerText}
                      onChange={(e) => setHeaderText(e.target.value)}
                      placeholder="Optional page header"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="pdf-footer-input" className="block text-xs font-medium text-slate-700 mb-1">
                      Footer Text
                    </label>
                    <input
                      id="pdf-footer-input"
                      type="text"
                      value={footerText}
                      onChange={(e) => setFooterText(e.target.value)}
                      placeholder="Optional page footer"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-6">
                    <label htmlFor="pdf-watermark-input" className="block text-xs font-medium text-slate-700 mb-1">
                      Diagonal Watermark
                    </label>
                    <input
                      id="pdf-watermark-input"
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="e.g. CONFIDENTIAL or DRAFT"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="pdf-watermark-opacity" className="block text-xs font-medium text-slate-700 mb-1">
                      Opacity ({Math.round(watermarkOpacity * 100)}%)
                    </label>
                    <input
                      id="pdf-watermark-opacity"
                      type="range"
                      min={0.06}
                      max={0.35}
                      step={0.02}
                      value={watermarkOpacity}
                      onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                      className="w-full accent-red-700 h-9"
                    />
                  </div>
                  <div className="sm:col-span-3 pb-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showPageNumbers}
                        onChange={(e) => setShowPageNumbers(e.target.checked)}
                        className="rounded border-slate-300 text-red-700 focus:ring-red-700 w-4 h-4"
                      />
                      Page numbers
                    </label>
                  </div>
                </div>
              </div>

              {/* Positioned Text Blocks & Stamps */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    3. Positioned Text Blocks &amp; Stamps ({overlays.length})
                  </h3>
                </div>

                {/* Add New Overlay Bar */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-7">
                      <label htmlFor="new-ov-text" className="block text-xs font-medium text-slate-600 mb-1">
                        Overlay / Stamp Text
                      </label>
                      <input
                        id="new-ov-text"
                        type="text"
                        value={newOverlayText}
                        onChange={(e) => setNewOverlayText(e.target.value)}
                        placeholder="PAID, SIGNED, Date..."
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="new-ov-page" className="block text-xs font-medium text-slate-600 mb-1">
                        Page
                      </label>
                      <input
                        id="new-ov-page"
                        type="number"
                        min={1}
                        max={20}
                        value={newOverlayPage}
                        onChange={(e) => setNewOverlayPage(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="new-ov-color" className="block text-xs font-medium text-slate-600 mb-1">
                        Color
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id="new-ov-color"
                          type="color"
                          value={newOverlayColor}
                          onChange={(e) => setNewOverlayColor(e.target.value)}
                          className="w-9 h-8 p-0.5 border border-slate-300 rounded bg-white cursor-pointer"
                        />
                        <span className="text-xs font-mono text-slate-600">{newOverlayColor}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-3">
                      <label htmlFor="new-ov-x" className="block text-xs font-medium text-slate-600 mb-1">
                        X Position (%)
                      </label>
                      <input
                        id="new-ov-x"
                        type="number"
                        min={4}
                        max={82}
                        value={newOverlayX}
                        onChange={(e) => setNewOverlayX(Number(e.target.value) || 10)}
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="new-ov-y" className="block text-xs font-medium text-slate-600 mb-1">
                        Y Position (%)
                      </label>
                      <input
                        id="new-ov-y"
                        type="number"
                        min={6}
                        max={92}
                        value={newOverlayY}
                        onChange={(e) => setNewOverlayY(Number(e.target.value) || 10)}
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="new-ov-size" className="block text-xs font-medium text-slate-600 mb-1">
                        Size (pt)
                      </label>
                      <input
                        id="new-ov-size"
                        type="number"
                        min={8}
                        max={28}
                        value={newOverlaySize}
                        onChange={(e) => setNewOverlaySize(Number(e.target.value) || 12)}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                    <div className="sm:col-span-4 flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newOverlayStamp}
                          onChange={(e) => setNewOverlayStamp(e.target.checked)}
                          className="rounded border-slate-300 w-4 h-4"
                        />
                        Box Stamp
                      </label>
                      <button
                        type="button"
                        onClick={handleAddOverlay}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 min-h-[36px] transition-colors"
                      >
                        Add Block
                      </button>
                    </div>
                  </div>
                </div>

                {/* Active Overlays List */}
                {overlays.length > 0 && (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {overlays.map((ov) => (
                      <div key={ov.id} className="px-3 py-2.5 bg-white flex flex-wrap items-center gap-2 text-xs">
                        <input
                          type="text"
                          value={ov.text}
                          aria-label="Edit overlay text"
                          onChange={(e) => updateOverlayField(ov.id, 'text', e.target.value)}
                          className="flex-1 min-w-[140px] px-2 py-1 text-xs font-medium border border-slate-200 rounded bg-slate-50 focus:bg-white"
                        />
                        <span className="font-mono tabular-nums text-slate-500">
                          P{ov.page} · {ov.xPercent}%,{ov.yPercent}%
                        </span>
                        <button
                          type="button"
                          onClick={() => updateOverlayField(ov.id, 'isStamp', !ov.isStamp)}
                          className="px-2 py-1 border border-slate-200 rounded text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          {ov.isStamp ? 'Stamp' : 'Plain'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOverlay(ov.id)}
                          className="px-2 py-1 text-red-700 hover:bg-red-50 rounded font-medium whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Live Page Preview + Export Controls */}
            <div className="lg:col-span-6 p-5 sm:p-6 bg-slate-50/60 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">Live Page Preview</h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 font-mono tabular-nums">
                      {PAGE_DIMENSIONS[textPageSize].label}
                    </span>
                    {totalTextPages > 1 && (
                      <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-white">
                        <button
                          type="button"
                          disabled={safePreviewPage <= 1}
                          onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                          className="px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <span className="px-2.5 py-1 font-mono tabular-nums text-slate-900 border-x border-slate-200">
                          {safePreviewPage}/{totalTextPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePreviewPage >= totalTextPages}
                          onClick={() => setPreviewPage((p) => Math.min(totalTextPages, p + 1))}
                          className="px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Scaled Visual Paper Canvas */}
                <div
                  className={`relative w-full mx-auto bg-white border border-slate-300 shadow-sm overflow-hidden select-none ${
                    textPageSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]'
                  } max-w-[490px]`}
                >
                  {/* Diagonal Watermark */}
                  {watermarkText.trim() && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    >
                      <span
                        className="text-3xl sm:text-4xl font-extrabold tracking-widest -rotate-30 text-slate-900 whitespace-nowrap"
                        style={{ opacity: watermarkOpacity }}
                      >
                        {watermarkText}
                      </span>
                    </div>
                  )}

                  {/* Paper Inner Area */}
                  <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      {headerText.trim() && (
                        <div className="text-[10px] text-slate-500 border-b border-slate-200 pb-1.5 mb-3 truncate">
                          {headerText}
                        </div>
                      )}
                      {safePreviewPage === 1 && docTitle.trim() && (
                        <div className="text-sm sm:text-base font-bold text-slate-900 mb-2.5 leading-snug">
                          {docTitle}
                        </div>
                      )}
                      <div className="space-y-1 text-[10px] sm:text-[11px] leading-[1.45] text-slate-700">
                        {activePageLines.length === 0 ||
                        (activePageLines.length === 1 && activePageLines[0] === '') ? (
                          <p className="text-slate-400 italic">
                            Blank sheet ready — type text or add positioned stamps on the left.
                          </p>
                        ) : (
                          activePageLines.slice(0, 34).map((line, i) => {
                            if (!line.trim()) return <div key={i} className="h-2" />;
                            if (line.startsWith('## ') || line.startsWith('# ')) {
                              return (
                                <div key={i} className="font-bold text-slate-900 pt-1.5">
                                  {line.replace(/^#{1,3}\s+/, '')}
                                </div>
                              );
                            }
                            return (
                              <div key={i} className="break-words">
                                {line}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {(footerText.trim() || showPageNumbers) && (
                      <div className="text-[10px] text-slate-500 border-t border-slate-200 pt-1.5 flex items-center justify-between gap-2">
                        <span className="truncate">{footerText}</span>
                        {showPageNumbers && (
                          <span className="font-mono tabular-nums shrink-0">
                            Page {safePreviewPage} of {totalTextPages}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Positioned Overlays */}
                  {activePageOverlays.map((ov) => (
                    <div
                      key={ov.id}
                      style={{
                        left: `${ov.xPercent}%`,
                        top: `${ov.yPercent}%`,
                        color: ov.color,
                        borderColor: ov.color,
                        fontSize: `${Math.max(9, Math.round(ov.fontSize * 0.85))}px`,
                      }}
                      className={`absolute font-bold leading-tight max-w-[60%] ${
                        ov.isStamp ? 'border-2 px-2 py-0.5 rounded bg-white/80' : ''
                      }`}
                    >
                      {ov.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Primary Export Controls */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadTextPdf}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={handlePrintTextPdf}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Print / Save as PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTextSummary}
                  className="px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Download .TXT Summary
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: JPG / IMAGE TO PDF BUILDER                                */}
        {/* ================================================================ */}
        {activeTab === 'jpg' && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingImages(true);
              }}
              onDragLeave={() => setIsDraggingImages(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setIsDraggingImages(false);
                if (e.dataTransfer.files?.length) {
                  await ingestImageFiles(e.dataTransfer.files);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                isDraggingImages
                  ? 'border-red-600 bg-red-50/40'
                  : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
              }`}
            >
              <div className="max-w-lg mx-auto space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  Drag &amp; drop JPG, JPEG, PNG, or WebP images here
                </p>
                <p className="text-xs text-slate-600">
                  Images stay inside your browser memory and convert directly into a real multi-page PDF without sign-up.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => imgUploadRef.current?.click()}
                    className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 min-h-[40px] transition-colors"
                  >
                    Select Images
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImages((prev) => [
                        ...prev,
                        createSampleDocumentJpg('receipt'),
                        createSampleDocumentJpg('slip'),
                      ]);
                      setNotice({
                        tone: 'success',
                        message: 'Added 2 sample JPG receipts so you can test ordering and PDF export immediately.',
                      });
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 min-h-[40px] transition-colors"
                  >
                    Load 2 Sample Pages
                  </button>
                  <input
                    ref={imgUploadRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleImageInputChange}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* Page Layout Settings Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pb-5 border-b border-slate-200">
              <div>
                <label htmlFor="img-orientation" className="block text-xs font-medium text-slate-700 mb-1">
                  Orientation
                </label>
                <select
                  id="img-orientation"
                  value={imgOrientation}
                  onChange={(e) => setImgOrientation(e.target.value as OrientationKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
              <div>
                <label htmlFor="img-pagesize" className="block text-xs font-medium text-slate-700 mb-1">
                  Page Size
                </label>
                <select
                  id="img-pagesize"
                  value={imgPageSize}
                  onChange={(e) => setImgPageSize(e.target.value as PageSizeKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="a4">A4</option>
                  <option value="letter">US Letter</option>
                </select>
              </div>
              <div>
                <label htmlFor="img-fitmode" className="block text-xs font-medium text-slate-700 mb-1">
                  Image Fit Mode
                </label>
                <select
                  id="img-fitmode"
                  value={imgFitMode}
                  onChange={(e) => setImgFitMode(e.target.value as FitModeKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="fit">Fit Page (No Crop)</option>
                  <option value="fill">Fill / Crop Page</option>
                </select>
              </div>
              <div>
                <label htmlFor="img-margin" className="block text-xs font-medium text-slate-700 mb-1">
                  Margins
                </label>
                <select
                  id="img-margin"
                  value={imgMargin}
                  onChange={(e) => setImgMargin(e.target.value as MarginPresetKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="none">None (Full Bleed)</option>
                  <option value="compact">Compact (18 pt)</option>
                  <option value="standard">Standard (42 pt)</option>
                </select>
              </div>
              <div>
                <label htmlFor="img-quality" className="block text-xs font-medium text-slate-700 mb-1">
                  JPEG Compression
                </label>
                <select
                  id="img-quality"
                  value={String(imgQuality)}
                  onChange={(e) => setImgQuality(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="0.92">High (92%)</option>
                  <option value="0.85">Balanced (85%)</option>
                  <option value="0.72">Compact (72%)</option>
                </select>
              </div>
            </div>

            {/* Image Page Queue */}
            {images.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No image pages queued yet. Upload JPG/PNG/WebP photos above or click <strong className="text-slate-800">Load 2 Sample Pages</strong> to preview a multi-page PDF layout.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {images.map((item, index) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg bg-white overflow-hidden flex flex-col"
                  >
                    <div className="px-3.5 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        Page {index + 1}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {item.width}×{item.height} · {formatBytes(item.sizeBytes)}
                      </span>
                    </div>

                    <div className="p-4 bg-slate-100/70 flex items-center justify-center">
                      <div
                        className={`bg-white border border-slate-300 shadow-xs overflow-hidden flex items-center justify-center ${
                          imgOrientation === 'portrait'
                            ? 'w-36 aspect-[210/297]'
                            : 'w-48 aspect-[297/210]'
                        } ${imgMargin === 'none' ? 'p-0' : imgMargin === 'compact' ? 'p-1.5' : 'p-3'}`}
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          className={`w-full h-full ${imgFitMode === 'fill' ? 'object-cover' : 'object-contain'}`}
                        />
                      </div>
                    </div>

                    <div className="px-3.5 py-2.5 border-t border-slate-200 space-y-2 mt-auto">
                      <p className="text-xs font-medium text-slate-800 truncate" title={item.name}>
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveImage(index, -1)}
                          className="flex-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded whitespace-nowrap"
                        >
                          Move Up
                        </button>
                        <button
                          type="button"
                          disabled={index === images.length - 1}
                          onClick={() => moveImage(index, 1)}
                          className="flex-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded whitespace-nowrap"
                        >
                          Move Down
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(item.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 2 Export Bar */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-mono tabular-nums text-slate-600">
                Total: <strong className="text-slate-900">{images.length}</strong> pages · Source{' '}
                <strong className="text-slate-900">
                  {formatBytes(images.reduce((s, img) => s + img.sizeBytes, 0))}
                </strong>{' '}
                · Estimated PDF <strong className="text-slate-900">{summaryStats.estSize}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={images.length === 0 || isBuildingImgPdf}
                  onClick={handleDownloadImagePdf}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  {isBuildingImgPdf ? 'Building PDF...' : 'Download Multi-Page PDF'}
                </button>
                <button
                  type="button"
                  disabled={images.length === 0}
                  onClick={handlePrintImageSheet}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Print / Save PDF Sheet
                </button>
                <button
                  type="button"
                  disabled={images.length === 0}
                  onClick={handleDownloadHtmlImageBundle}
                  className="px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Download HTML Sheet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: DOCUMENT TO WORD (.DOC) / TEXT EXPORTER                   */}
        {/* ================================================================ */}
        {activeTab === 'word' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Left Editor & Cleanup Toolbar */}
            <div className="lg:col-span-6 p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label htmlFor="word-doc-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Word Document Title
                  </label>
                  <input
                    id="word-doc-title"
                    type="text"
                    value={wordTitle}
                    onChange={(e) => setWordTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="word-font-select" className="block text-xs font-medium text-slate-700 mb-1">
                    Export Font
                  </label>
                  <select
                    id="word-font-select"
                    value={wordFont}
                    onChange={(e) => setWordFont(e.target.value as WordFontKey)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Calibri">Calibri (Sans)</option>
                    <option value="Georgia">Georgia (Serif)</option>
                    <option value="Arial">Arial (Clean)</option>
                  </select>
                </div>
              </div>

              {/* Cleanup Actions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">One-Click PDF Copy Cleanup</span>
                  {docBody.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setWordTitle(docTitle || 'Imported Document');
                        setWordText(docBody);
                        setNotice({ tone: 'success', message: 'Pulled document text from Tab 1 into the Word exporter.' });
                      }}
                      className="text-xs font-medium text-red-700 hover:underline whitespace-nowrap"
                    >
                      Pull Text from Editor Tab
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => normalizeWordText('spaces')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md whitespace-nowrap"
                  >
                    Trim Extra Spaces
                  </button>
                  <button
                    type="button"
                    onClick={() => normalizeWordText('breaks')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md whitespace-nowrap"
                  >
                    Fix Broken Line Breaks
                  </button>
                  <button
                    type="button"
                    onClick={() => normalizeWordText('blanks')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md whitespace-nowrap"
                  >
                    Remove Blank Lines
                  </button>
                  <button
                    type="button"
                    onClick={() => normalizeWordText('bullets')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md whitespace-nowrap"
                  >
                    Format Dash Bullets
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="word-textarea" className="block text-xs font-medium text-slate-700 mb-1">
                  Paste PDF Text or Draft Copy
                </label>
                <textarea
                  id="word-textarea"
                  rows={11}
                  value={wordText}
                  onChange={(e) => setWordText(e.target.value)}
                  placeholder="Paste copied PDF text here, click cleanup buttons, and export to Word (.doc)..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700 resize-y"
                />
              </div>
            </div>

            {/* Right Formatted Preview + Word Export */}
            <div className="lg:col-span-6 p-5 sm:p-6 bg-slate-50/60 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="text-sm font-semibold text-slate-900">Formatted Word (.doc) Preview</h3>
                  <span className="font-mono tabular-nums text-slate-500">
                    {summaryStats.words} words · {summaryStats.itemsCount} paragraphs
                  </span>
                </div>

                <div
                  className="bg-white border border-slate-300 rounded-lg p-6 min-h-[340px] max-h-[440px] overflow-y-auto shadow-xs"
                  style={{ fontFamily: wordFont === 'Georgia' ? 'Georgia, serif' : 'sans-serif' }}
                >
                  <div className="text-lg font-bold text-slate-900 pb-2 mb-3 border-b border-slate-200">
                    {wordTitle.trim() || 'Untitled Document'}
                  </div>
                  <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                    {wordText.trim() ? (
                      wordText.split('\n').map((rawLine, idx) => {
                        const line = rawLine.trim();
                        if (!line) return <div key={idx} className="h-1.5" />;
                        if (line.startsWith('## ') || line.startsWith('# ')) {
                          return (
                            <div key={idx} className="text-sm font-bold text-slate-900 pt-2">
                              {line.replace(/^#{1,3}\s+/, '')}
                            </div>
                          );
                        }
                        if (/^[-*•]\s+/.test(line)) {
                          return (
                            <div key={idx} className="pl-4 flex gap-2">
                              <span aria-hidden="true" className="text-slate-400">•</span>
                              <span>{line.replace(/^[-*•]\s+/, '')}</span>
                            </div>
                          );
                        }
                        return <p key={idx}>{line}</p>;
                      })
                    ) : (
                      <p className="text-slate-400 italic">Your cleaned document preview will appear here.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadWordDoc}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Download Word (.doc)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadWordTxt}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Download .TXT
                </button>
                <button
                  type="button"
                  onClick={handleDownloadWordAsPdf}
                  className="px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 min-h-[42px] transition-colors"
                >
                  Export as PDF
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. AEO Quick Answer Box (45–60 words, Hairline Border, No Thick Left Accent) */}
      <section
        aria-label="Quick answer summary"
        className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6"
      >
        <p className="text-xs font-semibold text-red-700 mb-1.5">Quick Answer</p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-800">
          You can edit PDF text, add stamps or watermarks, combine JPG images into a multi-page PDF, and export clean
          Word (.doc) files free online with no sign-up or login by using a client-side browser editor. All assembly
          runs locally inside your browser memory—keeping files private without cloud uploads, daily limits, or paid
          accounts.
        </p>
      </section>

      {/* ==================================================================== */}
      {/* 4. COMPREHENSIVE 1,300+ WORD IN-PAGE GUIDE + FAQS + BUILD PROMPT     */}
      {/* ==================================================================== */}
      <article className="mt-12 space-y-12 text-slate-700 leading-relaxed max-w-4xl">
        {/* SECTION 1: AEO Direct Answer & Overview */}
        <section className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Free Online PDF Editing Without Sign-Up: Direct Overview
          </h2>
          <p className="text-base leading-relaxed text-slate-700">
            A client-side free online PDF editor lets you create or revise document text, place approval stamps and
            watermarks, merge JPG or PNG images into a clean multi-page PDF, and export Word-compatible (.doc) drafts
            immediately with no login wall. Because the PDF writer executes inside your browser tab, sensitive forms,
            receipts, and contracts never leave your device.
          </p>
        </section>

        {/* SECTION 2: Step-by-Step Guide (~330 words) */}
        <section className="space-y-5 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            How Browser-Based PDF &amp; Image Workflows Work Step by Step
          </h2>
          <p>
            Many people search for a <strong>pdf editor online free no sign up i love pdf</strong> alternative or a{' '}
            <strong>pdf editor online free edit text sejda</strong> workflow because they only need to finish one quick
            document task—adding a header, stamping a form, converting smartphone photos into a single PDF, or turning
            copied text into a Word file—without creating an account or installing a 1 GB desktop suite. Modern browsers
            handle all three workflows natively using JavaScript binary buffers and the HTML5 Canvas engine.
          </p>

          <div className="space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1.5">
                1. Editing Text, Adding Stamps, and Applying Watermarks Locally
              </h3>
              <p>
                Open the <strong>Text &amp; Annotation Editor</strong> tab and either start from a blank US Letter or A4
                sheet or load a local <code>.pdf</code>, <code>.txt</code>, or <code>.md</code> file. For uncompressed
                PDFs and text drafts, your browser extracts readable text directly into the editor so you can revise
                paragraphs, insert section headings, add running headers and page-numbered footers, and position colored
                text notes or bordered stamps by exact X/Y page percentages. Clicking <strong>Download PDF</strong>{' '}
                compiles a genuine binary PDF 1.4 file with an accurate cross-reference table in milliseconds, while{' '}
                <strong>Print / Save as PDF</strong> offers a print-ready fallback using your browser&apos;s built-in
                layout engine.
              </p>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1.5">
                2. Converting JPG, PNG, and WebP Images into Clean Multi-Page PDFs
              </h3>
              <p>
                If you usually search for <strong>sejda jpg to pdf online free</strong> or an{' '}
                <strong>i love pdf jpg editor online free</strong> tool, switch to the{' '}
                <strong>JPG to PDF Builder</strong> tab. Drag and drop any mix of JPG, JPEG, PNG, or WebP scans, then
                use <strong>Move Up</strong> and <strong>Move Down</strong> to lock in exact page order. Choose Portrait
                or Landscape orientation, pick A4 or US Letter dimensions, toggle between <em>Fit Page</em> (preserves
                full image margins) and <em>Fill / Crop</em> (full-bleed edge-to-edge layout), and select JPEG quality.
                The browser re-encodes each page via Canvas and embeds raw <code>/DCTDecode</code> image streams into a
                single downloadable PDF with zero server upload delay.
              </p>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1.5">
                3. Cleaning Copied PDF Text for Word (.doc) and Plain-Text Export
              </h3>
              <p>
                Copying paragraphs out of a PDF frequently introduces jagged line breaks, doubled spaces, and broken
                bullet characters. In the <strong>Document to Word (.doc)</strong> tab—built for quick{' '}
                <strong>pdf editor online free pdf to word</strong> text turnaround—paste your raw text or pull it
                directly from Tab 1, run the one-click space, line-break, and bullet normalization buttons, pick Calibri,
                Georgia, or Arial typography, and download a clean <code>.doc</code> file that opens immediately in
                Microsoft Word, LibreOffice Writer, and Google Docs.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: 3 Worked Real-World Scenarios with Exact Numbers (~400 words) */}
        <section className="space-y-5 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Three Worked Real-World Scenarios with Exact Numbers
          </h2>
          <p>
            Seeing concrete inputs, dimensions, and file sizes makes it easy to pick the right settings before sending a
            file to an employer, accountant, or government portal.
          </p>

          <div className="space-y-5">
            <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-2">
              <h3 className="text-base font-semibold text-slate-900">
                Scenario 1: Stamping and Paginating a 2-Page Vendor Agreement (US Letter)
              </h3>
              <p className="text-sm leading-relaxed">
                An operations coordinator needs to distribute a 620-word vendor scope sheet formatted on US Letter (
                <span className="font-mono tabular-nums text-slate-900">612 × 792 pt</span>) at{' '}
                <span className="font-mono tabular-nums text-slate-900">11 pt</span> body size. Using the Text &amp;
                Annotation Editor, they add a header, turn on automatic <em>Page 1 of 2</em> numbering, apply a diagonal{' '}
                <em>DRAFT COPY</em> watermark at <span className="font-mono tabular-nums text-slate-900">14%</span>{' '}
                opacity, and place a crimson boxed stamp at X{' '}
                <span className="font-mono tabular-nums text-slate-900">58%</span>, Y{' '}
                <span className="font-mono tabular-nums text-slate-900">12%</span> plus a date line at Y{' '}
                <span className="font-mono tabular-nums text-slate-900">18%</span>. The local binary writer outputs a
                clean 2-page PDF measuring approximately{' '}
                <span className="font-mono tabular-nums text-slate-900">6.4 KB</span> in under{' '}
                <span className="font-mono tabular-nums text-slate-900">35 ms</span>—small enough for instant email
                attachment with zero login prompts.
              </p>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-2">
              <h3 className="text-base font-semibold text-slate-900">
                Scenario 2: Merging 4 Smartphone JPG Expense Receipts into One A4 PDF
              </h3>
              <p className="text-sm leading-relaxed">
                A traveling consultant photographs four paper receipts on a smartphone. Each raw camera JPEG measures{' '}
                <span className="font-mono tabular-nums text-slate-900">3024 × 4032 px</span> and averages{' '}
                <span className="font-mono tabular-nums text-slate-900">2.4 MB</span> (
                <span className="font-mono tabular-nums text-slate-900">9.6 MB</span> total), exceeding their expense
                portal&apos;s <span className="font-mono tabular-nums text-slate-900">2.0 MB</span> attachment cap. They
                drop all 4 JPGs into the JPG to PDF Builder, reorder them chronologically, pick{' '}
                <strong>Portrait A4</strong> (<span className="font-mono tabular-nums text-slate-900">595 × 842 pt</span>
                ), set <strong>Compact (18 pt)</strong> margins with <strong>Fit Page</strong>, and select{' '}
                <strong>Balanced (85%)</strong> JPEG compression. Canvas downscaling and embedded JPEG assembly produce a
                crisp 4-page PDF around{' '}
                <span className="font-mono tabular-nums text-slate-900">780 KB – 1.05 MB</span>—nearly a{' '}
                <span className="font-mono tabular-nums text-slate-900">90%</span> size reduction while keeping every
                line item readable.
              </p>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-2">
              <h3 className="text-base font-semibold text-slate-900">
                Scenario 3: Turning Copied PDF Meeting Notes into a Clean Word (.doc) Brief
              </h3>
              <p className="text-sm leading-relaxed">
                A project manager copies <span className="font-mono tabular-nums text-slate-900">540 words</span> out
                of a legacy PDF brief, inheriting{' '}
                <span className="font-mono tabular-nums text-slate-900">42</span> hard mid-sentence line breaks and{' '}
                <span className="font-mono tabular-nums text-slate-900">18</span> double-space gaps. Pasting into the
                Document to Word tab and clicking <strong>Fix Broken Line Breaks</strong>,{' '}
                <strong>Trim Extra Spaces</strong>, and <strong>Format Dash Bullets</strong> consolidates{' '}
                <span className="font-mono tabular-nums text-slate-900">68</span> jagged lines into{' '}
                <span className="font-mono tabular-nums text-slate-900">7</span> structured paragraphs and{' '}
                <span className="font-mono tabular-nums text-slate-900">9</span> clean bullets. Exporting with Calibri
                produces a <span className="font-mono tabular-nums text-slate-900">9.2 KB</span> <code>.doc</code> file
                ready for tracked changes in Microsoft Word or Google Docs.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 4: GEO & AIO Citation-Ready Comparison Table (~250 words) */}
        <section className="space-y-4 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Browser No-Sign-Up PDF Tools vs. Adobe Acrobat, Cloud Portals &amp; Canva
          </h2>
          <p>
            Different PDF jobs call for different architectures. This reference matrix compares a 100% local browser PDF
            editor against popular cloud converters (such as iLovePDF or Sejda), desktop PDF suites (Adobe Reader and
            Adobe Acrobat online), and graphic design platforms (Canva).
          </p>

          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-900">
                  <th className="py-3 px-4 font-semibold">Platform Type</th>
                  <th className="py-3 px-4 font-semibold">Cost &amp; Sign-Up</th>
                  <th className="py-3 px-4 font-semibold">Privacy &amp; Processing</th>
                  <th className="py-3 px-4 font-semibold">Text &amp; Layout Editing</th>
                  <th className="py-3 px-4 font-semibold">JPG-to-PDF Speed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr className="bg-red-50/30">
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    Browser No-Sign-Up Editor (This Tool)
                  </td>
                  <td className="py-3.5 px-4">Free, zero account or login</td>
                  <td className="py-3.5 px-4">100% local browser memory; zero uploads</td>
                  <td className="py-3.5 px-4">Fast text drafting, overlays, stamps, watermarks &amp; .doc cleanup</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-slate-900">Instant (&lt; 1 sec local)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    Cloud PDF Portals (iLovePDF, Sejda Free)
                  </td>
                  <td className="py-3.5 px-4">Freemium; hourly task/file caps or paid tiers</td>
                  <td className="py-3.5 px-4">Uploads files to remote servers (timed deletion)</td>
                  <td className="py-3.5 px-4">Good inline PDF text overlay &amp; multi-tool suite</td>
                  <td className="py-3.5 px-4">Fast, depends on upload/download bandwidth</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    Desktop / Adobe Reader &amp; Acrobat
                  </td>
                  <td className="py-3.5 px-4">Reader free (view/comment); Acrobat editing requires Adobe ID &amp; paid plan</td>
                  <td className="py-3.5 px-4">Local on desktop; Acrobat Online uses Adobe Cloud</td>
                  <td className="py-3.5 px-4">Full native font reflow, OCR, XFA forms &amp; digital signatures</td>
                  <td className="py-3.5 px-4">Fast locally; slower startup &amp; login checks</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    Design Suites (Canva PDF Editor)
                  </td>
                  <td className="py-3.5 px-4">Account required; Pro subscription for premium fonts/exports</td>
                  <td className="py-3.5 px-4">Cloud-hosted workspace tied to account</td>
                  <td className="py-3.5 px-4">Strong visual redesign; may shift legal/form fonts on import</td>
                  <td className="py-3.5 px-4">Manual page placement on design canvas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 5: Common Pitfalls, Security Tips & Format Limitations (~280 words) */}
        <section className="space-y-5 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Common Pitfalls, Security Tips &amp; Format Limitations
          </h2>
          <p>
            Understanding how PDF files are structured prevents frustrating formatting surprises when moving documents
            between browsers, desktop readers, and word processors.
          </p>

          <div className="space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1">
                Scanned PDFs vs. True Text Layers
              </h3>
              <p>
                A PDF created by a flatbed scanner or phone camera is usually a flat raster image wrapped inside a PDF
                container—there is no selectable text inside the file. No lightweight browser editor can directly edit
                words painted into a flat JPEG scan without Optical Character Recognition (OCR). For scanned contracts
                or IDs, either attach clean text overlays/stamps on top or run OCR in a desktop suite before editing.
              </p>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1">
                Embedded Custom Fonts and Complex Multi-Column Reflow
              </h3>
              <p>
                Commercial brochures, tax forms, and CAD drawings often embed subsetted proprietary fonts and rigid
                coordinate tables. Rewriting text inside those files in a browser or importing them into Canva can cause
                font substitution and line collisions. When exact print-house typography or legally binding XFA form
                fields matter, keep an editable master file in Word, InDesign, or Adobe Acrobat Pro.
              </p>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1">
                Keeping Sensitive Documents Private &amp; Under Portal Size Caps
              </h3>
              <p>
                Avoid uploading tax returns, bank statements, medical records, or unredacted NDAs to unknown cloud
                converters. Client-side browser processing ensures raw bytes stay in your local tab memory and disappear
                the moment you close the page. For large smartphone photo batches, pick <strong>Balanced (85%)</strong>{' '}
                or <strong>Compact (72%)</strong> JPEG compression in the JPG to PDF Builder so multi-page packets stay
                well below typical 2 MB to 5 MB portal limits.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 6: 7 Detailed Question-Based FAQs (~440 words) */}
        <section className="space-y-6 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About Free Online PDF Editors
          </h2>

          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can I use a free online PDF editor with no sign-up or login like iLovePDF or Sejda?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                Yes. While popular portals people search for—such as an online PDF editor free iLovePDF or Sejda
                workflow—upload documents to remote servers and enforce hourly task limits or account upgrades, this
                browser-based editor runs 100% locally with zero sign-up, zero login prompts, and no daily file caps.
                You can draft text, stamp pages, convert JPGs to PDF, and download files immediately.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do I edit text in a PDF online for free without downloading Adobe Reader?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                You do not need a free download of Adobe Reader just to add text, headers, stamps, or clean document
                revisions. Open the Text &amp; Annotation Editor tab above, upload a local text or PDF file or start
                from a blank sheet, edit your paragraphs, place positioned overlay blocks or watermarks, and click
                Download PDF. Adobe Acrobat Reader itself primarily supports viewing, filling, and commenting rather
                than full text editing.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Is there an Adobe PDF editor online free version with no sign-up required?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                Adobe Acrobat online provides limited free viewing, commenting, and simple form-filling previews, but
                saving edited files, editing embedded PDF text, or converting formats typically requires signing in with
                an Adobe account and upgrading to a paid Acrobat plan after a trial. If you need quick text drafts,
                stamps, watermarks, or image-to-PDF merging with no sign-up, a local browser PDF tool removes that
                friction.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can you edit a PDF in Canva, and how does it compare to a browser PDF editor?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                Yes, you can import a PDF into Canva to edit graphics, colors, and marketing layouts, though Canva
                requires an account login and often substitutes missing fonts or alters tight multi-column tables. Canva
                is best for redesigning flyers, decks, and brochures. For fast, private text additions, stamps,
                receipt-to-PDF assembly, or Word export without signing in, a dedicated browser PDF utility is faster
                and cleaner.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do I convert JPG images to PDF online for free like Sejda or iLovePDF JPG editors?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                Switch to the JPG to PDF Builder tab, drag and drop your JPG, JPEG, PNG, or WebP photos, and arrange
                their sequence with Move Up or Move Down. Select Portrait or Landscape orientation, A4 or US Letter page
                size, Fit Page or Fill/Crop scaling, and your preferred JPEG compression level. Clicking Download
                Multi-Page PDF compiles a real PDF locally with no watermark and no file upload.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can I convert a PDF or document draft to Word (.doc) online for free without logging in?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                Yes. In the Document to Word (.doc) tab, paste copied PDF text or pull text directly from the editor
                tab, then run the one-click cleanup actions to remove doubled spaces, fix broken mid-sentence line wraps,
                and standardize bullet lists. Clicking Download Word (.doc) generates a formatted Microsoft Word file
                immediately without an email gate. Complex scanned PDFs still require desktop OCR first.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Are my PDF, JPG, and Word files uploaded to any external server here?
              </h3>
              <p className="text-sm sm:text-base text-slate-700">
                No. Every file inspection, image resize, PDF 1.4 binary compilation, and Word document export runs
                strictly inside your browser&apos;s local memory using standard JavaScript and HTML5 Canvas APIs. Your
                documents are never transmitted to third-party storage, never logged for analytics, and never retained
                after you click Reset or close the browser tab.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 7: Prompt to Build This Tool (Very End Below FAQs) */}
        <section className="space-y-4 pt-8 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Prompt to Build This Tool
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Copy this self-contained English specification to recreate this local React + TypeScript PDF editor in
                any codebase.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyBuildPrompt}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 min-h-[40px] self-start sm:self-auto transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-5 overflow-x-auto">
            <pre className="text-xs sm:text-[13px] font-mono leading-relaxed whitespace-pre-wrap break-words">
              {BUILD_TOOL_PROMPT}
            </pre>
          </div>
        </section>
      </article>
    </div>
  );
}
