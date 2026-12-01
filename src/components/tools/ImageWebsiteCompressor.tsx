import React, { useState, useEffect, useRef } from 'react';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';
type PresetId = 'email-200kb' | 'portal-100kb' | 'web-hero' | 'web-thumb' | 'custom';
type ActiveTab = 'image' | 'code';
type CodeLanguage = 'html' | 'css' | 'js';
type PreviewMode = 'split' | 'side-by-side';

interface CompressionPreset {
  id: PresetId;
  name: string;
  summary: string;
  format: OutputFormat;
  quality: number;
  useTargetKB: boolean;
  targetKB: number;
  maxWidth: number | null;
}

interface CompressionSettings {
  presetId: PresetId;
  format: OutputFormat;
  quality: number;
  useTargetKB: boolean;
  targetKB: number;
  maxWidth: number | null;
}

interface ImageResultItem {
  id: string;
  file: File;
  originalName: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  originalUrl: string;
  compressedUrl: string;
  compressedBlob: Blob | null;
  compressedSize: number;
  compressedWidth: number;
  compressedHeight: number;
  outputFormat: OutputFormat;
  appliedQuality: number;
  targetHit: boolean | null;
  status: 'processing' | 'done' | 'error';
  errorMessage?: string;
}

interface LoadedImage {
  img: HTMLImageElement;
  objectUrl: string;
  width: number;
  height: number;
}

const PRESETS: CompressionPreset[] = [
  {
    id: 'email-200kb',
    name: 'Email Attachment Ready',
    summary: 'Target ≤ 200 KB · Max 1200px · JPEG',
    format: 'image/jpeg',
    quality: 82,
    useTargetKB: true,
    targetKB: 200,
    maxWidth: 1200,
  },
  {
    id: 'portal-100kb',
    name: 'Strict Form / Portal Upload',
    summary: 'Target ≤ 100 KB · Max 1000px · JPEG',
    format: 'image/jpeg',
    quality: 78,
    useTargetKB: true,
    targetKB: 100,
    maxWidth: 1000,
  },
  {
    id: 'web-hero',
    name: 'Website Hero / Blog Image',
    summary: 'WebP · 80% Quality · Max 1600px',
    format: 'image/webp',
    quality: 80,
    useTargetKB: false,
    targetKB: 150,
    maxWidth: 1600,
  },
  {
    id: 'web-thumb',
    name: 'Website Thumbnail / Product Card',
    summary: 'WebP · 75% Quality · Max 600px',
    format: 'image/webp',
    quality: 75,
    useTargetKB: false,
    targetKB: 60,
    maxWidth: 600,
  },
  {
    id: 'custom',
    name: 'Custom Quality & Max Width',
    summary: 'Manual format, slider & KB cap',
    format: 'image/webp',
    quality: 80,
    useTargetKB: false,
    targetKB: 200,
    maxWidth: 1920,
  },
];

const DIMENSION_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Original', value: null },
  { label: '1920px', value: 1920 },
  { label: '1600px', value: 1600 },
  { label: '1200px', value: 1200 },
  { label: '1000px', value: 1000 },
  { label: '800px', value: 800 },
  { label: '600px', value: 600 },
];

const FORMAT_OPTIONS: { label: string; ext: string; value: OutputFormat }[] = [
  { label: 'WebP', ext: 'webp', value: 'image/webp' },
  { label: 'JPEG', ext: 'jpg', value: 'image/jpeg' },
  { label: 'PNG', ext: 'png', value: 'image/png' },
];

const SAMPLE_CODE: Record<CodeLanguage, string> = {
  html: `<!doctype html>
<html lang="en">
  <!-- Main hero banner for product landing page -->
  <head>
    <meta charset="UTF-8" />
    <title>Fast Web Asset</title>
    <style>
      .hero-box {
        display: flex;
        padding: 32px 24px;
        background-color: #ffffff;
      }
    </style>
  </head>
  <body>
    <section class="hero-box">
      <h2>Faster Core Web Vitals</h2>
      <p>Optimize images and inline assets before deployment.</p>
    </section>
  </body>
</html>`,
  css: `/* Primary layout grid and typography spacing */
.hero-section {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
  padding: 48px 32px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
}

.hero-section h2 {
  font-size: 2rem;
  line-height: 1.25;
  color: #0f172a;
  margin-bottom: 12px;
}`,
  js: `// Calculate Core Web Vitals image budget before upload
export function checkAssetBudget(bytes, maxKb = 150) {
  const sizeKb = Math.round((bytes / 1024) * 10) / 10;
  const endpoint = "https://toolgearz.online/api/budget";
  if (sizeKb <= maxKb) {
    return { ok: true, sizeKb, endpoint };
  }
  /* Suggest WebP re-encoding when payload exceeds cap */
  return { ok: false, sizeKb, overByKb: Number((sizeKb - maxKb).toFixed(1)) };
}`,
};

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function getExtension(format: OutputFormat): string {
  if (format === 'image/webp') return 'webp';
  if (format === 'image/jpeg') return 'jpg';
  return 'png';
}

function getFormatShortLabel(format: OutputFormat): string {
  if (format === 'image/webp') return 'WebP';
  if (format === 'image/jpeg') return 'JPEG';
  return 'PNG';
}

function buildOutputFilename(originalName: string, format: OutputFormat, targetKB: number | null): string {
  const base = originalName.replace(/\.[^/.]+$/, '');
  const ext = getExtension(format);
  const suffix = targetKB ? `-${targetKB}kb` : '-compressed';
  return `${base}${suffix}.${ext}`;
}

function loadImageFromFile(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        img,
        objectUrl,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to decode image file. Please verify it is a valid JPG, PNG, or WebP.'));
    };
    img.src = objectUrl;
  });
}

function renderToCanvasBlob(
  img: HTMLImageElement,
  width: number,
  height: number,
  format: OutputFormat,
  quality01: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('HTML5 Canvas 2D context is unavailable in this browser.'));
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Browser failed to encode compressed image blob.'));
          return;
        }
        resolve(blob);
      },
      format,
      format === 'image/png' ? undefined : quality01
    );
  });
}

