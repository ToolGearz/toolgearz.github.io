import { useState, useMemo } from 'react';

type CriticalKind =
  | 'Local Minimum'
  | 'Local Maximum'
  | 'Inflection / Stationary Point';

interface CriticalPointResult {
  x: number;
  fx: number;
  secondDeriv: number;
  kind: CriticalKind;
}

interface PresetScenario {
  label: string;
  a: string;
  b: string;
  c: string;
  d: string;
  note: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Cubic Two Extrema',
    a: '1',
    b: '-3',
    c: '-9',
    d: '5',
    note: 'x³ - 3x² - 9x + 5',
  },
  {
    label: 'Cubic Inflection',
    a: '1',
    b: '-3',
    c: '3',
    d: '-1',
    note: '(x - 1)³ inflection at x = 1',
  },
  {
    label: 'Quadratic Parabola',
    a: '0',
    b: '2',
    c: '-8',
    d: '6',
    note: '2x² - 8x + 6 minimum',
  },
  {
    label: 'Monotonic Cubic',
    a: '1',
    b: '0',
    c: '4',
    d: '2',
    note: 'x³ + 4x + 2 (no real critical points)',
  },
];

const BUILD_PROMPT = `Build a single-file React + TypeScript component named CriticalPointCalculator.tsx using Tailwind CSS and React hooks (useState, useMemo) with zero external local imports.

Requirements:
1. Inputs & Presets: Provide numeric inputs for polynomial coefficients a, b, c, and d representing f(x) = ax³ + bx² + cx + d, plus 4 one-click scenario presets (Cubic Two Extrema, Cubic Inflection, Quadratic Parabola, Monotonic Cubic) and a Reset button.
2. Symbolic & Numeric Solver Engine:
   - Compute symbolic strings for f(x), first derivative f'(x) = 3ax² + 2bx + c, and second derivative f''(x) = 6ax + 2b.
   - Handle cubic (a != 0), quadratic (a = 0, b != 0), linear (a = 0, b = 0, c != 0), and constant cases accurately.
   - Solve f'(x) = 0 using the quadratic or linear formula, evaluate f(x) and f''(x) at each real root, and classify each point as Local Minimum (f'' > 0), Local Maximum (f'' < 0), or Inflection / Stationary Point (f'' = 0).
3. Interactive Visualization & Step Trace:
   - Render an SVG coordinate plot of f(x) over an auto-scaled window containing all critical points, highlighting maxima, minima, and inflection markers.
   - Render a first-derivative sign bar showing intervals where f'(x) > 0 (increasing) and f'(x) < 0 (decreasing).
   - Provide a step-by-step derivation log showing derivative rules, discriminant check, root solving, and second derivative classification.
4. SEO Educational Article & Copy Box:
   - Do not render an <h1> tag, header navbar, or footer inside the component. Start sections with <h2> and <h3>.
   - Below the calculator, include a 1,300+ word search-optimized guide covering an AEO direct answer, step-by-step methodology, 3 worked examples, a GEO comparison table, common mistakes, 7 question-based FAQs, and this copyable prompt section at the bottom with a working Copy Prompt button.`;

function formatNum(value: number, decimals = 4): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.abs(value) < 1e-10 ? 0 : Number(value.toFixed(decimals));
  return rounded.toString();
}

function formatTerm(coeff: number, variable: string, isFirst: boolean): string {
  if (Math.abs(coeff) < 1e-12) return '';
  const abs = Math.abs(coeff);
  const sign = coeff < 0 ? (isFirst ? '-' : ' - ') : isFirst ? '' : ' + ';
  const coeffStr =
    variable === ''
      ? formatNum(abs, 4)
      : Math.abs(abs - 1) < 1e-12
        ? ''
        : formatNum(abs, 4);
  return `${sign}${coeffStr}${variable}`;
}

function formatPolynomial(terms: Array<{ coeff: number; varStr: string }>): string {
  let out = '';
  for (const t of terms) {
    if (Math.abs(t.coeff) < 1e-12) continue;
    out += formatTerm(t.coeff, t.varStr, out === '');
  }
  return out === '' ? '0' : out;
}

