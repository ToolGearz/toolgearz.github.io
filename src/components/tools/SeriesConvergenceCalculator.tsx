import React, { useState, useMemo } from 'react';

type SeriesMode = 'telescoping' | 'alternating' | 'geometric' | 'pseries' | 'custom';

interface PresetScenario {
  label: string;
  description: string;
  mode: SeriesMode;
  paramA: string;
  paramB: string;
  startN: string;
  customExpr?: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Telescoping Sum',
    description: '∑ 1 / (n(n + 1)) = 1',
    mode: 'telescoping',
    paramA: '1',
    paramB: '1',
    startN: '1',
  },
  {
    label: 'Alternating Harmonic',
    description: '∑ (−1)^(n+1)/n = ln 2',
    mode: 'alternating',
    paramA: '1',
    paramB: '1',
    startN: '1',
  },
  {
    label: 'Geometric Decay',
    description: '∑ 4 · (3/4)^n (n≥0) = 16',
    mode: 'geometric',
    paramA: '4',
    paramB: '0.75',
    startN: '0',
  },
  {
    label: 'Custom Factorial Series',
    description: '∑ 2^n / n! (n≥0) = e²',
    mode: 'custom',
    paramA: '1',
    paramB: '1',
    startN: '0',
    customExpr: '2^n / n!',
  },
];

function factorial(k: number): number {
  if (k <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= Math.min(k, 170); i++) r *= i;
  return r;
}

function evalCustomSeriesExpr(expr: string, nVal: number): number {
  const s = expr.replace(/\s+/g, '');
  let pos = 0;
  const peek = () => s[pos] ?? '';
  const consume = () => s[pos++] ?? '';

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
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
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
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek() === '!') {
      consume();
      val = factorial(Math.round(val));
    }
    return val;
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() === ')') consume();
      return val;
    }
    if (/[0-9.]/.test(peek())) {
      let numStr = '';
      while (/[0-9.]/.test(peek())) numStr += consume();
      return parseFloat(numStr);
    }
    if (/[a-zA-Z]/.test(peek())) {
      let ident = '';
      while (/[a-zA-Z0-9]/.test(peek())) ident += consume();
      const lower = ident.toLowerCase();
      if (lower === 'n') return nVal;
      if (lower === 'pi') return Math.PI;
      if (lower === 'e') return Math.E;
      if (peek() === '(') {
        consume();
        const arg = parseExpression();
        if (peek() === ')') consume();
        if (lower === 'sqrt') return Math.sqrt(arg);
        if (lower === 'ln' || lower === 'log') return Math.log(arg);
        if (lower === 'sin') return Math.sin(arg);
        if (lower === 'cos') return Math.cos(arg);
        if (lower === 'abs') return Math.abs(arg);
        if (lower === 'exp') return Math.exp(arg);
      }
      throw new Error(`Unknown identifier: ${ident}`);
    }
    throw new Error('Syntax error');
  }

  const out = parseExpression();
  if (pos < s.length) throw new Error('Trailing characters');
  return out;
}

