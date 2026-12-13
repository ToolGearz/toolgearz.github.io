import React, { useMemo, useState } from 'react';

type MaclaurinFn = 'exp' | 'sin' | 'cos' | 'geom' | 'ln1px';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface SeriesTerm {
  k: number;
  derivativeAtZero: string;
  coefficientDisplay: string;
  coefficientValue: number;
  termValue: number;
  partialSum: number;
  absErrorAtStep: number;
  termExpression: string;
}

interface MaclaurinResult {
  fn: MaclaurinFn;
  degree: number;
  x: number;
  exactValue: number;
  exactDefined: boolean;
  domainWarning: string | null;
  approximation: number;
  absError: number;
  relErrorPct: number;
  polynomialDisplay: string;
  terms: SeriesTerm[];
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  fn: MaclaurinFn;
  degree: number;
  x: number;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'exp-euler',
    label: 'eˣ at x = 1 (Euler e)',
    subtitle: 'Degree 6 · converges everywhere',
    fn: 'exp',
    degree: 6,
    x: 1,
  },
  {
    id: 'sin-pi3',
    label: 'sin(x) at x = 1.0472 (π/3)',
    subtitle: 'Degree 5 · odd alternating terms',
    fn: 'sin',
    degree: 5,
    x: 1.047198,
  },
  {
    id: 'cos-half',
    label: 'cos(x) at x = 0.5 rad',
    subtitle: 'Degree 6 · rapid even-power decay',
    fn: 'cos',
    degree: 6,
    x: 0.5,
  },
  {
    id: 'ln-half',
    label: 'ln(1 + x) at x = 0.5',
    subtitle: 'Degree 8 · radius |x| ≤ 1',
    fn: 'ln1px',
    degree: 8,
    x: 0.5,
  },
];

const FN_LABELS: Record<MaclaurinFn, { name: string; formula: string; radius: string }> = {
  exp: { name: 'eˣ (Exponential)', formula: 'Σ xᵏ / k!', radius: 'All real x (−∞, ∞)' },
  sin: { name: 'sin(x) (Sine)', formula: 'Σ (−1)ᵐ x^(2m+1) / (2m+1)!', radius: 'All real x (−∞, ∞)' },
  cos: { name: 'cos(x) (Cosine)', formula: 'Σ (−1)ᵐ x^(2m) / (2m)!', radius: 'All real x (−∞, ∞)' },
  geom: { name: '1 / (1 − x) (Geometric)', formula: 'Σ xᵏ', radius: '|x| < 1' },
  ln1px: { name: 'ln(1 + x) (Natural Log)', formula: 'Σ (−1)^(k+1) xᵏ / k', radius: '−1 < x ≤ 1' },
};

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