async function compressImageWithSettings(
  file: File,
  settings: CompressionSettings
): Promise<{
  blob: Blob;
  originalWidth: number;
  originalHeight: number;
  compressedWidth: number;
  compressedHeight: number;
  appliedQuality: number;
  targetHit: boolean | null;
}> {
  const loaded = await loadImageFromFile(file);
  try {
    const { img, width: origW, height: origH } = loaded;

    let baseW = origW;
    let baseH = origH;
    if (settings.maxWidth !== null && origW > settings.maxWidth) {
      baseW = settings.maxWidth;
      baseH = Math.max(1, Math.round((origH / origW) * settings.maxWidth));
    }

    if (!settings.useTargetKB || settings.targetKB <= 0) {
      const q01 = Math.min(1, Math.max(0.1, settings.quality / 100));
      const blob = await renderToCanvasBlob(img, baseW, baseH, settings.format, q01);
      return {
        blob,
        originalWidth: origW,
        originalHeight: origH,
        compressedWidth: baseW,
        compressedHeight: baseH,
        appliedQuality: settings.format === 'image/png' ? 100 : settings.quality,
        targetHit: null,
      };
    }

    const targetBytes = settings.targetKB * 1024;

    if (settings.format === 'image/png') {
      const scales = [1, 0.85, 0.72, 0.6, 0.48, 0.36, 0.25, 0.18];
      let lastBlob: Blob | null = null;
      let lastW = baseW;
      let lastH = baseH;

      for (const s of scales) {
        const w = Math.max(32, Math.round(baseW * s));
        const h = Math.max(32, Math.round(baseH * s));
        const blob = await renderToCanvasBlob(img, w, h, 'image/png', 1);
        lastBlob = blob;
        lastW = w;
        lastH = h;
        if (blob.size <= targetBytes) {
          return {
            blob,
            originalWidth: origW,
            originalHeight: origH,
            compressedWidth: w,
            compressedHeight: h,
            appliedQuality: 100,
            targetHit: true,
          };
        }
      }

      return {
        blob: lastBlob!,
        originalWidth: origW,
        originalHeight: origH,
        compressedWidth: lastW,
        compressedHeight: lastH,
        appliedQuality: 100,
        targetHit: lastBlob!.size <= targetBytes,
      };
    }

    // Lossy format (WebP or JPEG): binary search quality first, then scale down if needed
    const binarySearchAtDimensions = async (
      w: number,
      h: number,
      minQ: number,
      maxQ: number,
      iterations: number
    ): Promise<{ bestBlob: Blob; bestQ: number; fits: boolean }> => {
      const highBlob = await renderToCanvasBlob(img, w, h, settings.format, maxQ);
      if (highBlob.size <= targetBytes) {
        return { bestBlob: highBlob, bestQ: maxQ, fits: true };
      }

      const lowBlob = await renderToCanvasBlob(img, w, h, settings.format, minQ);
      if (lowBlob.size > targetBytes) {
        return { bestBlob: lowBlob, bestQ: minQ, fits: false };
      }

      let lo = minQ;
      let hi = maxQ;
      let bestBlob = lowBlob;
      let bestQ = minQ;

      for (let i = 0; i < iterations; i++) {
        const mid = (lo + hi) / 2;
        const midBlob = await renderToCanvasBlob(img, w, h, settings.format, mid);
        if (midBlob.size <= targetBytes) {
          bestBlob = midBlob;
          bestQ = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }

      return { bestBlob, bestQ, fits: true };
    };

    const primaryAttempt = await binarySearchAtDimensions(baseW, baseH, 0.12, 0.9, 7);
    if (primaryAttempt.fits) {
      return {
        blob: primaryAttempt.bestBlob,
        originalWidth: origW,
        originalHeight: origH,
        compressedWidth: baseW,
        compressedHeight: baseH,
        appliedQuality: Math.round(primaryAttempt.bestQ * 100),
        targetHit: true,
      };
    }

    const downScales = [0.85, 0.72, 0.6, 0.48, 0.36, 0.26, 0.18];
    let fallbackBlob = primaryAttempt.bestBlob;
    let fallbackW = baseW;
    let fallbackH = baseH;
    let fallbackQ = primaryAttempt.bestQ;

    for (const scale of downScales) {
      const w = Math.max(48, Math.round(baseW * scale));
      const h = Math.max(48, Math.round(baseH * scale));
      const attempt = await binarySearchAtDimensions(w, h, 0.14, 0.82, 6);
      fallbackBlob = attempt.bestBlob;
      fallbackW = w;
      fallbackH = h;
      fallbackQ = attempt.bestQ;
      if (attempt.fits) {
        return {
          blob: attempt.bestBlob,
          originalWidth: origW,
          originalHeight: origH,
          compressedWidth: w,
          compressedHeight: h,
          appliedQuality: Math.round(attempt.bestQ * 100),
          targetHit: true,
        };
      }
    }

    return {
      blob: fallbackBlob,
      originalWidth: origW,
      originalHeight: origH,
      compressedWidth: fallbackW,
      compressedHeight: fallbackH,
      appliedQuality: Math.round(fallbackQ * 100),
      targetHit: fallbackBlob.size <= targetBytes,
    };
  } finally {
    URL.revokeObjectURL(loaded.objectUrl);
  }
}

function minifyCss(input: string): string {
  let out = '';
  let i = 0;
  const n = input.length;
  let quote: string | null = null;
  let pendingSpace = false;

  while (i < n) {
    const ch = input[i];
    const next = input[i + 1];

    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += input[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") {
      if (pendingSpace && out.length > 0 && !'{}:;,>+~('.includes(out[out.length - 1])) {
        out += ' ';
      }
      pendingSpace = false;
      quote = ch;
      out += ch;
      i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(input[i] === '*' && input[i + 1] === '/')) {
        i++;
      }
      i += 2;
      continue;
    }

    if (/\s/.test(ch)) {
      pendingSpace = true;
      i++;
      continue;
    }

    if ('{}:;,>+~)'.includes(ch)) {
      if (ch === '}' && out.endsWith(';')) {
        out = out.slice(0, -1);
      }
      pendingSpace = false;
      out += ch;
      i++;
      continue;
    }

    if (pendingSpace && out.length > 0 && !'{}:;,>+~('.includes(out[out.length - 1])) {
      out += ' ';
    }
    pendingSpace = false;
    out += ch;
    i++;
  }

  return out.trim();
}

