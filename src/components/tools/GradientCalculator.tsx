import { useMemo, useState } from 'react';

type GradientMode = 'two-point' | 'terrain' | 'vector';
type ScalarTemplate = 'quadratic' | 'trig' | 'exponential';

interface GradientPreset {
  id: string;
  label: string;
  mode: GradientMode;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  run: number;
  rise: number;
  unit: 'ft' | 'm';
  scalarType: ScalarTemplate;
  coefA: number;
  coefB: number;
  coefC: number;
  evalX: number;
  evalY: number;
  dirAngleDeg: number;
  note: string;
}

const PRESETS: GradientPreset[] = [
  {
    id: 'linear-slope',
    label: 'Two-Point Slope (m=2)',
    mode: 'two-point',
    x1: 1,
    y1: 2,
    x2: 5,
    y2: 10,
    run: 12,
    rise: 1,
    unit: 'ft',
    scalarType: 'quadratic',
    coefA: 2,
    coefB: 3,
    coefC: 1,
    evalX: 2,
    evalY: -1,
    dirAngleDeg: 45,
    note: '(1, 2) to (5, 10) with angle 63.43°',
  },
  {
    id: 'negative-diagonal',
    label: 'Negative Slope (m=-2)',
    mode: 'two-point',
    x1: -3,
    y1: 7,
    x2: 4,
    y2: -7,
    run: 100,
    rise: 6,
    unit: 'm',
    scalarType: 'quadratic',
    coefA: 2,
    coefB: 3,
    coefC: 1,
    evalX: 2,
    evalY: -1,
    dirAngleDeg: 45,
    note: 'Descending line (-3, 7) to (4, -7)',
  },
  {
    id: 'ada-ramp',
    label: 'ADA Ramp (8.33%)',
    mode: 'terrain',
    x1: 0,
    y1: 0,
    x2: 12,
    y2: 1,
    run: 12,
    rise: 1,
    unit: 'ft',
    scalarType: 'quadratic',
    coefA: 2,
    coefB: 3,
    coefC: 1,
    evalX: 2,
    evalY: -1,
    dirAngleDeg: 45,
    note: '1:12 wheelchair ramp compliance check',
  },
  {
    id: 'vector-grad',
    label: 'Vector ∇f(x, y)',
    mode: 'vector',
    x1: 1,
    y1: 2,
    x2: 5,
    y2: 10,
    run: 12,
    rise: 1,
    unit: 'm',
    scalarType: 'quadratic',
    coefA: 2,
    coefB: 3,
    coefC: 1,
    evalX: 2,
    evalY: -1,
    dirAngleDeg: 30,
    note: '∇(2x² + 3y² + xy) at (2, −1)',
  },
];

const BUILD_PROMPT = `Build a single-file, production-ready React + TypeScript Gradient Calculator component using Tailwind CSS (no external charting or math libraries). Include:
1. Three calculation modes: Two-Point Line Slope (m, rise/run, inclination angle in deg/rad, Euclidean distance, midpoint, y = mx + b, perpendicular slope -1/m), Road & Terrain Grade % (run, rise, unit m/ft, grade %, 1:N ratio, hypotenuse length, ADA/highway classification), and Multivariable Vector Gradient ∇f(x,y) (partial derivatives ∂f/∂x, ∂f/∂y, magnitude ||∇f||, unit ascent vector, directional derivative).
2. Four one-click presets, an interactive inline SVG coordinate plot showing the two points and rise/run triangle, visual grade classification meter, and equation cards.
3. A complete 1,300+ word search-driven educational guide with step-by-step math, 3 worked examples, reference comparison table, common mistakes, and 7 FAQs.`;

function formatNum(val: number, digits = 4): string {
  if (!Number.isFinite(val)) return 'Undefined';
  return Number(val.toFixed(digits)).toString();
}

