import { useState, useMemo } from 'react';

type TrapPresetId = 'x2' | 'sinx' | 'expx' | 'inv1x2' | 'sqrt1x2' | 'custom';
type TrapViewTab = 'plot' | 'table' | 'steps';

interface TrapPreset {
  id: TrapPresetId;
  label: string;
  expr: string;
  a: string;
  b: string;
  n: number;
}

interface SubintervalRow {
  i: number;
  xi: number;
  fxi: number;
  weight: number;
  weightedTerm: number;
}

interface TrapAnalysis {
  valid: boolean;
  error?: string;
  a: number;
  b: number;
  n: number;
  h: number;
  approxIntegral: number;
  exactIntegral: number | null;
  trueError: number | null;
  errorBound: number;
  maxSecondDeriv: number;
  rows: SubintervalRow[];
  curvePoints: string;
  trapezoids: { x1: number; y1: number; x2: number; y2: number }[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

const TRAP_PRESETS: TrapPreset[] = [
  { id: 'x2', label: 'Quadratic ∫₀² x² dx', expr: 'x^2', a: '0', b: '2', n: 6 },
  { id: 'sinx', label: 'Trig ∫₀^π sin(x) dx', expr: 'sin(x)', a: '0', b: '3.141593', n: 8 },
  { id: 'inv1x2', label: 'Arctan ∫₀¹ 1/(1+x²) dx', expr: '1/(1+x^2)', a: '0', b: '1', n: 6 },
  { id: 'expx', label: 'Exponential ∫₀¹ eˣ dx', expr: 'exp(x)', a: '0', b: '1', n: 6 },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Trapezoidal Rule Calculator component styled with Tailwind CSS in an editorial-utility aesthetic (burnished amber accents on warm stone/slate surfaces, tabular numerals, hairline borders, zero pill badges or thick left borders). Approximate definite integrals integral_a^b f(x) dx using the Composite Trapezoidal Rule with step size h = (b - a)/n and subintervals n (1 to 32). Support 5 built-in function presets (x^2, sin(x), exp(x), 1/(1+x^2), sqrt(1+x^2)) plus a safe recursive-descent math expression parser for custom functions of x. Compute the trapezoidal approximation T_n, step size h, exact reference integral where known, numerical second-derivative error bound |E_T| <= ((b-a)^3 / (12 n^2)) * max|f''(x)|, and switchable views for an interactive SVG trapezoid-fill area plot, a subinterval x_i / f(x_i) / weight table, and a step-by-step summation trace. Below the calculator, include a 1,300+ word SEO/GEO/AEO/SXO guide with 3 worked examples, a reference benchmark table, 7 FAQs, and a copyable prompt box.`;

// Safe recursive-descent mathematical expression evaluator (no eval/Function)
function evaluateMathExpr(rawExpr: string, xVal: number): number {
  const s = rawExpr.replace(/\s+/g, '').toLowerCase();
  let pos = 0;

  function peek(): string {
    return s[pos] ?? '';
  }

  function consume(): string {
    return s[pos++] ?? '';
  }

  function parseExpression(): number {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      val = op === '*' ? val * right : val / right;
    }
    return val;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') throw new Error('Mismatched parentheses');
      consume();
      return val;
    }

    // Number literal
    if (/[0-9.]/.test(peek())) {
      const start = pos;
      while (/[0-9.]/.test(peek())) consume();
      const num = Number(s.slice(start, pos));
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      return num;
    }

    // Identifier (variable, constant, or function)
    if (/[a-z]/.test(peek())) {
      const start = pos;
      while (/[a-z0-9]/.test(peek())) consume();
      const name = s.slice(start, pos);

      if (peek() === '(') {
        consume();
        const arg = parseExpression();
        if (peek() !== ')') throw new Error('Missing closing parenthesis');
        consume();
        if (name === 'sin') return Math.sin(arg);
        if (name === 'cos') return Math.cos(arg);
        if (name === 'tan') return Math.tan(arg);
        if (name === 'exp') return Math.exp(arg);
        if (name === 'ln' || name === 'log') return Math.log(arg);
        if (name === 'sqrt') return Math.sqrt(arg);
        if (name === 'abs') return Math.abs(arg);
        throw new Error(`Unsupported function "${name}"`);
      }

      if (name === 'x') return xVal;
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      throw new Error(`Unknown symbol "${name}"`);
    }

    throw new Error(`Unexpected token near "${s.slice(pos)}"`);
  }

  const result = parseExpression();
  if (pos < s.length) {
    throw new Error(`Unexpected trailing character "${s.slice(pos)}"`);
  }
  return result;
}

function fmt(n: number, decimals = 6): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

export default function TrapezoidalRuleCalculator() {
  const [presetMode, setPresetMode] = useState<TrapPresetId>('x2');
  const [exprInput, setExprInput] = useState<string>('x^2');
  const [aInput, setAInput] = useState<string>('0');
  const [bInput, setBInput] = useState<string>('2');
  const [nInput, setNInput] = useState<number>(6);
  const [activeView, setActiveView] = useState<TrapViewTab>('plot');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: TrapPreset) => {
    setPresetMode(preset.id);
    setExprInput(preset.expr);
    setAInput(preset.a);
    setBInput(preset.b);
    setNInput(preset.n);
  };

  const handleSelectFunction = (nextId: TrapPresetId) => {
    setPresetMode(nextId);
    if (nextId === 'x2') setExprInput('x^2');
    else if (nextId === 'sinx') setExprInput('sin(x)');
    else if (nextId === 'expx') setExprInput('exp(x)');
    else if (nextId === 'inv1x2') setExprInput('1/(1+x^2)');
    else if (nextId === 'sqrt1x2') setExprInput('sqrt(1+x^2)');
  };

  const analysis = useMemo<TrapAnalysis>(() => {
    const a = parseFloat(aInput);
    const b = parseFloat(bInput);
    const n = Math.max(1, Math.min(64, Math.round(nInput)));

    if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
      return {
        valid: false,
        error: 'Lower limit a must be strictly less than upper limit b, and both must be finite numbers.',
        a: 0,
        b: 1,
        n,
        h: 0,
        approxIntegral: 0,
        exactIntegral: null,
        trueError: null,
        errorBound: 0,
        maxSecondDeriv: 0,
        rows: [],
        curvePoints: '',
        trapezoids: [],
        bounds: { minX: 0, maxX: 1, minY: 0, maxY: 1 },
      };
    }

    const h = (b - a) / n;
    const rows: SubintervalRow[] = [];

    try {
      let weightedSum = 0;
      for (let i = 0; i <= n; i++) {
        const xi = a + i * h;
        const fxi = evaluateMathExpr(exprInput, xi);
        if (!Number.isFinite(fxi)) {
          throw new Error(`Function evaluated to non-finite value at x = ${fmt(xi, 4)}`);
        }
        const weight = i === 0 || i === n ? 1 : 2;
        const weightedTerm = weight * fxi;
        weightedSum += weightedTerm;
        rows.push({ i, xi, fxi, weight, weightedTerm });
      }

      const approxIntegral = (h / 2) * weightedSum;

      // Numerical Simpson reference for smooth error estimate & max |f''(x)|
      const fineN = 200;
      const fineH = (b - a) / fineN;
      let simpsonSum = 0;
      for (let i = 0; i <= fineN; i++) {
        const x = a + i * fineH;
        const y = evaluateMathExpr(exprInput, x);
        const w = i === 0 || i === fineN ? 1 : i % 2 === 1 ? 4 : 2;
        simpsonSum += w * y;
      }
      const refIntegral = (fineH / 3) * simpsonSum;

      let exactIntegral: number | null = null;
      const normalizedExpr = exprInput.replace(/\s+/g, '').toLowerCase();
      if (normalizedExpr === 'x^2') exactIntegral = (Math.pow(b, 3) - Math.pow(a, 3)) / 3;
      else if (normalizedExpr === 'sin(x)') exactIntegral = -Math.cos(b) + Math.cos(a);
      else if (normalizedExpr === 'exp(x)') exactIntegral = Math.exp(b) - Math.exp(a);
      else if (normalizedExpr === '1/(1+x^2)') exactIntegral = Math.atan(b) - Math.atan(a);
      else exactIntegral = refIntegral;

      const trueError = exactIntegral !== null ? Math.abs(exactIntegral - approxIntegral) : null;

      // Estimate max |f''(x)| across 80 interior points
      let maxSecondDeriv = 0;
      const eps = Math.max(1e-4, (b - a) * 1e-4);
      for (let j = 1; j < 80; j++) {
        const xj = a + (j / 80) * (b - a);
        const fPlus = evaluateMathExpr(exprInput, xj + eps);
        const fMid = evaluateMathExpr(exprInput, xj);
        const fMinus = evaluateMathExpr(exprInput, xj - eps);
        const d2 = Math.abs((fPlus - 2 * fMid + fMinus) / (eps * eps));
        if (Number.isFinite(d2) && d2 > maxSecondDeriv) maxSecondDeriv = d2;
      }
      const errorBound = (Math.pow(b - a, 3) / (12 * n * n)) * maxSecondDeriv;

      // Build SVG plot geometry
      const curveSampleCount = 72;
      const curvePtsRaw: { x: number; y: number }[] = [];
      for (let k = 0; k <= curveSampleCount; k++) {
        const xk = a + (k / curveSampleCount) * (b - a);
        const yk = evaluateMathExpr(exprInput, xk);
        curvePtsRaw.push({ x: xk, y: yk });
      }

      const allYs = curvePtsRaw.map((p) => p.y).concat(rows.map((r) => r.fxi), [0]);
      let minY = Math.min(...allYs);
      let maxY = Math.max(...allYs);
      const yPad = Math.max(0.25, (maxY - minY) * 0.14);
      minY -= yPad;
      maxY += yPad;

      const svgW = 560;
      const svgH = 240;
      const toX = (xv: number) => ((xv - a) / (b - a)) * (svgW - 32) + 16;
      const toY = (yv: number) => svgH - ((yv - minY) / (maxY - minY)) * (svgH - 24) - 12;

      const curvePoints = curvePtsRaw.map((p) => `${toX(p.x).toFixed(2)},${toY(p.y).toFixed(2)}`).join(' ');
      const trapezoids = rows.slice(0, -1).map((r, idx) => {
        const next = rows[idx + 1];
        return {
          x1: r.xi,
          y1: r.fxi,
          x2: next.xi,
          y2: next.fxi,
        };
      });

      return {
        valid: true,
        a,
        b,
        n,
        h,
        approxIntegral,
        exactIntegral,
        trueError,
        errorBound,
        maxSecondDeriv,
        rows,
        curvePoints,
        trapezoids,
        bounds: { minX: a, maxX: b, minY, maxY },
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Unable to parse expression f(x).',
        a,
        b,
        n,
        h,
        approxIntegral: 0,
        exactIntegral: null,
        trueError: null,
        errorBound: 0,
        maxSecondDeriv: 0,
        rows: [],
        curvePoints: '',
        trapezoids: [],
        bounds: { minX: a, maxX: b, minY: 0, maxY: 1 },
      };
    }
  }, [exprInput, aInput, bInput, nInput]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  const svgW = 560;
  const svgH = 240;
  const { minX, maxX, minY, maxY } = analysis.bounds;
  const mapX = (xv: number) => ((xv - minX) / Math.max(1e-9, maxX - minX)) * (svgW - 32) + 16;
  const mapY = (yv: number) => svgH - ((yv - minY) / Math.max(1e-9, maxY - minY)) * (svgH - 24) - 12;

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Tool Workspace */}
      <section className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="border-b border-stone-200 bg-amber-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-900">
                <span>Numerical Integration</span>
                <span aria-hidden="true">·</span>
                <span>Newton-Cotes Quadrature</span>
                <span aria-hidden="true">·</span>
                <span>Error Bound Estimation</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Trapezoidal Rule Calculator &amp; Definite Integral Approximator
              </h2>
            </div>

            <div className="text-xs font-mono tabular-nums text-amber-900">
              Tₙ = (h / 2) [f(x₀) + 2∑f(xᵢ) + f(xₙ)]
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Integrals:</span>
            {TRAP_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  presetMode === preset.id
                    ? 'border-amber-700 bg-amber-700 text-white'
                    : 'border-stone-200 bg-white text-slate-700 hover:border-amber-400 hover:text-amber-900'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
          {/* Controls */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-stone-50/50">
            <div>
              <label htmlFor="trap-preset-fn" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Function Library
              </label>
              <select
                id="trap-preset-fn"
                value={presetMode}
                onChange={(e) => handleSelectFunction(e.target.value as TrapPresetId)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
              >
                <option value="x2">Quadratic: x^2</option>
                <option value="sinx">Sine: sin(x)</option>
                <option value="expx">Exponential: exp(x)</option>
                <option value="inv1x2">Rational: 1/(1+x^2)</option>
                <option value="sqrt1x2">Radical: sqrt(1+x^2)</option>
                <option value="custom">Custom Expression f(x)</option>
              </select>
            </div>

            <div>
              <label htmlFor="trap-expr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Integrand f(x)
              </label>
              <input
                id="trap-expr"
                type="text"
                value={exprInput}
                onChange={(e) => {
                  setExprInput(e.target.value);
                  setPresetMode('custom');
                }}
                placeholder="e.g., x^2 + 2*x or sin(x)"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Supports +, -, *, /, ^, sin, cos, tan, exp, ln, sqrt, abs, pi, e.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="trap-a" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lower Limit (a)
                </label>
                <input
                  id="trap-a"
                  type="number"
                  step="any"
                  value={aInput}
                  onChange={(e) => setAInput(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
                />
              </div>
              <div>
                <label htmlFor="trap-b" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Upper Limit (b)
                </label>
                <input
                  id="trap-b"
                  type="number"
                  step="any"
                  value={bInput}
                  onChange={(e) => setBInput(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="trap-n" className="text-xs font-semibold text-slate-700">
                  Subintervals (n)
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-amber-800">
                  n = {nInput} trapezoids
                </span>
              </div>
              <input
                id="trap-n"
                type="range"
                min={1}
                max={32}
                value={nInput}
                onChange={(e) => setNInput(Number(e.target.value))}
                className="w-full accent-amber-700"
              />
            </div>

            {analysis.valid && (
              <div className="pt-4 border-t border-stone-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Step Width (h)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.h, 5)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Max |f&apos;&apos;(x)| Estimate</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.maxSecondDeriv, 4)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Readouts & Plot */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Integration Setup</p>
                <p className="mt-1 text-xs">{analysis.error}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
                    <div className="text-xs font-medium text-amber-900">Trapezoidal Sum (Tₙ)</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.approxIntegral, 6)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">n = {analysis.n} strips</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Step Size (h)</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.h, 5)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">(b - a) / n</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Reference Integral</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {analysis.exactIntegral !== null ? fmt(analysis.exactIntegral, 6) : '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      Actual err: {analysis.trueError !== null ? fmt(analysis.trueError, 6) : '—'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Error Bound |E_T|</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      ≤ {fmt(analysis.errorBound, 5)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">O(h²) theoretical cap</div>
                  </div>
                </div>

                {/* View Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('plot')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'plot'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Trapezoid Area Plot
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('table')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'table'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Subinterval Table ({analysis.n + 1})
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
                      Summation Trace
                    </button>
                  </div>

                  <div className="text-xs font-mono text-slate-500">
                    ∫[{fmt(analysis.a, 2)}, {fmt(analysis.b, 2)}] {exprInput} dx
                  </div>
                </div>

                {activeView === 'plot' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3">
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-56 overflow-visible"
                        role="img"
                        aria-label="Trapezoidal rule area approximation under curve f(x)"
                      >
                        {/* Baseline y = 0 */}
                        <line
                          x1={0}
                          y1={mapY(0)}
                          x2={svgW}
                          y2={mapY(0)}
                          stroke="#a8a29e"
                          strokeWidth="1.25"
                        />

                        {/* Trapezoid Polygons */}
                        {analysis.trapezoids.map((t, idx) => {
                          const pts = `${mapX(t.x1).toFixed(2)},${mapY(0).toFixed(2)} ${mapX(t.x1).toFixed(2)},${mapY(t.y1).toFixed(2)} ${mapX(t.x2).toFixed(2)},${mapY(t.y2).toFixed(2)} ${mapX(t.x2).toFixed(2)},${mapY(0).toFixed(2)}`;
                          return (
                            <polygon
                              key={idx}
                              points={pts}
                              fill="#d97706"
                              fillOpacity="0.18"
                              stroke="#b45309"
                              strokeWidth="1"
                            />
                          );
                        })}

                        {/* Smooth Curve f(x) */}
                        <polyline
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="2.25"
                          points={analysis.curvePoints}
                        />

                        {/* Sample Nodes */}
                        {analysis.rows.map((r) => (
                          <circle
                            key={r.i}
                            cx={mapX(r.xi)}
                            cy={mapY(r.fxi)}
                            r="3.2"
                            fill="#b45309"
                          />
                        ))}
                      </svg>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>Black curve: Exact f(x) = {exprInput}</span>
                      <span aria-hidden="true">·</span>
                      <span>Shaded polygons: {analysis.n} linear trapezoids of width h = {fmt(analysis.h, 4)}</span>
                    </div>
                  </div>
                )}

                {activeView === 'table' && (
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-stone-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-stone-50 border-b border-stone-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">i</th>
                          <th className="px-4 py-2.5 font-semibold">xᵢ</th>
                          <th className="px-4 py-2.5 font-semibold">f(xᵢ)</th>
                          <th className="px-4 py-2.5 font-semibold">Weight wᵢ</th>
                          <th className="px-4 py-2.5 font-semibold">wᵢ · f(xᵢ)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 font-mono tabular-nums">
                        {analysis.rows.map((row) => (
                          <tr key={row.i}>
                            <td className="px-4 py-2 text-slate-500">{row.i}</td>
                            <td className="px-4 py-2 text-slate-900">{fmt(row.xi, 5)}</td>
                            <td className="px-4 py-2 text-slate-900">{fmt(row.fxi, 5)}</td>
                            <td className="px-4 py-2 text-slate-600">{row.weight}</td>
                            <td className="px-4 py-2 font-semibold text-amber-900">{fmt(row.weightedTerm, 5)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="rounded-lg border border-stone-200 bg-stone-50/60 p-4 space-y-2 text-xs font-mono tabular-nums text-slate-800 leading-relaxed">
                    <div>
                      <span className="font-sans font-semibold text-slate-900">1. Step Width (h): </span>
                      h = ({fmt(analysis.b, 4)} - {fmt(analysis.a, 4)}) / {analysis.n} = {fmt(analysis.h, 6)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">2. Weighted Node Sum: </span>
                      ∑ wᵢ f(xᵢ) = {fmt(analysis.rows.reduce((s, r) => s + r.weightedTerm, 0), 6)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">3. Composite Integral Tₙ: </span>
                      T_{analysis.n} = ({fmt(analysis.h, 5)} / 2) ×{' '}
                      {fmt(analysis.rows.reduce((s, r) => s + r.weightedTerm, 0), 5)} ={' '}
                      {fmt(analysis.approxIntegral, 6)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">4. Error Bound Formula: </span>
                      |E_T| ≤ ((b - a)³ / (12n²)) · max|f&apos;&apos;(x)| ≈ {fmt(analysis.errorBound, 6)}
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
            What Is the Trapezoidal Rule and What Formula Does This Calculator Use?
          </h2>
          <p>
            A trapezoidal rule calculator approximates a definite integral <strong>∫_a^b f(x) dx</strong> by partitioning{' '}
            <strong>[a, b]</strong> into <strong>n</strong> equal strips of width <strong>h = (b - a) / n</strong> and
            connecting adjacent points with straight secant lines. It evaluates{' '}
            <strong>Tₙ = (h / 2) [f(x₀) + 2f(x₁) + … + 2f(xₙ₋₁) + f(xₙ)]</strong> and bounds the error via{' '}
            <strong>|E_T| ≤ ((b - a)³ / (12n²)) max|f&apos;&apos;(x)|</strong>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How the Composite Trapezoidal Rule Works Step by Step
          </h2>
          <p>
            Instead of fitting horizontal rectangles like basic Riemann sums, the Trapezoidal Rule fits a linear chord
            between every consecutive grid point, dramatically improving accuracy for smooth functions without requiring
            symbolic antiderivatives.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Partition the Interval [a, b] into n Equal Subintervals
          </h3>
          <p>
            Compute the uniform step width <strong>h = (b - a) / n</strong>. This generates <strong>n + 1</strong>{' '}
            equally spaced grid nodes <strong>xᵢ = a + i · h</strong> for <strong>i = 0, 1, …, n</strong>, starting at{' '}
            <strong>x₀ = a</strong> and ending at <strong>xₙ = b</strong>. Because truncation error scales quadratically
            with step width, doubling <strong>n</strong> cuts <strong>h</strong> in half and reduces total quadrature
            error by roughly a factor of four for smooth twice-differentiable integrands.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Apply Endpoint Weight 1 and Interior Weight 2
          </h3>
          <p>
            The signed area of a single trapezoid spanning <strong>[xᵢ, xᵢ₊₁]</strong> equals{' '}
            <strong>(h / 2) [f(xᵢ) + f(xᵢ₊₁)]</strong>. When adjacent trapezoids are summed across the whole interval,
            every interior ordinate <strong>f(x₁), f(x₂), …, f(xₙ₋₁)</strong> is shared by two neighboring strips and
            therefore receives a weight of <strong>2</strong>, whereas endpoints <strong>f(a)</strong> and{' '}
            <strong>f(b)</strong> appear only once with weight <strong>1</strong>. Summing weighted values first before
            multiplying by <strong>h / 2</strong> minimizes floating-point rounding drift.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Estimate the Second-Derivative Error Bound |E_T|
          </h3>
          <p>
            For any twice-differentiable integrand, the global error of the Composite Trapezoidal Rule satisfies{' '}
            <strong>E_T = -((b - a)³ / (12n²)) f&apos;&apos;(ξ)</strong> for some interior point{' '}
            <strong>ξ ∈ (a, b)</strong>. When a curve is concave up (<strong>f&apos;&apos; &gt; 0</strong>), secant
            chords sit above the curve and overestimate the integral; when concave down (<strong>f&apos;&apos; &lt; 0</strong>
            ), trapezoids sit below the curve and underestimate it. Bounding <strong>|f&apos;&apos;(x)| ≤ M</strong>{' '}
            lets engineers solve directly for the minimum subintervals <strong>n</strong> needed to meet any tolerance.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Combine Nested Evaluations via Romberg Extrapolation
          </h3>
          <p>
            Because the Trapezoidal Rule error expansion contains only even powers of <strong>h</strong> (
            <strong>h², h⁴, h⁶</strong>), combining a coarse estimate <strong>Tₙ</strong> with a doubled-grid estimate{' '}
            <strong>T₂ₙ</strong> via <strong>(4 T₂ₙ - Tₙ) / 3</strong> cancels the leading <strong>O(h²)</strong> error
            term completely and reproduces Simpson&apos;s Rule at zero extra function evaluations.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Concave-Up Parabola ∫₀² x² dx with n = 6
          </h3>
          <p>
            Here <strong>a = 0</strong>, <strong>b = 2</strong>, and <strong>n = 6</strong>, giving{' '}
            <strong>h = 2 / 6 = 1/3 ≈ 0.33333</strong>. The seven nodes yield function values{' '}
            <strong>0, 0.11111, 0.44444, 1, 1.77778, 2.77778, 4</strong>. Applying weights{' '}
            <strong>[1, 2, 2, 2, 2, 2, 1]</strong> produces a weighted sum of <strong>16.22222</strong>. Multiplying
            by <strong>h / 2 = 1/6</strong> gives <strong>T₆ = 2.703704</strong>. Compared to the exact integral{' '}
            <strong>8 / 3 ≈ 2.666667</strong>, the error is <strong>+0.037037</strong>—matching the theoretical formula{' '}
            <strong>(8 / (12 × 36)) × 2 = 0.037037</strong> identically because <strong>f&apos;&apos;(x) = 2</strong> is
            constant.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Half-Wave Sine ∫₀^π sin(x) dx with n = 8
          </h3>
          <p>
            With <strong>a = 0</strong>, <strong>b = π ≈ 3.141593</strong>, and <strong>n = 8</strong>, step size is{' '}
            <strong>h = π / 8 ≈ 0.392699</strong>. Summing weighted ordinates gives <strong>T₈ = 1.974232</strong>.
            Because <strong>sin(x)</strong> is concave down on <strong>[0, π]</strong>, the trapezoids fall slightly
            inside the arch and underestimate the exact value <strong>2.000000</strong> by <strong>0.025768</strong>,
            well within the theoretical bound <strong>π³ / (12 × 64) ≈ 0.04037</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Approximating π / 4 via ∫₀¹ 1 / (1 + x²) dx with n = 6
          </h3>
          <p>
            Integrating <strong>1 / (1 + x²)</strong> from <strong>0</strong> to <strong>1</strong> yields{' '}
            <strong>arctan(1) = π / 4 ≈ 0.785398</strong>. Using <strong>n = 6</strong> (<strong>h = 1/6</strong>),
            the trapezoidal approximation returns <strong>T₆ = 0.784241</strong>, achieving an error of only{' '}
            <strong>0.001157</strong> despite using just 7 function evaluations.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Numerical Quadrature Comparison &amp; Error Scaling Table
          </h2>
          <p>
            Compare how the Trapezoidal Rule scales with subinterval count <strong>n</strong> against Midpoint and
            Simpson&apos;s 1/3 quadrature rules.
          </p>
          <div className="overflow-x-auto rounded-lg border border-stone-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Quadrature Method</th>
                  <th className="px-4 py-3 font-semibold">Error Order</th>
                  <th className="px-4 py-3 font-semibold">Exact For Degree ≤</th>
                  <th className="px-4 py-3 font-semibold">∫₀² x² dx (n = 6)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Left / Right Riemann</td>
                  <td className="px-4 py-2.5 font-mono text-xs">O(h) = O(1/n)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">0 (Constants)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2.0370 / 3.3704</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Trapezoidal Rule</td>
                  <td className="px-4 py-2.5 font-mono text-xs">O(h²) = O(1/n²)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">1 (Linear)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2.703704</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Midpoint Rule</td>
                  <td className="px-4 py-2.5 font-mono text-xs">O(h²) = O(1/n²)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">1 (Linear)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2.648148</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Simpson&apos;s 1/3 Rule</td>
                  <td className="px-4 py-2.5 font-mono text-xs">O(h⁴) = O(1/n⁴)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">3 (Cubics)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">2.666667 (Exact)</td>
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
            Multiplying Endpoints by 2 or Forgetting the h / 2 Factor
          </h3>
          <p>
            The two most common manual arithmetic mistakes in the Composite Trapezoidal Rule are multiplying endpoints{' '}
            <strong>f(x₀)</strong> and <strong>f(xₙ)</strong> by 2 alongside interior nodes, or multiplying by{' '}
            <strong>h</strong> instead of <strong>h / 2</strong>. Check the Subinterval Table weights carefully: only
            indices <strong>1</strong> through <strong>n - 1</strong> carry weight 2.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Confusing Subintervals (n) with Data Points (n + 1)
          </h3>
          <p>
            A partition into <strong>n = 6</strong> trapezoids requires <strong>7</strong> sample points. If you divide
            an interval using 6 total points, you only have <strong>n = 5</strong> subintervals and must compute{' '}
            <strong>h = (b - a) / 5</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Concavity Sign Verification Rule
          </h3>
          <p>
            Verify whether your trapezoidal estimate is an upper or lower bound by inspecting the curvature of the curve
            plot: upward curvature (<strong>f&apos;&apos; &gt; 0</strong>) guarantees an overestimate, downward
            curvature (<strong>f&apos;&apos; &lt; 0</strong>) guarantees an underestimate, and straight lines yield zero
            error for any <strong>n ≥ 1</strong>.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Trapezoidal Rule Calculator
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Why does the trapezoidal rule calculator multiply interior terms by 2?
              </h3>
              <p className="mt-1 text-sm">
                Each adjacent pair of trapezoids shares the vertical boundary xᵢ between them. Summing (h/2)[f(x₀) +
                f(x₁)] + (h/2)[f(x₁) + f(x₂)] combines both copies of f(x₁) into 2f(x₁), leaving only the outer endpoints
                f(x₀) and f(xₙ) with a weight of 1.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Can n be an odd number in the trapezoidal rule calculator?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Unlike Simpson&apos;s 1/3 Rule, which strictly requires an even number of subintervals n, the
                Composite Trapezoidal Rule works cleanly for any positive integer n ≥ 1 (both odd and even), making it
                ideal for arbitrary evenly spaced experimental datasets.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. How fast does trapezoidal rule error shrink when I increase n?
              </h3>
              <p className="mt-1 text-sm">
                Because the error bound is proportional to 1 / n², the Trapezoidal Rule exhibits quadratic convergence in
                step size h. Doubling n reduces truncation error to one-quarter of its prior value, and increasing n by a
                factor of 10 reduces error by roughly 100×.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. When is the trapezoidal rule exact with zero error?
              </h3>
              <p className="mt-1 text-sm">
                The Trapezoidal Rule gives the exact definite integral for any constant or linear function f(x) = mx + c
                because its second derivative f&apos;&apos;(x) is identically zero everywhere, making the theoretical error
                bound zero even with n = 1.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Can I type custom math functions into this trapezoidal rule calculator?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Enter any valid expression in x using +, -, *, /, ^, parentheses, constants pi and e, or functions
                sin, cos, tan, exp, ln, log, sqrt, and abs inside the Integrand f(x) box to evaluate custom definite
                integrals instantly.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why is the trapezoidal rule surprisingly accurate for periodic functions?
              </h3>
              <p className="mt-1 text-sm">
                When integrating a smooth periodic function over a full period where all derivatives match at the
                endpoints, Euler-Maclaurin error terms cancel out, causing the Composite Trapezoidal Rule to converge
                exponentially fast—often outperforming higher-order polynomial rules.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How does this calculator estimate the error bound |E_T| for custom functions?
              </h3>
              <p className="mt-1 text-sm">
                The calculator samples 80 interior points across (a, b), estimates the local second derivative |f&apos;&apos;(x)|
                using central finite differences, takes the maximum magnitude M, and evaluates ((b - a)³ / (12n²)) × M
                to provide an instant practical error bound.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 pt-4 border-t border-stone-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-700 bg-amber-700 text-white hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 font-mono text-xs leading-relaxed text-slate-800 select-all">
            {PROMPT_TEXT}
          </div>
        </section>
      </article>
    </div>
  );
}