function minifyJs(input: string): string {
  let out = '';
  let i = 0;
  const n = input.length;
  let state: 'code' | 'single' | 'double' | 'template' | 'line_comment' | 'block_comment' | 'regex' = 'code';
  let pendingSpace = false;
  let pendingNewline = false;

  const isIdent = (c: string) => /[A-Za-z0-9_$]/.test(c);
  const regexAllowedAfter = new Set(['(', '[', '{', ',', ';', ':', '=', '!', '&', '|', '?', '+', '-', '*', '/', '%', '^', '~', '<', '>', '\n']);

  const lastNonSpaceChar = () => {
    for (let k = out.length - 1; k >= 0; k--) {
      if (out[k] !== ' ') return out[k];
    }
    return '';
  };

  while (i < n) {
    const ch = input[i];
    const next = input[i + 1];

    if (state === 'line_comment') {
      if (ch === '\n') {
        state = 'code';
        pendingNewline = true;
      }
      i++;
      continue;
    }

    if (state === 'block_comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        pendingSpace = true;
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (state === 'single' || state === 'double' || state === 'template') {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += input[i + 1];
        i += 2;
        continue;
      }
      if (
        (state === 'single' && ch === "'") ||
        (state === 'double' && ch === '"') ||
        (state === 'template' && ch === '`')
      ) {
        state = 'code';
      }
      i++;
      continue;
    }

    if (state === 'regex') {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += input[i + 1];
        i += 2;
        continue;
      }
      if (ch === '/') {
        state = 'code';
      }
      i++;
      continue;
    }

    // state === 'code'
    if (ch === '/' && next === '/') {
      state = 'line_comment';
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      state = 'block_comment';
      i += 2;
      continue;
    }
    if (ch === "'") {
      if (pendingSpace && isIdent(lastNonSpaceChar())) out += ' ';
      pendingSpace = false;
      pendingNewline = false;
      state = 'single';
      out += ch;
      i++;
      continue;
    }
    if (ch === '"') {
      if (pendingSpace && isIdent(lastNonSpaceChar())) out += ' ';
      pendingSpace = false;
      pendingNewline = false;
      state = 'double';
      out += ch;
      i++;
      continue;
    }
    if (ch === '`') {
      if (pendingSpace && isIdent(lastNonSpaceChar())) out += ' ';
      pendingSpace = false;
      pendingNewline = false;
      state = 'template';
      out += ch;
      i++;
      continue;
    }

    if (ch === '/') {
      const prev = lastNonSpaceChar();
      if (prev === '' || regexAllowedAfter.has(prev)) {
        if (pendingSpace && isIdent(prev)) out += ' ';
        pendingSpace = false;
        pendingNewline = false;
        state = 'regex';
        out += ch;
        i++;
        continue;
      }
    }

    if (ch === '\n' || ch === '\r') {
      pendingNewline = true;
      i++;
      continue;
    }

    if (ch === ' ' || ch === '\t') {
      pendingSpace = true;
      i++;
      continue;
    }

    const prevOut = out.length > 0 ? out[out.length - 1] : '';
    if (pendingNewline && prevOut && !'{[(,;:=+-*/%&|^~<>?!'.includes(prevOut) && !'}]);,'.includes(ch)) {
      out += isIdent(prevOut) && isIdent(ch) ? '\n' : '';
      if (out.endsWith(prevOut) && (prevOut === ')' || prevOut === ']' || prevOut === '"' || prevOut === "'" || prevOut === '`' || isIdent(prevOut)) && (isIdent(ch) || ch === '{' || ch === '[' || ch === '(')) {
        if (!out.endsWith('\n')) out += '\n';
      }
    } else if (pendingSpace && prevOut && isIdent(prevOut) && isIdent(ch)) {
      out += ' ';
    } else if (pendingSpace && ((prevOut === '+' && ch === '+') || (prevOut === '-' && ch === '-'))) {
      out += ' ';
    }

    pendingSpace = false;
    pendingNewline = false;
    out += ch;
    i++;
  }

  return out.trim();
}

function minifyHtml(input: string): string {
  const preserved: string[] = [];
  let working = input;

  // Preserve <pre> and <textarea> verbatim
  working = working.replace(/<(pre|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, (match) => {
    const idx = preserved.push(match) - 1;
    return `__PRESERVE_BLOCK_${idx}__`;
  });

  // Minify inline <style> blocks
  working = working.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, open, body, close) => {
    const idx = preserved.push(`${open}${minifyCss(body)}${close}`) - 1;
    return `__PRESERVE_BLOCK_${idx}__`;
  });

  // Minify inline <script> blocks (without src)
  working = working.replace(/(<script\b(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, open, body, close) => {
    const idx = preserved.push(`${open}${minifyJs(body)}${close}`) - 1;
    return `__PRESERVE_BLOCK_${idx}__`;
  });

  // Strip HTML comments (keep conditional comments)
  working = working.replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
  // Collapse inter-tag whitespace
  working = working.replace(/>\s+</g, '><');
  // Collapse internal whitespace runs
  working = working.replace(/\s{2,}/g, ' ').trim();

  preserved.forEach((block, idx) => {
    working = working.replace(`__PRESERVE_BLOCK_${idx}__`, block);
  });

  return working;
}

function createSamplePhotoBlob(): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas unavailable'));
      return;
    }

    const sky = ctx.createLinearGradient(0, 0, 0, 1280);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.45, '#1e3a8a');
    sky.addColorStop(0.75, '#0284c7');
    sky.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1920, 1280);

    // Subtle photographic grain / mountain silhouettes for realistic entropy
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(0, 960);
    ctx.lineTo(320, 620);
    ctx.lineTo(680, 820);
    ctx.lineTo(1080, 520);
    ctx.lineTo(1520, 790);
    ctx.lineTo(1920, 580);
    ctx.lineTo(1920, 1280);
    ctx.lineTo(0, 1280);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 0; i < 180; i++) {
      const x = (i * 197) % 1920;
      const y = (i * 113) % 720;
      const r = 18 + (i % 55);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('High-Resolution Sample Asset (1920 x 1280)', 110, 1120);
    ctx.font = '32px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Generated locally in your browser to test Target-KB & WebP compression.', 110, 1180);

    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Sample generation failed'));
      },
      'image/png',
      1
    );
  });
}

