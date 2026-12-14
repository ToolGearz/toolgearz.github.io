import { useState, useMemo } from 'react';

type ParabolaInputMode = 'standard' | 'vertex';
type ParabolaViewTab = 'graph' | 'points' | 'steps';

interface ParabolaPreset {
  id: string;
  label: string;
  mode: ParabolaInputMode;
  a: string;
  b: string;
  c: string;
  h: string;
  k: string;
  summary: string;
}

interface SamplePoint {
  x: number;
  y: number;
  label?: string;
}

interface ParabolaAnalysis {
  valid: boolean;
  error?: string;
  a: number;
  b: number;
  c: number;
  h: number;
  k: number;
  p: number;
  focusX: number;
  focusY: number;
  directrixY: number;
  latusRectum: number;
  discriminant: number;
  xIntercepts: number[];
  yIntercept: number;
  opening: 'Upward' | 'Downward';
  standardEquation: string;
  vertexEquation: string;
  samplePoints: SamplePoint[];
  svgCurvePoints: string;
  viewBoxBounds: { minX: number; maxX: number; minY: number; maxY: number };
}

const PARABOLA_PRESETS: ParabolaPreset[] = [
  {
    id: 'classic',
    label: 'Classic Upward (x² - 4x + 3)',
    mode: 'standard',
    a: '1',
    b: '-4',
    c: '3',
    h: '2',
    k: '-1',
    summary: 'Roots at x = 1 and x = 3, vertex at (2, -1)',
  },
  {
    id: 'arch',
    label: 'Downward Bridge Arch',
    mode: 'standard',
    a: '-0.25',
    b: '2',
    c: '5',
    h: '4',
    k: '9',
    summary: 'Opens downward with peak height 9 at x = 4',
  },
  {
    id: 'dish',
    label: 'Satellite Dish (Vertex Form)',
    mode: 'vertex',
    a: '0.125',
    b: '0',
    c: '0',
    h: '0',
    k: '0',
    summary: 'Wide dish with focal length p = 2 units at (0, 2)',
  },
  {
    id: 'shifted',
    label: 'Shifted No-Real-Roots',
    mode: 'vertex',
    a: '2',
    b: '-12',
    c: '23',
    h: '3',
    k: '5',
    summary: 'Vertex at (3, 5) above the x-axis (discriminant < 0)',
  },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Parabola Calculator component styled with Tailwind CSS using an editorial-utility aesthetic (indigo accents on crisp slate surfaces, tabular numerals, hairline borders, no pill badges or thick left borders). Support switching between Standard Form (y = ax^2 + bx + c) and Vertex Form (y = a(x - h)^2 + k) with 4 interactive presets, live calculation of vertex (h, k), axis of symmetry, focal length p = 1/(4a), focus, directrix, latus rectum, discriminant, x-intercepts, y-intercept, and opening direction. Include a clean view switcher for an interactive SVG coordinate plot (showing curve, vertex, focus, directrix, and axis of symmetry), a sampled (x, y) points table, and a step-by-step algebraic derivation trace. Below the workspace, include a complete 1,300+ word SEO/GEO/AEO/SXO educational guide with 3 worked examples, a reference comparison table, 7 detailed FAQs, and a copyable prompt box.`;

function fmtNum(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

function fmtSignedTerm(coeff: number, variable: string, isFirst = false): string {
  if (Math.abs(coeff) < 1e-12) return '';
  const absVal = Math.abs(coeff);
  const numStr = variable && Math.abs(absVal - 1) < 1e-12 ? '' : fmtNum(absVal, 4);
  if (isFirst) {
    return `${coeff < 0 ? '-' : ''}${numStr}${variable}`;
  }
  return `${coeff < 0 ? ' - ' : ' + '}${numStr}${variable}`;
}

export default function ParabolaCalculator() {
  const [mode, setMode] = useState<ParabolaInputMode>('standard');
  const [activeView, setActiveView] = useState<ParabolaViewTab>('graph');
  const [activePreset, setActivePreset] = useState<string>('classic');

  const [aInput, setAInput] = useState<string>('1');
  const [bInput, setBInput] = useState<string>('-4');
  const [cInput, setCInput] = useState<string>('3');
  const [hInput, setHInput] = useState<string>('2');
  const [kInput, setKInput] = useState<string>('-1');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: ParabolaPreset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setAInput(preset.a);
    setBInput(preset.b);
    setCInput(preset.c);
    setHInput(preset.h);
    setKInput(preset.k);
  };

  const handleModeSwitch = (nextMode: ParabolaInputMode) => {
    if (nextMode === mode) return;
    const a = parseFloat(aInput);
    if (Number.isFinite(a) && Math.abs(a) > 1e-12) {
      if (nextMode === 'vertex') {
        const b = parseFloat(bInput) || 0;
        const c = parseFloat(cInput) || 0;
        const h = -b / (2 * a);
        const k = a * h * h + b * h + c;
        setHInput(fmtNum(h, 4));
        setKInput(fmtNum(k, 4));
      } else {
        const h = parseFloat(hInput) || 0;
        const k = parseFloat(kInput) || 0;
        const b = -2 * a * h;
        const c = a * h * h + k;
        setBInput(fmtNum(b, 4));
        setCInput(fmtNum(c, 4));
      }
    }
    setMode(nextMode);
    setActivePreset('custom');
  };

  const analysis = useMemo<ParabolaAnalysis>(() => {
    const a = parseFloat(aInput);
    if (!Number.isFinite(a) || Math.abs(a) < 1e-12) {
      return {
        valid: false,
        error: 'Coefficient "a" must be a non-zero real number. When a = 0, the equation represents a straight line rather than a parabola.',
        a: 0,
        b: 0,
        c: 0,
        h: 0,
        k: 0,
        p: 0,
        focusX: 0,
        focusY: 0,
        directrixY: 0,
        latusRectum: 0,
        discriminant: 0,
        xIntercepts: [],
        yIntercept: 0,
        opening: 'Upward',
        standardEquation: 'Invalid',
        vertexEquation: 'Invalid',
        samplePoints: [],
        svgCurvePoints: '',
        viewBoxBounds: { minX: -5, maxX: 5, minY: -5, maxY: 5 },
      };
    }

    let b = 0;
    let c = 0;
    let h = 0;
    let k = 0;

    if (mode === 'standard') {
      b = parseFloat(bInput);
      c = parseFloat(cInput);
      if (!Number.isFinite(b) || !Number.isFinite(c)) {
        return {
          valid: false,
          error: 'Please enter valid finite numbers for coefficients b and c.',
          a,
          b: 0,
          c: 0,
          h: 0,
          k: 0,
          p: 0,
          focusX: 0,
          focusY: 0,
          directrixY: 0,
          latusRectum: 0,
          discriminant: 0,
          xIntercepts: [],
          yIntercept: 0,
          opening: 'Upward',
          standardEquation: 'Invalid',
          vertexEquation: 'Invalid',
          samplePoints: [],
          svgCurvePoints: '',
          viewBoxBounds: { minX: -5, maxX: 5, minY: -5, maxY: 5 },
        };
      }
      h = -b / (2 * a);
      k = a * h * h + b * h + c;
    } else {
      h = parseFloat(hInput);
      k = parseFloat(kInput);
      if (!Number.isFinite(h) || !Number.isFinite(k)) {
        return {
          valid: false,
          error: 'Please enter valid finite numbers for vertex coordinates h and k.',
          a,
          b: 0,
          c: 0,
          h: 0,
          k: 0,
          p: 0,
          focusX: 0,
          focusY: 0,
          directrixY: 0,
          latusRectum: 0,
          discriminant: 0,
          xIntercepts: [],
          yIntercept: 0,
          opening: 'Upward',
          standardEquation: 'Invalid',
          vertexEquation: 'Invalid',
          samplePoints: [],
          svgCurvePoints: '',
          viewBoxBounds: { minX: -5, maxX: 5, minY: -5, maxY: 5 },
        };
      }
      b = -2 * a * h;
      c = a * h * h + k;
    }

    const p = 1 / (4 * a);
    const focusX = h;
    const focusY = k + p;
    const directrixY = k - p;
    const latusRectum = Math.abs(1 / a);
    const discriminant = b * b - 4 * a * c;
    const yIntercept = c;
    const opening: 'Upward' | 'Downward' = a > 0 ? 'Upward' : 'Downward';

    const xIntercepts: number[] = [];
    if (Math.abs(discriminant) < 1e-10) {
      xIntercepts.push(h);
    } else if (discriminant > 0) {
      const sqrtD = Math.sqrt(discriminant);
      const r1 = (-b - sqrtD) / (2 * a);
      const r2 = (-b + sqrtD) / (2 * a);
      xIntercepts.push(Math.min(r1, r2), Math.max(r1, r2));
    }

    const stdParts = [
      fmtSignedTerm(a, 'x²', true),
      fmtSignedTerm(b, 'x', false),
      fmtSignedTerm(c, '', false),
    ]
      .filter(Boolean)
      .join('');
    const standardEquation = `y = ${stdParts || '0'}`;

    const aStr = Math.abs(a - 1) < 1e-12 ? '' : Math.abs(a + 1) < 1e-12 ? '-' : fmtNum(a, 4);
    const hTerm =
      Math.abs(h) < 1e-12 ? 'x²' : h > 0 ? `(x - ${fmtNum(h, 4)})²` : `(x + ${fmtNum(Math.abs(h), 4)})²`;
    const kTerm = Math.abs(k) < 1e-12 ? '' : k > 0 ? ` + ${fmtNum(k, 4)}` : ` - ${fmtNum(Math.abs(k), 4)}`;
    const vertexEquation = `y = ${aStr}${hTerm}${kTerm}`;

    const span = Math.max(4, Math.abs(p) * 5, xIntercepts.length > 0 ? Math.max(...xIntercepts.map((r) => Math.abs(r - h))) * 1.4 : 4);
    const step = span / 4;
    const samplePoints: SamplePoint[] = [];
    for (let i = -4; i <= 4; i++) {
      const xVal = h + i * (step / 2);
      const yVal = a * xVal * xVal + b * xVal + c;
      samplePoints.push({
        x: xVal,
        y: yVal,
        label: i === 0 ? 'Vertex' : undefined,
      });
    }

    // Build SVG view window around vertex, focus, directrix, and roots
    const halfWidth = Math.max(4, Math.min(25, span));
    const minX = h - halfWidth;
    const maxX = h + halfWidth;
    const edgeY = a * halfWidth * halfWidth + k;
    const yCandidates = [k, focusY, directrixY, edgeY, 0];
    let minY = Math.min(...yCandidates);
    let maxY = Math.max(...yCandidates);
    const yPad = Math.max(1.5, (maxY - minY) * 0.15);
    minY -= yPad;
    maxY += yPad;

    const svgW = 560;
    const svgH = 300;
    const toSvgX = (xVal: number) => ((xVal - minX) / (maxX - minX)) * svgW;
    const toSvgY = (yVal: number) => svgH - ((yVal - minY) / (maxY - minY)) * svgH;

    const polyPts: string[] = [];
    const samples = 80;
    for (let i = 0; i <= samples; i++) {
      const xVal = minX + (i / samples) * (maxX - minX);
      const yVal = a * xVal * xVal + b * xVal + c;
      polyPts.push(`${toSvgX(xVal).toFixed(2)},${toSvgY(yVal).toFixed(2)}`);
    }

    return {
      valid: true,
      a,
      b,
      c,
      h,
      k,
      p,
      focusX,
      focusY,
      directrixY,
      latusRectum,
      discriminant,
      xIntercepts,
      yIntercept,
      opening,
      standardEquation,
      vertexEquation,
      samplePoints,
      svgCurvePoints: polyPts.join(' '),
      viewBoxBounds: { minX, maxX, minY, maxY },
    };
  }, [mode, aInput, bInput, cInput, hInput, kInput]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  const svgW = 560;
  const svgH = 300;
  const { minX, maxX, minY, maxY } = analysis.viewBoxBounds;
  const mapX = (xVal: number) => ((xVal - minX) / (maxX - minX)) * svgW;
  const mapY = (yVal: number) => svgH - ((yVal - minY) / (maxY - minY)) * svgH;

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Tool Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Tinted Editorial Workspace Header */}
        <div className="border-b border-slate-200 bg-indigo-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-800">
                <span>Quadratic Geometry</span>
                <span aria-hidden="true">·</span>
                <span>Standard &amp; Vertex Forms</span>
                <span aria-hidden="true">·</span>
                <span>Conic Analysis</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Parabola Calculator &amp; Conic Geometry Solver
              </h2>
            </div>

            {/* Form Switcher */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => handleModeSwitch('standard')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'standard'
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Standard: ax² + bx + c
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('vertex')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'vertex'
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vertex: a(x - h)² + k
              </button>
            </div>
          </div>

          {/* 4 Scenario Presets */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Scenarios:</span>
            {PARABOLA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'border-indigo-700 bg-indigo-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs + Primary Readouts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column: Equation Inputs */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-slate-50/40">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {mode === 'standard' ? 'Standard Form Coefficients' : 'Vertex Form Parameters'}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {mode === 'standard'
                  ? 'Enter coefficients for y = ax² + bx + c.'
                  : 'Enter scale and vertex coordinates for y = a(x - h)² + k.'}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="parabola-a" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Leading Coefficient (a)
                </label>
                <input
                  id="parabola-a"
                  type="number"
                  step="any"
                  value={aInput}
                  onChange={(e) => {
                    setAInput(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
                />
              </div>

              {mode === 'standard' ? (
                <>
                  <div>
                    <label htmlFor="parabola-b" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Linear Coefficient (b)
                    </label>
                    <input
                      id="parabola-b"
                      type="number"
                      step="any"
                      value={bInput}
                      onChange={(e) => {
                        setBInput(e.target.value);
                        setActivePreset('custom');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="parabola-c" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Constant Term / y-Intercept (c)
                    </label>
                    <input
                      id="parabola-c"
                      type="number"
                      step="any"
                      value={cInput}
                      onChange={(e) => {
                        setCInput(e.target.value);
                        setActivePreset('custom');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="parabola-h" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Vertex x-Coordinate (h)
                    </label>
                    <input
                      id="parabola-h"
                      type="number"
                      step="any"
                      value={hInput}
                      onChange={(e) => {
                        setHInput(e.target.value);
                        setActivePreset('custom');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="parabola-k" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Vertex y-Coordinate (k)
                    </label>
                    <input
                      id="parabola-k"
                      type="number"
                      step="any"
                      value={kInput}
                      onChange={(e) => {
                        setKInput(e.target.value);
                        setActivePreset('custom');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
                    />
                  </div>
                </>
              )}
            </div>

            {analysis.valid && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Standard Form</span>
                  <span className="font-mono font-medium text-slate-900">{analysis.standardEquation}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Vertex Form</span>
                  <span className="font-mono font-medium text-slate-900">{analysis.vertexEquation}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Computed Metrics & Visual Stage */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Parabola Input</p>
                <p className="mt-1 text-xs leading-relaxed">{analysis.error}</p>
              </div>
            ) : (
              <>
                {/* Primary & Secondary Tabular Readout Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3.5">
                    <div className="text-xs font-medium text-indigo-800">Vertex (h, k)</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      ({fmtNum(analysis.h, 3)}, {fmtNum(analysis.k, 3)})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      Opens {analysis.opening}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Focus Point</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      ({fmtNum(analysis.focusX, 3)}, {fmtNum(analysis.focusY, 3)})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      Focal p = {fmtNum(analysis.p, 4)}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Directrix &amp; Axis</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      y = {fmtNum(analysis.directrixY, 3)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      Axis: x = {fmtNum(analysis.h, 3)}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">x-Intercepts</div>
                    <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 truncate">
                      {analysis.xIntercepts.length === 0
                        ? 'None (Δ < 0)'
                        : analysis.xIntercepts.map((r) => fmtNum(r, 3)).join(', ')}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      y-Int: (0, {fmtNum(analysis.yIntercept, 3)})
                    </div>
                  </div>
                </div>

                {/* View Mode Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('graph')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'graph'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Interactive Graph
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('points')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'points'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sampled Points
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
                      Step-by-Step Trace
                    </button>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-500">
                    Δ = {fmtNum(analysis.discriminant, 4)} · Latus Rectum = {fmtNum(analysis.latusRectum, 4)}
                  </div>
                </div>

                {/* View Content */}
                {activeView === 'graph' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-64 overflow-visible"
                        role="img"
                        aria-label="Parabola coordinate graph showing curve, vertex, focus, and directrix"
                      >
                        {/* Axes if visible in bounds */}
                        {minX <= 0 && maxX >= 0 && (
                          <line
                            x1={mapX(0)}
                            y1={0}
                            x2={mapX(0)}
                            y2={svgH}
                            stroke="#cbd5e1"
                            strokeWidth="1.25"
                          />
                        )}
                        {minY <= 0 && maxY >= 0 && (
                          <line
                            x1={0}
                            y1={mapY(0)}
                            x2={svgW}
                            y2={mapY(0)}
                            stroke="#cbd5e1"
                            strokeWidth="1.25"
                          />
                        )}

                        {/* Axis of symmetry */}
                        <line
                          x1={mapX(analysis.h)}
                          y1={0}
                          x2={mapX(analysis.h)}
                          y2={svgH}
                          stroke="#818cf8"
                          strokeWidth="1.25"
                          strokeDasharray="4 4"
                        />

                        {/* Directrix line */}
                        <line
                          x1={0}
                          y1={mapY(analysis.directrixY)}
                          x2={svgW}
                          y2={mapY(analysis.directrixY)}
                          stroke="#d97706"
                          strokeWidth="1.5"
                          strokeDasharray="6 4"
                        />

                        {/* Parabola curve */}
                        <polyline
                          fill="none"
                          stroke="#4338ca"
                          strokeWidth="2.75"
                          strokeLinejoin="round"
                          points={analysis.svgCurvePoints}
                        />

                        {/* Roots */}
                        {analysis.xIntercepts.map((root, idx) => (
                          <circle
                            key={idx}
                            cx={mapX(root)}
                            cy={mapY(0)}
                            r="4"
                            fill="#0f172a"
                          />
                        ))}

                        {/* Vertex */}
                        <circle
                          cx={mapX(analysis.h)}
                          cy={mapY(analysis.k)}
                          r="5.5"
                          fill="#4338ca"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />

                        {/* Focus */}
                        <circle
                          cx={mapX(analysis.focusX)}
                          cy={mapY(analysis.focusY)}
                          r="5"
                          fill="#059669"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
                      <span>Indigo curve: {analysis.standardEquation}</span>
                      <span aria-hidden="true">·</span>
                      <span>Indigo point: Vertex ({fmtNum(analysis.h, 2)}, {fmtNum(analysis.k, 2)})</span>
                      <span aria-hidden="true">·</span>
                      <span>Emerald point: Focus ({fmtNum(analysis.focusX, 2)}, {fmtNum(analysis.focusY, 2)})</span>
                      <span aria-hidden="true">·</span>
                      <span>Dashed amber line: Directrix y = {fmtNum(analysis.directrixY, 2)}</span>
                    </div>
                  </div>
                )}

                {activeView === 'points' && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Point Index</th>
                          <th className="px-4 py-2.5 font-semibold">x Coordinate</th>
                          <th className="px-4 py-2.5 font-semibold">y = f(x)</th>
                          <th className="px-4 py-2.5 font-semibold">Geometric Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {analysis.samplePoints.map((pt, idx) => (
                          <tr key={idx} className={pt.label ? 'bg-indigo-50/40 font-semibold' : ''}>
                            <td className="px-4 py-2 text-slate-500">{idx + 1}</td>
                            <td className="px-4 py-2 text-slate-900">{fmtNum(pt.x, 4)}</td>
                            <td className="px-4 py-2 text-slate-900">{fmtNum(pt.y, 4)}</td>
                            <td className="px-4 py-2 font-sans text-slate-600">
                              {pt.label || (pt.x < analysis.h ? 'Left branch' : 'Right branch')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="space-y-3 text-xs leading-relaxed text-slate-700">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2 font-mono tabular-nums">
                      <div>
                        <span className="font-sans font-semibold text-slate-900">1. Vertex x-coordinate (h): </span>
                        h = -b / (2a) = -({fmtNum(analysis.b, 4)}) / (2 × {fmtNum(analysis.a, 4)}) = {fmtNum(analysis.h, 4)}
                      </div>
                      <div>
                        <span className="font-sans font-semibold text-slate-900">2. Vertex y-coordinate (k): </span>
                        k = a(h)² + b(h) + c = {fmtNum(analysis.k, 4)}
                      </div>
                      <div>
                        <span className="font-sans font-semibold text-slate-900">3. Focal parameter (p): </span>
                        p = 1 / (4a) = 1 / (4 × {fmtNum(analysis.a, 4)}) = {fmtNum(analysis.p, 4)}
                      </div>
                      <div>
                        <span className="font-sans font-semibold text-slate-900">4. Focus &amp; Directrix: </span>
                        Focus = (h, k + p) = ({fmtNum(analysis.focusX, 4)}, {fmtNum(analysis.focusY, 4)}) · Directrix: y = k - p = {fmtNum(analysis.directrixY, 4)}
                      </div>
                      <div>
                        <span className="font-sans font-semibold text-slate-900">5. Discriminant (Δ): </span>
                        Δ = b² - 4ac = ({fmtNum(analysis.b, 4)})² - 4({fmtNum(analysis.a, 4)})({fmtNum(analysis.c, 4)}) = {fmtNum(analysis.discriminant, 4)}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Editorial Guide + FAQs + Prompt Box */}
      <article className="space-y-10 text-slate-700 leading-relaxed">
        {/* 1. AEO Direct Answer & Formula Summary */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Does a Parabola Calculator Compute and Which Formulas Apply?
          </h2>
          <p>
            A parabola calculator determines the exact geometric properties of any vertical quadratic curve from either
            standard form (<strong>y = ax² + bx + c</strong>) or vertex form (<strong>y = a(x - h)² + k</strong>). Using{' '}
            <strong>h = -b / (2a)</strong> and <strong>k = f(h)</strong>, it finds the vertex, axis of symmetry{' '}
            <strong>x = h</strong>, focal length <strong>p = 1 / (4a)</strong>, focus <strong>(h, k + p)</strong>,
            directrix <strong>y = k - p</strong>, and real x-intercepts via the discriminant <strong>Δ = b² - 4ac</strong>.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How the Parabola Calculation Works Step by Step
          </h2>
          <p>
            Every vertical parabola is defined by a quadratic polynomial whose behavior is governed by three parameters.
            Whether you start with expanded standard coefficients or shifted vertex coordinates, the underlying conic
            geometry remains identical because completing the square links both representations algebraically.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Inspect the Leading Coefficient (a) and Opening Direction
          </h3>
          <p>
            The parameter <strong>a</strong> controls both the vertical stretch and the orientation of the parabola.
            Whenever <strong>a &gt; 0</strong>, the curve opens upward like a valley, meaning the vertex is a global
            minimum. Whenever <strong>a &lt; 0</strong>, the curve opens downward like an arch, making the vertex a
            global maximum. Larger absolute values of <strong>|a|</strong> produce narrower, steeper curves, whereas
            fractional values between 0 and 1 create wide, shallow bowls ideal for parabolic dishes and suspension spans.
            If <strong>a = 0</strong>, the quadratic term vanishes and the equation collapses to a straight line.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Locate the Vertex (h, k) and Axis of Symmetry
          </h3>
          <p>
            In vertex form, <strong>(h, k)</strong> is read directly from <strong>y = a(x - h)² + k</strong>, taking
            care to flip the sign inside the parentheses because subtraction shifts right. In standard form{' '}
            <strong>y = ax² + bx + c</strong>, the horizontal vertex coordinate is derived by setting the first
            derivative <strong>2ax + b = 0</strong>, yielding <strong>h = -b / (2a)</strong>. Substituting{' '}
            <strong>h</strong> back into the function gives <strong>k = ah² + bh + c</strong>, which simplifies to{' '}
            <strong>c - b² / (4a)</strong>. The vertical line <strong>x = h</strong> serves as the axis of symmetry
            splitting the curve into two mirror-image halves.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Compute Focal Length (p), Focus, Directrix, and Latus Rectum
          </h3>
          <p>
            As a conic section, a parabola is the locus of all points equidistant from a fixed point called the focus
            and a fixed horizontal line called the directrix. Rewriting vertex form as{' '}
            <strong>(x - h)² = 4p(y - k)</strong> reveals the signed focal distance <strong>p = 1 / (4a)</strong>. The
            focus sits inside the curve at <strong>(h, k + p)</strong>, while the directrix lies outside the vertex at{' '}
            <strong>y = k - p</strong>. The horizontal chord passing through the focus has length{' '}
            <strong>|4p| = |1 / a|</strong>, known as the latus rectum.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Evaluate the Discriminant and Intercepts
          </h3>
          <p>
            The y-intercept always occurs at <strong>(0, c)</strong>, found by evaluating <strong>f(0)</strong>. The
            x-intercepts (roots) satisfy <strong>ax² + bx + c = 0</strong>. Computing{' '}
            <strong>Δ = b² - 4ac</strong> determines root count: two distinct real roots when <strong>Δ &gt; 0</strong>,
            one repeated root tangent at the vertex when <strong>Δ = 0</strong>, and zero real x-intercepts when{' '}
            <strong>Δ &lt; 0</strong>.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Standard Quadratic y = x² - 4x + 3
          </h3>
          <p>
            Start with coefficients <strong>a = 1</strong>, <strong>b = -4</strong>, and <strong>c = 3</strong>.
            Because <strong>a &gt; 0</strong>, the parabola opens upward. Compute{' '}
            <strong>h = -(-4) / (2 × 1) = 2</strong> and <strong>k = (2)² - 4(2) + 3 = -1</strong>, placing the vertex
            at <strong>(2, -1)</strong> and axis of symmetry at <strong>x = 2</strong>. The focal parameter is{' '}
            <strong>p = 1 / (4 × 1) = 0.25</strong>, so the focus is at <strong>(2, -0.75)</strong> and the directrix
            is <strong>y = -1.25</strong>. The discriminant is <strong>(-4)² - 4(1)(3) = 4</strong>, giving two exact
            real roots: <strong>x = (4 - 2) / 2 = 1</strong> and <strong>x = (4 + 2) / 2 = 3</strong>, with y-intercept
            at <strong>(0, 3)</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Parabolic Bridge Arch y = -0.25x² + 2x + 5
          </h3>
          <p>
            Civil engineers model vertical clearance under a bridge arch with <strong>a = -0.25</strong>,{' '}
            <strong>b = 2</strong>, and <strong>c = 5</strong> meters. Since <strong>a &lt; 0</strong>, the arch opens
            downward. Its peak horizontal position is <strong>h = -2 / (2 × -0.25) = 4</strong> meters, and peak
            clearance is <strong>k = -0.25(16) + 2(4) + 5 = 9</strong> meters. Focal length is{' '}
            <strong>p = 1 / (4 × -0.25) = -1</strong>, yielding focus <strong>(4, 8)</strong> and directrix{' '}
            <strong>y = 10</strong>. With discriminant <strong>Δ = 4 - 4(-0.25)(5) = 9</strong>, the arch meets ground
            level (<strong>y = 0</strong>) at <strong>x = (-2 ± 3) / (-0.5)</strong>, giving footings at{' '}
            <strong>x = -2</strong> and <strong>x = 10</strong> meters (a 12-meter total span).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Satellite Dish Reflector y = 0.125(x - 0)² + 0
          </h3>
          <p>
            An RF engineer designs a parabolic dish with vertex at the origin <strong>(0, 0)</strong> and scale{' '}
            <strong>a = 0.125</strong> (or <strong>1/8</strong>). Using vertex form, the standard coefficients are{' '}
            <strong>b = 0</strong> and <strong>c = 0</strong>. The focal length is{' '}
            <strong>p = 1 / (4 × 0.125) = 2</strong> feet, meaning the feed horn receiver must be mounted exactly at{' '}
            <strong>(0, 2)</strong> so incoming parallel radio waves reflect precisely onto the sensor. The directrix
            lies behind the dish at <strong>y = -2</strong>, and the latus rectum spanning horizontally through the
            focus measures <strong>|1 / 0.125| = 8</strong> feet wide.
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Parabola Formulas &amp; Benchmark Comparison Table
          </h2>
          <p>
            The reference table below summarizes exact algebraic conversions and conic benchmarks across standard form,
            vertex form, and focal geometry for fast verification.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Property</th>
                  <th className="px-4 py-3 font-semibold">Standard Form (ax² + bx + c)</th>
                  <th className="px-4 py-3 font-semibold">Vertex Form (a(x - h)² + k)</th>
                  <th className="px-4 py-3 font-semibold">Benchmark Example (x² - 4x + 3)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Vertex (h, k)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-b/(2a), c - b²/(4a))</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(h, k)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">(2, -1)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Axis of Symmetry</td>
                  <td className="px-4 py-2.5 font-mono text-xs">x = -b/(2a)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">x = h</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">x = 2</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Focal Length (p)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">1 / (4a)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">1 / (4a)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">p = 0.25</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Focus Coordinates</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-b/(2a), k + 1/(4a))</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(h, k + p)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">(2, -0.75)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Directrix Line</td>
                  <td className="px-4 py-2.5 font-mono text-xs">y = k - 1/(4a)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">y = k - p</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">y = -1.25</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Latus Rectum Width</td>
                  <td className="px-4 py-2.5 font-mono text-xs">|1 / a|</td>
                  <td className="px-4 py-2.5 font-mono text-xs">|4p| = |1 / a|</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">1.0000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">y-Intercept</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(0, c)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(0, ah² + k)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">(0, 3)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Common Mistakes, Optimization Tips & Verification Rules */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Verification Rules &amp; Precision Tips
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Sign Errors in Vertex Form and -b / (2a)
          </h3>
          <p>
            The most frequent algebraic mistake when reading vertex form is misinterpreting the sign of{' '}
            <strong>h</strong>. Because the canonical equation is <strong>a(x - h)² + k</strong>, an expression like{' '}
            <strong>(x + 3)²</strong> corresponds to <strong>h = -3</strong>, not <strong>+3</strong>. Similarly, in{' '}
            <strong>h = -b / (2a)</strong>, dropping the leading negative sign or dividing only by <strong>a</strong>{' '}
            instead of <strong>2a</strong> shifts the vertex and axis of symmetry to the wrong quadrant.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Confusing Focus Distance with Coefficient a
          </h3>
          <p>
            Many students assume the focus sits <strong>a</strong> units above the vertex, when in reality{' '}
            <strong>p = 1 / (4a)</strong> has an inverse relationship with <strong>a</strong>. Narrow curves with large{' '}
            <strong>|a|</strong> (for example <strong>a = 10</strong>) have a tiny focal length{' '}
            <strong>p = 0.025</strong> close to the vertex, while wide reflectors with small <strong>a</strong> (such
            as <strong>a = 0.05</strong>) place the focus <strong>5</strong> units away.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Three-Point Geometric Verification Rule
          </h3>
          <p>
            To verify any manual parabola calculation without graphing software, check three invariants: first, confirm
            that the midpoint of any two real x-intercepts equals <strong>h = (x₁ + x₂) / 2</strong>; second, verify
            that evaluating <strong>f(h + 1)</strong> equals <strong>k + a</strong>; third, ensure the vertical distance
            from the vertex to the focus equals the vertical distance from the vertex to the directrix.
          </p>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Parabola Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How does a parabola calculator find the vertex from standard form?
              </h3>
              <p className="mt-1 text-sm">
                The parabola calculator finds the vertex (h, k) from y = ax² + bx + c by computing h = -b / (2a) for
                the horizontal coordinate, then substituting x = h back into the quadratic expression to obtain k = ah²
                + bh + c. This process is algebraically equivalent to completing the square and guarantees exact
                extrema coordinates.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. What is the difference between the focus and the vertex of a parabola?
              </h3>
              <p className="mt-1 text-sm">
                The vertex (h, k) is the turning point lying directly on the parabola curve where its slope is zero,
                while the focus (h, k + p) is an interior reference point located p = 1 / (4a) units along the axis of
                symmetry. Every point on the curve sits at the exact same distance from the focus and the directrix
                line.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why does the parabola calculator show no real x-intercepts sometimes?
              </h3>
              <p className="mt-1 text-sm">
                A parabola has no real x-intercepts when its discriminant Δ = b² - 4ac is strictly negative. Visually,
                this occurs whenever an upward-opening parabola has its vertex above the x-axis (k &gt; 0) or a
                downward-opening parabola has its vertex below the x-axis (k &lt; 0), so the curve never crosses y = 0.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Can I switch between standard form and vertex form inside this parabola calculator?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Clicking the Standard or Vertex mode toggle at the top of the parabola calculator automatically
                converts your current parameters using b = -2ah and c = ah² + k (or h = -b / (2a) and k = ah² + bh + c)
                so you can inspect and adjust either representation without losing curve geometry.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What does the focal length p mean for negative values of a?
              </h3>
              <p className="mt-1 text-sm">
                When coefficient a is negative, the parabola opens downward and p = 1 / (4a) is negative. A negative p
                value places the focus below the vertex at k + p and positions the horizontal directrix above the
                vertex at k - p, preserving the reflection property for downward arches and domes.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What is the latus rectum reported by the parabola calculator?
              </h3>
              <p className="mt-1 text-sm">
                The latus rectum is the line segment passing through the focus parallel to the directrix with endpoints
                on the parabola. Its exact length equals |4p| = |1 / a|. Engineers and physicists use this width
                measurement to quickly gauge the aperture opening at the focal plane of a parabolic mirror or antenna.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How accurate are the sampled points and graph in this parabola calculator?
              </h3>
              <p className="mt-1 text-sm">
                All algebraic outputs—including vertex coordinates, focal length, directrix, discriminant, and roots—are
                computed in IEEE 754 double-precision floating-point arithmetic and formatted to four decimal places.
                The interactive SVG plot samples 81 points dynamically centered around the vertex and intercepts for
                smooth geometric fidelity.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Prompt to Build This Tool */}
        <section className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-indigo-700 bg-indigo-700 text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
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