export default function SeriesConvergenceCalculator() {
  const [mode, setMode] = useState<SeriesMode>('telescoping');
  const [paramA, setParamA] = useState<string>('1');
  const [paramB, setParamB] = useState<string>('1');
  const [startNInput, setStartNInput] = useState<string>('1');
  const [customExpr, setCustomExpr] = useState<string>('2^n / n!');

  const result = useMemo(() => {
    const a = parseFloat(paramA);
    const b = parseFloat(paramB);
    const n0 = parseInt(startNInput, 10);

    if (Number.isNaN(n0) || n0 < 0 || n0 > 10) {
      return { error: 'Starting index n₀ must be an integer between 0 and 10.' };
    }
    if (mode !== 'custom' && (Number.isNaN(a) || Number.isNaN(b))) {
      return { error: 'Enter valid numeric parameters.' };
    }
    if ((mode === 'pseries' || mode === 'alternating') && n0 === 0) {
      return { error: 'For 1 / n^p series, starting index n₀ must be ≥ 1 to avoid dividing by 0.' };
    }
    if (mode === 'telescoping' && (n0 === 0 || b < 1 || !Number.isInteger(b))) {
      return { error: 'Telescoping template ∑ a / (n(n + k)) requires integer k ≥ 1 and n₀ ≥ 1.' };
    }

    const evalTerm = (n: number): number => {
      if (mode === 'geometric') return a * Math.pow(b, n);
      if (mode === 'pseries') return a / Math.pow(n, b);
      if (mode === 'alternating') return (Math.pow(-1, n + 1) * a) / Math.pow(n, b);
      if (mode === 'telescoping') return a / (n * (n + b));
      return evalCustomSeriesExpr(customExpr, n);
    };

    try {
      const check = evalTerm(n0);
      if (!Number.isFinite(check)) {
        return { error: `Term at n = ${n0} is undefined or infinite.` };
      }
    } catch {
      return { error: 'Invalid expression syntax. Try e.g. 2^n / n! or 1 / (n^2 + 3).' };
    }

    let verdict: 'Converges Absolutely' | 'Converges Conditionally' | 'Diverges' =
      'Converges Absolutely';
    let testUsed = '';
    let exactOrEstSum = '';
    let explanation = '';
    let symbolicLabel = '';

    if (mode === 'geometric') {
      symbolicLabel = `${a} · (${b})^n`;
      testUsed = 'Geometric Series Test';
      const absR = Math.abs(b);
      if (a === 0 || absR < 1) {
        verdict = 'Converges Absolutely';
        const firstTerm = a * Math.pow(b, n0);
        const exact = a === 0 ? 0 : firstTerm / (1 - b);
        exactOrEstSum = `${exact.toFixed(6)} (exact)`;
        explanation = `Since |r| = ${absR.toFixed(4)} < 1, the series converges to a·r^n₀ / (1 − r) = ${exact.toFixed(6)}.`;
      } else {
        verdict = 'Diverges';
        exactOrEstSum = 'Divergent (No finite sum)';
        explanation = `Since |r| = ${absR.toFixed(4)} ≥ 1, terms do not decay to 0 and the series fails the n-th Term Test.`;
      }
    } else if (mode === 'pseries') {
      symbolicLabel = `${a} / n^(${b})`;
      testUsed = 'p-Series & Integral Test';
      if (b > 1) {
        verdict = 'Converges Absolutely';
        if (b === 2 && n0 === 1) {
          exactOrEstSum = `${((a * Math.PI * Math.PI) / 6).toFixed(6)} (a·π²/6)`;
        } else {
          let s1000 = 0;
          for (let i = n0; i < n0 + 1000; i++) s1000 += evalTerm(i);
          exactOrEstSum = `≈ ${s1000.toFixed(5)} (partial S_1000)`;
        }
        explanation = `Exponent p = ${b} > 1 guarantees convergence by the p-Series Test.`;
      } else {
        verdict = 'Diverges';
        exactOrEstSum = '∞ (Divergent)';
        explanation = `Exponent p = ${b} ≤ 1 violates the p-Series condition p > 1.`;
      }
    } else if (mode === 'alternating') {
      symbolicLabel = `(-1)^(n+1) · ${a} / n^(${b})`;
      testUsed = 'Alternating Series Test (Leibniz)';
      if (b > 1) {
        verdict = 'Converges Absolutely';
        let s200 = 0;
        for (let i = n0; i < n0 + 200; i++) s200 += evalTerm(i);
        exactOrEstSum = `≈ ${s200.toFixed(6)}`;
        explanation = `Both ∑ a_n and ∑ |a_n| converge because p = ${b} > 1.`;
      } else if (b > 0) {
        verdict = 'Converges Conditionally';
        exactOrEstSum =
          b === 1 && n0 === 1
            ? `${(a * Math.LN2).toFixed(6)} (a·ln 2)`
            : 'Finite conditional sum';
        explanation = `Magnitudes ${a}/n^${b} decrease monotonically to 0, passing the Alternating Series Test, while ∑ |a_n| diverges.`;
      } else {
        verdict = 'Diverges';
        exactOrEstSum = 'Oscillates / Diverges';
        explanation = `Terms do not approach 0 as n → ∞, diverging by the n-th Term Test.`;
      }
    } else if (mode === 'telescoping') {
      symbolicLabel = `${a} / (n · (n + ${b}))`;
      testUsed = 'Telescoping Partial Fractions Sum';
      verdict = 'Converges Absolutely';
      // ∑_{n=n0}^∞ a/(n(n+k)) = (a/k) * ∑_{j=0}^{k-1} 1/(n0 + j)
      let harmonicChunk = 0;
      for (let j = 0; j < b; j++) harmonicChunk += 1 / (n0 + j);
      const exactSum = (a / b) * harmonicChunk;
      exactOrEstSum = `${exactSum.toFixed(6)} (exact closed form)`;
      explanation = `Partial fractions decompose the term into (${a}/${b})·[1/n − 1/(n + ${b})]. Intermediate terms cancel, leaving an exact finite limit of ${exactSum.toFixed(6)}.`;
    } else {
      symbolicLabel = customExpr;
      testUsed = 'Ratio / Asymptotic Convergence Analyzer';
      const a60 = evalTerm(n0 + 60);
      const a61 = evalTerm(n0 + 61);
      const a120 = evalTerm(n0 + 120);
      const ratioEst = Math.abs(a60) > 1e-18 ? Math.abs(a61 / a60) : 0;

      if (!Number.isFinite(a60) || Math.abs(a60) > 1e-2) {
        verdict = 'Diverges';
        exactOrEstSum = 'Diverges (n-th Term Test)';
        explanation = `Terms do not approach 0 (a_${n0 + 60} ≈ ${
          Number.isFinite(a60) ? a60.toFixed(4) : '∞'
        }), failing the n-th Term Test.`;
      } else if (ratioEst < 0.98) {
        verdict = 'Converges Absolutely';
        let sum200 = 0;
        for (let k = n0; k < n0 + 200; k++) sum200 += evalTerm(k);
        exactOrEstSum = `≈ ${sum200.toFixed(6)} (S_200)`;
        explanation = `Ratio |a_(n+1)/a_n| ≈ ${ratioEst.toFixed(4)} < 1 proves rapid absolute convergence.`;
      } else {
        const pEst =
          Math.abs(a120) > 1e-15 && Math.abs(a60) > 1e-15
            ? Math.log(Math.abs(a60 / a120)) / Math.LN2
            : 0;
        const isAlt = a60 * a61 < 0;
        if (pEst > 1.05) {
          verdict = 'Converges Absolutely';
          let sum400 = 0;
          for (let k = n0; k < n0 + 400; k++) sum400 += evalTerm(k);
          exactOrEstSum = `≈ ${sum400.toFixed(5)} (S_400)`;
          explanation = `Asymptotic decay exponent p ≈ ${pEst.toFixed(2)} > 1 confirms convergence.`;
        } else if (isAlt && pEst > 0.05) {
          verdict = 'Converges Conditionally';
          let sum400 = 0;
          for (let k = n0; k < n0 + 400; k++) sum400 += evalTerm(k);
          exactOrEstSum = `≈ ${sum400.toFixed(5)} (S_400)`;
          explanation = `Alternating signs with decreasing terms (p ≈ ${pEst.toFixed(2)}) indicate conditional convergence.`;
        } else {
          verdict = 'Diverges';
          exactOrEstSum = 'Divergent';
          explanation = `Decay rate p ≈ ${pEst.toFixed(2)} ≤ 1 is too slow for series convergence.`;
        }
      }
    }

    // Build partial sum sequence N = 1..15 for table and SVG sparkline
    const partials: Array<{ n: number; term: number; sum: number }> = [];
    let running = 0;
    for (let i = 0; i < 15; i++) {
      const idx = n0 + i;
      const t = evalTerm(idx);
      running += t;
      partials.push({ n: idx, term: t, sum: running });
    }

    // Build SVG polyline points for partial sums
    const finiteSums = partials.map((p) => (Number.isFinite(p.sum) ? p.sum : 0));
    const minS = Math.min(...finiteSums);
    const maxS = Math.max(...finiteSums);
    const spanS = maxS - minS < 1e-9 ? 1 : maxS - minS;
    const svgPoints = partials
      .map((p, idx) => {
        const x = 30 + (idx / Math.max(1, partials.length - 1)) * 490;
        const val = Number.isFinite(p.sum) ? p.sum : maxS;
        const y = 125 - ((val - minS) / spanS) * 95;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return {
      error: null,
      verdict,
      testUsed,
      exactOrEstSum,
      explanation,
      symbolicLabel,
      n0,
      partials,
      svgPoints,
      minS,
      maxS,
    };
  }, [mode, paramA, paramB, startNInput, customExpr]);

  const applyPreset = (p: PresetScenario) => {
    setMode(p.mode);
    setParamA(p.paramA);
    setParamB(p.paramB);
    setStartNInput(p.startN);
    if (p.customExpr) setCustomExpr(p.customExpr);
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Infinite Series Convergence & Partial Sum Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Test infinite series for absolute convergence, conditional convergence, or divergence and inspect partial sums S_N.
          </p>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Examples</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
              >
                <div className="text-xs font-semibold text-slate-900">{p.label}</div>
                <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-600">
                  {p.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="ser-mode" className="block text-sm font-semibold text-slate-800">
              Series Type
            </label>
            <select
              id="ser-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as SeriesMode)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
            >
              <option value="telescoping">Telescoping: a / (n · (n + k))</option>
              <option value="alternating">Alternating: (−1)^(n+1) · a / n^p</option>
              <option value="geometric">Geometric: a · r^n</option>
              <option value="pseries">p-Series: a / n^p</option>
              <option value="custom">Custom Formula a(n)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="ser-n0" className="block text-sm font-semibold text-slate-800">
              Start Index (n₀)
            </label>
            <input
              id="ser-n0"
              type="number"
              min={0}
              max={10}
              value={startNInput}
              onChange={(e) => setStartNInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          {mode !== 'custom' ? (
            <>
              <div className="md:col-span-3">
                <label htmlFor="ser-a" className="block text-sm font-semibold text-slate-800">
                  Multiplier (a)
                </label>
                <input
                  id="ser-a"
                  type="number"
                  step="any"
                  value={paramA}
                  onChange={(e) => setParamA(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <div className="md:col-span-3">
                <label htmlFor="ser-b" className="block text-sm font-semibold text-slate-800">
                  {mode === 'geometric'
                    ? 'Common Ratio (r)'
                    : mode === 'telescoping'
                    ? 'Offset Integer (k)'
                    : 'Exponent (p)'}
                </label>
                <input
                  id="ser-b"
                  type="number"
                  step="any"
                  value={paramB}
                  onChange={(e) => setParamB(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-6">
              <label htmlFor="ser-custom" className="block text-sm font-semibold text-slate-800">
                Series Term a(n) (n, ^, !, sqrt, ln, sin, cos, pi, e)
              </label>
              <input
                id="ser-custom"
                type="text"
                value={customExpr}
                onChange={(e) => setCustomExpr(e.target.value)}
                placeholder="e.g. 2^n / n!"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
          )}
        </div>

        {result.error && (
          <div className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {result.error}
          </div>
        )}

        {!result.error && result.verdict && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Series Evaluation ({result.testUsed})
                  </div>
                  <div
                    className={`mt-1 text-2xl font-bold md:text-3xl ${
                      result.verdict === 'Diverges'
                        ? 'text-rose-700'
                        : result.verdict === 'Converges Conditionally'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {result.verdict}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-slate-800">
                  ∑ (n={result.n0}..∞) {result.symbolicLabel}
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-700">{result.explanation}</p>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Infinite Sum / Limit</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-blue-700">
                    {result.exactOrEstSum}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">15th Partial Sum (S_{result.n0 + 14})</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {result.partials[result.partials.length - 1].sum.toFixed(6)}
                  </div>
                </div>
              </div>
            </div>

            {/* Partial Sum Plot + Table */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Partial Sum Trajectory (S_N)
                </h3>
                <svg
                  viewBox="0 0 550 150"
                  className="h-44 w-full rounded-lg border border-slate-100 bg-slate-50"
                  aria-label="Partial sums convergence graph"
                >
                  <line x1="30" y1="25" x2="30" y2="130" stroke="#cbd5e1" strokeWidth="1" />
                  <line x1="30" y1="130" x2="525" y2="130" stroke="#cbd5e1" strokeWidth="1" />
                  <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    points={result.svgPoints}
                  />
                  {result.partials.map((p, idx) => {
                    const x = 30 + (idx / Math.max(1, result.partials.length - 1)) * 490;
                    const spanS = result.maxS - result.minS < 1e-9 ? 1 : result.maxS - result.minS;
                    const y = 125 - ((p.sum - result.minS) / spanS) * 95;
                    return <circle key={p.n} cx={x} cy={y} r="3" fill="#1d4ed8" />;
                  })}
                  <text x="36" y="20" className="fill-slate-500 font-mono text-[10px]">
                    Max S_n: {result.maxS.toFixed(3)}
                  </text>
                  <text x="36" y="143" className="fill-slate-500 font-mono text-[10px]">
                    n = {result.n0} → {result.n0 + 14}
                  </text>
                </svg>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Partial Sums Sequence Table
                </h3>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-600">
                      <tr className="border-b border-slate-200">
                        <th className="px-3 py-2 font-semibold">n</th>
                        <th className="px-3 py-2 font-semibold">Term a_n</th>
                        <th className="px-3 py-2 font-semibold">Partial Sum S_n</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {result.partials.map((p) => (
                        <tr key={p.n} className="hover:bg-slate-50">
                          <td className="px-3 py-1.5 text-slate-500">{p.n}</td>
                          <td className="px-3 py-1.5 text-slate-800">{p.term.toFixed(6)}</td>
                          <td className="px-3 py-1.5 font-semibold text-blue-700">
                            {p.sum.toFixed(6)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is a Series Convergence Calculator and How Does It Evaluate Infinite Sums?
          </h2>
          <p>
            An infinite series ∑ a_n converges if its sequence of partial sums S_N = ∑ (n=n₀ to N) a_n approaches a finite limit S as N approaches infinity. A series convergence calculator identifies the applicable mathematical test—such as Geometric, p-Series, Telescoping, Alternating Series, or Ratio Test—to classify the series as absolutely convergent, conditionally convergent, or divergent.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Infinite Series Convergence Works Step by Step
          </h2>
          <p>
            Because you cannot literally add infinitely many numbers one by one, calculus redefines an infinite sum as the limit of finite partial sums. Examining both the general term formula a_n and the running partial sums S_n reveals how quickly—or whether—a series settles onto a single finite value.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Computing the Sequence of Partial Sums (S_n)
          </h3>
          <p>
            Starting from the initial index n₀ (typically 0 or 1), each partial sum accumulates one more term: S₁ = a₁, S₂ = a₁ + a₂, S₃ = a₁ + a₂ + a₃, and so on. If S_n flattens out along a horizontal asymptote as n grows, the series converges and that horizontal asymptote is its infinite sum S. If S_n climbs without bound or oscillates indefinitely, the series diverges.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Selecting the Optimal Series Convergence Test
          </h3>
          <p>
            Different algebraic structures call for specialized tests. Geometric series (a·rⁿ) rely strictly on |r| &lt; 1 and give a closed-form sum. Rational powers (1/n^p) use the p-Series criterion p &gt; 1. Products like 1/(n(n + k)) split via partial fractions into telescoping differences where middle terms cancel out. Expressions mixing factorials n! and exponentials bⁿ yield cleanly to the Ratio Test L = lim |a_(n+1)/a_n| &lt; 1, while alternating signs (−1)^n invoke the Leibniz Alternating Series Test.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Distinguishing Absolute Convergence from Conditional Convergence
          </h3>
          <p>
            An infinite series ∑ a_n is absolutely convergent if ∑ |a_n| converges. Absolute convergence implies standard convergence and guarantees that you can rearrange terms in any order without altering the final sum. Conditional convergence occurs when ∑ a_n converges only because positive and negative terms cancel each other out, whereas ∑ |a_n| diverges—meaning rearranging the terms can actually change the sum (Riemann’s Rearrangement Theorem).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Infinite Series Convergence Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Telescoping Series ∑ 1 / (n(n + 1)) from n = 1 to ∞
          </h3>
          <p>
            Decompose 1 / (n(n + 1)) using partial fractions into 1/n − 1/(n + 1). Writing out the N-th partial sum reveals a clean cancellation cascade: S_N = (1 − 1/2) + (1/2 − 1/3) + (1/3 − 1/4) + ... + (1/N − 1/(N + 1)). Every interior fraction cancels, leaving S_N = 1 − 1/(N + 1). Taking the limit as N → ∞ gives 1 − 0 = 1, proving absolute convergence with an exact sum of 1.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Alternating Harmonic Series ∑ (−1)^(n+1) / n
          </h3>
          <p>
            Consider 1 − 1/2 + 1/3 − 1/4 + 1/5 − ... Here b_n = 1/n is strictly positive, monotonically decreasing (1/(n+1) &lt; 1/n), and satisfies lim (n→∞) 1/n = 0. By the Alternating Series Test, the series converges. Checking absolute values yields ∑ 1/n (the divergent Harmonic Series), classifying it as conditionally convergent. Its exact sum equals ln(2) ≈ 0.693147.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Exponential Taylor Series ∑ 2ⁿ / n! from n = 0 to ∞
          </h3>
          <p>
            Apply the Ratio Test to a_n = 2ⁿ / n!. Form |a_(n+1)/a_n| = [2^(n+1)/(n+1)!] · [n!/2ⁿ] = 2 / (n + 1). As n → ∞, 2 / (n + 1) → 0. Because L = 0 &lt; 1, the series converges absolutely. Recognizing the Maclaurin series e^x = ∑ xⁿ / n!, setting x = 2 shows its exact infinite sum equals e² ≈ 7.389056—which S_14 already reaches to six decimal places.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Infinite Series Convergence & Exact Sum Reference Table
          </h2>
          <p>
            The reference table below compiles benchmark infinite series, their exact closed-form sums (when known), and their formal convergence classifications.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Series</th>
                  <th className="px-4 py-2.5 font-semibold">Primary Test</th>
                  <th className="px-4 py-2.5 font-semibold">Classification</th>
                  <th className="px-4 py-2.5 font-semibold">Exact Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-mono">∑ (1/2)^n (n≥0)</td>
                  <td className="px-4 py-2">Geometric (r = 0.5)</td>
                  <td className="px-4 py-2 font-semibold text-emerald-700">Converges Abs.</td>
                  <td className="px-4 py-2 font-mono">2</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">∑ 1 / (n(n+1)) (n≥1)</td>
                  <td className="px-4 py-2">Telescoping</td>
                  <td className="px-4 py-2 font-semibold text-emerald-700">Converges Abs.</td>
                  <td className="px-4 py-2 font-mono">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">∑ 1 / n² (n≥1)</td>
                  <td className="px-4 py-2">p-Series (p = 2)</td>
                  <td className="px-4 py-2 font-semibold text-emerald-700">Converges Abs.</td>
                  <td className="px-4 py-2 font-mono">π² / 6 ≈ 1.6449</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">∑ (−1)^(n+1)/n (n≥1)</td>
                  <td className="px-4 py-2">Alternating Series</td>
                  <td className="px-4 py-2 font-semibold text-amber-700">Converges Cond.</td>
                  <td className="px-4 py-2 font-mono">ln(2) ≈ 0.6931</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">∑ x^n / n! (n≥0)</td>
                  <td className="px-4 py-2">Ratio Test (L = 0)</td>
                  <td className="px-4 py-2 font-semibold text-emerald-700">Converges Abs.</td>
                  <td className="px-4 py-2 font-mono">e^x</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono">∑ 1 / n (n≥1)</td>
                  <td className="px-4 py-2">p-Series (p = 1)</td>
                  <td className="px-4 py-2 font-semibold text-rose-700">Diverges</td>
                  <td className="px-4 py-2 font-mono">∞</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Mistakes and Practical Tips for Series Problems
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Checking the Starting Index n₀ Before Computing the Sum
          </h3>
          <p>
            A classic mistake when summing geometric or telescoping series is assuming n always begins at 0 or 1. The standard geometric formula a / (1 − r) only gives the exact sum when "a" represents the actual first term at n = n₀. For example, ∑ (n=1 to ∞) (1/2)^n has first term 1/2, so its sum is (1/2)/(1 − 1/2) = 1, whereas starting at n = 0 gives 1/(1 − 1/2) = 2.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Don’t Confuse Slow Convergence with Divergence and Verify Partial Fractions
          </h3>
          <p>
            Even convergent series like ∑ (−1)^(n+1)/√n converge slowly—after 100 terms, the alternating error bound |S − S_n| ≤ b_(n+1) is still around 0.1. Looking at the partial sum trajectory alongside the formal analytical test prevents misreading slow oscillation as divergence. Similarly, when solving telescoping series such as ∑ 1/(n(n + 2)), always double-check your partial fraction constant (here 1/2) and list out the first four terms completely before canceling. With an offset of k = 2, the first two positive terms (1 + 1/2) survive cancellation rather than just the first term, producing an exact sum of 1/2 · (1 + 1/2) = 3/4.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Series Convergence Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How can a series converge if it adds infinitely many positive numbers?
              </h3>
              <p className="mt-1 text-sm">
                If each added number shrinks rapidly enough (such as 1/2 + 1/4 + 1/8 + ...), the leftover gap toward a finite ceiling halves at every step, ensuring the partial sums never cross that ceiling even after infinitely many additions.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. When can I find the exact infinite sum of a convergent series?
              </h3>
              <p className="mt-1 text-sm">
                In introductory calculus, exact closed-form sums are typically found for Geometric Series (first_term / (1 − r)), Telescoping Series (via partial-fraction cancellation), and known Taylor/Maclaurin evaluations such as e^x, ln(2), or π²/6. Most other convergent series are approximated via partial sums.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Does changing the first few terms affect whether a series converges?
              </h3>
              <p className="mt-1 text-sm">
                No. Adding, removing, or modifying any finite number of terms at the start of an infinite series changes the numeric sum if it converges, but never changes whether the series converges or diverges. Convergence depends strictly on tail behavior as n → ∞.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What is the Alternating Series Remainder (Error) Bound?
              </h3>
              <p className="mt-1 text-sm">
                When an alternating series ∑ (−1)^(n+1) b_n satisfies b_(n+1) ≤ b_n and lim b_n = 0, the absolute error between the true infinite sum S and the N-th partial sum S_N is guaranteed to be less than or equal to the very next omitted term b_(N+1).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Why does ∑ 1/(n(n+1)) telescope so cleanly?
              </h3>
              <p className="mt-1 text-sm">
                Because 1/(n(n+1)) splits identically into 1/n − 1/(n+1), the negative half of term n cancels the positive half of term n + 1. Only the very first positive piece (at n₀) and the trailing −1/(N + 1) piece survive in the N-th partial sum.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What happens if n₀ = 0 in a 1/n^p series?
              </h3>
              <p className="mt-1 text-sm">
                At n = 0, 1/0^p causes division by zero, which is mathematically undefined. That is why p-series and telescoping series always begin at n = 1 (or higher), whereas geometric and factorial series often start at n = 0 because 0! = 1 and r⁰ = 1.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do I test a custom series like ∑ 2ⁿ / n! in this calculator?
              </h3>
              <p className="mt-1 text-sm">
                Select "Custom Formula a(n)" from the Series Type dropdown, set Start Index n₀ to 0, and enter "2^n / n!". The calculator evaluates the partial sums, computes the Ratio Test estimate, and plots the rapid convergence toward e² ≈ 7.389.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