export default function ImageWebsiteCompressor() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('image');

  const [settings, setSettings] = useState<CompressionSettings>({
    presetId: 'email-200kb',
    format: 'image/jpeg',
    quality: 82,
    useTargetKB: true,
    targetKB: 200,
    maxWidth: 1200,
  });

  const [items, setItems] = useState<ImageResultItem[]>([]);
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('split');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // Code compressor state
  const [codeLang, setCodeLang] = useState<CodeLanguage>('html');
  const [codeInput, setCodeInput] = useState<string>(SAMPLE_CODE.html);
  const [codeOutput, setCodeOutput] = useState<string>(() => minifyHtml(SAMPLE_CODE.html));
  const [codeCopied, setCodeCopied] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jobCounterRef = useRef<number>(0);
  const activeUrlsRef = useRef<Set<string>>(new Set());

  // Clean up all object URLs on unmount
  useEffect(() => {
    const urlSet = activeUrlsRef.current;
    return () => {
      urlSet.forEach((url) => URL.revokeObjectURL(url));
      urlSet.clear();
    };
  }, []);

  // Run code minification whenever input or language changes
  useEffect(() => {
    if (!codeInput.trim()) {
      setCodeOutput('');
      return;
    }
    if (codeLang === 'html') {
      setCodeOutput(minifyHtml(codeInput));
    } else if (codeLang === 'css') {
      setCodeOutput(minifyCss(codeInput));
    } else {
      setCodeOutput(minifyJs(codeInput));
    }
  }, [codeInput, codeLang]);

  const registerUrl = (url: string) => {
    activeUrlsRef.current.add(url);
    return url;
  };

  const revokeUrl = (url: string) => {
    if (url && activeUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      activeUrlsRef.current.delete(url);
    }
  };

  const reprocessItems = async (targetItems: ImageResultItem[], nextSettings: CompressionSettings) => {
    if (targetItems.length === 0) return;
    const jobId = ++jobCounterRef.current;

    setItems((prev) =>
      prev.map((item) =>
        targetItems.some((t) => t.id === item.id) ? { ...item, status: 'processing', errorMessage: undefined } : item
      )
    );

    for (const item of targetItems) {
      if (jobCounterRef.current !== jobId) return;
      try {
        const result = await compressImageWithSettings(item.file, nextSettings);
        if (jobCounterRef.current !== jobId) return;

        const newCompressedUrl = registerUrl(URL.createObjectURL(result.blob));

        setItems((prev) =>
          prev.map((existing) => {
            if (existing.id !== item.id) return existing;
            if (existing.compressedUrl) revokeUrl(existing.compressedUrl);
            return {
              ...existing,
              compressedUrl: newCompressedUrl,
              compressedBlob: result.blob,
              compressedSize: result.blob.size,
              compressedWidth: result.compressedWidth,
              compressedHeight: result.compressedHeight,
              originalWidth: result.originalWidth,
              originalHeight: result.originalHeight,
              outputFormat: nextSettings.format,
              appliedQuality: result.appliedQuality,
              targetHit: result.targetHit,
              status: 'done',
              errorMessage: undefined,
            };
          })
        );
      } catch (err) {
        if (jobCounterRef.current !== jobId) return;
        const msg = err instanceof Error ? err.message : 'Compression failed.';
        setItems((prev) =>
          prev.map((existing) =>
            existing.id === item.id ? { ...existing, status: 'error', errorMessage: msg } : existing
          )
        );
      }
    }
  };

  // Debounced auto-recompression when settings change and files exist
  const itemsRef = useRef<ImageResultItem[]>(items);
  itemsRef.current = items;
  const firstRenderRef = useRef<boolean>(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (itemsRef.current.length === 0) return;
    const timer = window.setTimeout(() => {
      reprocessItems(itemsRef.current, settings);
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const handleFilesAdded = async (fileList: FileList | File[]) => {
    setUploadNotice(null);
    const incoming = Array.from(fileList);
    const supported = incoming.filter((f) =>
      ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type.toLowerCase()) ||
      /\.(jpe?g|png|webp)$/i.test(f.name)
    );

    if (supported.length === 0) {
      setUploadNotice('Please select JPG, PNG, or WebP image files.');
      return;
    }

    if (supported.length < incoming.length) {
      setUploadNotice('Skipped unsupported file types. Only JPG, PNG, and WebP images are processed.');
    }

    const newItems: ImageResultItem[] = supported.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      originalName: file.name,
      originalSize: file.size,
      originalWidth: 0,
      originalHeight: 0,
      originalUrl: registerUrl(URL.createObjectURL(file)),
      compressedUrl: '',
      compressedBlob: null,
      compressedSize: 0,
      compressedWidth: 0,
      compressedHeight: 0,
      outputFormat: settings.format,
      appliedQuality: settings.quality,
      targetHit: null,
      status: 'processing',
    }));

    const combined = [...newItems, ...items];
    setItems(combined);
    if (!selectedPreviewId && newItems.length > 0) {
      setSelectedPreviewId(newItems[0].id);
    }

    // Compress newly added items immediately
    const jobId = ++jobCounterRef.current;
    for (const item of newItems) {
      if (jobCounterRef.current !== jobId) return;
      try {
        const result = await compressImageWithSettings(item.file, settings);
        if (jobCounterRef.current !== jobId) return;

        const compressedUrl = registerUrl(URL.createObjectURL(result.blob));
        setItems((prev) =>
          prev.map((existing) =>
            existing.id === item.id
              ? {
                  ...existing,
                  compressedUrl,
                  compressedBlob: result.blob,
                  compressedSize: result.blob.size,
                  compressedWidth: result.compressedWidth,
                  compressedHeight: result.compressedHeight,
                  originalWidth: result.originalWidth,
                  originalHeight: result.originalHeight,
                  outputFormat: settings.format,
                  appliedQuality: result.appliedQuality,
                  targetHit: result.targetHit,
                  status: 'done',
                }
              : existing
          )
        );
      } catch (err) {
        if (jobCounterRef.current !== jobId) return;
        const msg = err instanceof Error ? err.message : 'Unable to compress image.';
        setItems((prev) =>
          prev.map((existing) =>
            existing.id === item.id ? { ...existing, status: 'error', errorMessage: msg } : existing
          )
        );
      }
    }
  };

  const handleLoadSampleImage = async () => {
    try {
      const blob = await createSamplePhotoBlob();
      const sampleFile = new File([blob], 'sample-landscape-photo.png', { type: 'image/png' });
      await handleFilesAdded([sampleFile]);
    } catch {
      setUploadNotice('Unable to generate sample image in this browser.');
    }
  };

  const applyPreset = (preset: CompressionPreset) => {
    if (preset.id === 'custom') {
      setSettings((prev) => ({ ...prev, presetId: 'custom' }));
      return;
    }
    setSettings({
      presetId: preset.id,
      format: preset.format,
      quality: preset.quality,
      useTargetKB: preset.useTargetKB,
      targetKB: preset.targetKB,
      maxWidth: preset.maxWidth,
    });
  };

  const updateCustomSetting = <K extends keyof CompressionSettings>(key: K, value: CompressionSettings[K]) => {
    setSettings((prev) => ({
      ...prev,
      presetId: 'custom',
      [key]: value,
    }));
  };

  const handleDownloadOne = (item: ImageResultItem) => {
    if (!item.compressedBlob || !item.compressedUrl) return;
    const a = document.createElement('a');
    a.href = item.compressedUrl;
    a.download = buildOutputFilename(
      item.originalName,
      item.outputFormat,
      settings.useTargetKB ? settings.targetKB : null
    );
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadAll = () => {
    const ready = items.filter((item) => item.status === 'done' && item.compressedUrl);
    ready.forEach((item, index) => {
      window.setTimeout(() => {
        handleDownloadOne(item);
      }, index * 140);
    });
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        revokeUrl(target.originalUrl);
        revokeUrl(target.compressedUrl);
      }
      const next = prev.filter((i) => i.id !== id);
      if (selectedPreviewId === id) {
        setSelectedPreviewId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    jobCounterRef.current++;
    items.forEach((item) => {
      revokeUrl(item.originalUrl);
      revokeUrl(item.compressedUrl);
    });
    setItems([]);
    setSelectedPreviewId(null);
    setUploadNotice(null);
  };

  const handleCopyMinifiedCode = async () => {
    if (!codeOutput) return;
    try {
      await navigator.clipboard.writeText(codeOutput);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1800);
    } catch {
      setCodeCopied(false);
    }
  };

  const handleDownloadMinifiedCode = () => {
    if (!codeOutput) return;
    const mime = codeLang === 'html' ? 'text/html' : codeLang === 'css' ? 'text/css' : 'application/javascript';
    const ext = codeLang === 'html' ? 'min.html' : codeLang === 'css' ? 'min.css' : 'min.js';
    const blob = new Blob([codeOutput], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asset.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const totalOriginalBytes = items.reduce((acc, i) => acc + i.originalSize, 0);
  const totalCompressedBytes = items.reduce(
    (acc, i) => acc + (i.status === 'done' ? i.compressedSize : i.originalSize),
    0
  );
  const totalSavedBytes = Math.max(0, totalOriginalBytes - totalCompressedBytes);
  const totalSavedPercent =
    totalOriginalBytes > 0 ? Math.round(((totalOriginalBytes - totalCompressedBytes) / totalOriginalBytes) * 100) : 0;

  const activePreviewItem = items.find((i) => i.id === selectedPreviewId) ?? items[0] ?? null;

  const codeOriginalBytes = new Blob([codeInput]).size;
  const codeMinifiedBytes = new Blob([codeOutput]).size;
  const codeSavedPercent =
    codeOriginalBytes > 0 ? Math.max(0, Math.round(((codeOriginalBytes - codeMinifiedBytes) / codeOriginalBytes) * 100)) : 0;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 text-slate-900">
      {/* Tool Workspace Header & Mode Switcher (No H1 per Astro Layout architecture) */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Image &amp; Website Asset Compressor
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              100% browser-side compression · Zero server uploads · Target-KB auto-solver for email, forms, and web pages
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Compressor Workspace Mode"
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'image'}
              onClick={() => setActiveTab('image')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                activeTab === 'image'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Image Compressor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'code'}
              onClick={() => setActiveTab('code')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                activeTab === 'code'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Website Code Compressor (HTML/CSS/JS)
            </button>
          </div>
        </div>

        {activeTab === 'image' ? (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Step 1: Quick One-Click Goal Presets */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  1. Choose a Quick Compression Goal
                </h3>
                <span className="text-xs text-slate-500">
                  Auto-configures format, max width &amp; target file size
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {PRESETS.map((preset) => {
                  const isActive = settings.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`text-left p-3.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        isActive
                          ? 'bg-blue-50/70 border-blue-600 text-slate-900'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold leading-snug">{preset.name}</span>
                        {isActive && (
                          <span className="text-[11px] font-semibold text-blue-700 shrink-0">Active</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 leading-snug">{preset.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Compression Controls + Dropzone Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Controls Panel */}
              <div className="lg:col-span-5 bg-slate-50/80 border border-slate-200 rounded-lg p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">2. Compression Controls</h3>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {getFormatShortLabel(settings.format)} · {settings.maxWidth ? `≤ ${settings.maxWidth}px` : 'Original px'}
                  </span>
                </div>

                {/* Output Format */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">Output Format</label>
                  <div className="grid grid-cols-3 gap-2">
                    {FORMAT_OPTIONS.map((opt) => {
                      const active = settings.format === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateCustomSetting('format', opt.value)}
                          className={`py-2 px-3 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Target File Size (KB) Auto-Solver */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <label htmlFor="target-kb-toggle" className="text-xs font-semibold text-slate-900 cursor-pointer">
                        Target File Size Auto-Solver (KB)
                      </label>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Fits email &amp; portal limits automatically
                      </p>
                    </div>
                    <button
                      id="target-kb-toggle"
                      type="button"
                      role="switch"
                      aria-checked={settings.useTargetKB}
                      onClick={() => updateCustomSetting('useTargetKB', !settings.useTargetKB)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        settings.useTargetKB ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                          settings.useTargetKB ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {settings.useTargetKB && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={10}
                          max={10240}
                          step={10}
                          aria-label="Target maximum file size in kilobytes"
                          value={settings.targetKB}
                          onChange={(e) => {
                            const val = Math.max(10, Math.min(10240, Number(e.target.value) || 10));
                            updateCustomSetting('targetKB', val);
                          }}
                          className="w-28 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                        />
                        <span className="text-xs font-medium text-slate-600">KB max</span>
                        <div className="ml-auto flex items-center gap-1.5">
                          {[50, 100, 200].map((kb) => (
                            <button
                              key={kb}
                              type="button"
                              onClick={() => updateCustomSetting('targetKB', kb)}
                              className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                                settings.targetKB === kb
                                  ? 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              {kb}K
                            </button>
                          ))}
                        </div>
                      </div>
                      {settings.format === 'image/png' && (
                        <p className="text-xs text-amber-700">
                          PNG is lossless; solver will resize dimensions to hit ≤ {settings.targetKB} KB. Switch to JPEG or WebP for smaller files at larger dimensions.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Quality Slider */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="quality-slider" className="text-xs font-medium text-slate-700">
                      {settings.useTargetKB ? 'Quality (Auto-Solved)' : 'Compression Quality'}
                    </label>
                    <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                      {settings.useTargetKB
                        ? 'Auto'
                        : settings.format === 'image/png'
                        ? 'Lossless'
                        : `${settings.quality}%`}
                    </span>
                  </div>
                  <input
                    id="quality-slider"
                    type="range"
                    min={10}
                    max={100}
                    step={1}
                    disabled={settings.useTargetKB || settings.format === 'image/png'}
                    value={settings.quality}
                    onChange={(e) => updateCustomSetting('quality', Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1 tabular-nums">
                    <span>10% (Smallest)</span>
                    <span>80% (Recommended)</span>
                    <span>100% (Max)</span>
                  </div>
                </div>

                {/* Max Dimension Resize */}
                <div className="pt-4 border-t border-slate-200">
                  <label htmlFor="max-dimension-select" className="block text-xs font-medium text-slate-700 mb-2">
                    Max Width Resize
                  </label>
                  <select
                    id="max-dimension-select"
                    value={settings.maxWidth === null ? 'original' : String(settings.maxWidth)}
                    onChange={(e) => {
                      const v = e.target.value === 'original' ? null : Number(e.target.value);
                      updateCustomSetting('maxWidth', v);
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {DIMENSION_OPTIONS.map((dim) => (
                      <option key={dim.label} value={dim.value === null ? 'original' : String(dim.value)}>
                        {dim.value === null ? 'Original Dimensions (No Resize)' : `Max ${dim.label} wide (Preserve Aspect Ratio)`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dropzone & Summary Area */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files?.length) {
                      handleFilesAdded(e.dataTransfer.files);
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-6 sm:p-8 text-center transition-colors ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-300 bg-slate-50/40 hover:border-slate-400'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        handleFilesAdded(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />

                  <div className="mx-auto w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-3">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    Drop JPG, PNG, or WebP images here to compress
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500">
                    Multi-file batch supported · Processed privately inside your browser
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Select Images
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSampleImage}
                      className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Try Sample Photo
                    </button>
                  </div>

                  {uploadNotice && (
                    <p className="mt-3 text-xs font-medium text-amber-700" role="status">
                      {uploadNotice}
                    </p>
                  )}
                </div>

                {/* Privacy & Batch Totals Strip */}
                <div className="border border-slate-200 rounded-lg bg-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-2.5">
                    <svg className="w-4 h-4 text-emerald-700 mt-0.5 sm:mt-0 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                    </svg>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Local Browser Processing:</span>{' '}
                      100% of image compression runs on your device—zero files are ever uploaded to external servers.
                    </p>
                  </div>

                  {items.length > 0 && (
                    <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                      <span className="text-xs font-mono tabular-nums text-slate-700">
                        Saved {formatBytes(totalSavedBytes)} ({totalSavedPercent}%)
                      </span>
                      <button
                        type="button"
                        onClick={handleDownloadAll}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        Download All
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {/* Queue / Results Cards */}
                {items.length > 0 && (
                  <div className="space-y-3">
                    {items.map((item) => {
                      const reductionPct =
                        item.originalSize > 0 && item.status === 'done'
                          ? Math.round(((item.originalSize - item.compressedSize) / item.originalSize) * 100)
                          : 0;
                      const isSelected = activePreviewItem?.id === item.id;

                      return (
                        <div
                          key={item.id}
                          className={`border rounded-lg p-3.5 sm:p-4 bg-white transition-colors ${
                            isSelected ? 'border-blue-600' : 'border-slate-200'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                            {/* Thumbnail */}
                            <div className="w-16 h-16 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                              {item.compressedUrl || item.originalUrl ? (
                                <img
                                  src={item.compressedUrl || item.originalUrl}
                                  alt={`Preview of ${item.originalName}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs text-slate-400">Img</span>
                              )}
                            </div>

                            {/* Metadata & Before/After Size Figures */}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-900 truncate max-w-xs sm:max-w-sm">
                                  {item.originalName}
                                </p>
                                {item.status === 'processing' && (
                                  <span className="text-xs font-medium text-blue-700">Compressing...</span>
                                )}
                                {item.status === 'done' && (
                                  <span
                                    className={`text-xs font-mono font-semibold tabular-nums ${
                                      reductionPct >= 0 ? 'text-emerald-700' : 'text-amber-700'
                                    }`}
                                  >
                                    {reductionPct >= 0 ? `-${reductionPct}%` : `+${Math.abs(reductionPct)}%`}
                                  </span>
                                )}
                              </div>

                              {item.status === 'error' ? (
                                <p className="mt-1 text-xs text-red-700">{item.errorMessage}</p>
                              ) : (
                                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                                    <span className="block text-[11px] text-slate-500">Original</span>
                                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                      {formatBytes(item.originalSize)}
                                    </span>
                                  </div>
                                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                                    <span className="block text-[11px] text-slate-500">Compressed</span>
                                    <span className="font-mono font-semibold text-blue-700 tabular-nums">
                                      {item.status === 'done' ? formatBytes(item.compressedSize) : '—'}
                                    </span>
                                  </div>
                                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                                    <span className="block text-[11px] text-slate-500">Dimensions</span>
                                    <span className="font-mono font-medium text-slate-800 tabular-nums">
                                      {item.status === 'done'
                                        ? `${item.compressedWidth}×${item.compressedHeight}`
                                        : '—'}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {item.status === 'done' && (
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                                  <span>{getFormatShortLabel(item.outputFormat)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {item.outputFormat === 'image/png'
                                      ? 'Lossless'
                                      : `Quality ${item.appliedQuality}%`}
                                  </span>
                                  {item.targetHit !== null && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className={item.targetHit ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                                        {item.targetHit
                                          ? `Under ${settings.targetKB} KB target`
                                          : `Closest possible (${formatBytes(item.compressedSize)})`}
                                      </span>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={item.status !== 'done'}
                                onClick={() => handleDownloadOne(item)}
                                className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-md transition-colors whitespace-nowrap"
                              >
                                Download
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={item.status !== 'done'}
                                  onClick={() => setSelectedPreviewId(item.id)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap"
                                >
                                  {isSelected ? 'Inspecting' : 'Compare'}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove ${item.originalName}`}
                                  onClick={() => handleRemoveItem(item.id)}
                                  className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Before / After Visual Comparison Inspector */}
            {activePreviewItem && activePreviewItem.status === 'done' && (
              <div className="pt-6 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Before &amp; After Visual Preview — {activePreviewItem.originalName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Original {formatBytes(activePreviewItem.originalSize)} ({activePreviewItem.originalWidth}×{activePreviewItem.originalHeight})
                      {' → '}
                      Compressed {formatBytes(activePreviewItem.compressedSize)} ({activePreviewItem.compressedWidth}×{activePreviewItem.compressedHeight})
                    </p>
                  </div>

                  <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('split')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        previewMode === 'split' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Split Wipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('side-by-side')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        previewMode === 'side-by-side' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Side by Side
                    </button>
                  </div>
                </div>

                {previewMode === 'split' ? (
                  <div className="space-y-3">
                    <div className="relative w-full h-72 sm:h-96 bg-slate-100 border border-slate-200 rounded-lg overflow-hidden select-none">
                      {/* Compressed Layer (Full Right) */}
                      <img
                        src={activePreviewItem.compressedUrl}
                        alt="Compressed output preview"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-contain"
                      />
                      {/* Original Layer (Clipped Left) */}
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                      >
                        <img
                          src={activePreviewItem.originalUrl}
                          alt="Original input preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      {/* Divider line */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-blue-600 pointer-events-none"
                        style={{ left: `${splitPercent}%` }}
                      />
                      <div className="absolute top-3 left-3 bg-slate-900/80 text-white text-xs font-mono px-2.5 py-1 rounded tabular-nums">
                        Original · {formatBytes(activePreviewItem.originalSize)}
                      </div>
                      <div className="absolute top-3 right-3 bg-blue-600/90 text-white text-xs font-mono px-2.5 py-1 rounded tabular-nums">
                        Compressed · {formatBytes(activePreviewItem.compressedSize)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-slate-600 shrink-0">Compare Slider</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        aria-label="Before and after comparison wipe position"
                        value={splitPercent}
                        onChange={(e) => setSplitPercent(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-600 tabular-nums w-10 text-right">
                        {splitPercent}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                      <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">Original</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {formatBytes(activePreviewItem.originalSize)} · {activePreviewItem.originalWidth}×{activePreviewItem.originalHeight}
                        </span>
                      </div>
                      <div className="h-64 sm:h-72 flex items-center justify-center p-2 bg-white">
                        <img
                          src={activePreviewItem.originalUrl}
                          alt="Original image"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                      <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
                        <span className="font-semibold text-blue-700">
                          Compressed ({getFormatShortLabel(activePreviewItem.outputFormat)})
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {formatBytes(activePreviewItem.compressedSize)} · {activePreviewItem.compressedWidth}×{activePreviewItem.compressedHeight}
                        </span>
                      </div>
                      <div className="h-64 sm:h-72 flex items-center justify-center p-2 bg-white">
                        <img
                          src={activePreviewItem.compressedUrl}
                          alt="Compressed image"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Bonus Compact Tab: Website Code Compressor (HTML/CSS/JS) */
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Asset Type:</span>
                <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg">
                  {(['html', 'css', 'js'] as CodeLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setCodeLang(lang);
                        setCodeInput(SAMPLE_CODE[lang]);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold uppercase rounded-md transition-colors ${
                        codeLang === lang ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'js' ? 'JS' : lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCodeInput(SAMPLE_CODE[codeLang])}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors"
                >
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={() => setCodeInput('')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="code-source-input" className="text-xs font-semibold text-slate-800">
                    Source {codeLang.toUpperCase()} Snippet
                  </label>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {formatBytes(codeOriginalBytes)} ({codeOriginalBytes} B)
                  </span>
                </div>
                <textarea
                  id="code-source-input"
                  rows={12}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder={`Paste your ${codeLang.toUpperCase()} code here...`}
                  className="w-full p-3.5 text-xs font-mono leading-relaxed bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="code-minified-output" className="text-xs font-semibold text-slate-800">
                    Minified Output
                  </label>
                  <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatBytes(codeMinifiedBytes)} ({codeMinifiedBytes} B · -{codeSavedPercent}%)
                  </span>
                </div>
                <textarea
                  id="code-minified-output"
                  rows={12}
                  readOnly
                  value={codeOutput}
                  placeholder="Minified code appears instantaneously..."
                  className="w-full p-3.5 text-xs font-mono leading-relaxed bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-200">
              <p className="text-xs text-slate-600">
                Strips comments, redundant whitespace, and line breaks locally in your browser without altering string literals or URLs.
              </p>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={!codeOutput}
                  onClick={handleCopyMinifiedCode}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap"
                >
                  {codeCopied ? 'Copied' : 'Copy Minified'}
                </button>
                <button
                  type="button"
                  disabled={!codeOutput}
                  onClick={handleDownloadMinifiedCode}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap"
                >
                  Download .{codeLang === 'html' ? 'min.html' : codeLang === 'css' ? 'min.css' : 'min.js'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SEO / GEO / AIO / AEO Educational Guide & FAQs (No H1, No Site Footer) */}
      <div className="mt-12 space-y-12">
        {/* Direct Answer Box (AEO — 52 words) */}
        <section aria-labelledby="aeo-direct-answer">
          <h2 id="aeo-direct-answer" className="text-xl font-bold text-slate-900 mb-3">
            How Browser-Side Image &amp; Website Compression Works
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <p className="text-sm sm:text-base leading-relaxed text-slate-700 max-w-4xl">
              Browser-side image compression for email and websites shrinks multi-megabyte JPG, PNG, and WebP photos into fast-loading kilobytes by optimizing encoding quality and pixel dimensions via HTML5 Canvas. Because processing runs locally inside your browser, attachments stay private, upload limits are respected, and pages achieve faster Largest Contentful Paint without visible quality loss.
            </p>
          </div>
        </section>

        {/* GEO / AIO Citation-Ready Comparison Table */}
        <section aria-labelledby="compression-comparison-table">
          <h2 id="compression-comparison-table" className="text-xl font-bold text-slate-900 mb-2">
            Recommended Compression Targets for Email &amp; Websites
          </h2>
          <p className="text-sm text-slate-600 mb-4">
            Reference benchmarks for email deliverability, strict form uploads, and Core Web Vitals optimization.
          </p>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th scope="col" className="py-3.5 px-4">Use Case</th>
                  <th scope="col" className="py-3.5 px-4">Recommended Format</th>
                  <th scope="col" className="py-3.5 px-4">Max Width</th>
                  <th scope="col" className="py-3.5 px-4">Target Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-medium text-slate-900">Email Attachment (JPEG/WebP ≤ 200 KB)</td>
                  <td className="py-3.5 px-4">JPEG (universal) or WebP</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">1200px</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">≤ 200 KB</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-medium text-slate-900">Website Hero Image (WebP ≤ 150 KB)</td>
                  <td className="py-3.5 px-4">WebP (80% quality)</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">1600px</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">≤ 150 KB</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-medium text-slate-900">Blog / Content Image (WebP ≤ 80 KB)</td>
                  <td className="py-3.5 px-4">WebP (75–80% quality)</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">800px–1200px</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">≤ 80 KB</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-medium text-slate-900">Portal / ID Upload (JPEG ≤ 100 KB)</td>
                  <td className="py-3.5 px-4">JPEG</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">1000px</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">≤ 100 KB</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Practical Optimization Checklist (SXO) */}
        <section aria-labelledby="optimization-checklist">
          <h2 id="optimization-checklist" className="text-xl font-bold text-slate-900 mb-4">
            Practical Optimization Checklist for Email &amp; Web Speed
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900">
                01. Stay Under Gmail &amp; Outlook 25 MB Limits
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Smartphone photos often weigh 4 MB to 10 MB each, quickly exhausting Gmail and Outlook 25 MB attachment caps. Enable the Email Attachment Ready preset (≤ 200 KB, 1200px max width) so multiple photos send reliably and open instantly on mobile connections.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900">
                02. Improve Core Web Vitals (LCP)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Above-the-fold hero images directly determine your Largest Contentful Paint score. Resize wide banners to 1600px and export as 80% WebP to keep hero payloads under 150 KB, helping pages render smoothly under Google&apos;s 2.5-second LCP threshold.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900">
                03. Choose WebP for Web, JPEG for Email
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Use WebP as your default website compressor output for 25–35% smaller files and alpha transparency support. Switch to JPEG when emailing older desktop clients or uploading scans to strict HR, banking, and government portals.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900">
                04. Pair Image Compression with Minified Code
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Before publishing landing pages or email templates, switch to the Website Code Compressor tab to strip comments and whitespace from inline HTML, CSS, and JavaScript snippets—cutting extra kilobytes alongside your compressed images.
              </p>
            </div>
          </div>
        </section>

        {/* 5 Question-Based FAQs */}
        <section aria-labelledby="compressor-faqs">
          <h2 id="compressor-faqs" className="text-xl font-bold text-slate-900 mb-4">
            Frequently Asked Questions
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            <div className="p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                What is the best file size for image compression for email attachments?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Most email providers cap total attachments at 20 MB to 25 MB, yet compressing individual photos to 200 KB or smaller prevents slow mobile downloads and bounced messages. Resizing wide camera photos to 1200px in JPEG format preserves sharp detail for recipients while letting you attach dozens of images comfortably.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                How does a browser-based website compressor improve page speed and SEO?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Unoptimized hero banners and blog graphics are the primary cause of slow Largest Contentful Paint scores. Using a website compressor to convert large assets into 80% quality WebP images and minify inline HTML, CSS, or JavaScript reduces network transfer size, lowers bounce rates, and directly supports stronger Core Web Vitals rankings.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Should I choose WebP or JPEG when compressing images?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Choose WebP for websites, landing pages, and blogs because it typically delivers 25% to 35% smaller files than JPEG at equivalent visual quality and supports transparency. Choose JPEG for email attachments, older document viewers, and strict upload portals that only accept traditional .jpg or .jpeg file extensions.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                How does the Target File Size (KB) auto-solver hit strict upload limits?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Instead of guessing slider percentages, enter your exact kilobyte cap—such as 100 KB for visa forms or 200 KB for email. The solver runs a fast binary search across encoding quality levels and, if necessary, proportionally scales dimensions down until the exported image fits safely beneath your target file size.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Are my photos or website code uploaded to an external server?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                No. Every image resize, format conversion, target-KB calculation, and HTML, CSS, or JS minification executes 100% locally inside your browser using native HTML5 Canvas and JavaScript. Your personal ID scans, client photos, email attachments, and proprietary source snippets never leave your device or touch any external server.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