function fmt(val: number, dec = 6): string {
  if (!Number.isFinite(val)) return '—';
  const cleaned = Math.abs(val) < 1e-12 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function computeMaclaurin(fn: MaclaurinFn, degree: number, x: number): MaclaurinResult {
  const safeDegree = Math.min(10, Math.max(1, Math.round(degree)));
  let exactValue = 0;
  let exactDefined = true;
  let domainWarning: string | null = null;

  if (fn === 'exp') exactValue = Math.exp(x);
  else if (fn === 'sin') exactValue = Math.sin(x);
  else if (fn === 'cos') exactValue = Math.cos(x);
  else if (fn === 'geom') {
    if (Math.abs(1 - x) < 1e-12) {
      exactDefined = false;
      domainWarning = '1/(1 − x) has a vertical asymptote at x = 1.';
    } else {
      exactValue = 1 / (1 - x);
      if (Math.abs(x) >= 1) {
        domainWarning = 'Geometric Maclaurin series diverges when |x| ≥ 1.';
      }
    }
  } else if (fn === 'ln1px') {
    if (x <= -1) {
      exactDefined = false;
      domainWarning = 'ln(1 + x) is undefined for x ≤ −1.';
    } else {
      exactValue = Math.log(1 + x);
      if (x > 1) {
        domainWarning = 'Maclaurin series for ln(1 + x) diverges for x > 1.';
      }
    }
  }

  const terms: SeriesTerm[] = [];
  let runningSum = 0;
  const polyParts: string[] = [];

  for (let k = 0; k <= safeDegree; k += 1) {
    let derivStr = '0';
    let coeffVal = 0;
    let coeffDisp = '0';

    if (fn === 'exp') {
      derivStr = '1';
      const f = factorial(k);
      coeffVal = 1 / f;
      coeffDisp = k <= 1 ? '1' : `1/${k}!`;
    } else if (fn === 'sin') {
      const mod = k % 4;
      if (mod === 1) {
        derivStr = '1';
        coeffVal = 1 / factorial(k);
        coeffDisp = k === 1 ? '1' : `1/${k}!`;
      } else if (mod === 3) {
        derivStr = '-1';
        coeffVal = -1 / factorial(k);
        coeffDisp = `-1/${k}!`;
      }
    } else if (fn === 'cos') {
      const mod = k % 4;
      if (mod === 0) {
        derivStr = '1';
        coeffVal = 1 / factorial(k);
        coeffDisp = k === 0 ? '1' : `1/${k}!`;
      } else if (mod === 2) {
        derivStr = '-1';
        coeffVal = -1 / factorial(k);
        coeffDisp = `-1/${k}!`;
      }
    } else if (fn === 'geom') {
      derivStr = `${k}!`;
      coeffVal = 1;
      coeffDisp = '1';
    } else if (fn === 'ln1px') {
      if (k === 0) {
        derivStr = '0';
        coeffVal = 0;
        coeffDisp = '0';
      } else {
        const sign = k % 2 === 1 ? 1 : -1;
        derivStr = `${sign === -1 ? '-' : ''}${k - 1}!`;
        coeffVal = sign / k;
        coeffDisp = k === 1 ? '1' : `${sign === -1 ? '-' : ''}1/${k}`;
      }
    }

    const termValue = coeffVal * Math.pow(x, k);
    runningSum += termValue;
    const absErrorAtStep = exactDefined ? Math.abs(exactValue - runningSum) : 0;

    let termExpression = '0';
    if (coeffVal !== 0) {
      if (k === 0) termExpression = coeffDisp;
      else if (k === 1) termExpression = coeffDisp === '1' ? 'x' : `${coeffDisp}·x`;
      else termExpression = coeffDisp === '1' ? `x^${k}` : `${coeffDisp}·x^${k}`;

      if (polyParts.length === 0) {
        polyParts.push(termExpression);
      } else if (coeffVal > 0) {
        polyParts.push(`+ ${termExpression}`);
      } else {
        polyParts.push(`− ${termExpression.replace('-', '')}`);
      }
    }

    terms.push({
      k,
      derivativeAtZero: derivStr,
      coefficientDisplay: coeffDisp,
      coefficientValue: coeffVal,
      termValue,
      partialSum: runningSum,
      absErrorAtStep,
      termExpression,
    });
  }

  const absError = exactDefined ? Math.abs(exactValue - runningSum) : 0;
  const relErrorPct =
    exactDefined && Math.abs(exactValue) > 1e-12 ? (absError / Math.abs(exactValue)) * 100 : 0;

  return {
    fn,
    degree: safeDegree,
    x,
    exactValue,
    exactDefined,
    domainWarning,
    approximation: runningSum,
    absError,
    relErrorPct,
    polynomialDisplay: polyParts.length > 0 ? polyParts.join(' ') : '0',
    terms,
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named MaclaurinSeriesCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Support 5 core analytic functions (e^x, sin(x), cos(x), 1/(1-x), ln(1+x)), polynomial degree n from 1 to 10, and any evaluation point x with radius-of-convergence warnings.
- Generate the symbolic Maclaurin polynomial P_n(x), term-by-term derivative f^(k)(0) and factorial coefficient breakdown, partial-sum approximation, exact value comparison, absolute error, and relative error percentage.
- Include 4 one-click scenario presets, a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), and a visual convergence error-decay bar chart across degrees 0..n.
- Use a crisp indigo/violet editorial-utility aesthetic with tabular-nums metric cards, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a series convergence comparison table, common mistakes, 7 FAQs, and this copyable prompt block at the bottom.`;

export default function MaclaurinSeriesCalculator() {
  const [fn, setFn] = useState<MaclaurinFn>('exp');
  const [degree, setDegree] = useState(6);
  const [xRaw, setXRaw] = useState('1');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const parsedX = Number.isFinite(parseFloat(xRaw)) ? parseFloat(xRaw) : 0;
  const result = useMemo(() => computeMaclaurin(fn, degree, parsedX), [fn, degree, parsedX]);

  const applyPreset = (p: PresetScenario) => {
    setFn(p.fn);
    setDegree(p.degree);
    setXRaw(String(p.x));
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

  const maxStepError = Math.max(
    ...result.terms.map((t) => t.absErrorAtStep),
    1e-9
  );

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-indigo-50/90 via-violet-50/50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-indigo-700 tracking-wide">
                Calculus &amp; Power Series · Taylor Expansion at a = 0
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Maclaurin Series Expansion &amp; Error Analyzer
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Maclaurin calculator view mode"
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
                      ? 'bg-white text-indigo-700 shadow-xs'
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
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-indigo-50/80 border border-slate-200/90 hover:border-indigo-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Controls */}
              <div className="lg:col-span-5 space-y-5">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <label htmlFor="mac-fn" className="block text-xs font-semibold text-slate-800">
                    Target Function f(x)
                  </label>
                  <select
                    id="mac-fn"
                    value={fn}
                    onChange={(e) => setFn(e.target.value as MaclaurinFn)}
                    className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    {(Object.keys(FN_LABELS) as MaclaurinFn[]).map((key) => (
                      <option key={key} value={key}>
                        {FN_LABELS[key].name}
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] text-slate-500 font-mono">
                    Convergence: {FN_LABELS[fn].radius}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="mac-deg" className="text-xs font-semibold text-slate-800">
                        Polynomial Degree (n)
                      </label>
                      <span className="text-xs font-mono font-bold text-indigo-700">n = {degree}</span>
                    </div>
                    <input
                      id="mac-deg"
                      type="range"
                      min={1}
                      max={10}
                      value={degree}
                      onChange={(e) => setDegree(parseInt(e.target.value, 10))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-slate-400">
                      <span>1</span>
                      <span>5</span>
                      <span>10</span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="mac-x" className="block text-xs font-semibold text-slate-800 mb-1.5">
                      Evaluation Point x (radians for trig)
                    </label>
                    <input
                      id="mac-x"
                      type="number"
                      step="any"
                      value={xRaw}
                      onChange={(e) => setXRaw(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[
                        { label: '0.25', val: '0.25' },
                        { label: '0.5', val: '0.5' },
                        { label: 'π/4', val: '0.785398' },
                        { label: '1', val: '1' },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setXRaw(chip.val)}
                          className="px-2.5 py-1 text-[11px] font-mono font-semibold bg-white border border-slate-200 rounded-md hover:bg-indigo-50 cursor-pointer"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {result.domainWarning && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {result.domainWarning}
                  </div>
                )}

                <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/70 space-y-1">
                  <div className="text-xs font-semibold text-indigo-900">
                    Maclaurin Polynomial P<sub>{result.degree}</sub>(x)
                  </div>
                  <div className="font-mono text-xs sm:text-sm text-indigo-950 leading-relaxed break-words">
                    {result.polynomialDisplay}
                  </div>
                </div>
              </div>

              {/* Right Results */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70">
                    <div className="text-xs font-medium text-indigo-800">
                      P<sub>{result.degree}</sub>({fmt(result.x, 3)}) Approx
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-indigo-950 mt-1">
                      {fmt(result.approximation, 6)}
                    </div>
                    <div className="text-[11px] text-indigo-700 mt-0.5">Partial sum value</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Exact f(x)</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {result.exactDefined ? fmt(result.exactValue, 6) : 'Undefined'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Full-precision target</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Absolute Error</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {result.exactDefined
                        ? result.absError < 1e-5 && result.absError > 0
                          ? result.absError.toExponential(2)
                          : fmt(result.absError, 6)
                        : '—'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {result.exactDefined ? `${fmt(result.relErrorPct, 4)}% relative` : 'Out of domain'}
                    </div>
                  </div>
                </div>

                {/* Convergence Error Decay Bar Chart */}
                {result.exactDefined && (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        Residual Error Decay Across Degrees (k = 0 to {result.degree})
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">|f(x) − Pₖ(x)|</span>
                    </div>
                    <div className="space-y-1.5">
                      {result.terms.map((t) => {
                        const widthPct = Math.min(100, (t.absErrorAtStep / maxStepError) * 100);
                        return (
                          <div key={t.k} className="flex items-center gap-2 text-[11px] font-mono">
                            <span className="w-8 text-slate-500 shrink-0">k={t.k}</span>
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-600 rounded-full transition-all duration-200"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <span className="w-20 text-right tabular-nums text-slate-700 shrink-0">
                              {t.absErrorAtStep < 1e-4 && t.absErrorAtStep > 0
                                ? t.absErrorAtStep.toExponential(1)
                                : fmt(t.absErrorAtStep, 5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Term-by-Term Table */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Term-by-Term Maclaurin Breakdown
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2 px-3 font-semibold">k</th>
                          <th className="py-2 px-3 font-semibold">f⁽ᵏ⁾(0)</th>
                          <th className="py-2 px-3 font-semibold">Term</th>
                          <th className="py-2 px-3 font-semibold">Term Value</th>
                          <th className="py-2 px-3 font-semibold">Partial Sum Pₖ(x)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 bg-white font-mono tabular-nums">
                        {result.terms.map((t) => (
                          <tr key={t.k} className={t.coefficientValue === 0 ? 'text-slate-400' : 'text-slate-900'}>
                            <td className="py-2 px-3">{t.k}</td>
                            <td className="py-2 px-3">{t.derivativeAtZero}</td>
                            <td className="py-2 px-3">{t.termExpression}</td>
                            <td className="py-2 px-3">{fmt(t.termValue, 6)}</td>
                            <td className="py-2 px-3 font-semibold">{fmt(t.partialSum, 6)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 1: Evaluate Derivatives at x = 0</h3>
                <p className="text-xs font-mono text-slate-700">
                  General formula: f(x) ≈ Σ [f⁽ᵏ⁾(0) / k!] xᵏ for k = 0 … {result.degree}.
                  <br />
                  Resulting polynomial: P_{result.degree}(x) = {result.polynomialDisplay}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 space-y-2">
                <h3 className="font-bold text-indigo-950">Step 2: Substitute x = {fmt(result.x, 4)}</h3>
                <p className="text-xs font-mono text-indigo-900">
                  Partial sum P_{result.degree}({fmt(result.x, 4)}) = {fmt(result.approximation, 6)} vs Exact ={' '}
                  {result.exactDefined ? fmt(result.exactValue, 6) : 'Undefined'} → Error ={' '}
                  {result.exactDefined ? fmt(result.absError, 6) : '—'}
                </p>
              </div>
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Standard Maclaurin Expansions</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1.5">
                  <div>eˣ = 1 + x + x²/2! + x³/3! + …</div>
                  <div>sin(x) = x − x³/3! + x⁵/5! − x⁷/7! + …</div>
                  <div>cos(x) = 1 − x²/2! + x⁴/4! − x⁶/6! + …</div>
                  <div>1/(1−x) = 1 + x + x² + x³ + … (|x| &lt; 1)</div>
                  <div>ln(1+x) = x − x²/2 + x³/3 − x⁴/4 + … (−1 &lt; x ≤ 1)</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Lagrange Remainder Bound</h3>
                <p className="text-slate-600 leading-relaxed">
                  The truncation error |Rₙ(x)| after degree n satisfies |Rₙ(x)| ≤ M · |x|^(n+1) / (n+1)!, where M is
                  the maximum absolute value of the (n+1)-th derivative on the interval between 0 and x.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word Guide */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is a Maclaurin Series and How Does This Calculator Work?
          </h2>
          <p className="text-base">
            A <strong>Maclaurin series calculator</strong> expands a smooth function{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">f(x)</code> around{' '}
            <code className="font-mono text-sm">x = 0</code> using the Taylor-Maclaurin formula{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">
              Pₙ(x) = Σ [f⁽ᵏ⁾(0) / k!] xᵏ
            </code>
            . By matching the value, slope, curvature, and higher derivatives at zero, it constructs polynomial
            approximations for <code className="font-mono text-sm">eˣ</code>,{' '}
            <code className="font-mono text-sm">sin(x)</code>, <code className="font-mono text-sm">cos(x)</code>,{' '}
            <code className="font-mono text-sm">1/(1 − x)</code>, and <code className="font-mono text-sm">ln(1 + x)</code>{' '}
            while reporting exact truncation error.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Maclaurin Series Expansion Works Step by Step
          </h2>
          <p>
            Computers and microcontrollers cannot evaluate transcendental functions like{' '}
            <code className="font-mono text-sm">sin(x)</code> or <code className="font-mono text-sm">eˣ</code> using raw
            algebraic circuits alone—they reduce them to addition and multiplication through polynomial series and range
            reduction. A Maclaurin series is simply a Taylor series centered at <code className="font-mono text-sm">a = 0</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Compute Successive Derivatives at x = 0
          </h3>
          <p>
            Starting with <code className="font-mono text-sm">k = 0</code>, evaluate{' '}
            <code className="font-mono text-sm">f(0)</code>, <code className="font-mono text-sm">f&apos;(0)</code>,{' '}
            <code className="font-mono text-sm">f&apos;&apos;(0)</code>, and so on up to degree{' '}
            <code className="font-mono text-sm">n</code>. For <code className="font-mono text-sm">sin(x)</code>, all even
            derivatives vanish at zero because <code className="font-mono text-sm">sin(0) = 0</code>, leaving only odd
            powers <code className="font-mono text-sm">x, x³, x⁵</code> with alternating signs. For{' '}
            <code className="font-mono text-sm">cos(x)</code>, all odd derivatives vanish, leaving even powers{' '}
            <code className="font-mono text-sm">1, x², x⁴</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Divide by k! and Assemble Polynomial Terms
          </h3>
          <p>
            Each derivative <code className="font-mono text-sm">f⁽ᵏ⁾(0)</code> is divided by{' '}
            <code className="font-mono text-sm">k!</code> so that differentiating the polynomial{' '}
            <code className="font-mono text-sm">k</code> times cancels the factorial and recovers{' '}
            <code className="font-mono text-sm">f⁽ᵏ⁾(0)</code>. Notice that for{' '}
            <code className="font-mono text-sm">1/(1 − x)</code>, the <code className="font-mono text-sm">k</code>-th
            derivative at zero equals <code className="font-mono text-sm">k!</code>, which cancels{' '}
            <code className="font-mono text-sm">k!</code> in the denominator and leaves coefficient{' '}
            <code className="font-mono text-sm">1</code> for every power <code className="font-mono text-sm">xᵏ</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Respect the Radius of Convergence
          </h3>
          <p>
            Entire functions (<code className="font-mono text-sm">eˣ</code>, <code className="font-mono text-sm">sin(x)</code>,{' '}
            <code className="font-mono text-sm">cos(x)</code>) converge for every real <code className="font-mono text-sm">x</code>.
            By contrast, functions with singularities—such as <code className="font-mono text-sm">1/(1 − x)</code> at{' '}
            <code className="font-mono text-sm">x = 1</code> or <code className="font-mono text-sm">ln(1 + x)</code> at{' '}
            <code className="font-mono text-sm">x = −1</code>—only converge inside a bounded radius{' '}
            <code className="font-mono text-sm">R = 1</code> around zero.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 4: Bound Remainder Error and Optimize Polynomial Evaluation
          </h3>
          <p>
            To guarantee a target precision before truncating, apply Taylor&apos;s Lagrange Remainder Theorem: the error{' '}
            <code className="font-mono text-sm">|Rₙ(x)|</code> after degree <code className="font-mono text-sm">n</code>{' '}
            never exceeds <code className="font-mono text-sm">M · |x|^(n+1) / (n+1)!</code>, where{' '}
            <code className="font-mono text-sm">M</code> bounds the <code className="font-mono text-sm">(n+1)</code>-th
            derivative between <code className="font-mono text-sm">0</code> and <code className="font-mono text-sm">x</code>.
            For example, because every derivative of <code className="font-mono text-sm">sin(x)</code> is bounded by{' '}
            <code className="font-mono text-sm">M = 1</code>, evaluating <code className="font-mono text-sm">sin(0.5)</code>{' '}
            with degree <code className="font-mono text-sm">5</code> guarantees an error smaller than{' '}
            <code className="font-mono text-sm">0.5⁶ / 6! ≈ 0.000022</code> (actually even smaller since the{' '}
            <code className="font-mono text-sm">x⁶</code> coefficient is zero, pushing error to{' '}
            <code className="font-mono text-sm">0.5⁷ / 7! ≈ 1.55 × 10⁻⁶</code>). Furthermore, you can derive new series
            rapidly via substitution or term-by-term integration: replacing <code className="font-mono text-sm">x</code>{' '}
            with <code className="font-mono text-sm">−x²</code> in <code className="font-mono text-sm">eˣ</code> yields
            the Gaussian bell-curve expansion <code className="font-mono text-sm">1 − x² + x⁴/2! − x⁶/3!</code>, while
            integrating <code className="font-mono text-sm">1/(1 + t²)</code> produces the{' '}
            <code className="font-mono text-sm">arctan(x)</code> series.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Maclaurin Series Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner): Approximating Euler&apos;s Number e = e¹ with Degree 6
            </h3>
            <p>
              For <code className="font-mono text-sm">f(x) = eˣ</code> at <code className="font-mono text-sm">x = 1</code>,
              every derivative at zero equals <code className="font-mono text-sm">1</code>. Summing terms up to{' '}
              <code className="font-mono text-sm">n = 6</code> gives{' '}
              <code className="font-mono text-sm">1 + 1 + 1/2 + 1/6 + 1/24 + 1/120 + 1/720</code> ={' '}
              <code className="font-mono text-sm">1 + 1 + 0.5 + 0.166667 + 0.041667 + 0.008333 + 0.001389 = 2.718056</code>.
              Comparing against the exact constant <code className="font-mono text-sm">e ≈ 2.718282</code> gives an
              absolute error of just <code className="font-mono text-sm">0.000226</code> (0.0083% relative error) using
              only seven rational fractions.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate): Evaluating sin(π/3) Using a Degree-5 Polynomial
            </h3>
            <p>
              First express the angle in radians: <code className="font-mono text-sm">x = π/3 ≈ 1.047198</code>. The
              degree-5 Maclaurin polynomial is <code className="font-mono text-sm">x − x³/6 + x⁵/120</code>. Substituting{' '}
              <code className="font-mono text-sm">x = 1.047198</code> gives{' '}
              <code className="font-mono text-sm">1.047198 − 0.191397 + 0.010497 = 0.866298</code>. The exact value is{' '}
              <code className="font-mono text-sm">√3 / 2 ≈ 0.866025</code>, leaving a tiny error of{' '}
              <code className="font-mono text-sm">0.000273</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Radius Edge Case): Evaluating ln(1.5) via ln(1 + x) at x = 0.5
            </h3>
            <p>
              Because <code className="font-mono text-sm">|0.5| &lt; 1</code>, <code className="font-mono text-sm">ln(1 + x)</code>{' '}
              converges reliably, though slower than <code className="font-mono text-sm">eˣ</code> because coefficients
              shrink as <code className="font-mono text-sm">1/k</code> rather than <code className="font-mono text-sm">1/k!</code>.
              At degree <code className="font-mono text-sm">n = 8</code>, summing{' '}
              <code className="font-mono text-sm">0.5 − 0.125 + 0.041667 − 0.015625 + 0.006250 − 0.002604 + 0.001116 − 0.000488</code>{' '}
              produces <code className="font-mono text-sm">0.405315</code> compared with exact{' '}
              <code className="font-mono text-sm">ln(1.5) = 0.405465</code> (error{' '}
              <code className="font-mono text-sm">0.000150</code>).
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Maclaurin Series Convergence &amp; Interval Reference Table
          </h2>
          <p>
            Reference this table to verify polynomial patterns, coefficient decay speeds, and valid convergence domains.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Function f(x)</th>
                  <th className="py-3 px-4 font-semibold">General k-th Term</th>
                  <th className="py-3 px-4 font-semibold">Interval of Convergence</th>
                  <th className="py-3 px-4 font-semibold">Convergence Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900">eˣ</td>
                  <td className="py-3 px-4 font-mono text-xs">xᵏ / k!</td>
                  <td className="py-3 px-4 font-mono text-xs">(−∞, ∞)</td>
                  <td className="py-3 px-4">Super-exponential (factorial decay)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900">sin(x)</td>
                  <td className="py-3 px-4 font-mono text-xs">(−1)ᵐ x^(2m+1) / (2m+1)!</td>
                  <td className="py-3 px-4 font-mono text-xs">(−∞, ∞)</td>
                  <td className="py-3 px-4">Super-exponential (odd terms only)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900">cos(x)</td>
                  <td className="py-3 px-4 font-mono text-xs">(−1)ᵐ x^(2m) / (2m)!</td>
                  <td className="py-3 px-4 font-mono text-xs">(−∞, ∞)</td>
                  <td className="py-3 px-4">Super-exponential (even terms only)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900">1 / (1 − x)</td>
                  <td className="py-3 px-4 font-mono text-xs">xᵏ</td>
                  <td className="py-3 px-4 font-mono text-xs">(−1, 1)</td>
                  <td className="py-3 px-4">Geometric (slow near |x| → 1)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900">ln(1 + x)</td>
                  <td className="py-3 px-4 font-mono text-xs">(−1)^(k+1) xᵏ / k</td>
                  <td className="py-3 px-4 font-mono text-xs">(−1, 1]</td>
                  <td className="py-3 px-4">Linear / harmonic (slow at x = 1)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Accuracy Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Evaluating Trigonometric Series in Degrees Instead of Radians
          </h3>
          <p>
            The derivative rule <code className="font-mono text-sm">d/dx sin(x) = cos(x)</code> holds strictly in radians.
            Plugging <code className="font-mono text-sm">x = 30</code> (for 30°) into <code className="font-mono text-sm">x − x³/6</code>{' '}
            produces nonsense unless converted first via <code className="font-mono text-sm">30 × π/180 = 0.523599</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Using Geometric or Log Series Outside Their Radius of Convergence
          </h3>
          <p>
            Adding more terms to <code className="font-mono text-sm">1 + x + x² + …</code> when{' '}
            <code className="font-mono text-sm">x = 2</code> explodes toward infinity rather than approximating{' '}
            <code className="font-mono text-sm">1/(1 − 2) = −1</code>. Always check{' '}
            <code className="font-mono text-sm">|x| &lt; 1</code> before trusting a geometric series.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Quick Verification Rule
          </h3>
          <p>
            Verify any degree-<code className="font-mono text-sm">n</code> polynomial by checking{' '}
            <code className="font-mono text-sm">Pₙ(0) = f(0)</code> and ensuring the error{' '}
            <code className="font-mono text-sm">|f(x) − Pₖ(x)|</code> decreases monotonically inside the convergence
            interval as <code className="font-mono text-sm">k</code> increases. You can also differentiate your expanded
            polynomial term by term and confirm it matches the known series of{' '}
            <code className="font-mono text-sm">f&apos;(x)</code>: for instance, differentiating the cosine series{' '}
            <code className="font-mono text-sm">1 − x²/2! + x⁴/4!</code> term by term yields{' '}
            <code className="font-mono text-sm">−x + x³/3! = −sin(x)</code>, providing an instant algebraic check on both
            signs and factorial denominators.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Maclaurin Series Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. What is the difference between a Taylor series and a Maclaurin series?
            </h3>
            <p>
              A Taylor series expands a function around any chosen center point x = a, using powers of (x − a). A
              Maclaurin series is the special case centered strictly at a = 0, using pure powers of xᵏ and derivatives
              evaluated at zero.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. Why does sin(x) only have odd powers in its Maclaurin expansion?
            </h3>
            <p>
              sin(x) is an odd function satisfying sin(−x) = −sin(x), and all of its even-order derivatives at zero equal
              zero (sin(0) = 0, −sin(0) = 0). Consequently, every even x²ᵐ term has coefficient zero, leaving only odd
              powers x, x³, x⁵, and so on.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. How many terms do I need for accurate sine or cosine values?
            </h3>
            <p>
              For angles near zero (|x| ≤ 0.5 radians), just 3 non-zero terms (degree 5 for sin(x) or degree 4 for cos(x))
              achieve accuracy within 0.0001. For larger angles, range-reduce x into [−π, π] first so factorial
              denominators shrink the remainder rapidly.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. Why does the Maclaurin series for ln(1 + x) fail at x = 2?
            </h3>
            <p>
              The nearest singularity of ln(1 + x) in the complex plane lies at x = −1, which is distance 1 from center
              x = 0. Therefore, the radius of convergence is exactly R = 1, and the power series diverges for every x &gt; 1.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. What does the degree n of a Maclaurin polynomial mean?
            </h3>
            <p>
              The degree n is the highest exponent xⁿ included in the partial sum Pₙ(x). Note that for sin(x) at degree
              n = 6, the x⁶ coefficient is zero, so P₅(x) and P₆(x) share the same polynomial expression.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. How can I estimate the error without knowing the exact function value?
            </h3>
            <p>
              For alternating series whose terms decrease steadily in magnitude (such as sin(x) or ln(1 + x) for 0 &lt; x ≤ 1),
              the Alternating Series Estimation Theorem guarantees the truncation error is smaller than the absolute value
              of the very first omitted term.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. Where are Maclaurin series used in physics and engineering?
            </h3>
            <p>
              Physicists use the small-angle approximation sin(θ) ≈ θ (the degree-1 Maclaurin term) to linearize pendulum
              equations, engineers use 1/(1−x) ≈ 1 + x for sensitivity analysis, and numerical libraries evaluate eˣ and
              trigonometric kernels on CPUs using truncated minimax and Taylor polynomials.
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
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