export default function CriticalPointCalculator() {
  const [aStr, setAStr] = useState<string>('1');
  const [bStr, setBStr] = useState<string>('-3');
  const [cStr, setCStr] = useState<string>('-9');
  const [dStr, setDStr] = useState<string>('5');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const parsed = useMemo(() => {
    const a = Number(aStr);
    const b = Number(bStr);
    const c = Number(cStr);
    const d = Number(dStr);
    const valid =
      aStr.trim() !== '' &&
      bStr.trim() !== '' &&
      cStr.trim() !== '' &&
      dStr.trim() !== '' &&
      Number.isFinite(a) &&
      Number.isFinite(b) &&
      Number.isFinite(c) &&
      Number.isFinite(d);
    return { a: valid ? a : 0, b: valid ? b : 0, c: valid ? c : 0, d: valid ? d : 0, valid };
  }, [aStr, bStr, cStr, dStr]);

  const analysis = useMemo(() => {
    const { a, b, c, d, valid } = parsed;
    const fxExpr = formatPolynomial([
      { coeff: a, varStr: 'x³' },
      { coeff: b, varStr: 'x²' },
      { coeff: c, varStr: 'x' },
      { coeff: d, varStr: '' },
    ]);
    const dfxExpr = formatPolynomial([
      { coeff: 3 * a, varStr: 'x²' },
      { coeff: 2 * b, varStr: 'x' },
      { coeff: c, varStr: '' },
    ]);
    const d2fxExpr = formatPolynomial([
      { coeff: 6 * a, varStr: 'x' },
      { coeff: 2 * b, varStr: '' },
    ]);

    const evalFx = (x: number) => a * x * x * x + b * x * x + c * x + d;
    const evalDfx = (x: number) => 3 * a * x * x + 2 * b * x + c;
    const evalD2fx = (x: number) => 6 * a * x + 2 * b;

    const points: CriticalPointResult[] = [];
    const steps: string[] = [];
    let degreeLabel = 'Constant';
    let statusMessage = '';
    let derivDiscriminant: number | null = null;

    if (!valid) {
      return {
        valid: false,
        fxExpr: '—',
        dfxExpr: '—',
        d2fxExpr: '—',
        points: [],
        steps: ['Enter valid finite numbers for all coefficients a, b, c, and d.'],
        degreeLabel: 'Invalid Input',
        statusMessage: 'Awaiting valid numeric coefficients.',
        derivDiscriminant: null,
        intervals: [] as Array<{ label: string; sign: 'inc' | 'dec' | 'flat' }>,
        evalFx,
      };
    }

    steps.push(`1. Define function: f(x) = ${fxExpr}.`);
    steps.push(`2. Differentiate term by term: f'(x) = ${dfxExpr}.`);
    steps.push(`3. Compute second derivative: f''(x) = ${d2fxExpr}.`);

    const eps = 1e-10;
    if (Math.abs(a) > eps) {
      degreeLabel = 'Cubic Polynomial';
      const A = 3 * a;
      const B = 2 * b;
      const C = c;
      const disc = B * B - 4 * A * C;
      derivDiscriminant = disc;
      steps.push(
        `4. Set f'(x) = 0 → (${formatNum(A)})x² + (${formatNum(B)})x + (${formatNum(C)}) = 0. Discriminant Δ = (${formatNum(B)})² - 4(${formatNum(A)})(${formatNum(C)}) = ${formatNum(disc)}.`
      );

      if (disc > eps) {
        const sqrtD = Math.sqrt(disc);
        const r1 = (-B - sqrtD) / (2 * A);
        const r2 = (-B + sqrtD) / (2 * A);
        const roots = [r1, r2].sort((u, v) => u - v);
        roots.forEach((xVal, idx) => {
          const fx = evalFx(xVal);
          const secondDeriv = evalD2fx(xVal);
          let kind: CriticalKind = 'Inflection / Stationary Point';
          if (secondDeriv > eps) kind = 'Local Minimum';
          else if (secondDeriv < -eps) kind = 'Local Maximum';
          points.push({ x: xVal, fx, secondDeriv, kind });
          steps.push(
            `5.${idx + 1}. Root x${idx + 1} = ${formatNum(xVal)}: f(${formatNum(xVal)}) = ${formatNum(fx)}, f''(${formatNum(xVal)}) = ${formatNum(secondDeriv)} → ${kind}.`
          );
        });
        statusMessage = 'Two distinct real critical points found.';
      } else if (Math.abs(disc) <= eps) {
        const xVal = -B / (2 * A);
        const fx = evalFx(xVal);
        const secondDeriv = evalD2fx(xVal);
        points.push({
          x: xVal,
          fx,
          secondDeriv,
          kind: 'Inflection / Stationary Point',
        });
        steps.push(
          `5. Repeated root at x = ${formatNum(xVal)}: f(${formatNum(xVal)}) = ${formatNum(fx)}, f''(${formatNum(xVal)}) = 0 → Horizontal Inflection Point.`
        );
        statusMessage = 'One stationary inflection point (double root of f\'(x)).';
      } else {
        steps.push(
          `5. Because Δ = ${formatNum(disc)} < 0, f'(x) = 0 has no real roots. The cubic is strictly ${a > 0 ? 'increasing' : 'decreasing'} across all real x.`
        );
        statusMessage = 'Zero real critical points (strictly monotonic cubic).';
      }
    } else if (Math.abs(b) > eps) {
      degreeLabel = 'Quadratic Polynomial';
      const xVal = -c / (2 * b);
      const fx = evalFx(xVal);
      const secondDeriv = 2 * b;
      const kind: CriticalKind =
        secondDeriv > 0 ? 'Local Minimum' : 'Local Maximum';
      points.push({ x: xVal, fx, secondDeriv, kind });
      steps.push(
        `4. Set f'(x) = 0 → (${formatNum(2 * b)})x + (${formatNum(c)}) = 0 → x = ${formatNum(xVal)}.`
      );
      steps.push(
        `5. Evaluate f(${formatNum(xVal)}) = ${formatNum(fx)} and f''(${formatNum(xVal)}) = ${formatNum(secondDeriv)} → ${kind}.`
      );
      statusMessage = `Single quadratic vertex (${kind.toLowerCase()}).`;
    } else if (Math.abs(c) > eps) {
      degreeLabel = 'Linear Function';
      steps.push(
        `4. f'(x) = ${formatNum(c)} ≠ 0 is constant. There are no solutions to f'(x) = 0.`
      );
      statusMessage = 'No critical points (constant non-zero slope).';
    } else {
      degreeLabel = 'Constant Function';
      steps.push(
        `4. f(x) = ${formatNum(d)} has f'(x) = 0 everywhere; every real x is a stationary point.`
      );
      statusMessage = 'Every real x is stationary (flat horizontal line).';
    }

    const intervals: Array<{ label: string; sign: 'inc' | 'dec' | 'flat' }> = [];
    if (Math.abs(a) < eps && Math.abs(b) < eps && Math.abs(c) < eps) {
      intervals.push({ label: '(-∞, +∞): f\'(x) = 0 (Constant)', sign: 'flat' });
    } else if (points.length === 0) {
      const sampleSlope = evalDfx(0);
      intervals.push({
        label: `(-∞, +∞): ${sampleSlope > 0 ? 'Increasing' : 'Decreasing'}`,
        sign: sampleSlope > 0 ? 'inc' : 'dec',
      });
    } else {
      const bounds = points.map((p) => p.x);
      const testPoints: Array<{ label: string; testX: number }> = [];
      testPoints.push({
        label: `(-∞, ${formatNum(bounds[0], 2)})`,
        testX: bounds[0] - 1,
      });
      for (let i = 0; i < bounds.length - 1; i++) {
        testPoints.push({
          label: `(${formatNum(bounds[i], 2)}, ${formatNum(bounds[i + 1], 2)})`,
          testX: (bounds[i] + bounds[i + 1]) / 2,
        });
      }
      testPoints.push({
        label: `(${formatNum(bounds[bounds.length - 1], 2)}, +∞)`,
        testX: bounds[bounds.length - 1] + 1,
      });

      for (const tp of testPoints) {
        const slope = evalDfx(tp.testX);
        intervals.push({
          label: `${tp.label}: ${slope > 0 ? 'f\'(x) > 0 (Inc)' : 'f\'(x) < 0 (Dec)'}`,
          sign: slope > 0 ? 'inc' : 'dec',
        });
      }
    }

    return {
      valid: true,
      fxExpr,
      dfxExpr,
      d2fxExpr,
      points,
      steps,
      degreeLabel,
      statusMessage,
      derivDiscriminant,
      intervals,
      evalFx,
    };
  }, [parsed]);

  const svgPlot = useMemo(() => {
    if (!analysis.valid) return null;
    const xs = analysis.points.map((p) => p.x);
    const minXRoot = xs.length ? Math.min(...xs) : 0;
    const maxXRoot = xs.length ? Math.max(...xs) : 0;
    const span = Math.max(4, (maxXRoot - minXRoot) * 1.8);
    const centerX = xs.length ? (minXRoot + maxXRoot) / 2 : 0;
    const xMin = centerX - span;
    const xMax = centerX + span;

    const sampleCount = 120;
    const rawPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= sampleCount; i++) {
      const x = xMin + (i / sampleCount) * (xMax - xMin);
      rawPts.push({ x, y: analysis.evalFx(x) });
    }

    const ys = rawPts.map((p) => p.y);
    const yMinRaw = Math.min(...ys);
    const yMaxRaw = Math.max(...ys);
    const yPad = Math.max(1, (yMaxRaw - yMinRaw) * 0.14);
    const yMin = yMinRaw - yPad;
    const yMax = yMaxRaw + yPad;

    const width = 520;
    const height = 220;
    const padX = 28;
    const padY = 18;

    const toSvgX = (x: number) =>
      padX + ((x - xMin) / (xMax - xMin)) * (width - 2 * padX);
    const toSvgY = (y: number) =>
      height - padY - ((y - yMin) / (yMax - yMin)) * (height - 2 * padY);

    const pathD = rawPts
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(2)} ${toSvgY(pt.y).toFixed(2)}`
      )
      .join(' ');

    const zeroYInView = yMin <= 0 && yMax >= 0 ? toSvgY(0) : null;
    const zeroXInView = xMin <= 0 && xMax >= 0 ? toSvgX(0) : null;

    return {
      width,
      height,
      pathD,
      zeroYInView,
      zeroXInView,
      markers: analysis.points.map((pt) => ({
        cx: toSvgX(pt.x),
        cy: toSvgY(pt.fx),
        kind: pt.kind,
        label: `(${formatNum(pt.x, 2)}, ${formatNum(pt.fx, 2)})`,
      })),
    };
  }, [analysis]);

  const applyPreset = (p: PresetScenario) => {
    setAStr(p.a);
    setBStr(p.b);
    setCStr(p.c);
    setDStr(p.d);
  };

  const resetAll = () => {
    setAStr('1');
    setBStr('-3');
    setCStr('-9');
    setDStr('5');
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

  return (
    <section className="mx-auto w-full max-w-5xl space-y-10 text-slate-900">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Polynomial Critical Point &amp; Derivative Workspace
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Solve <span className="font-mono text-slate-800">f(x) = ax³ + bx² + cx + d</span> for{' '}
              <span className="font-mono text-slate-800">f&apos;(x) = 0</span> and classify extrema via{' '}
              <span className="font-mono text-slate-800">f&apos;&apos;(x)</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Presets:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-700 hover:text-sky-800 whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Inputs & Symbolic Equations */}
          <div className="space-y-5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Cubic coeff (a·x³)
                </span>
                <input
                  type="number"
                  step="any"
                  value={aStr}
                  onChange={(e) => setAStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Quadratic coeff (b·x²)
                </span>
                <input
                  type="number"
                  step="any"
                  value={bStr}
                  onChange={(e) => setBStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Linear coeff (c·x)
                </span>
                <input
                  type="number"
                  step="any"
                  value={cStr}
                  onChange={(e) => setCStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Constant (d)
                </span>
                <input
                  type="number"
                  step="any"
                  value={dStr}
                  onChange={(e) => setDStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Model Type</span>
                <span className="font-medium text-slate-800">{analysis.degreeLabel}</span>
              </div>
              <div className="border-t border-slate-200 pt-2.5 space-y-1.5 font-mono text-xs sm:text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">f(x) =</span>
                  <span className="text-slate-900 font-medium text-right break-all">{analysis.fxExpr}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">f&apos;(x) =</span>
                  <span className="text-sky-800 font-medium text-right break-all">{analysis.dfxExpr}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">f&apos;&apos;(x) =</span>
                  <span className="text-slate-800 font-medium text-right break-all">{analysis.d2fxExpr}</span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Step-by-Step Solution Trace
              </h3>
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700 font-mono">
                {analysis.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right Column: Critical Points Summary, Plot, Sign Bar */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Critical Points &amp; Classification
                </h3>
                <span className="text-xs text-slate-600">{analysis.statusMessage}</span>
              </div>

              {analysis.points.length > 0 ? (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">Critical x</th>
                        <th className="py-2 pr-3 font-medium">f(x) Value</th>
                        <th className="py-2 pr-3 font-medium">f&apos;&apos;(x)</th>
                        <th className="py-2 font-medium">Classification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {analysis.points.map((pt, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">
                            {formatNum(pt.x)}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-800">{formatNum(pt.fx)}</td>
                          <td className="py-2.5 pr-3 text-slate-700">
                            {formatNum(pt.secondDeriv)}
                          </td>
                          <td className="py-2.5 font-sans font-medium text-sky-900">
                            {pt.kind}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-600">
                  No finite isolated solutions satisfy <span className="font-mono">f&apos;(x) = 0</span> for these coefficients.
                </p>
              )}
            </div>

            {svgPlot && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-medium text-slate-800">Curve Profile &amp; Stationary Points</span>
                  <span>Blue markers highlight critical points</span>
                </div>
                <svg
                  viewBox={`0 0 ${svgPlot.width} ${svgPlot.height}`}
                  className="w-full h-52 rounded bg-slate-50 border border-slate-100"
                  role="img"
                  aria-label="Polynomial curve plot showing critical points"
                >
                  {svgPlot.zeroYInView !== null && (
                    <line
                      x1={0}
                      x2={svgPlot.width}
                      y1={svgPlot.zeroYInView}
                      y2={svgPlot.zeroYInView}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                  )}
                  {svgPlot.zeroXInView !== null && (
                    <line
                      x1={svgPlot.zeroXInView}
                      x2={svgPlot.zeroXInView}
                      y1={0}
                      y2={svgPlot.height}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                  )}
                  <path
                    d={svgPlot.pathD}
                    fill="none"
                    stroke="#0F4C81"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                  />
                  {svgPlot.markers.map((m, idx) => (
                    <g key={idx}>
                      <line
                        x1={m.cx - 18}
                        x2={m.cx + 18}
                        y1={m.cy}
                        y2={m.cy}
                        stroke="#64748B"
                        strokeDasharray="3 3"
                        strokeWidth="1.2"
                      />
                      <circle cx={m.cx} cy={m.cy} r="5" fill="#0F4C81" stroke="#FFFFFF" strokeWidth="1.5" />
                      <text
                        x={m.cx}
                        y={m.cy > 32 ? m.cy - 10 : m.cy + 18}
                        textAnchor="middle"
                        className="fill-slate-800 text-[10px] font-mono"
                      >
                        {m.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                First-Derivative Monotonicity Sign Chart
              </h3>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {analysis.intervals.map((iv, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 rounded-md border px-3 py-2 text-xs font-mono ${
                      iv.sign === 'inc'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : iv.sign === 'dec'
                          ? 'border-amber-200 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {iv.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1,300+ Word Search-Driven Guide + 7 FAQs + Copyable End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-9 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            What Is a Critical Point and How Does This Critical Point Calculator Work?
          </h2>
          <p>
            A critical point of a differentiable polynomial <span className="font-mono text-slate-900">f(x)</span> occurs at any interior domain value <span className="font-mono text-slate-900">x = c</span> where the first derivative equals zero (<span className="font-mono text-slate-900">f&apos;(c) = 0</span>). Using the power rule on <span className="font-mono text-slate-900">f(x) = ax³ + bx² + cx + d</span> gives <span className="font-mono text-slate-900">f&apos;(x) = 3ax² + 2bx + c = 0</span>, which this critical point calculator solves and classifies via <span className="font-mono text-slate-900">f&apos;&apos;(x) = 6ax + 2b</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How the Critical Point Calculation Works Step by Step
          </h2>
          <p>
            Finding stationary points and classifying local extrema on polynomial curves follows an exact four-stage calculus pipeline. Because every polynomial is smooth and differentiable across all real numbers (<span className="font-mono">-∞ &lt; x &lt; +∞</span>), there are no points where <span className="font-mono">f&apos;(x)</span> fails to exist. Every critical point therefore arises strictly from solving <span className="font-mono">f&apos;(x) = 0</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 1: Compute the First and Second Derivatives
          </h3>
          <p>
            Given the cubic template <span className="font-mono">f(x) = ax³ + bx² + cx + d</span>, applying the power rule (<span className="font-mono">d/dx [xⁿ] = n·xⁿ⁻¹</span>) reduces the degree by one for each differentiation pass. The first derivative <span className="font-mono">f&apos;(x) = 3ax² + 2bx + c</span> measures the instantaneous slope of the tangent line at any <span className="font-mono">x</span>. Differentiating a second time gives <span className="font-mono">f&apos;&apos;(x) = 6ax + 2b</span>, which measures concavity—whether the curve bends upward like a valley or downward like a hill.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 2: Solve f&apos;(x) = 0 Across Cubic, Quadratic, and Linear Cases
          </h3>
          <p>
            When <span className="font-mono">a ≠ 0</span>, setting <span className="font-mono">f&apos;(x) = 0</span> produces a quadratic equation <span className="font-mono">Ax² + Bx + C = 0</span> with <span className="font-mono">A = 3a</span>, <span className="font-mono">B = 2b</span>, and <span className="font-mono">C = c</span>. The derivative discriminant <span className="font-mono">Δ = (2b)² - 4(3a)(c) = 4b² - 12ac</span> determines how many real critical points exist: two distinct points when <span className="font-mono">Δ &gt; 0</span>, one repeated stationary point when <span className="font-mono">Δ = 0</span>, and zero real critical points when <span className="font-mono">Δ &lt; 0</span>. When <span className="font-mono">a = 0</span> and <span className="font-mono">b ≠ 0</span>, the function is quadratic and yields a single linear root <span className="font-mono">x = -c / (2b)</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 3: Apply the Second Derivative Test and Sign Verification
          </h3>
          <p>
            Substituting each real root <span className="font-mono">x₀</span> back into <span className="font-mono">f(x)</span> provides the output height <span className="font-mono">f(x₀)</span>, forming the coordinate pair <span className="font-mono">(x₀, f(x₀))</span>. Evaluating <span className="font-mono">f&apos;&apos;(x₀)</span> then classifies the point: if <span className="font-mono">f&apos;&apos;(x₀) &gt; 0</span>, the curve is concave up and <span className="font-mono">x₀</span> is a Local Minimum; if <span className="font-mono">f&apos;&apos;(x₀) &lt; 0</span>, the curve is concave down and <span className="font-mono">x₀</span> is a Local Maximum; if <span className="font-mono">f&apos;&apos;(x₀) = 0</span> on a cubic with a repeated derivative root, the slope touches zero without changing sign, producing a horizontal Inflection / Stationary Point.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-base font-semibold text-slate-900">
            Example 1 (Beginner — Quadratic Profit Optimization): f(x) = -2x² + 16x - 12
          </h3>
          <p>
            Suppose a small hardware workshop models daily net profit in hundreds of dollars as <span className="font-mono">f(x) = -2x² + 16x - 12</span>, where <span className="font-mono">x</span> is units produced per shift. Setting <span className="font-mono">a = 0, b = -2, c = 16, d = -12</span> produces the first derivative <span className="font-mono">f&apos;(x) = -4x + 16</span>. Solving <span className="font-mono">-4x + 16 = 0</span> yields <span className="font-mono">x = 4</span>. Evaluating <span className="font-mono">f(4) = -2(16) + 16(4) - 12 = 20</span> gives a critical point at <span className="font-mono">(4, 20)</span>. Since <span className="font-mono">f&apos;&apos;(4) = -4 &lt; 0</span>, the point is a Local Maximum, confirming that producing 4 batches maximizes profit at $2,000.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 2 (Intermediate — Cubic Cost &amp; Yield Curve): f(x) = x³ - 3x² - 9x + 5
          </h3>
          <p>
            For <span className="font-mono">a = 1, b = -3, c = -9, d = 5</span>, differentiating yields <span className="font-mono">f&apos;(x) = 3x² - 6x - 9</span> and <span className="font-mono">f&apos;&apos;(x) = 6x - 6</span>. Factoring <span className="font-mono">3(x² - 2x - 3) = 3(x - 3)(x + 1) = 0</span> produces two real critical values: <span className="font-mono">x₁ = -1</span> and <span className="font-mono">x₂ = 3</span>. At <span className="font-mono">x = -1</span>, <span className="font-mono">f(-1) = -1 - 3 + 9 + 5 = 10</span> and <span className="font-mono">f&apos;&apos;(-1) = -12 &lt; 0</span>, giving a Local Maximum at <span className="font-mono">(-1, 10)</span>. At <span className="font-mono">x = 3</span>, <span className="font-mono">f(3) = 27 - 27 - 27 + 5 = -22</span> and <span className="font-mono">f&apos;&apos;(3) = 12 &gt; 0</span>, giving a Local Minimum at <span className="font-mono">(3, -22)</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 3 (Advanced Edge Case — Horizontal Inflection): f(x) = x³ - 3x² + 3x - 1
          </h3>
          <p>
            With coefficients <span className="font-mono">a = 1, b = -3, c = 3, d = -1</span> (which factors to <span className="font-mono">(x - 1)³</span>), the first derivative is <span className="font-mono">f&apos;(x) = 3x² - 6x + 3 = 3(x - 1)²</span>. Here the derivative discriminant is <span className="font-mono">Δ = (-6)² - 4(3)(3) = 0</span>, yielding a single root <span className="font-mono">x = 1</span> with <span className="font-mono">f(1) = 0</span>. Checking the second derivative gives <span className="font-mono">f&apos;&apos;(1) = 6(1) - 6 = 0</span>. Because <span className="font-mono">f&apos;(x) = 3(x - 1)² ≥ 0</span> on both sides of <span className="font-mono">x = 1</span>, the curve briefly flattens without turning around, marking an Inflection / Stationary Point at <span className="font-mono">(1, 0)</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Critical Point Classification Reference &amp; Comparison Table
          </h2>
          <p>
            The summary matrix below maps derivative sign behavior, second-derivative concavity, and cubic discriminant conditions for immediate verification across calculus problems and engineering models.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5 font-semibold">Condition at x₀</th>
                  <th className="px-4 py-2.5 font-semibold">First Derivative Sign</th>
                  <th className="px-4 py-2.5 font-semibold">Second Derivative f&apos;&apos;(x₀)</th>
                  <th className="px-4 py-2.5 font-semibold">Classification</th>
                  <th className="px-4 py-2.5 font-semibold">Canonical Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-mono">f&apos;(x₀) = 0</td>
                  <td className="px-4 py-2.5">- to + (Dec → Inc)</td>
                  <td className="px-4 py-2.5 font-mono">f&apos;&apos;(x₀) &gt; 0</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Local Minimum</td>
                  <td className="px-4 py-2.5 font-mono">x² - 4x at x = 2</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">f&apos;(x₀) = 0</td>
                  <td className="px-4 py-2.5">+ to - (Inc → Dec)</td>
                  <td className="px-4 py-2.5 font-mono">f&apos;&apos;(x₀) &lt; 0</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Local Maximum</td>
                  <td className="px-4 py-2.5 font-mono">-x² + 6x at x = 3</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">f&apos;(x₀) = 0, Δ = 0</td>
                  <td className="px-4 py-2.5">+ to + or - to -</td>
                  <td className="px-4 py-2.5 font-mono">f&apos;&apos;(x₀) = 0</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Stationary Inflection</td>
                  <td className="px-4 py-2.5 font-mono">x³ at x = 0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">Δ = 4b² - 12ac &lt; 0</td>
                  <td className="px-4 py-2.5">Never zero</td>
                  <td className="px-4 py-2.5 font-mono">N/A (no root)</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Strictly Monotonic</td>
                  <td className="px-4 py-2.5 font-mono">x³ + 4x + 2</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">a = b = 0, c ≠ 0</td>
                  <td className="px-4 py-2.5">Constant sign</td>
                  <td className="px-4 py-2.5 font-mono">0 everywhere</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Linear (No Extrema)</td>
                  <td className="px-4 py-2.5 font-mono">5x - 3</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>
          <h3 className="text-base font-semibold text-slate-900">
            Confusing Inflection Points with Critical Points
          </h3>
          <p>
            Every cubic with <span className="font-mono">a ≠ 0</span> has a geometric inflection point where <span className="font-mono">f&apos;&apos;(x) = 0</span> at <span className="font-mono">x = -b / (3a)</span>, but that inflection point is only a critical point when <span className="font-mono">f&apos;(x)</span> also equals zero there. For example, <span className="font-mono">f(x) = x³ - 3x</span> has an inflection point at <span className="font-mono">x = 0</span> where <span className="font-mono">f&apos;&apos;(0) = 0</span>, yet <span className="font-mono">f&apos;(0) = -3 ≠ 0</span>, so <span className="font-mono">x = 0</span> is not a critical point.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Forgetting to Multiply by Exponents When Differentiating
          </h3>
          <p>
            A frequent manual error is writing the derivative of <span className="font-mono">ax³ + bx²</span> as <span className="font-mono">ax² + bx</span> instead of <span className="font-mono">3ax² + 2bx</span>. Always verify that the leading coefficient is multiplied by 3 and the quadratic coefficient by 2 before applying the quadratic formula to <span className="font-mono">f&apos;(x) = 0</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Distinguishing Local Extrema from Global Extrema on Closed Intervals
          </h3>
          <p>
            Cubic functions grow without bound as <span className="font-mono">x → ±∞</span>, meaning a cubic local maximum or local minimum is never a global extremum over all real numbers. If your problem restricts <span className="font-mono">x</span> to a closed interval <span className="font-mono">[p, q]</span>, evaluate <span className="font-mono">f(p)</span> and <span className="font-mono">f(q)</span> alongside any interior critical points to find absolute maxima and minima.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Frequently Asked Questions About Critical Points
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is a critical point in calculus?
              </h3>
              <p className="mt-1">
                In single-variable calculus, a critical point is an interior domain input <span className="font-mono">x = c</span> where either <span className="font-mono">f&apos;(c) = 0</span> or <span className="font-mono">f&apos;(c)</span> is undefined. Because polynomials are smooth everywhere, every critical point returned by a polynomial critical point calculator is a stationary point where the tangent slope equals zero.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do you find critical points using a critical point calculator?
              </h3>
              <p className="mt-1">
                Enter the numerical coefficients <span className="font-mono">a</span>, <span className="font-mono">b</span>, <span className="font-mono">c</span>, and <span className="font-mono">d</span> for <span className="font-mono">f(x) = ax³ + bx² + cx + d</span>. Set <span className="font-mono">a = 0</span> for quadratic functions. The calculator automatically computes <span className="font-mono">f&apos;(x)</span>, solves <span className="font-mono">f&apos;(x) = 0</span>, evaluates <span className="font-mono">f(x)</span> and <span className="font-mono">f&apos;&apos;(x)</span>, and labels each critical point.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Can a cubic polynomial have zero critical points?
              </h3>
              <p className="mt-1">
                Yes. A cubic <span className="font-mono">ax³ + bx² + cx + d</span> has zero real critical points whenever the derivative discriminant <span className="font-mono">4b² - 12ac</span> is negative. For instance, <span className="font-mono">f(x) = x³ + 4x + 2</span> has <span className="font-mono">f&apos;(x) = 3x² + 4</span>, which stays strictly positive for every real number <span className="font-mono">x</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What happens when the second derivative equals zero at a critical point?
              </h3>
              <p className="mt-1">
                When <span className="font-mono">f&apos;&apos;(x₀) = 0</span>, the second derivative test alone is inconclusive in general calculus, so you check whether <span className="font-mono">f&apos;(x)</span> changes sign across <span className="font-mono">x₀</span>. For cubic polynomials with <span className="font-mono">f&apos;(x₀) = 0</span> and <span className="font-mono">f&apos;&apos;(x₀) = 0</span>, <span className="font-mono">f&apos;(x)</span> never changes sign, proving the point is a stationary inflection point.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Does the constant term d affect the x-coordinates of critical points?
              </h3>
              <p className="mt-1">
                No. Because the derivative of any constant <span className="font-mono">d</span> is zero, shifting a graph vertically does not alter where <span className="font-mono">f&apos;(x) = 0</span> occurs. Changing <span className="font-mono">d</span> only shifts the vertical output <span className="font-mono">f(x)</span> at each critical point up or down by the exact same amount.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. How many critical points can a third-degree polynomial have?
              </h3>
              <p className="mt-1">
                A third-degree cubic polynomial has first derivative degree two, so <span className="font-mono">f&apos;(x) = 0</span> can have at most two real roots. Depending on the discriminant <span className="font-mono">4b² - 12ac</span>, a cubic function has either two distinct critical points (one local maximum and one local minimum), one stationary inflection point, or zero critical points.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why do local maxima and minima matter in optimization?
              </h3>
              <p className="mt-1">
                In economics, physics, and engineering, optimal operating points—minimum material cost, maximum structural efficiency, or peak revenue—occur where marginal change vanishes (<span className="font-mono">f&apos;(x) = 0</span>). Identifying critical points and verifying concavity guarantees you select true optima rather than saddle or inflection thresholds.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </section>
  );
}