export function GradientCalculator() {
  const [mode, setMode] = useState<GradientMode>('two-point');
  const [x1, setX1] = useState<number>(1);
  const [y1, setY1] = useState<number>(2);
  const [x2, setX2] = useState<number>(5);
  const [y2, setY2] = useState<number>(10);

  const [run, setRun] = useState<number>(12);
  const [rise, setRise] = useState<number>(1);
  const [unit, setUnit] = useState<'ft' | 'm'>('ft');

  const [scalarType, setScalarType] = useState<ScalarTemplate>('quadratic');
  const [coefA, setCoefA] = useState<number>(2);
  const [coefB, setCoefB] = useState<number>(3);
  const [coefC, setCoefC] = useState<number>(1);
  const [evalX, setEvalX] = useState<number>(2);
  const [evalY, setEvalY] = useState<number>(-1);
  const [dirAngleDeg, setDirAngleDeg] = useState<number>(30);

  const [activePreset, setActivePreset] = useState<string>('linear-slope');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (p: GradientPreset) => {
    setActivePreset(p.id);
    setMode(p.mode);
    setX1(p.x1);
    setY1(p.y1);
    setX2(p.x2);
    setY2(p.y2);
    setRun(p.run);
    setRise(p.rise);
    setUnit(p.unit);
    setScalarType(p.scalarType);
    setCoefA(p.coefA);
    setCoefB(p.coefB);
    setCoefC(p.coefC);
    setEvalX(p.evalX);
    setEvalY(p.evalY);
    setDirAngleDeg(p.dirAngleDeg);
  };

  // Mode 1: Two-Point Calculation
  const twoPointResult = useMemo(() => {
    if (![x1, y1, x2, y2].every(Number.isFinite)) {
      return { valid: false, error: 'All coordinate inputs must be valid numbers.' };
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const isVertical = Math.abs(dx) < 1e-12;
    const isHorizontal = Math.abs(dy) < 1e-12;
    const slope = isVertical ? Infinity : dy / dx;
    const angleRad = isVertical ? Math.PI / 2 : Math.atan(slope);
    const angleDeg = (angleRad * 180) / Math.PI;
    const distance = Math.hypot(dx, dy);
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const yIntercept = isVertical ? Infinity : y1 - slope * x1;
    const perpSlope = isVertical ? 0 : isHorizontal ? Infinity : -1 / slope;
    const gradePct = isVertical ? Infinity : Math.abs(slope) * 100;

    let equation = '';
    if (isVertical) {
      equation = `x = ${formatNum(x1)}`;
    } else if (isHorizontal) {
      equation = `y = ${formatNum(y1)}`;
    } else {
      const sign = yIntercept >= 0 ? '+' : '−';
      equation = `y = ${formatNum(slope)}x ${sign} ${formatNum(Math.abs(yIntercept))}`;
    }

    return {
      valid: true,
      dx,
      dy,
      isVertical,
      isHorizontal,
      slope,
      angleRad,
      angleDeg,
      distance,
      midX,
      midY,
      yIntercept,
      perpSlope,
      gradePct,
      equation,
    };
  }, [x1, y1, x2, y2]);

  // Mode 2: Terrain / Road Grade
  const terrainResult = useMemo(() => {
    if (!Number.isFinite(run) || !Number.isFinite(rise) || run <= 0) {
      return { valid: false, error: 'Horizontal run must be strictly greater than 0.' };
    }
    const gradePct = (rise / run) * 100;
    const absGrade = Math.abs(gradePct);
    const angleRad = Math.atan2(rise, run);
    const angleDeg = (angleRad * 180) / Math.PI;
    const rampLength = Math.hypot(run, rise);
    const ratioN = Math.abs(rise) > 1e-12 ? run / Math.abs(rise) : Infinity;

    let classification = 'Flat / Drainage Minimum';
    if (absGrade <= 2) classification = 'Gentle Drainage / Walkable (< 2%)';
    else if (absGrade <= 8.334) classification = 'ADA Accessible Ramp Compliant (≤ 8.33%)';
    else if (absGrade <= 12) classification = 'Steep Driveway / Mountain Highway (8.4%–12%)';
    else classification = 'Extreme Grade / Structural Stair Terrain (> 12%)';

    return {
      valid: true,
      gradePct,
      absGrade,
      angleRad,
      angleDeg,
      rampLength,
      ratioN,
      classification,
    };
  }, [run, rise]);

  // Mode 3: Multivariable Vector Gradient
  const vectorResult = useMemo(() => {
    if (![coefA, coefB, coefC, evalX, evalY, dirAngleDeg].every(Number.isFinite)) {
      return { valid: false, error: 'All function coefficients and coordinates must be finite numbers.' };
    }

    let fVal = 0;
    let dfdx = 0;
    let dfdy = 0;
    let formulaText = '';

    if (scalarType === 'quadratic') {
      fVal = coefA * evalX * evalX + coefB * evalY * evalY + coefC * evalX * evalY;
      dfdx = 2 * coefA * evalX + coefC * evalY;
      dfdy = 2 * coefB * evalY + coefC * evalX;
      formulaText = `f(x, y) = ${coefA}x² + ${coefB}y² + ${coefC}xy`;
    } else if (scalarType === 'trig') {
      fVal = coefA * Math.sin(coefB * evalX) * Math.cos(coefC * evalY);
      dfdx = coefA * coefB * Math.cos(coefB * evalX) * Math.cos(coefC * evalY);
      dfdy = -coefA * coefC * Math.sin(coefB * evalX) * Math.sin(coefC * evalY);
      formulaText = `f(x, y) = ${coefA}·sin(${coefB}x)·cos(${coefC}y)`;
    } else {
      const expTerm = Math.exp(Math.max(-20, Math.min(20, coefB * evalX + coefC * evalY)));
      fVal = coefA * expTerm;
      dfdx = coefA * coefB * expTerm;
      dfdy = coefA * coefC * expTerm;
      formulaText = `f(x, y) = ${coefA}·e^(${coefB}x + ${coefC}y)`;
    }

    const magnitude = Math.hypot(dfdx, dfdy);
    const unitX = magnitude > 1e-12 ? dfdx / magnitude : 0;
    const unitY = magnitude > 1e-12 ? dfdy / magnitude : 0;
    const alphaRad = (dirAngleDeg * Math.PI) / 180;
    const dirDeriv = dfdx * Math.cos(alphaRad) + dfdy * Math.sin(alphaRad);

    return {
      valid: true,
      fVal,
      dfdx,
      dfdy,
      magnitude,
      unitX,
      unitY,
      dirDeriv,
      formulaText,
    };
  }, [scalarType, coefA, coefB, coefC, evalX, evalY, dirAngleDeg]);

  // SVG Coordinate Mapping for Two-Point Plot
  const svgPlot = useMemo(() => {
    const w = 360;
    const h = 210;
    const pad = 28;
    const minX = Math.min(x1, x2, 0) - 1;
    const maxX = Math.max(x1, x2, 0) + 1;
    const minY = Math.min(y1, y2, 0) - 1;
    const maxY = Math.max(y1, y2, 0) + 1;
    const spanX = maxX - minX || 2;
    const spanY = maxY - minY || 2;

    const toSvgX = (vx: number) => pad + ((vx - minX) / spanX) * (w - pad * 2);
    const toSvgY = (vy: number) => pad + ((maxY - vy) / spanY) * (h - pad * 2);

    return {
      w,
      h,
      p1: { x: toSvgX(x1), y: toSvgY(y1) },
      p2: { x: toSvgX(x2), y: toSvgY(y2) },
      corner: { x: toSvgX(x2), y: toSvgY(y1) },
      axisX: toSvgY(0),
      axisY: toSvgX(0),
    };
  }, [x1, y1, x2, y2]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Calculator Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-indigo-700">
              Linear Slope · Terrain Grade % · Multivariable Calculus ∇f
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Gradient, Slope &amp; Partial Derivative Calculator
            </h2>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'two-point', label: 'Two-Point Slope' },
                { id: 'terrain', label: 'Road Grade %' },
                { id: 'vector', label: 'Vector ∇f(x, y)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActivePreset('');
                  setMode(tab.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  mode === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-slate-500">Scenario Presets</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  activePreset === preset.id
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-500">{preset.note}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Mode-Specific Interactive UI */}
        {mode === 'two-point' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="grad-x1" className="block text-xs font-semibold text-slate-700">
                    Point 1: x₁
                  </label>
                  <input
                    id="grad-x1"
                    type="number"
                    step="any"
                    value={Number.isNaN(x1) ? '' : x1}
                    onChange={(e) => {
                      setActivePreset('');
                      setX1(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="grad-y1" className="block text-xs font-semibold text-slate-700">
                    Point 1: y₁
                  </label>
                  <input
                    id="grad-y1"
                    type="number"
                    step="any"
                    value={Number.isNaN(y1) ? '' : y1}
                    onChange={(e) => {
                      setActivePreset('');
                      setY1(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="grad-x2" className="block text-xs font-semibold text-slate-700">
                    Point 2: x₂
                  </label>
                  <input
                    id="grad-x2"
                    type="number"
                    step="any"
                    value={Number.isNaN(x2) ? '' : x2}
                    onChange={(e) => {
                      setActivePreset('');
                      setX2(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="grad-y2" className="block text-xs font-semibold text-slate-700">
                    Point 2: y₂
                  </label>
                  <input
                    id="grad-y2"
                    type="number"
                    step="any"
                    value={Number.isNaN(y2) ? '' : y2}
                    onChange={(e) => {
                      setActivePreset('');
                      setY2(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">Slope Formula</div>
                <div className="mt-1 font-mono text-slate-700">
                  m = (y₂ − y₁) / (x₂ − x₁) = Δy / Δx
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {!twoPointResult.valid ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                  {twoPointResult.error}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
                      <div className="text-[11px] font-medium text-indigo-800">Gradient (m)</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {twoPointResult.isVertical ? 'Undefined' : formatNum(twoPointResult.slope!)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Angle (θ)</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatNum(twoPointResult.angleDeg!, 2)}°
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Distance (d)</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatNum(twoPointResult.distance!, 4)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Rise / Run</div>
                      <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatNum(twoPointResult.dy!, 2)} / {formatNum(twoPointResult.dx!, 2)}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-12">
                    <div className="rounded-lg border border-slate-200 bg-white p-3 sm:col-span-7">
                      <div className="mb-1.5 text-xs font-semibold text-slate-700">
                        Coordinate Geometry &amp; Rise/Run Triangle
                      </div>
                      <svg
                        viewBox={`0 0 ${svgPlot.w} ${svgPlot.h}`}
                        className="h-44 w-full rounded border border-slate-100 bg-slate-50"
                        role="img"
                        aria-label="Two point gradient plot"
                      >
                        <line x1={0} y1={svgPlot.axisX} x2={svgPlot.w} y2={svgPlot.axisX} stroke="#cbd5e1" strokeWidth="1" />
                        <line x1={svgPlot.axisY} y1={0} x2={svgPlot.axisY} y2={svgPlot.h} stroke="#cbd5e1" strokeWidth="1" />
                        <line
                          x1={svgPlot.p1.x}
                          y1={svgPlot.p1.y}
                          x2={svgPlot.corner.x}
                          y2={svgPlot.corner.y}
                          stroke="#94a3b8"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        <line
                          x1={svgPlot.corner.x}
                          y1={svgPlot.corner.y}
                          x2={svgPlot.p2.x}
                          y2={svgPlot.p2.y}
                          stroke="#059669"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        <line
                          x1={svgPlot.p1.x}
                          y1={svgPlot.p1.y}
                          x2={svgPlot.p2.x}
                          y2={svgPlot.p2.y}
                          stroke="#4f46e5"
                          strokeWidth="2.5"
                        />
                        <circle cx={svgPlot.p1.x} cy={svgPlot.p1.y} r="4.5" fill="#4f46e5" />
                        <circle cx={svgPlot.p2.x} cy={svgPlot.p2.y} r="4.5" fill="#059669" />
                      </svg>
                    </div>

                    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:col-span-5">
                      <div className="font-semibold text-slate-800">Line Properties</div>
                      <div className="flex justify-between border-b border-slate-100 py-1">
                        <span className="text-slate-500">Equation</span>
                        <span className="font-mono font-semibold text-slate-900">{twoPointResult.equation}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 py-1">
                        <span className="text-slate-500">Midpoint</span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          ({formatNum(twoPointResult.midX!, 2)}, {formatNum(twoPointResult.midY!, 2)})
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 py-1">
                        <span className="text-slate-500">Perp. Slope</span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          {Number.isFinite(twoPointResult.perpSlope) ? formatNum(twoPointResult.perpSlope!, 4) : 'Undefined'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">Radians / Grade</span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          {formatNum(twoPointResult.angleRad!, 3)} rad ·{' '}
                          {Number.isFinite(twoPointResult.gradePct) ? `${formatNum(twoPointResult.gradePct!, 1)}%` : '∞'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {mode === 'terrain' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Measurement Units</span>
                <div className="inline-flex rounded border border-slate-200 bg-white p-0.5">
                  {(['ft', 'm'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`rounded px-2.5 py-1 text-xs font-semibold ${
                        unit === u ? 'bg-indigo-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      {u === 'ft' ? 'Feet (ft)' : 'Meters (m)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="terrain-run" className="block text-xs font-semibold text-slate-700">
                    Horizontal Run ({unit})
                  </label>
                  <input
                    id="terrain-run"
                    type="number"
                    min={0.01}
                    step="any"
                    value={Number.isNaN(run) ? '' : run}
                    onChange={(e) => {
                      setActivePreset('');
                      setRun(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="terrain-rise" className="block text-xs font-semibold text-slate-700">
                    Vertical Rise ({unit})
                  </label>
                  <input
                    id="terrain-rise"
                    type="number"
                    step="any"
                    value={Number.isNaN(rise) ? '' : rise}
                    onChange={(e) => {
                      setActivePreset('');
                      setRise(parseFloat(e.target.value));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">Road &amp; Ramp Grade Formula</div>
                <div className="mt-1 font-mono text-slate-700">
                  Grade % = (Rise / Run) × 100% &nbsp;|&nbsp; θ = atan(Rise / Run)
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {!terrainResult.valid ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                  {terrainResult.error}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
                      <div className="text-[11px] font-medium text-indigo-800">Grade %</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatNum(terrainResult.gradePct!, 2)}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Slope Angle</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatNum(terrainResult.angleDeg!, 2)}°
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Gradient Ratio</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {Number.isFinite(terrainResult.ratioN) ? `1 : ${formatNum(terrainResult.ratioN!, 1)}` : 'Flat'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Ramp Length</div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatNum(terrainResult.rampLength!, 3)} {unit}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">Engineering Grade Classification</span>
                      <span className="font-semibold text-indigo-700">{terrainResult.classification}</span>
                    </div>
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                        style={{ width: `${Math.min(100, (terrainResult.absGrade! / 25) * 100)}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                      <span>0% Flat</span>
                      <span>8.33% ADA Max</span>
                      <span>15% Steep</span>
                      <span>25%+ Extreme</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {mode === 'vector' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
              <div>
                <span className="block text-xs font-semibold text-slate-700">Scalar Field f(x, y)</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'quadratic', label: 'ax²+by²+cxy' },
                      { id: 'trig', label: 'a·sin·cos' },
                      { id: 'exponential', label: 'a·e^(bx+cy)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActivePreset('');
                        setScalarType(item.id);
                      }}
                      className={`rounded-lg border px-2 py-2 font-mono text-[11px] font-semibold transition-colors ${
                        scalarType === item.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="vec-a" className="block text-xs font-semibold text-slate-700">
                    Coef a
                  </label>
                  <input
                    id="vec-a"
                    type="number"
                    step="any"
                    value={Number.isNaN(coefA) ? '' : coefA}
                    onChange={(e) => setCoefA(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="vec-b" className="block text-xs font-semibold text-slate-700">
                    Coef b
                  </label>
                  <input
                    id="vec-b"
                    type="number"
                    step="any"
                    value={Number.isNaN(coefB) ? '' : coefB}
                    onChange={(e) => setCoefB(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="vec-c" className="block text-xs font-semibold text-slate-700">
                    Coef c
                  </label>
                  <input
                    id="vec-c"
                    type="number"
                    step="any"
                    value={Number.isNaN(coefC) ? '' : coefC}
                    onChange={(e) => setCoefC(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="vec-x0" className="block text-xs font-semibold text-slate-700">
                    Point x₀
                  </label>
                  <input
                    id="vec-x0"
                    type="number"
                    step="any"
                    value={Number.isNaN(evalX) ? '' : evalX}
                    onChange={(e) => setEvalX(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="vec-y0" className="block text-xs font-semibold text-slate-700">
                    Point y₀
                  </label>
                  <input
                    id="vec-y0"
                    type="number"
                    step="any"
                    value={Number.isNaN(evalY) ? '' : evalY}
                    onChange={(e) => setEvalY(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="vec-ang" className="block text-xs font-semibold text-slate-700">
                    Dir θ (°)
                  </label>
                  <input
                    id="vec-ang"
                    type="number"
                    step={5}
                    value={Number.isNaN(dirAngleDeg) ? '' : dirAngleDeg}
                    onChange={(e) => setDirAngleDeg(parseFloat(e.target.value))}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {!vectorResult.valid ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                  {vectorResult.error}
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-4">
                    <div className="text-xs font-semibold text-indigo-800">
                      Gradient Vector ∇f({evalX}, {evalY}) for {vectorResult.formulaText}
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      ⟨{formatNum(vectorResult.dfdx!, 4)}, {formatNum(vectorResult.dfdy!, 4)}⟩
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Partial ∂f/∂x</div>
                      <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                        {formatNum(vectorResult.dfdx!, 4)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Partial ∂f/∂y</div>
                      <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                        {formatNum(vectorResult.dfdy!, 4)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Magnitude ‖∇f‖</div>
                      <div className="mt-1 font-mono text-base font-bold text-emerald-700 tabular-nums">
                        {formatNum(vectorResult.magnitude!, 4)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="text-[11px] font-medium text-slate-500">Dir. Deriv D_u f</div>
                      <div className="mt-1 font-mono text-base font-bold text-indigo-700 tabular-nums">
                        {formatNum(vectorResult.dirDeriv!, 4)}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Surface Value f({evalX}, {evalY}) ={' '}
                        <strong className="font-mono text-slate-900">{formatNum(vectorResult.fVal!, 4)}</strong>
                      </span>
                      <span>
                        Unit Steepest Ascent û ={' '}
                        <strong className="font-mono text-slate-900">
                          ⟨{formatNum(vectorResult.unitX!, 4)}, {formatNum(vectorResult.unitY!, 4)}⟩
                        </strong>
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide, FAQs & End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 shadow-sm sm:p-9">
        {/* 1. AEO Direct Answer & Formula Summary */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            What Is a Gradient Calculator and How Do You Calculate Gradient?
          </h2>
          <p className="text-base text-slate-700">
            A <strong>gradient calculator</strong> measures the steepness and direction of change in algebra, civil engineering, and vector calculus. In 2D geometry, the line gradient equals{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">m = (y₂ − y₁) / (x₂ − x₁)</code>; in terrain engineering, grade percentage equals{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">(rise / run) × 100%</code>; and in multivariable calculus, the gradient vector{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">∇f = ⟨∂f/∂x, ∂f/∂y⟩</code> points along steepest ascent.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Gradient Calculations Work Across Geometry, Roads &amp; Calculus
          </h2>
          <p>
            Because the word &quot;gradient&quot; spans three distinct disciplines—coordinate algebra, civil surveying, and vector calculus—our gradient calculator unifies all three mathematical engines under one interface.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Two-Point Line Slope, Angle &amp; Equation
          </h3>
          <p>
            Given two Cartesian coordinates <code className="font-mono text-sm">(x₁, y₁)</code> and <code className="font-mono text-sm">(x₂, y₂)</code>, subtract horizontal positions to get the run <code className="font-mono text-sm">Δx = x₂ − x₁</code> and vertical positions to get the rise <code className="font-mono text-sm">Δy = y₂ − y₁</code>. Dividing <code className="font-mono text-sm">Δy / Δx</code> yields the slope <code className="font-mono text-sm">m</code>. Applying the inverse tangent gives the inclination angle <code className="font-mono text-sm">θ = arctan(m)</code>, the Pythagorean theorem gives segment distance <code className="font-mono text-sm">d = √(Δx² + Δy²)</code>, and substituting <code className="font-mono text-sm">(x₁, y₁)</code> into <code className="font-mono text-sm">b = y₁ − m·x₁</code> yields the full slope-intercept equation <code className="font-mono text-sm">y = mx + b</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Terrain &amp; Road Grade Percentage vs. Ratio
          </h3>
          <p>
            Highway signs, wheelchair ramps, and roof pitches express gradient as a percentage or a <code className="font-mono text-sm">1 : N</code> ratio rather than a decimal slope. Multiplying <code className="font-mono text-sm">(rise / run)</code> by <code className="font-mono text-sm">100%</code> produces grade percentage—meaning a <code className="font-mono text-sm">100%</code> grade corresponds to a <code className="font-mono text-sm">45°</code> incline (<code className="font-mono text-sm">rise = run</code>), not a vertical cliff. Dividing <code className="font-mono text-sm">run / rise</code> gives the architectural ratio <code className="font-mono text-sm">1 : N</code>, critical for checking ADA ramp limits (<code className="font-mono text-sm">1 : 12</code> or <code className="font-mono text-sm">8.33%</code>).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Multivariable Partial Derivative Gradient Vector ∇f(x, y)
          </h3>
          <p>
            On a 3D surface <code className="font-mono text-sm">z = f(x, y)</code>, the gradient operator del (<code className="font-mono text-sm">∇</code>) collects the partial derivatives with respect to each variable into a vector: <code className="font-mono text-sm">∇f = ⟨∂f/∂x, ∂f/∂y⟩</code>. The magnitude <code className="font-mono text-sm">‖∇f‖ = √((∂f/∂x)² + (∂f/∂y)²)</code> gives the maximum instantaneous rate of increase, while taking the dot product <code className="font-mono text-sm">∇f · û</code> computes the directional derivative along any unit compass angle <code className="font-mono text-sm">θ</code>.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples with Exact Numbers */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Two-Point Coordinate Slope Between (1, 2) and (5, 10)
          </h3>
          <p>
            To find the gradient passing through <code className="font-mono text-sm">(1, 2)</code> and <code className="font-mono text-sm">(5, 10)</code>, compute <code className="font-mono text-sm">Δx = 5 − 1 = 4</code> and <code className="font-mono text-sm">Δy = 10 − 2 = 8</code>. The slope is <code className="font-mono text-sm">m = 8 / 4 = 2</code>. The angle of inclination is <code className="font-mono text-sm">arctan(2) = 63.43°</code> (<code className="font-mono text-sm">1.107 rad</code>), the Euclidean segment distance is <code className="font-mono text-sm">√(4² + 8²) = √80 ≈ 8.9443</code>, the midpoint is <code className="font-mono text-sm">(3, 6)</code>, and the y-intercept is <code className="font-mono text-sm">b = 2 − 2(1) = 0</code>, giving the line <code className="font-mono text-sm">y = 2x</code> with perpendicular slope <code className="font-mono text-sm">−0.5</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): ADA Wheelchair Ramp Compliance Check (12 ft Run, 1 ft Rise)
          </h3>
          <p>
            An architect designs an entry ramp spanning <code className="font-mono text-sm">12 ft</code> horizontally to climb a <code className="font-mono text-sm">1 ft</code> curb. Evaluating <code className="font-mono text-sm">Grade % = (1 / 12) × 100%</code> yields <code className="font-mono text-sm">8.33%</code>, matching the exact <code className="font-mono text-sm">1 : 12</code> maximum legal limit under ADA accessibility guidelines. The surface ramp angle is <code className="font-mono text-sm">arctan(1/12) = 4.76°</code>, and the actual diagonal ramp decking length required equals <code className="font-mono text-sm">√(12² + 1²) = √145 ≈ 12.042 ft</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Multivariable Gradient of f(x, y) = 2x² + 3y² + xy at (2, −1)
          </h3>
          <p>
            In optimization and gradient descent, consider <code className="font-mono text-sm">f(x, y) = 2x² + 3y² + xy</code> at <code className="font-mono text-sm">(2, −1)</code>. Taking partial derivatives yields <code className="font-mono text-sm">∂f/∂x = 4x + y</code> and <code className="font-mono text-sm">∂f/∂y = 6y + x</code>. Substituting <code className="font-mono text-sm">(2, −1)</code> gives <code className="font-mono text-sm">∂f/∂x = 4(2) + (−1) = 7</code> and <code className="font-mono text-sm">∂f/∂y = 6(−1) + 2 = −4</code>, so <code className="font-mono text-sm">∇f(2, −1) = ⟨7, −4⟩</code>. The steepest ascent rate is <code className="font-mono text-sm">‖∇f‖ = √(7² + (−4)²) = √65 ≈ 8.0623</code>, and the directional rate along <code className="font-mono text-sm">θ = 30°</code> equals <code className="font-mono text-sm">7·cos(30°) − 4·sin(30°) = 6.0622 − 2.0000 = 4.0622</code>.
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Slope, Grade Percentage, Ratio &amp; Angle Conversion Reference Table
          </h2>
          <p>
            Compare linear slope <code className="font-mono text-sm">m</code>, percentage grade, architectural ratio <code className="font-mono text-sm">1 : N</code>, and inclination angle <code className="font-mono text-sm">θ</code> across standard engineering benchmarks.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Real-World Benchmark</th>
                  <th className="px-4 py-3">Slope (m)</th>
                  <th className="px-4 py-3">Grade (%)</th>
                  <th className="px-4 py-3">Ratio (1 : N)</th>
                  <th className="px-4 py-3">Angle (Degrees)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono text-xs tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">Drainage Minimum</td>
                  <td className="px-4 py-2.5">0.020</td>
                  <td className="px-4 py-2.5">2.00%</td>
                  <td className="px-4 py-2.5">1 : 50</td>
                  <td className="px-4 py-2.5">1.15°</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">Interstate Highway Max</td>
                  <td className="px-4 py-2.5">0.060</td>
                  <td className="px-4 py-2.5">6.00%</td>
                  <td className="px-4 py-2.5">1 : 16.7</td>
                  <td className="px-4 py-2.5">3.43°</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">ADA Ramp Maximum</td>
                  <td className="px-4 py-2.5">0.083</td>
                  <td className="px-4 py-2.5">8.33%</td>
                  <td className="px-4 py-2.5">1 : 12</td>
                  <td className="px-4 py-2.5">4.76°</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">Steep Mountain Pass</td>
                  <td className="px-4 py-2.5">0.120</td>
                  <td className="px-4 py-2.5">12.00%</td>
                  <td className="px-4 py-2.5">1 : 8.3</td>
                  <td className="px-4 py-2.5">6.84°</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">4/12 Residential Roof</td>
                  <td className="px-4 py-2.5">0.333</td>
                  <td className="px-4 py-2.5">33.33%</td>
                  <td className="px-4 py-2.5">1 : 3</td>
                  <td className="px-4 py-2.5">18.43°</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">45° Diagonal Incline</td>
                  <td className="px-4 py-2.5">1.000</td>
                  <td className="px-4 py-2.5">100.00%</td>
                  <td className="px-4 py-2.5">1 : 1</td>
                  <td className="px-4 py-2.5">45.00°</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Common Mistakes, Optimization Tips & Verification Rules */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Flipping Rise and Run or Reversing Point Order
          </h3>
          <p>
            Writing <code className="font-mono text-sm">(x₂ − x₁) / (y₂ − y₁)</code> instead of <code className="font-mono text-sm">(y₂ − y₁) / (x₂ − x₁)</code> produces the reciprocal slope. Similarly, subtracting <code className="font-mono text-sm">y₂ − y₁</code> in the numerator while reversing the denominator to <code className="font-mono text-sm">x₁ − x₂</code> flips the sign of the slope incorrectly. Always subtract both coordinates in the exact same point order.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Confusing Grade Percentage with Degree Angles
          </h3>
          <p>
            A <code className="font-mono text-sm">10%</code> road grade is <strong>not</strong> a <code className="font-mono text-sm">10°</code> slope—it equals <code className="font-mono text-sm">arctan(0.10) = 5.71°</code>. Likewise, a <code className="font-mono text-sm">45°</code> ramp equals a <code className="font-mono text-sm">100%</code> grade, not a <code className="font-mono text-sm">50%</code> grade. Always check whether construction blueprints specify horizontal run or diagonal hypotenuse distance along the surface.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Verification Rules for Algebra and Calculus
          </h3>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Equation Plug-In Check:</strong> Substituting both <code className="font-mono text-sm">(x₁, y₁)</code> and <code className="font-mono text-sm">(x₂, y₂)</code> into <code className="font-mono text-sm">y = mx + b</code> must satisfy both endpoints identically.
            </li>
            <li>
              <strong>Perpendicularity Product:</strong> Unless lines are horizontal and vertical, two perpendicular lines always multiply to <code className="font-mono text-sm">m₁ × m₂ = −1</code>.
            </li>
            <li>
              <strong>Directional Derivative Bound:</strong> For any multivariable function, <code className="font-mono text-sm">−‖∇f‖ ≤ D_u f ≤ +‖∇f‖</code> always holds.
            </li>
          </ul>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Gradient Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How do I use a gradient calculator to find the slope of a line?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Stay in Two-Point Slope mode and enter coordinates <code className="font-mono">(x₁, y₁)</code> and <code className="font-mono">(x₂, y₂)</code>. The gradient calculator computes <code className="font-mono">m = (y₂ − y₁) / (x₂ − x₁)</code> alongside the inclination angle, Euclidean distance, midpoint, perpendicular slope, and linear equation <code className="font-mono">y = mx + b</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. What does a gradient of 0 or an undefined gradient mean?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                A gradient of <code className="font-mono">m = 0</code> means <code className="font-mono">y₁ = y₂</code>, indicating a flat horizontal line with zero vertical rise. An undefined gradient occurs when <code className="font-mono">x₁ = x₂</code> (<code className="font-mono">Δx = 0</code>), representing a vertical line (<code className="font-mono">x = x₁</code>) at <code className="font-mono">90°</code> where division by zero prevents a finite slope.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. How do you convert slope m into percentage grade and degrees?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Multiply the absolute slope <code className="font-mono">|m|</code> by <code className="font-mono">100</code> to find the percentage grade (<code className="font-mono">m = 0.08 → 8%</code>). To find the inclination angle in degrees, take the inverse tangent <code className="font-mono">arctan(m) × (180 / π)</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What is the maximum gradient allowed for an ADA wheelchair ramp?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Under Americans with Disabilities Act (ADA) standards, new wheelchair ramps may not exceed a slope ratio of <code className="font-mono">1 : 12</code>, which equals a <code className="font-mono">8.33%</code> grade or an angle of <code className="font-mono">4.76°</code>. Every <code className="font-mono">1 inch</code> of vertical rise requires at least <code className="font-mono">12 inches</code> of horizontal run.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What does the gradient vector ∇f(x, y) tell you in calculus?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                In multivariable calculus, the gradient vector <code className="font-mono">∇f(x, y) = ⟨∂f/∂x, ∂f/∂y⟩</code> points in the exact compass direction where the scalar function increases fastest, is always perpendicular to contour level curves, and has length <code className="font-mono">‖∇f‖</code> equal to the steepest directional derivative.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why is the negative gradient used in machine learning gradient descent?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Because <code className="font-mono">+∇f</code> points uphill toward maximum values, moving in the opposite direction <code className="font-mono">−∇f</code> guarantees the fastest local decrease of a loss function. Neural network optimizers iteratively update weights by subtracting a learning-rate-scaled gradient vector until <code className="font-mono">‖∇f‖ ≈ 0</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do you find the slope of a perpendicular line from a given gradient?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Take the negative reciprocal of the original gradient: <code className="font-mono">m⊥ = −1 / m</code>. For example, if a line has slope <code className="font-mono">m = 2</code>, any line intersecting it at <code className="font-mono">90°</code> has slope <code className="font-mono">m⊥ = −0.5</code>.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Prompt to Build This Tool */}
        <section className="space-y-3 border-t border-slate-100 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Copy the prompt below to build this self-contained Gradient Calculator component in React, TypeScript, and Tailwind CSS:
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </div>
  );
}

export default GradientCalculator;
