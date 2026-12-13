import React, { useMemo, useState } from 'react';

type Orientation = 'horizontal' | 'vertical';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface HyperbolaMetrics {
  h: number;
  k: number;
  a: number;
  b: number;
  c: number;
  eccentricity: number;
  vertices: [string, string];
  coVertices: [string, string];
  foci: [string, string];
  asymptotePos: string;
  asymptoteNeg: string;
  asymptoteSlope: number;
  latusRectum: number;
  transverseLength: number;
  conjugateLength: number;
  focalSeparation: number;
  directrices: string;
  standardEquation: string;
  valid: boolean;
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  orientation: Orientation;
  h: number;
  k: number;
  a: number;
  b: number;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'classic-3-4-5',
    label: '3-4-5 Origin Hyperbola',
    subtitle: 'Horizontal · a=3, b=4, c=5',
    orientation: 'horizontal',
    h: 0,
    k: 0,
    a: 3,
    b: 4,
  },
  {
    id: 'shifted-vertical',
    label: 'Shifted Vertical Conic',
    subtitle: 'Center (2, -1) · a=5, b=12',
    orientation: 'vertical',
    h: 2,
    k: -1,
    a: 5,
    b: 12,
  },
  {
    id: 'equilateral',
    label: 'Rectangular Hyperbola',
    subtitle: 'Equal axes a=4, b=4 · e=√2',
    orientation: 'horizontal',
    h: 0,
    k: 0,
    a: 4,
    b: 4,
  },
  {
    id: 'high-eccentricity',
    label: 'High-Eccentricity Branch',
    subtitle: 'Narrow focal spread a=2, b=6',
    orientation: 'vertical',
    h: -3,
    k: 2,
    a: 2,
    b: 6,
  },
];

function fmt(val: number, dec = 4): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = Math.abs(val) < 1e-9 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function formatShift(variable: 'x' | 'y', centerVal: number): string {
  if (Math.abs(centerVal) < 1e-9) return `${variable}²`;
  const sign = centerVal > 0 ? '−' : '+';
  return `(${variable} ${sign} ${fmt(Math.abs(centerVal), 3)})²`;
}

function formatLinearLine(slope: number, h: number, k: number): string {
  const intercept = k - slope * h;
  const mStr = fmt(slope, 4);
  if (Math.abs(intercept) < 1e-9) return `y = ${mStr}x`;
  const sign = intercept >= 0 ? '+' : '−';
  return `y = ${mStr}x ${sign} ${fmt(Math.abs(intercept), 4)}`;
}

