import { useState, useMemo } from 'react';

type PhysicalMode = 'diagonal' | 'print';
type ResolutionViewTab = 'preview' | 'scale' | 'steps';

interface ResolutionPreset {
  id: string;
  label: string;
  widthPx: string;
  heightPx: string;
  physicalMode: PhysicalMode;
  diagonalIn: string;
  printWidthIn: string;
  printHeightIn: string;
}

interface ScaleRow {
  factorLabel: string;
  width: number;
  height: number;
  megapixels: number;
  ppiAtCurrentSize: number;
}

interface ResolutionAnalysis {
  valid: boolean;
  error?: string;
  widthPx: number;
  heightPx: number;
  totalPixels: number;
  megapixels: number;
  aspectSimplified: string;
  aspectDecimal: number;
  orientation: 'Landscape' | 'Portrait' | 'Square';
  diagonalPx: number;
  ppi: number;
  physicalWidthIn: number;
  physicalHeightIn: number;
  physicalDiagonalIn: number;
  dotPitchMm: number;
  rgbaBytesMb: number;
  scaleRows: ScaleRow[];
}

const RESOLUTION_PRESETS: ResolutionPreset[] = [
  {
    id: 'fhd',
    label: '1080p FHD (24" Monitor)',
    widthPx: '1920',
    heightPx: '1080',
    physicalMode: 'diagonal',
    diagonalIn: '24',
    printWidthIn: '20.9',
    printHeightIn: '11.8',
  },
  {
    id: 'qhd',
    label: '1440p QHD (27" Display)',
    widthPx: '2560',
    heightPx: '1440',
    physicalMode: 'diagonal',
    diagonalIn: '27',
    printWidthIn: '23.5',
    printHeightIn: '13.2',
  },
  {
    id: 'uhd4k',
    label: '4K UHD (32" Studio)',
    widthPx: '3840',
    heightPx: '2160',
    physicalMode: 'diagonal',
    diagonalIn: '32',
    printWidthIn: '27.9',
    printHeightIn: '15.7',
  },
  {
    id: 'print300',
    label: 'Print/Scan DPI (8×10" @ 300)',
    widthPx: '2400',
    heightPx: '3000',
    physicalMode: 'print',
    diagonalIn: '12.81',
    printWidthIn: '8',
    printHeightIn: '10',
  },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Resolution Calculator component styled with Tailwind CSS in an editorial-utility aesthetic (teal accents on crisp slate surfaces, tabular numerals, hairline borders, zero pill badges or thick left borders). Support pixel width and height inputs, 4 one-click presets (1080p FHD, 1440p QHD, 4K UHD, and 300 DPI Print/Scan), and a mode switcher between Diagonal Screen Size (inches) and Physical Print Dimensions (width x height inches). Compute total pixels, megapixels (MP), exact GCD-simplified aspect ratio and decimal ratio, diagonal pixels, PPI/DPI pixel density, dot pitch in millimeters, and uncompressed 32-bit RGBA memory size. Include view tabs for a proportional SVG aspect-ratio frame preview, a resolution scaling ladder (0.5x to 2x), and a step-by-step formula trace. Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with 3 worked examples, a reference display/print table, 7 FAQs, and a copyable prompt box.`;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function fmt(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

export default function ResolutionCalculator() {
  const [widthInput, setWidthInput] = useState<string>('1920');
  const [heightInput, setHeightInput] = useState<string>('1080');
  const [physicalMode, setPhysicalMode] = useState<PhysicalMode>('diagonal');
  const [diagonalInInput, setDiagonalInInput] = useState<string>('24');
  const [printWidthInput, setPrintWidthInput] = useState<string>('20.92');
  const [printHeightInput, setPrintHeightInput] = useState<string>('11.77');
  const [activePreset, setActivePreset] = useState<string>('fhd');
  const [activeView, setActiveView] = useState<ResolutionViewTab>('preview');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: ResolutionPreset) => {
    setActivePreset(preset.id);
    setWidthInput(preset.widthPx);
    setHeightInput(preset.heightPx);
    setPhysicalMode(preset.physicalMode);
    setDiagonalInInput(preset.diagonalIn);
    setPrintWidthInput(preset.printWidthIn);
    setPrintHeightInput(preset.printHeightIn);
  };

  const analysis = useMemo<ResolutionAnalysis>(() => {
    const w = parseFloat(widthInput);
    const h = parseFloat(heightInput);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      return {
        valid: false,
        error: 'Pixel width and pixel height must both be positive numbers greater than zero.',
        widthPx: 0,
        heightPx: 0,
        totalPixels: 0,
        megapixels: 0,
        aspectSimplified: '—',
        aspectDecimal: 0,
        orientation: 'Landscape',
        diagonalPx: 0,
        ppi: 0,
        physicalWidthIn: 0,
        physicalHeightIn: 0,
        physicalDiagonalIn: 0,
        dotPitchMm: 0,
        rgbaBytesMb: 0,
        scaleRows: [],
      };
    }

    const widthPx = Math.round(w);
    const heightPx = Math.round(h);
    const totalPixels = widthPx * heightPx;
    const megapixels = totalPixels / 1_000_000;
    const divisor = gcd(widthPx, heightPx);
    const ratioW = widthPx / divisor;
    const ratioH = heightPx / divisor;
    const aspectSimplified = `${ratioW}:${ratioH}`;
    const aspectDecimal = widthPx / heightPx;
    const orientation: ResolutionAnalysis['orientation'] =
      widthPx > heightPx ? 'Landscape' : widthPx < heightPx ? 'Portrait' : 'Square';

    const diagonalPx = Math.hypot(widthPx, heightPx);

    let physicalDiagonalIn = 0;
    let physicalWidthIn = 0;
    let physicalHeightIn = 0;
    let ppi = 0;

    if (physicalMode === 'diagonal') {
      const diag = parseFloat(diagonalInInput);
      if (!Number.isFinite(diag) || diag <= 0) {
        return {
          valid: false,
          error: 'Diagonal screen size in inches must be a positive number.',
          widthPx,
          heightPx,
          totalPixels,
          megapixels,
          aspectSimplified,
          aspectDecimal,
          orientation,
          diagonalPx,
          ppi: 0,
          physicalWidthIn: 0,
          physicalHeightIn: 0,
          physicalDiagonalIn: 0,
          dotPitchMm: 0,
          rgbaBytesMb: 0,
          scaleRows: [],
        };
      }
      physicalDiagonalIn = diag;
      ppi = diagonalPx / diag;
      physicalWidthIn = widthPx / ppi;
      physicalHeightIn = heightPx / ppi;
    } else {
      const pw = parseFloat(printWidthInput);
      const ph = parseFloat(printHeightInput);
      if (!Number.isFinite(pw) || !Number.isFinite(ph) || pw <= 0 || ph <= 0) {
        return {
          valid: false,
          error: 'Physical print width and height in inches must both be positive numbers.',
          widthPx,
          heightPx,
          totalPixels,
          megapixels,
          aspectSimplified,
          aspectDecimal,
          orientation,
          diagonalPx,
          ppi: 0,
          physicalWidthIn: 0,
          physicalHeightIn: 0,
          physicalDiagonalIn: 0,
          dotPitchMm: 0,
          rgbaBytesMb: 0,
          scaleRows: [],
        };
      }
      physicalWidthIn = pw;
      physicalHeightIn = ph;
      physicalDiagonalIn = Math.hypot(pw, ph);
      ppi = widthPx / pw;
    }

    const dotPitchMm = 25.4 / ppi;
    const rgbaBytesMb = (totalPixels * 4) / (1024 * 1024);

    const factors = [
      { label: '0.5× (Half)', f: 0.5 },
      { label: '0.75× (Three-Quarter)', f: 0.75 },
      { label: '1.0× (Native)', f: 1 },
      { label: '1.5× (Scaled)', f: 1.5 },
      { label: '2.0× (HiDPI / 2x)', f: 2 },
    ];

    const scaleRows: ScaleRow[] = factors.map((item) => {
      const sw = Math.max(1, Math.round(widthPx * item.f));
      const sh = Math.max(1, Math.round(heightPx * item.f));
      return {
        factorLabel: item.label,
        width: sw,
        height: sh,
        megapixels: (sw * sh) / 1_000_000,
        ppiAtCurrentSize: Math.hypot(sw, sh) / physicalDiagonalIn,
      };
    });

    return {
      valid: true,
      widthPx,
      heightPx,
      totalPixels,
      megapixels,
      aspectSimplified,
      aspectDecimal,
      orientation,
      diagonalPx,
      ppi,
      physicalWidthIn,
      physicalHeightIn,
      physicalDiagonalIn,
      dotPitchMm,
      rgbaBytesMb,
      scaleRows,
    };
  }, [widthInput, heightInput, physicalMode, diagonalInInput, printWidthInput, printHeightInput]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  // Preview box dimensions inside 420x200 viewport
  const maxBoxW = 300;
  const maxBoxH = 165;
  const ratio = analysis.valid ? analysis.aspectDecimal : 16 / 9;
  let boxW = maxBoxW;
  let boxH = boxW / ratio;
  if (boxH > maxBoxH) {
    boxH = maxBoxH;
    boxW = boxH * ratio;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-teal-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-800">
                <span>Display &amp; Print Geometry</span>
                <span aria-hidden="true">·</span>
                <span>Pixel Density (PPI/DPI)</span>
                <span aria-hidden="true">·</span>
                <span>Aspect Ratios</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Resolution Calculator: Pixels, PPI, Megapixels &amp; Aspect Ratio
              </h2>
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setPhysicalMode('diagonal');
                  setActivePreset('custom');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  physicalMode === 'diagonal'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Screen Diagonal (in)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhysicalMode('print');
                  setActivePreset('custom');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  physicalMode === 'print'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Print Size (W × H in)
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Standards:</span>
            {RESOLUTION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Inputs */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-slate-50/40">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-width" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Width (px)
                </label>
                <input
                  id="res-width"
                  type="number"
                  min={1}
                  step={1}
                  value={widthInput}
                  onChange={(e) => {
                    setWidthInput(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
              <div>
                <label htmlFor="res-height" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Height (px)
                </label>
                <input
                  id="res-height"
                  type="number"
                  min={1}
                  step={1}
                  value={heightInput}
                  onChange={(e) => {
                    setHeightInput(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
            </div>

            {physicalMode === 'diagonal' ? (
              <div>
                <label htmlFor="res-diag" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Screen Diagonal (inches)
                </label>
                <input
                  id="res-diag"
                  type="number"
                  min={0.1}
                  step="any"
                  value={diagonalInInput}
                  onChange={(e) => {
                    setDiagonalInInput(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="res-pw" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Print Width (in)
                  </label>
                  <input
                    id="res-pw"
                    type="number"
                    min={0.1}
                    step="any"
                    value={printWidthInput}
                    onChange={(e) => {
                      setPrintWidthInput(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
                <div>
                  <label htmlFor="res-ph" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Print Height (in)
                  </label>
                  <input
                    id="res-ph"
                    type="number"
                    min={0.1}
                    step="any"
                    value={printHeightInput}
                    onChange={(e) => {
                      setPrintHeightInput(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>
            )}

            {analysis.valid && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Pixel Count</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {analysis.totalPixels.toLocaleString()} px
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Physical Dimensions</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.physicalWidthIn, 2)}&quot; × {fmt(analysis.physicalHeightIn, 2)}&quot;
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dot Pitch</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.dotPitchMm, 4)} mm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Raw 32-bit Framebuffer</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.rgbaBytesMb, 2)} MB
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Readouts */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Resolution Parameters</p>
                <p className="mt-1 text-xs">{analysis.error}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5">
                    <div className="text-xs font-medium text-teal-800">Pixel Density</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.ppi, 2)} {physicalMode === 'diagonal' ? 'PPI' : 'DPI'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {fmt(analysis.physicalDiagonalIn, 2)}&quot; diagonal
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Megapixels (MP)</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.megapixels, 2)} MP
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {(analysis.totalPixels / 1000).toFixed(0)}k total px
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Aspect Ratio</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {analysis.aspectSimplified}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {fmt(analysis.aspectDecimal, 3)}:1 ({analysis.orientation})
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Diagonal Pixels</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.diagonalPx, 1)} px
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      √(W² + H²)
                    </div>
                  </div>
                </div>

                {/* View Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('preview')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'preview'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Aspect Frame Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('scale')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'scale'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Scaling Ladder
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('steps')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'steps'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Calculation Trace
                    </button>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-500">
                    {analysis.widthPx} × {analysis.heightPx} px
                  </div>
                </div>

                {activeView === 'preview' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-6 flex flex-col items-center justify-center gap-3">
                    <div
                      style={{ width: `${Math.round(boxW)}px`, height: `${Math.round(boxH)}px` }}
                      className="relative flex flex-col items-center justify-center rounded-md border-2 border-teal-700 bg-teal-50/70 transition-all duration-150"
                    >
                      <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {analysis.widthPx} × {analysis.heightPx}
                      </span>
                      <span className="mt-1 text-xs font-mono text-teal-900">
                        {analysis.aspectSimplified} · {fmt(analysis.ppi, 1)}{' '}
                        {physicalMode === 'diagonal' ? 'PPI' : 'DPI'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Proportional frame preview ({analysis.orientation} · {fmt(analysis.physicalWidthIn, 2)}&quot; W ×{' '}
                      {fmt(analysis.physicalHeightIn, 2)}&quot; H)
                    </div>
                  </div>
                )}

                {activeView === 'scale' && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Scale Multiplier</th>
                          <th className="px-4 py-2.5 font-semibold">Dimensions (px)</th>
                          <th className="px-4 py-2.5 font-semibold">Megapixels</th>
                          <th className="px-4 py-2.5 font-semibold">Density at Current Size</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {analysis.scaleRows.map((row) => (
                          <tr key={row.factorLabel} className={row.factorLabel.includes('1.0') ? 'bg-teal-50/40 font-semibold' : ''}>
                            <td className="px-4 py-2 font-sans text-slate-900">{row.factorLabel}</td>
                            <td className="px-4 py-2 text-slate-900">
                              {row.width} × {row.height}
                            </td>
                            <td className="px-4 py-2 text-slate-700">{fmt(row.megapixels, 2)} MP</td>
                            <td className="px-4 py-2 text-teal-800">{fmt(row.ppiAtCurrentSize, 1)} PPI</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-xs font-mono tabular-nums text-slate-800 leading-relaxed">
                    <div>
                      <span className="font-sans font-semibold text-slate-900">1. Total Pixels &amp; Megapixels: </span>
                      {analysis.widthPx} × {analysis.heightPx} = {analysis.totalPixels.toLocaleString()} px ={' '}
                      {fmt(analysis.megapixels, 4)} MP
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">2. Diagonal Pixels: </span>
                      d_px = √({analysis.widthPx}² + {analysis.heightPx}²) = {fmt(analysis.diagonalPx, 3)} px
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">3. Pixel Density (PPI/DPI): </span>
                      {physicalMode === 'diagonal'
                        ? `PPI = d_px / diagonal_in = ${fmt(analysis.diagonalPx, 2)} / ${fmt(analysis.physicalDiagonalIn, 2)} = ${fmt(analysis.ppi, 3)} PPI`
                        : `DPI = width_px / width_in = ${analysis.widthPx} / ${fmt(analysis.physicalWidthIn, 2)} = ${fmt(analysis.ppi, 3)} DPI`}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">4. Dot Pitch: </span>
                      25.4 mm/in / {fmt(analysis.ppi, 2)} = {fmt(analysis.dotPitchMm, 4)} mm per pixel
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Guide */}
      <article className="space-y-10 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Does a Resolution Calculator Measure and Which Formulas Apply?
          </h2>
          <p>
            A resolution calculator converts pixel width and height into total megapixels (<strong>W × H / 10⁶</strong>),
            exact GCD-simplified aspect ratio, diagonal pixel span <strong>√(W² + H²)</strong>, and physical pixel
            density in pixels per inch (<strong>PPI = √(W² + H²) / D_inches</strong>) or print dots per inch (
            <strong>DPI</strong>), alongside physical dot pitch in millimeters.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How Resolution, Aspect Ratio, and PPI Calculations Work Step by Step
          </h2>
          <p>
            Digital resolution spans two distinct domains: logical pixel dimensions inside a file or framebuffer, and
            physical density on a monitor panel or printed sheet. Connecting both domains requires Euclidean geometry
            and greatest-common-divisor reduction.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Compute Total Pixels and Megapixels (MP)
          </h3>
          <p>
            Multiply horizontal pixel count <strong>W</strong> by vertical pixel count <strong>H</strong> to determine
            total addressable pixels on the grid. Dividing by <strong>1,000,000</strong> expresses sensor or display
            capacity in decimal megapixels. For uncompressed 8-bit-per-channel RGBA images (4 bytes per pixel across red,
            green, blue, and alpha channels), multiplying total pixels by 4 and dividing by <strong>1,048,576</strong>{' '}
            yields exact raw framebuffer memory in mebibytes before GPU compression or mipmapping.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Reduce Width and Height to Exact Aspect Ratio
          </h3>
          <p>
            To find the canonical aspect ratio, compute the greatest common divisor <strong>g = gcd(W, H)</strong>{' '}
            using Euclid&apos;s algorithm and divide both dimensions by <strong>g</strong>. For example,{' '}
            <strong>1920 × 1080</strong> shares <strong>gcd(1920, 1080) = 120</strong>, reducing cleanly to{' '}
            <strong>16:9</strong>, while <strong>2400 × 3000</strong> reduces by <strong>gcd = 600</strong> to{' '}
            <strong>4:5</strong>. Dividing <strong>W / H</strong> yields the decimal aspect multiplier (
            <strong>1.778:1</strong>), making it easy to compare non-standard cinema or ultrawide screens.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Derive Diagonal Pixels, PPI / DPI, and Dot Pitch
          </h3>
          <p>
            By the Pythagorean theorem, the diagonal span in pixels is <strong>d_px = √(W² + H²)</strong>. Dividing{' '}
            <strong>d_px</strong> by the physical diagonal screen size in inches produces screen density in{' '}
            <strong>PPI</strong>, which then determines physical panel width (<strong>W / PPI</strong>) and height (
            <strong>H / PPI</strong>). For print workflows where physical width and height are specified directly,
            dividing <strong>W / width_in</strong> gives horizontal <strong>DPI</strong>. Converting inches to
            millimeters (1 inch = 25.4 mm) gives physical pixel pitch <strong>25.4 / PPI</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Evaluate Perceived Sharpness by Viewing Distance
          </h3>
          <p>
            Human visual acuity resolves roughly 60 pixels per degree (20/20 vision), which translates to a crisp
            &quot;Retina&quot; threshold of roughly <strong>300 PPI</strong> at 12 inches (phones),{' '}
            <strong>220 PPI</strong> at 18 inches (laptops), and <strong>110 to 140 PPI</strong> at 24–28 inches
            (desktop monitors). Pairing high PPI with OS scaling (such as 150% or 200% on 4K displays) keeps interface
            elements physically legible while rendering subpixel text edges razor sharp.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): 24-Inch 1080p Full HD Desktop Monitor
          </h3>
          <p>
            Enter <strong>W = 1920</strong> px, <strong>H = 1080</strong> px, and diagonal <strong>24</strong> inches.
            Total pixel count is <strong>2,073,600 px</strong> (<strong>2.07 MP</strong>), and the simplified aspect
            ratio is <strong>16:9</strong>. Diagonal pixels equal <strong>√(1920² + 1080²) = 2202.91 px</strong>.
            Dividing by 24 inches yields <strong>91.79 PPI</strong>, corresponding to a dot pitch of{' '}
            <strong>0.2767 mm</strong> and physical screen dimensions of <strong>20.92&quot; × 11.77&quot;</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): 27-Inch 1440p QHD vs. 32-Inch 4K UHD Workstation
          </h3>
          <p>
            A 27-inch <strong>2560 × 1440</strong> QHD monitor contains <strong>3.69 MP</strong> with diagonal pixel
            span <strong>2937.21 px</strong>, producing <strong>108.79 PPI</strong> and <strong>0.2335 mm</strong> dot
            pitch. Upgrading to a 32-inch <strong>3840 × 2160</strong> 4K UHD display quadruples pixel count to{' '}
            <strong>8.29 MP</strong> (<strong>4405.81 diagonal px</strong>), raising density to{' '}
            <strong>137.68 PPI</strong> and shrinking dot pitch to <strong>0.1845 mm</strong> for noticeably crisper
            typography.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced / Print): Commercial 8×10-Inch Photo Print at 300 DPI
          </h3>
          <p>
            A photographer preparing an <strong>8 × 10 inch</strong> portrait print at archival <strong>300 DPI</strong>{' '}
            needs <strong>W = 8 × 300 = 2400 px</strong> by <strong>H = 10 × 300 = 3000 px</strong>. That equals{' '}
            <strong>7.20 MP</strong> with a <strong>4:5</strong> portrait aspect ratio (<strong>0.800:1</strong>),
            diagonal span <strong>12.81 inches</strong>, and a raw 32-bit memory footprint of <strong>27.47 MB</strong>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Standard Display &amp; Print Resolution Comparison Table
          </h2>
          <p>
            Use this benchmark table to compare industry-standard display and print configurations across pixel counts,
            aspect ratios, and typical PPI/DPI densities.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Format / Standard</th>
                  <th className="px-4 py-3 font-semibold">Pixel Dimensions</th>
                  <th className="px-4 py-3 font-semibold">Megapixels</th>
                  <th className="px-4 py-3 font-semibold">Aspect Ratio</th>
                  <th className="px-4 py-3 font-semibold">Typical Density</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">1080p FHD (24&quot;)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">1920 × 1080</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2.07 MP</td>
                  <td className="px-4 py-2.5 font-mono text-xs">16:9</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">91.79 PPI</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">1440p QHD (27&quot;)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2560 × 1440</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">3.69 MP</td>
                  <td className="px-4 py-2.5 font-mono text-xs">16:9</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">108.79 PPI</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Ultrawide UWQHD (34&quot;)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">3440 × 1440</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">4.95 MP</td>
                  <td className="px-4 py-2.5 font-mono text-xs">43:18 (~21:9)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">109.68 PPI</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">4K UHD (32&quot;)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">3840 × 2160</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">8.29 MP</td>
                  <td className="px-4 py-2.5 font-mono text-xs">16:9</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">137.68 PPI</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">8×10&quot; Archival Print</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2400 × 3000</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">7.20 MP</td>
                  <td className="px-4 py-2.5 font-mono text-xs">4:5</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">300.00 DPI</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Confusing PPI (Display Density) with DPI (Print Output)
          </h3>
          <p>
            Web images saved at &quot;72 DPI&quot; versus &quot;300 DPI&quot; contain the exact same pixel grid on a
            screen because digital displays render pixels 1:1 without reading print metadata tags. PPI determines
            physical sharpness on a monitor of fixed diagonal size, whereas DPI only governs physical print size when
            ink is placed onto paper.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Assuming Doubling Resolution Doubles Total Pixels
          </h3>
          <p>
            Doubling linear width and height—such as stepping from 1080p (<strong>1920 × 1080</strong>) to 4K UHD (
            <strong>3840 × 2160</strong>)—multiplies total pixel area by <strong>2 × 2 = 4</strong>, quadrupling GPU
            fill-rate demand and framebuffer memory from <strong>7.91 MB</strong> to <strong>31.64 MB</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Quick Aspect Ratio &amp; Print Verification Rule
          </h3>
          <p>
            Verify non-square stretching in print layouts by checking that <strong>W_px / W_in</strong> matches{' '}
            <strong>H_px / H_in</strong>. Whenever those two ratios diverge, the image aspect ratio differs from the
            paper frame and must be cropped rather than stretched.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Resolution Calculator
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How does the resolution calculator compute PPI from screen diagonal?
              </h3>
              <p className="mt-1 text-sm">
                The resolution calculator applies the Pythagorean theorem to compute diagonal pixel distance √(W² + H²)
                and divides by the monitor&apos;s physical diagonal length in inches. For example, a 27-inch 2560 × 1440
                display has √(2560² + 1440²) / 27 = 108.79 pixels per inch.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Why does 3440 × 1440 show 43:18 instead of 21:9?
              </h3>
              <p className="mt-1 text-sm">
                Dividing 3440 and 1440 by their exact greatest common divisor (80) yields 43:18 (2.389:1), whereas exact
                21:9 equals 2.333:1. Monitor manufacturers market 43:18 and 64:27 ultrawides under the umbrella label
                &quot;21:9&quot; for consumer familiarity, while this calculator reports the exact mathematical ratio.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. How many pixels do I need for a sharp 300 DPI print?
              </h3>
              <p className="mt-1 text-sm">
                Multiply your target print width and height in inches by 300. A standard 8 × 10 inch photo requires 2400
                × 3000 pixels (7.2 MP), while an 11 × 14 inch poster requires 3300 × 4200 pixels (13.86 MP) to sustain
                magazine-grade 300 DPI detail.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What is dot pitch and why does it matter on displays?
              </h3>
              <p className="mt-1 text-sm">
                Dot pitch (pixel pitch) is the physical center-to-center distance between adjacent pixels in millimeters,
                computed as 25.4 / PPI. Smaller dot pitches—such as 0.18 mm on a 32-inch 4K panel or 0.11 mm on a Retina
                laptop—make individual pixels invisible at normal desk viewing distances.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What does the scaling ladder tab show in this resolution calculator?
              </h3>
              <p className="mt-1 text-sm">
                The Scaling Ladder tab calculates pixel dimensions, megapixels, and effective PPI across 0.5×, 0.75×,
                1.0×, 1.5×, and 2.0× multipliers. Designers and UI engineers use this ladder to size @2x HiDPI assets or
                benchmark downscaled video render targets without manual math.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why is 4K UHD equal to 8.29 megapixels instead of 4 megapixels?
              </h3>
              <p className="mt-1 text-sm">
                The &quot;4K&quot; label refers to horizontal pixel width (~4,000 pixels wide, specifically 3840 pixels
                in television UHD), whereas megapixels measure two-dimensional area (3840 × 2160 = 8,294,400 pixels ≈
                8.29 MP). Similarly, 1080p Full HD refers to vertical height and equals 2.07 MP.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How is uncompressed RGBA memory calculated from resolution?
              </h3>
              <p className="mt-1 text-sm">
                Each pixel in a standard 32-bit color buffer uses 4 bytes (8 bits each for Red, Green, Blue, and Alpha).
                Multiplying total pixels by 4 bytes and dividing by 1,048,576 (1024²) yields the uncompressed memory
                footprint in MB required to hold a single raw frame.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-teal-700 bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 select-all">
            {PROMPT_TEXT}
          </div>
        </section>
      </article>
    </div>
  );
}