function analyzeHyperbola(
  orientation: Orientation,
  h: number,
  k: number,
  a: number,
  b: number
): HyperbolaMetrics {
  const valid = Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0;
  const safeA = valid ? a : 1;
  const safeB = valid ? b : 1;
  const c = Math.sqrt(safeA * safeA + safeB * safeB);
  const eccentricity = c / safeA;

  const isHoriz = orientation === 'horizontal';
  const vertices: [string, string] = isHoriz
    ? [`(${fmt(h - safeA)}, ${fmt(k)})`, `(${fmt(h + safeA)}, ${fmt(k)})`]
    : [`(${fmt(h)}, ${fmt(k - safeA)})`, `(${fmt(h)}, ${fmt(k + safeA)})`];

  const coVertices: [string, string] = isHoriz
    ? [`(${fmt(h)}, ${fmt(k - safeB)})`, `(${fmt(h)}, ${fmt(k + safeB)})`]
    : [`(${fmt(h - safeB)}, ${fmt(k)})`, `(${fmt(h + safeB)}, ${fmt(k)})`];

  const foci: [string, string] = isHoriz
    ? [`(${fmt(h - c)}, ${fmt(k)})`, `(${fmt(h + c)}, ${fmt(k)})`]
    : [`(${fmt(h)}, ${fmt(k - c)})`, `(${fmt(h)}, ${fmt(k + c)})`];

  const slope = isHoriz ? safeB / safeA : safeA / safeB;
  const asymptotePos = formatLinearLine(slope, h, k);
  const asymptoteNeg = formatLinearLine(-slope, h, k);

  const directrixOffset = (safeA * safeA) / c;
  const directrices = isHoriz
    ? `x = ${fmt(h - directrixOffset)} and x = ${fmt(h + directrixOffset)}`
    : `y = ${fmt(k - directrixOffset)} and y = ${fmt(k + directrixOffset)}`;

  const xTerm = formatShift('x', h);
  const yTerm = formatShift('y', k);
  const standardEquation = isHoriz
    ? `${xTerm}/${fmt(safeA * safeA)} − ${yTerm}/${fmt(safeB * safeB)} = 1`
    : `${yTerm}/${fmt(safeA * safeA)} − ${xTerm}/${fmt(safeB * safeB)} = 1`;

  return {
    h,
    k,
    a: safeA,
    b: safeB,
    c,
    eccentricity,
    vertices,
    coVertices,
    foci,
    asymptotePos,
    asymptoteNeg,
    asymptoteSlope: slope,
    latusRectum: (2 * safeB * safeB) / safeA,
    transverseLength: 2 * safeA,
    conjugateLength: 2 * safeB,
    focalSeparation: 2 * c,
    directrices,
    standardEquation,
    valid,
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named HyperbolaCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Support Horizontal and Vertical hyperbola equations with inputs for center (h, k), semi-transverse axis a (> 0), and semi-conjugate axis b (> 0), plus 4 one-click scenario presets.
- Compute focal distance c = sqrt(a² + b²), eccentricity e = c/a, vertices, co-vertices, foci, asymptote equations in slope-intercept form, directrices, and latus rectum length.
- Include a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), an interactive SVG coordinate plot rendering both hyperbola branches, asymptotes, bounding box, vertices, and foci, plus an axis ratio breakdown bar.
- Use a crisp violet/indigo editorial-utility layout with tabular-nums metric cards, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a reference comparison table, common mistakes, 7 FAQs, and this copyable prompt block at the end.`;

export default function HyperbolaCalculator() {
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [hRaw, setHRaw] = useState('0');
  const [kRaw, setKRaw] = useState('0');
  const [aRaw, setARaw] = useState('3');
  const [bRaw, setBRaw] = useState('4');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const parsed = useMemo(() => {
    const h = parseFloat(hRaw);
    const k = parseFloat(kRaw);
    const a = parseFloat(aRaw);
    const b = parseFloat(bRaw);
    return {
      h: Number.isFinite(h) ? h : 0,
      k: Number.isFinite(k) ? k : 0,
      a: Number.isFinite(a) ? a : 0,
      b: Number.isFinite(b) ? b : 0,
    };
  }, [hRaw, kRaw, aRaw, bRaw]);

  const metrics = useMemo(
    () => analyzeHyperbola(orientation, parsed.h, parsed.k, parsed.a, parsed.b),
    [orientation, parsed]
  );

  const applyPreset = (p: PresetScenario) => {
    setOrientation(p.orientation);
    setHRaw(String(p.h));
    setKRaw(String(p.k));
    setARaw(String(p.a));
    setBRaw(String(p.b));
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  // SVG plot centered on (h, k) so both branches & asymptotes are crisp at any shift
  const svgGeometry = useMemo(() => {
    const { a, b, c } = metrics;
    const span = Math.max(c * 1.45, a * 2.2, b * 2.2, 4);
    const scale = 86 / span;
    const cx = 140;
    const cy = 110;

    const buildBranchPath = (sign: 1 | -1) => {
      const pts: string[] = [];
      const tMax = 1.35;
      const steps = 36;
      for (let i = 0; i <= steps; i += 1) {
        const t = -tMax + (2 * tMax * i) / steps;
        const coshT = Math.cosh(t);
        const sinhT = Math.sinh(t);
        const dx = orientation === 'horizontal' ? sign * a * coshT : b * sinhT;
        const dy = orientation === 'horizontal' ? b * sinhT : sign * a * coshT;
        const px = cx + dx * scale;
        const py = cy - dy * scale;
        pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`);
      }
      return pts.join(' ');
    };

    const boxW = (orientation === 'horizontal' ? a : b) * 2 * scale;
    const boxH = (orientation === 'horizontal' ? b : a) * 2 * scale;
    const asymDx = 95;
    const asymDy = metrics.asymptoteSlope * asymDx;

    const v1 =
      orientation === 'horizontal'
        ? { x: cx - a * scale, y: cy }
        : { x: cx, y: cy + a * scale };
    const v2 =
      orientation === 'horizontal'
        ? { x: cx + a * scale, y: cy }
        : { x: cx, y: cy - a * scale };
    const f1 =
      orientation === 'horizontal'
        ? { x: cx - c * scale, y: cy }
        : { x: cx, y: cy + c * scale };
    const f2 =
      orientation === 'horizontal'
        ? { x: cx + c * scale, y: cy }
        : { x: cx, y: cy - c * scale };

    return {
      cx,
      cy,
      branchPos: buildBranchPath(1),
      branchNeg: buildBranchPath(-1),
      boxW,
      boxH,
      asymDx,
      asymDy,
      v1,
      v2,
      f1,
      f2,
    };
  }, [metrics, orientation]);

  const aShare = ((metrics.a * metrics.a) / (metrics.c * metrics.c)) * 100;
  const bShare = 100 - aShare;

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-violet-50/90 via-indigo-50/50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-violet-700 tracking-wide">
                Analytic Geometry · Conic Sections Solver
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Hyperbola Equation &amp; Asymptote Analyzer
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Hyperbola calculator view"
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start md:self-auto"
            >
              {(
                [
                  { id: 'calculator', label: 'Calculator View' },
                  { id: 'trace', label: 'Step-by-Step Trace' },
                  { id: 'reference', label: 'Quick Reference' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === tab.id
                      ? 'bg-white text-violet-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200/70">
            <div className="text-xs font-medium text-slate-500 mb-2">Scenario Presets</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-violet-50/80 border border-slate-200/90 hover:border-violet-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Workspace Content */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Inputs */}
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Transverse Axis Orientation
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => setOrientation('horizontal')}
                      className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        orientation === 'horizontal'
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Horizontal (Left / Right)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrientation('vertical')}
                      className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        orientation === 'vertical'
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Vertical (Up / Down)
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <div className="text-xs font-semibold text-slate-800">Center Coordinates (h, k)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="hyp-h" className="block text-[11px] font-medium text-slate-500 mb-1">
                        Center X (h)
                      </label>
                      <input
                        id="hyp-h"
                        type="number"
                        step="any"
                        value={hRaw}
                        onChange={(e) => setHRaw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="hyp-k" className="block text-[11px] font-medium text-slate-500 mb-1">
                        Center Y (k)
                      </label>
                      <input
                        id="hyp-k"
                        type="number"
                        step="any"
                        value={kRaw}
                        onChange={(e) => setKRaw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <div className="text-xs font-semibold text-slate-800">Semi-Axis Parameters (a &gt; 0, b &gt; 0)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="hyp-a" className="block text-[11px] font-medium text-slate-500 mb-1">
                        Semi-Transverse (a)
                      </label>
                      <input
                        id="hyp-a"
                        type="number"
                        min="0.01"
                        step="any"
                        value={aRaw}
                        onChange={(e) => setARaw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="hyp-b" className="block text-[11px] font-medium text-slate-500 mb-1">
                        Semi-Conjugate (b)
                      </label>
                      <input
                        id="hyp-b"
                        type="number"
                        min="0.01"
                        step="any"
                        value={bRaw}
                        onChange={(e) => setBRaw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                      />
                    </div>
                  </div>
                  {!metrics.valid && (
                    <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      Both semi-axes a and b must be strictly positive numbers (&gt; 0).
                    </div>
                  )}
                </div>

                {/* Standard Form Box */}
                <div className="p-4 rounded-xl bg-violet-50/60 border border-violet-200/70">
                  <div className="text-xs font-semibold text-violet-900">Standard Equation</div>
                  <div className="font-mono text-sm sm:text-base font-semibold text-violet-950 mt-1 break-all">
                    {metrics.standardEquation}
                  </div>
                </div>
              </div>

              {/* Outputs & Graph */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-violet-50/70 border border-violet-200/70">
                    <div className="text-xs font-medium text-violet-800">Focal Distance (c)</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-violet-950 mt-1">
                      {fmt(metrics.c, 4)}
                    </div>
                    <div className="text-[11px] text-violet-700 mt-0.5">c = √(a² + b²)</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Eccentricity (e)</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(metrics.eccentricity, 4)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Always &gt; 1 for hyperbolas</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Latus Rectum</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(metrics.latusRectum, 4)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Focal chord width 2b²/a</div>
                  </div>
                </div>

                {/* Key Features Table */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Computed Geometric Coordinates &amp; Lines
                  </div>
                  <div className="divide-y divide-slate-200/70 text-xs sm:text-sm bg-white">
                    <div className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Vertices</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {metrics.vertices[0]} , {metrics.vertices[1]}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Co-Vertices</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {metrics.coVertices[0]} , {metrics.coVertices[1]}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Foci</span>
                      <span className="font-mono tabular-nums font-semibold text-violet-800">
                        {metrics.foci[0]} , {metrics.foci[1]}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Asymptotes</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {metrics.asymptotePos} &amp; {metrics.asymptoteNeg}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Directrices</span>
                      <span className="font-mono tabular-nums text-slate-900">{metrics.directrices}</span>
                    </div>
                  </div>
                </div>

                {/* Focal Variance Share Bar */}
                <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Focal Squared Contribution: a² vs b² (c² = {fmt(metrics.c * metrics.c, 2)})
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {fmt(aShare, 1)}% / {fmt(bShare, 1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
                    <div className="bg-violet-600 h-full" style={{ width: `${aShare}%` }} />
                    <div className="bg-indigo-400 h-full" style={{ width: `${bShare}%` }} />
                  </div>
                </div>

                {/* SVG Conic Plot */}
                <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-800">
                      Centered Conic Sketch around ({fmt(metrics.h)}, {fmt(metrics.k)})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Solid violet: branches · Dashed: asymptotes · Dots: foci
                    </span>
                  </div>
                  <div className="w-full bg-white border border-slate-200/80 rounded-lg overflow-hidden">
                    <svg viewBox="0 0 280 220" className="w-full h-56" role="img" aria-label="Hyperbola graph with asymptotes and foci">
                      {/* Local Center Axes */}
                      <line x1="140" y1="8" x2="140" y2="212" stroke="#e2e8f0" strokeWidth="1" />
                      <line x1="12" y1="110" x2="268" y2="110" stroke="#e2e8f0" strokeWidth="1" />

                      {/* Central Bounding Rectangle */}
                      <rect
                        x={svgGeometry.cx - svgGeometry.boxW / 2}
                        y={svgGeometry.cy - svgGeometry.boxH / 2}
                        width={svgGeometry.boxW}
                        height={svgGeometry.boxH}
                        fill="none"
                        stroke="#cbd5e1"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />

                      {/* Asymptotes */}
                      <line
                        x1={svgGeometry.cx - svgGeometry.asymDx}
                        y1={svgGeometry.cy + svgGeometry.asymDy}
                        x2={svgGeometry.cx + svgGeometry.asymDx}
                        y2={svgGeometry.cy - svgGeometry.asymDy}
                        stroke="#94a3b8"
                        strokeDasharray="5 4"
                        strokeWidth="1.2"
                      />
                      <line
                        x1={svgGeometry.cx - svgGeometry.asymDx}
                        y1={svgGeometry.cy - svgGeometry.asymDy}
                        x2={svgGeometry.cx + svgGeometry.asymDx}
                        y2={svgGeometry.cy + svgGeometry.asymDy}
                        stroke="#94a3b8"
                        strokeDasharray="5 4"
                        strokeWidth="1.2"
                      />

                      {/* Branches */}
                      <path d={svgGeometry.branchPos} fill="none" stroke="#7c3aed" strokeWidth="2.5" />
                      <path d={svgGeometry.branchNeg} fill="none" stroke="#7c3aed" strokeWidth="2.5" />

                      {/* Vertices */}
                      <circle cx={svgGeometry.v1.x} cy={svgGeometry.v1.y} r="3.5" fill="#4f46e5" />
                      <circle cx={svgGeometry.v2.x} cy={svgGeometry.v2.y} r="3.5" fill="#4f46e5" />

                      {/* Foci */}
                      <circle cx={svgGeometry.f1.x} cy={svgGeometry.f1.y} r="4" fill="#be123c" />
                      <circle cx={svgGeometry.f2.x} cy={svgGeometry.f2.y} r="4" fill="#be123c" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">1. Identify Orientation &amp; Center</h3>
                <p className="text-xs font-mono text-slate-700">
                  Equation: {metrics.standardEquation} → Center (h, k) = ({fmt(metrics.h)}, {fmt(metrics.k)}),{' '}
                  {orientation === 'horizontal' ? 'x-term is positive (opens left/right)' : 'y-term is positive (opens up/down)'}.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">2. Compute Focal Distance c &amp; Eccentricity e</h3>
                <p className="text-xs font-mono text-slate-700">
                  c = √(a² + b²) = √({fmt(metrics.a)}² + {fmt(metrics.b)}²) = √({fmt(metrics.a * metrics.a + metrics.b * metrics.b)}) = {fmt(metrics.c, 4)}
                  <br />e = c / a = {fmt(metrics.c, 4)} / {fmt(metrics.a)} = {fmt(metrics.eccentricity, 4)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">3. Derive Vertices, Foci &amp; Asymptotes</h3>
                <p className="text-xs font-mono text-slate-700">
                  Vertices: {metrics.vertices[0]} and {metrics.vertices[1]}
                  <br />Foci: {metrics.foci[0]} and {metrics.foci[1]}
                  <br />Asymptote Slope m = ±({orientation === 'horizontal' ? 'b/a' : 'a/b'}) = ±{fmt(metrics.asymptoteSlope, 4)}
                  <br />Asymptotes: {metrics.asymptotePos} and {metrics.asymptoteNeg}
                </p>
              </div>
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Horizontal Hyperbola Formulas</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                  <div>(x − h)²/a² − (y − k)²/b² = 1</div>
                  <div>Vertices: (h ± a, k) · Foci: (h ± c, k)</div>
                  <div>Asymptotes: y − k = ±(b/a)(x − h)</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Vertical Hyperbola Formulas</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                  <div>(y − k)²/a² − (x − h)²/b² = 1</div>
                  <div>Vertices: (h, k ± a) · Foci: (h, k ± c)</div>
                  <div>Asymptotes: y − k = ±(a/b)(x − h)</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word Guide */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Does a Hyperbola Calculator Compute?
          </h2>
          <p className="text-base">
            A <strong>hyperbola calculator</strong> analyzes standard conic equations{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">(x−h)²/a² − (y−k)²/b² = 1</code>{' '}
            (horizontal) and{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">(y−k)²/a² − (x−h)²/b² = 1</code>{' '}
            (vertical). From center <code className="font-mono text-sm">(h, k)</code> and semi-axes{' '}
            <code className="font-mono text-sm">a</code> and <code className="font-mono text-sm">b</code>, it calculates
            focal distance <code className="font-mono text-sm">c = √(a² + b²)</code>, eccentricity{' '}
            <code className="font-mono text-sm">e = c / a &gt; 1</code>, exact vertices, co-vertices, foci, directrices,
            and asymptotes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Hyperbola Equations and Properties Work Step by Step
          </h2>
          <p>
            Geometrically, a hyperbola is the set of all points <code className="font-mono text-sm">(x, y)</code> in a
            plane whose absolute difference of distances to two fixed focal points{' '}
            <code className="font-mono text-sm">F₁</code> and <code className="font-mono text-sm">F₂</code> equals a
            positive constant <code className="font-mono text-sm">2a</code>. Unlike ellipses—where{' '}
            <code className="font-mono text-sm">a</code> must exceed <code className="font-mono text-sm">b</code>—a
            hyperbola allows <code className="font-mono text-sm">a</code> to be smaller than, equal to, or larger than{' '}
            <code className="font-mono text-sm">b</code>. Which axis opens outward depends strictly on which squared term
            carries the positive sign.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Determining Transverse vs. Conjugate Axes
          </h3>
          <p>
            The denominator under the positive squared term is always <code className="font-mono text-sm">a²</code>,
            defining the semi-transverse axis connecting the center <code className="font-mono text-sm">(h, k)</code> to
            the two vertices. The denominator under the subtracted squared term is <code className="font-mono text-sm">b²</code>,
            defining the semi-conjugate axis perpendicular to the transverse axis. Together,{' '}
            <code className="font-mono text-sm">2a</code> and <code className="font-mono text-sm">2b</code> form an
            auxiliary rectangle centered at <code className="font-mono text-sm">(h, k)</code> whose diagonals trace the
            exact asymptotes.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Computing Foci, Eccentricity, and Asymptotes
          </h3>
          <p>
            Because both branches curve away from the center toward infinity, the foci sit farther from the center than
            the vertices. Thus the focal relationship uses addition rather than subtraction:{' '}
            <code className="font-mono text-sm">c = √(a² + b²)</code>. Eccentricity{' '}
            <code className="font-mono text-sm">e = c / a</code> measures branch openness: values near{' '}
            <code className="font-mono text-sm">1.05</code> create narrow, sharply curved arms, while large values like{' '}
            <code className="font-mono text-sm">3.2</code> create wide, nearly flat branches. Asymptote slopes equal{' '}
            <code className="font-mono text-sm">±b/a</code> for horizontal hyperbolas and{' '}
            <code className="font-mono text-sm">±a/b</code> for vertical hyperbolas.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Understanding Directrices and Conjugate Hyperbolas
          </h3>
          <p>
            Every hyperbola also possesses two parallel directrix lines located between the center and the vertices at
            distance <code className="font-mono text-sm">a² / c</code> from center <code className="font-mono text-sm">(h, k)</code>.
            For any point <code className="font-mono text-sm">P</code> on a branch, the ratio of its distance to a focus
            over its perpendicular distance to the matching directrix equals the constant eccentricity{' '}
            <code className="font-mono text-sm">e = c / a</code>. Meanwhile, swapping the positive and negative terms in
            the standard equation produces the conjugate hyperbola, which shares the exact same center, central rectangle,
            focal distance <code className="font-mono text-sm">c</code>, and asymptote pair while opening along the
            perpendicular axis.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Hyperbola Examples with Exact Numbers
          </h2>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner): Origin-Centered Horizontal Hyperbola x²/9 − y²/16 = 1
            </h3>
            <p>
              Here <code className="font-mono text-sm">h = 0</code>, <code className="font-mono text-sm">k = 0</code>,{' '}
              <code className="font-mono text-sm">a = √9 = 3</code>, and{' '}
              <code className="font-mono text-sm">b = √16 = 4</code>. Because <code className="font-mono text-sm">x²</code>{' '}
              is positive, the hyperbola opens horizontally. Its focal distance is{' '}
              <code className="font-mono text-sm">c = √(9 + 16) = 5</code>. Therefore, the vertices lie at{' '}
              <code className="font-mono text-sm">(-3, 0)</code> and <code className="font-mono text-sm">(3, 0)</code>, the
              foci lie at <code className="font-mono text-sm">(-5, 0)</code> and{' '}
              <code className="font-mono text-sm">(5, 0)</code>, eccentricity is{' '}
              <code className="font-mono text-sm">5/3 ≈ 1.6667</code>, and the asymptotes are{' '}
              <code className="font-mono text-sm">y = (4/3)x</code> and <code className="font-mono text-sm">y = −(4/3)x</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate): Shifted Vertical Hyperbola (y + 1)²/25 − (x − 2)²/144 = 1
            </h3>
            <p>
              Reading signs carefully gives center <code className="font-mono text-sm">(h, k) = (2, -1)</code>. Since the
              y-term is positive, the hyperbola opens vertically with{' '}
              <code className="font-mono text-sm">a = 5</code> and <code className="font-mono text-sm">b = 12</code>.
              Computing <code className="font-mono text-sm">c = √(25 + 144) = 13</code> places the vertices at{' '}
              <code className="font-mono text-sm">(2, -6)</code> and <code className="font-mono text-sm">(2, 4)</code>, and
              the foci at <code className="font-mono text-sm">(2, -14)</code> and{' '}
              <code className="font-mono text-sm">(2, 12)</code>. Using the vertical asymptote slope{' '}
              <code className="font-mono text-sm">±a/b = ±5/12</code> through <code className="font-mono text-sm">(2, -1)</code>{' '}
              yields <code className="font-mono text-sm">y = 0.4167x − 1.8333</code> and{' '}
              <code className="font-mono text-sm">y = −0.4167x − 0.1667</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Special Case): Rectangular Hyperbola with a = b = 4
            </h3>
            <p>
              When <code className="font-mono text-sm">a = b = 4</code> centered at <code className="font-mono text-sm">(0, 0)</code>,
              the equation is <code className="font-mono text-sm">x²/16 − y²/16 = 1</code>. Focal distance becomes{' '}
              <code className="font-mono text-sm">c = √(16 + 16) = 4√2 ≈ 5.6569</code>, making the eccentricity{' '}
              <code className="font-mono text-sm">e = (4√2)/4 = √2 ≈ 1.4142</code>. Because the asymptote slopes are{' '}
              <code className="font-mono text-sm">±4/4 = ±1</code>, the asymptotes <code className="font-mono text-sm">y = x</code>{' '}
              and <code className="font-mono text-sm">y = −x</code> intersect at a right angle (90°), giving this curve the
              name rectangular or equilateral hyperbola.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Conic Section Reference &amp; Hyperbola Comparison Table
          </h2>
          <p>
            Compare horizontal hyperbolas, vertical hyperbolas, ellipses, and parabolas side by side to avoid sign or
            slope mix-ups during homework and engineering analysis.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Conic Type</th>
                  <th className="py-3 px-4 font-semibold">Focal Formula</th>
                  <th className="py-3 px-4 font-semibold">Eccentricity (e)</th>
                  <th className="py-3 px-4 font-semibold">Asymptote Slope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Horizontal Hyperbola</td>
                  <td className="py-3 px-4 font-mono text-xs">c = √(a² + b²)</td>
                  <td className="py-3 px-4 font-mono tabular-nums">e = c/a &gt; 1</td>
                  <td className="py-3 px-4 font-mono text-xs">±b/a</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Vertical Hyperbola</td>
                  <td className="py-3 px-4 font-mono text-xs">c = √(a² + b²)</td>
                  <td className="py-3 px-4 font-mono tabular-nums">e = c/a &gt; 1</td>
                  <td className="py-3 px-4 font-mono text-xs">±a/b</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Rectangular Hyperbola (a = b)</td>
                  <td className="py-3 px-4 font-mono text-xs">c = a√2</td>
                  <td className="py-3 px-4 font-mono tabular-nums">e = √2 ≈ 1.4142</td>
                  <td className="py-3 px-4 font-mono text-xs">±1 (90° angle)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Ellipse (for contrast)</td>
                  <td className="py-3 px-4 font-mono text-xs">c = √(a² − b²)</td>
                  <td className="py-3 px-4 font-mono tabular-nums">0 ≤ e &lt; 1</td>
                  <td className="py-3 px-4 font-mono text-xs">None (closed curve)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes &amp; Verification Checklist
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Assuming a Must Be Larger Than b
          </h3>
          <p>
            That rule applies only to ellipses. In a hyperbola, <code className="font-mono text-sm">a²</code> is always
            the denominator of the positive term, even if <code className="font-mono text-sm">a &lt; b</code>. For
            example, in <code className="font-mono text-sm">x²/4 − y²/36 = 1</code>, <code className="font-mono text-sm">a = 2</code>{' '}
            and <code className="font-mono text-sm">b = 6</code>, and the hyperbola still opens horizontally.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Flipping the Asymptote Slope for Vertical Hyperbolas
          </h3>
          <p>
            Slope is always rise over run (<code className="font-mono text-sm">Δy / Δx</code>). For horizontal hyperbolas,
            vertical half-height is <code className="font-mono text-sm">b</code> and horizontal half-width is{' '}
            <code className="font-mono text-sm">a</code>, giving slope <code className="font-mono text-sm">±b/a</code>. For
            vertical hyperbolas, vertical half-height is <code className="font-mono text-sm">a</code> and horizontal
            half-width is <code className="font-mono text-sm">b</code>, flipping the slope to{' '}
            <code className="font-mono text-sm">±a/b</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Fast Verification Rule
          </h3>
          <p>
            Plug either computed vertex back into the standard equation: it must evaluate strictly to{' '}
            <code className="font-mono text-sm">1</code>. Then check that <code className="font-mono text-sm">c &gt; a</code>{' '}
            and that both asymptote lines pass cleanly through center <code className="font-mono text-sm">(h, k)</code>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Hyperbola Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. How do I know if a hyperbola is horizontal or vertical?
            </h3>
            <p>
              Look at the signs in standard form when the right-hand side equals 1. If the (x − h)² term is positive and
              the (y − k)² term is subtracted, the transverse axis is horizontal and the branches open left and right. If
              the (y − k)² term is positive and the (x − h)² term is subtracted, the branches open upward and downward.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. Why is c² equal to a² + b² instead of a² − b² for a hyperbola?
            </h3>
            <p>
              In a hyperbola, the foci must sit outside the vertices inside the open curve arms, meaning c is strictly
              greater than a. By the Pythagorean geometry of the central rectangle and asymptotes, the corner distance
              from the center equals √(a² + b²), which matches the exact focal distance c.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. What does eccentricity tell us about the shape of a hyperbola?
            </h3>
            <p>
              Eccentricity e = c / a is always greater than 1 for every hyperbola. When e is slightly above 1 (such as
              1.1), the two branches fold tightly around the foci. As e grows larger (such as 3 or 5), the asymptotes
              open wide and the branches flatten toward parallel lines.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. What are co-vertices on a hyperbola if the curve never touches them?
            </h3>
            <p>
              Co-vertices lie at distance b perpendicular to the transverse axis. Although the hyperbola branches do not
              pass through the co-vertices, those points fix the height or width of the central guiding box, which
              directly sets the slope of the two asymptote lines guiding the curve as x and y grow large.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. How do I convert a general quadratic equation into hyperbola standard form?
            </h3>
            <p>
              Group the x-terms and y-terms together, move the constant to the right side, factor out the leading
              coefficients of x² and y², and complete the square for both variables. Finally, divide every term by the
              right-hand constant so the right side equals 1 and read off h, k, a², and b².
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. What is the latus rectum of a hyperbola?
            </h3>
            <p>
              The latus rectum is the line segment passing through either focus perpendicular to the transverse axis with
              both endpoints on the hyperbola branch. Its total length equals 2b² / a, providing two reliable plotting
              points on each branch beyond the vertex when sketching by hand.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. Where do hyperbolas appear in physics and real-world engineering?
            </h3>
            <p>
              Hyperbolas describe the unbounded gravitational flyby trajectories of interstellar comets and spacecraft
              gravity-assist maneuvers, the shock-wave sonic boom cones on flat terrain, hyperbolic cooling towers in
              power plants, and hyperbolic multilateration (TDOA) used in radio navigation and acoustic source tracking.
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors cursor-pointer"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </section>
  );
}
