import React, { useState, useMemo } from 'react';

type FamilyType = 'geometric' | 'pseries' | 'alternating' | 'ratioexp' | 'custom';
type TargetMode = 'series' | 'sequence';

interface PresetScenario {
  label: string;
  description: string;
  mode: TargetMode;
  family: FamilyType;
  paramA: string;
  paramB: string;
  customExpr?: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Convergent Geometric',
    description: '∑ 3·(0.5)^n → Sum = 6',
    mode: 'series',
    family: 'geometric',
    paramA: '3',
    paramB: '0.5',
  },
  {
    label: 'Harmonic Series (p = 1)',
    description: '∑ 1/n → Diverges',
    mode: 'series',
    family: 'pseries',
    paramA: '1',
    paramB: '1',
  },
  {
    label: 'Basel Series (p = 2)',
    description: '∑ 1/n² → π²/6 ≈ 1.6449',
    mode: 'series',
    family: 'pseries',
    paramA: '1',
    paramB: '2',
  },
  {
    label: 'Ratio Sequence / Series',
    description: '∑ n² / 2^n → Converges',
    mode: 'series',
    family: 'ratioexp',
    paramA: '2',
    paramB: '2',
  },
];

function factorial(k: number): number {
  if (k <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= Math.min(k, 170); i++) r *= i;
  return r;
}

// Safe recursive-descent math evaluator for a(n)
function evaluateMathExpr(expr: string, nVal: number): number {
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

    // Number
    if (/[0-9.]/.test(peek())) {
      let numStr = '';
      while (/[0-9.]/.test(peek())) numStr += consume();
      return parseFloat(numStr);
    }

    // Identifier or function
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
      throw new Error(`Unknown symbol: ${ident}`);
    }

    throw new Error('Invalid expression syntax');
  }

  const out = parseExpression();
  if (pos < s.length) throw new Error('Unexpected trailing characters');
  return out;
}

export default function ConvergenceCalculator() {
  const [mode, setMode] = useState<TargetMode>('series');
  const [family, setFamily] = useState<FamilyType>('geometric');
  const [paramA, setParamA] = useState<string>('3');
  const [paramB, setParamB] = useState<string>('0.5');
  const [customExpr, setCustomExpr] = useState<string>('1 / (n^2 + 1)');

  const analysis = useMemo(() => {
    const a = parseFloat(paramA);
    const b = parseFloat(paramB);

    if (family !== 'custom' && (Number.isNaN(a) || Number.isNaN(b))) {
      return { error: 'Enter valid numeric parameters.' };
    }

    let verdict: 'Converges' | 'Diverges' | 'Converges Conditionally' = 'Converges';
    let testName = '';
    let criteriaSummary = '';
    let limitText = '';
    let sumText = '';
    let formulaLabel = '';

    const evalTerm = (n: number): number => {
      if (family === 'geometric') return a * Math.pow(b, n - 1);
      if (family === 'pseries') return a / Math.pow(n, b);
      if (family === 'alternating') return (Math.pow(-1, n + 1) * a) / Math.pow(n, b);
      if (family === 'ratioexp') return Math.pow(n, a) / Math.pow(b, n);
      return evaluateMathExpr(customExpr, n);
    };

    try {
      // Test evaluation first
      const sample1 = evalTerm(1);
      if (!Number.isFinite(sample1)) {
        return { error: 'Expression evaluates to NaN or Infinity at n = 1.' };
      }
    } catch {
      return { error: 'Invalid formula syntax. Try expressions like 1 / n^2 or (-1)^n / n.' };
    }

    if (family === 'geometric') {
      formulaLabel = `${a} · (${b})^(n−1)`;
      const absR = Math.abs(b);
      if (mode === 'series') {
        testName = 'Geometric Series Test';
        if (a === 0 || absR < 1) {
          verdict = 'Converges';
          const exactSum = a === 0 ? 0 : a / (1 - b);
          limitText = 'lim (n→∞) a_n = 0';
          sumText = `S = a / (1 − r) = ${exactSum.toFixed(6)}`;
          criteriaSummary = `Since |r| = ${absR.toFixed(4)} < 1, the geometric series converges absolutely.`;
        } else {
          verdict = 'Diverges';
          limitText = absR === 1 ? `|a_n| = ${Math.abs(a)}` : 'lim |a_n| = ∞ (or oscillates)';
          sumText = 'No finite sum (Divergent)';
          criteriaSummary = `Since |r| = ${absR.toFixed(4)} ≥ 1, the terms do not approach zero and the series diverges.`;
        }
      } else {
        testName = 'Geometric Sequence Limit';
        if (absR < 1) {
          verdict = 'Converges';
          limitText = '0';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Since |r| = ${absR} < 1, r^(n−1) → 0 as n → ∞.`;
        } else if (b === 1) {
          verdict = 'Converges';
          limitText = String(a);
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Constant sequence with r = 1 converges to ${a}.`;
        } else {
          verdict = 'Diverges';
          limitText = b === -1 ? 'Oscillates between ±' + Math.abs(a) : '±∞ / Oscillates';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Sequence diverges because r = ${b} fails −1 < r ≤ 1.`;
        }
      }
    } else if (family === 'pseries') {
      formulaLabel = `${a} / n^(${b})`;
      if (mode === 'series') {
        testName = 'p-Series Test';
        if (b > 1) {
          verdict = 'Converges';
          limitText = 'lim (n→∞) a_n = 0';
          const approxSum =
            b === 2 ? `${((a * Math.PI * Math.PI) / 6).toFixed(6)} (a·π²/6)` : 'Convergent (Integral bound)';
          sumText = approxSum;
          criteriaSummary = `Exponent p = ${b} > 1 satisfies the p-Series convergence rule.`;
        } else {
          verdict = 'Diverges';
          limitText = b > 0 ? 'lim a_n = 0 (yet diverges)' : 'lim a_n ≠ 0';
          sumText = '∞ (Divergent)';
          criteriaSummary = `Exponent p = ${b} ≤ 1 fails the p-Series test (p = 1 is the Harmonic Series).`;
        }
      } else {
        testName = 'Sequence Power Limit';
        if (b > 0) {
          verdict = 'Converges';
          limitText = '0';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Since exponent p = ${b} > 0, n^${b} grows without bound and ${a}/n^${b} → 0.`;
        } else if (b === 0) {
          verdict = 'Converges';
          limitText = String(a);
          sumText = 'N/A (Sequence)';
          criteriaSummary = `With p = 0, every term equals ${a}.`;
        } else {
          verdict = 'Diverges';
          limitText = '±∞';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Negative exponent p = ${b} pushes n^${Math.abs(b)} into the numerator.`;
        }
      }
    } else if (family === 'alternating') {
      formulaLabel = `(-1)^(n+1) · ${a} / n^(${b})`;
      if (mode === 'series') {
        testName = 'Alternating Series Test (Leibniz)';
        if (b > 1) {
          verdict = 'Converges';
          limitText = 'lim a_n = 0';
          sumText = 'Converges Absolutely';
          criteriaSummary = `Since p = ${b} > 1, even ∑|a_n| converges, giving absolute convergence.`;
        } else if (b > 0) {
          verdict = 'Converges Conditionally';
          limitText = 'lim a_n = 0';
          sumText = b === 1 ? `${(a * Math.LN2).toFixed(6)} (a·ln 2)` : 'Converges Conditionally';
          criteriaSummary = `Terms decrease monotonically to 0 (p = ${b} > 0), passing the Alternating Series Test, while ∑|a_n| diverges.`;
        } else {
          verdict = 'Diverges';
          limitText = 'Does not approach 0';
          sumText = 'Oscillates / Diverges';
          criteriaSummary = `Fails the n-th Term Test because |a_n| does not approach 0 for p ≤ 0.`;
        }
      } else {
        testName = 'Alternating Sequence Limit';
        if (b > 0) {
          verdict = 'Converges';
          limitText = '0';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Magnitude shrinks to 0 as n → ∞, squeezing (−1)^(n+1)a_n to 0.`;
        } else {
          verdict = 'Diverges';
          limitText = 'Oscillates';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Alternating sign keeps the sequence oscillating without approaching a single limit.`;
        }
      }
    } else if (family === 'ratioexp') {
      formulaLabel = `n^(${a}) / (${b})^n`;
      const absB = Math.abs(b);
      if (absB === 0) {
        return { error: 'Base b cannot be 0 in denominator b^n.' };
      }
      const ratioL = 1 / absB;
      testName = 'Ratio Test (L = lim |a_{n+1}/a_n|)';
      if (ratioL < 1) {
        verdict = 'Converges';
        limitText = 'lim a_n = 0';
        sumText = `Ratio L = ${ratioL.toFixed(4)} < 1`;
        criteriaSummary = `Exponential denominator (${b})^n dominates polynomial n^${a}; Ratio Test L = 1/|b| = ${ratioL.toFixed(4)} < 1 confirms convergence.`;
      } else if (ratioL > 1) {
        verdict = 'Diverges';
        limitText = 'lim |a_n| = ∞';
        sumText = `Ratio L = ${ratioL.toFixed(4)} > 1`;
        criteriaSummary = `Since |b| < 1, Ratio Test L = ${ratioL.toFixed(4)} > 1 proves divergence.`;
      } else {
        // |b| = 1 -> behaves like n^a
        if (mode === 'series') {
          verdict = a < -1 ? 'Converges' : 'Diverges';
          limitText = a < 0 ? '0' : 'Divergent';
          sumText = a < -1 ? 'Converges (p > 1)' : 'Diverges';
          criteriaSummary = `At |b| = 1, Ratio Test L = 1 is inconclusive; series reduces to n^${a}, which converges only if exponent < −1.`;
        } else {
          verdict = a <= 0 && b > 0 ? 'Converges' : 'Diverges';
          limitText = a < 0 ? '0' : a === 0 && b === 1 ? '1' : 'Divergent';
          sumText = 'N/A';
          criteriaSummary = `At |b| = 1, sequence reduces to n^${a} (or alternating).`;
        }
      }
    } else {
      // Custom expression numerical diagnostic
      formulaLabel = customExpr;
      testName = 'Numerical Ratio & Asymptotic Analyzer';
      const a50 = evalTerm(50);
      const a100 = evalTerm(100);
      const a101 = evalTerm(101);
      const a200 = evalTerm(200);
      const ratioEst = Math.abs(a100) > 1e-15 ? Math.abs(a101 / a100) : 0;

      if (mode === 'sequence') {
        const diff = Math.abs(a200 - a100);
        if (Number.isFinite(a200) && diff < 1e-4) {
          verdict = 'Converges';
          limitText = a200.toFixed(6);
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Sequence stabilizes near ${a200.toFixed(5)} by n = 200.`;
        } else {
          verdict = 'Diverges';
          limitText = Number.isFinite(a200) ? 'Oscillates / Slow' : '±∞';
          sumText = 'N/A (Sequence)';
          criteriaSummary = `Terms do not settle to a constant limit by n = 200.`;
        }
      } else {
        if (!Number.isFinite(a100) || Math.abs(a100) > 1e-2) {
          verdict = 'Diverges';
          limitText = Number.isFinite(a100) ? `a_100 ≈ ${a100.toFixed(4)} ≠ 0` : 'Unbounded';
          sumText = 'Diverges (n-th Term Test)';
          criteriaSummary = `Terms fail to approach 0 as n grows, proving divergence by the n-th Term Test.`;
        } else if (ratioEst < 0.98) {
          verdict = 'Converges';
          limitText = 'lim a_n → 0';
          let s200 = 0;
          for (let k = 1; k <= 200; k++) s200 += evalTerm(k);
          sumText = `S_200 ≈ ${s200.toFixed(6)}`;
          criteriaSummary = `Estimated ratio |a_101 / a_100| ≈ ${ratioEst.toFixed(4)} < 1 indicates rapid convergence.`;
        } else {
          // Check p-rate slope: log(|a_100/a_200|)/log(2)
          const pEst =
            Math.abs(a200) > 1e-15 && Math.abs(a100) > 1e-15
              ? Math.log(Math.abs(a100 / a200)) / Math.LN2
              : 0;
          const isAlt = a100 * a101 < 0;
          if (pEst > 1.05) {
            verdict = 'Converges';
            limitText = 'lim a_n → 0';
            let s200 = 0;
            for (let k = 1; k <= 200; k++) s200 += evalTerm(k);
            sumText = `S_200 ≈ ${s200.toFixed(6)}`;
            criteriaSummary = `Decay rate p ≈ ${pEst.toFixed(2)} > 1 matches convergent p-series behavior.`;
          } else if (isAlt && pEst > 0.05) {
            verdict = 'Converges Conditionally';
            limitText = 'lim a_n → 0';
            let s200 = 0;
            for (let k = 1; k <= 200; k++) s200 += evalTerm(k);
            sumText = `S_200 ≈ ${s200.toFixed(6)}`;
            criteriaSummary = `Alternating signs with decaying magnitude (p ≈ ${pEst.toFixed(2)}) indicate conditional convergence.`;
          } else {
            verdict = 'Diverges';
            limitText = `a_50 ≈ ${a50.toFixed(5)}, a_200 ≈ ${a200.toFixed(5)}`;
            sumText = 'Diverges (Decay too slow)';
            criteriaSummary = `Decay rate p ≈ ${pEst.toFixed(2)} ≤ 1 fails to converge absolutely.`;
          }
        }
      }
    }

    // Build first 12 terms & partial sums
    const rows: Array<{ n: number; term: number; partialSum: number }> = [];
    let running = 0;
    for (let i = 1; i <= 12; i++) {
      const t = evalTerm(i);
      running += t;
      rows.push({ n: i, term: t, partialSum: running });
    }

    return {
      error: null,
      verdict,
      testName,
      criteriaSummary,
      limitText,
      sumText,
      formulaLabel,
      rows,
    };
  }, [mode, family, paramA, paramB, customExpr]);

  const applyPreset = (p: PresetScenario) => {
    setMode(p.mode);
    setFamily(p.family);
    setParamA(p.paramA);
    setParamB(p.paramB);
    if (p.customExpr) setCustomExpr(p.customExpr);
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Sequence & Series Convergence Analyzer
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Evaluate convergence tests (Geometric, p-Series, Alternating, Ratio Test, or custom a(n)) with partial sum trajectories.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setMode('series')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'series'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Infinite Series (∑ a_n)
            </button>
            <button
              type="button"
              onClick={() => setMode('sequence')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'sequence'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sequence Limit (lim a_n)
            </button>
          </div>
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

        {/* Family & Parameter Controls */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="conv-family" className="block text-sm font-semibold text-slate-800">
              Series / Sequence Form
            </label>
            <select
              id="conv-family"
              value={family}
              onChange={(e) => setFamily(e.target.value as FamilyType)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
            >
              <option value="geometric">Geometric: a · r^(n−1)</option>
              <option value="pseries">p-Series: a / n^p</option>
              <option value="alternating">Alternating: (−1)^(n+1) · a / n^p</option>
              <option value="ratioexp">Polynomial / Exponential: n^k / b^n</option>
              <option value="custom">Custom Formula a(n)</option>
            </select>
          </div>

          {family !== 'custom' ? (
            <>
              <div className="md:col-span-4">
                <label htmlFor="conv-a" className="block text-sm font-semibold text-slate-800">
                  {family === 'ratioexp' ? 'Polynomial Power (k)' : 'Coefficient (a)'}
                </label>
                <input
                  id="conv-a"
                  type="number"
                  step="any"
                  value={paramA}
                  onChange={(e) => setParamA(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <div className="md:col-span-4">
                <label htmlFor="conv-b" className="block text-sm font-semibold text-slate-800">
                  {family === 'geometric'
                    ? 'Common Ratio (r)'
                    : family === 'ratioexp'
                    ? 'Exponential Base (b)'
                    : 'Exponent (p)'}
                </label>
                <input
                  id="conv-b"
                  type="number"
                  step="any"
                  value={paramB}
                  onChange={(e) => setParamB(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-8">
              <label htmlFor="conv-custom" className="block text-sm font-semibold text-slate-800">
                General Term a(n) (supports n, ^, !, sqrt, ln, sin, cos, pi, e)
              </label>
              <input
                id="conv-custom"
                type="text"
                value={customExpr}
                onChange={(e) => setCustomExpr(e.target.value)}
                placeholder="e.g. 1 / (n^2 + 1) or (-1)^n / sqrt(n)"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
          )}
        </div>

        {analysis.error && (
          <div className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {analysis.error}
          </div>
        )}

        {!analysis.error && analysis.verdict && (
          <div className="mt-8 space-y-6">
            {/* Verdict Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Convergence Verdict ({analysis.testName})
                  </div>
                  <div
                    className={`mt-1 text-2xl font-bold md:text-3xl ${
                      analysis.verdict === 'Diverges'
                        ? 'text-rose-700'
                        : analysis.verdict === 'Converges Conditionally'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {analysis.verdict}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-slate-700">
                  {mode === 'series' ? '∑ ' : 'lim '}
                  {analysis.formulaLabel}
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-700">{analysis.criteriaSummary}</p>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Term Limit Behavior (n → ∞)</div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                    {analysis.limitText}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">
                    {mode === 'series' ? 'Sum / Bound Insight' : 'Evaluation Mode'}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-blue-700">
                    {analysis.sumText}
                  </div>
                </div>
              </div>
            </div>

            {/* Terms & Partial Sums Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                First 12 Terms (a_n) & Partial Sums (S_n)
              </h3>
              <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-600">
                    <tr className="border-b border-slate-200">
                      <th className="px-3 py-2 font-semibold">n</th>
                      <th className="px-3 py-2 font-semibold">Term Value (a_n)</th>
                      <th className="px-3 py-2 font-semibold">Partial Sum (S_n)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {analysis.rows.map((r) => (
                      <tr key={r.n} className="hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-500">{r.n}</td>
                        <td className="px-3 py-2 text-slate-800">
                          {Number.isFinite(r.term) ? r.term.toFixed(6) : 'Overflow'}
                        </td>
                        <td className="px-3 py-2 font-semibold text-blue-700">
                          {Number.isFinite(r.partialSum)
                            ? r.partialSum.toFixed(6)
                            : 'Overflow'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Does Convergence Mean in Calculus and How Do You Test for It?
          </h2>
          <p>
            A sequence a_n converges if its terms approach a single finite limit L as n approaches infinity, whereas an infinite series ∑ a_n converges only if its sequence of partial sums S_N = a₁ + a₂ + ... + a_N approaches a finite limit S. Standard convergence tests include the n-th Term Test, Geometric Series Test (|r| &lt; 1), p-Series Test (p &gt; 1), Ratio Test (L &lt; 1), and Alternating Series Test.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Convergence Testing Works Step by Step
          </h2>
          <p>
            One of the biggest stumbling blocks in Calculus II is confusing sequence convergence with series convergence. A sequence can happily converge to zero while its infinite sum still explodes to infinity. Following a structured decision pipeline prevents you from choosing the wrong test on an exam.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Sequence Convergence vs. Series Convergence
          </h3>
          <p>
            For a sequence a_n, we only ask where the individual terms land as n → ∞. For example, a_n = 1/n converges to 0 as a sequence. For an infinite series ∑ a_n, however, we add every single term together forever and ask whether the running total S_N stabilizes at a finite number. Notice that lim a_n = 0 is a necessary condition for a series to converge, but it is never sufficient by itself.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Step-by-Step Decision Tree for Series Tests
          </h3>
          <p>
            Start with the n-th Term Test for Divergence: compute lim (n→∞) a_n. If the limit does not equal 0 (or does not exist), the series immediately diverges—you are done. Next, check if the expression matches a Geometric Series a·r^(n−1) (converges iff |r| &lt; 1) or a p-Series 1/n^p (converges iff p &gt; 1). If factorials or exponentials like n! or b^n appear, apply the Ratio Test by computing L = lim |a_(n+1) / a_n|. If L &lt; 1, the series converges absolutely; if L &gt; 1, it diverges; if L = 1, the test is inconclusive and requires Comparison, Integral, or Alternating tests.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Absolute vs. Conditional Convergence
          </h3>
          <p>
            When terms alternate in sign—such as (−1)^(n+1)/n—first check whether ∑|a_n| converges. If the series of absolute values converges, the original series converges absolutely (the strongest form of convergence, invariant under term rearrangement). If ∑|a_n| diverges while the alternating series still passes the Leibniz criteria (|a_n| decreasing monotonically to 0), the series converges conditionally.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Convergence Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Convergent Geometric Series (∑ 3 · (0.5)^(n−1))
          </h3>
          <p>
            Evaluate ∑ from n = 1 to ∞ of 3 · (0.5)^(n−1). Here the first term is a = 3 and the common ratio is r = 0.5. Because |0.5| = 0.5 &lt; 1, the Geometric Series Test guarantees convergence. We can even compute the exact infinite sum: S = a / (1 − r) = 3 / (1 − 0.5) = 6. Looking at partial sums: S₁ = 3, S₂ = 4.5, S₃ = 5.25, S₁₀ ≈ 5.9941, steadily closing in on 6.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): The Harmonic Series Paradox (∑ 1/n)
          </h3>
          <p>
            Test ∑ from n = 1 to ∞ of 1/n. As a sequence, a_n = 1/n converges to 0, so the n-th Term Test is inconclusive. Viewing it as a p-Series with p = 1, however, p ≤ 1 proves divergence. Grouping terms clarifies why: 1 + 1/2 + (1/3 + 1/4) + (1/5 + 1/6 + 1/7 + 1/8) + ... &gt; 1 + 1/2 + 1/2 + 1/2 + ..., which grows past every finite bound. Even after 12 terms, S₁₂ is only 3.1032, yet given enough terms it surpasses any number.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Ratio Test on Exponential vs. Polynomial (∑ n² / 2^n)
          </h3>
          <p>
            Test ∑ n² / 2^n using the Ratio Test. Form |a_(n+1) / a_n| = [(n + 1)² / 2^(n+1)] · [2^n / n²] = ((n + 1)/n)² · (1/2). Taking the limit as n → ∞ gives 1² · (1/2) = 0.5. Since L = 0.5 &lt; 1, the Ratio Test proves that ∑ n² / 2^n converges absolutely (its exact sum equals 6).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Calculus Convergence Tests Summary & Criteria Table
          </h2>
          <p>
            Keep this master comparison table handy to match any infinite series structure to its conclusive convergence criteria.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Convergence Test</th>
                  <th className="px-4 py-2.5 font-semibold">Series Form</th>
                  <th className="px-4 py-2.5 font-semibold">Converges When</th>
                  <th className="px-4 py-2.5 font-semibold">Diverges When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">n-th Term Test</td>
                  <td className="px-4 py-2 font-mono">∑ a_n</td>
                  <td className="px-4 py-2">Never proves convergence</td>
                  <td className="px-4 py-2 font-mono">lim a_n ≠ 0 or DNE</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Geometric Series</td>
                  <td className="px-4 py-2 font-mono">∑ a·r^(n−1)</td>
                  <td className="px-4 py-2 font-mono">|r| &lt; 1 (Sum = a/(1−r))</td>
                  <td className="px-4 py-2 font-mono">|r| ≥ 1 (a ≠ 0)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">p-Series Test</td>
                  <td className="px-4 py-2 font-mono">∑ 1 / n^p</td>
                  <td className="px-4 py-2 font-mono">p &gt; 1</td>
                  <td className="px-4 py-2 font-mono">p ≤ 1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Alternating Series</td>
                  <td className="px-4 py-2 font-mono">∑ (−1)^n b_n</td>
                  <td className="px-4 py-2">b_(n+1) ≤ b_n and lim b_n = 0</td>
                  <td className="px-4 py-2 font-mono">lim b_n ≠ 0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Ratio Test</td>
                  <td className="px-4 py-2 font-mono">L = lim |a_(n+1)/a_n|</td>
                  <td className="px-4 py-2 font-mono">L &lt; 1 (Abs. convergent)</td>
                  <td className="px-4 py-2 font-mono">L &gt; 1 (Inconclusive if L = 1)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Root Test</td>
                  <td className="px-4 py-2 font-mono">L = lim |a_n|^(1/n)</td>
                  <td className="px-4 py-2 font-mono">L &lt; 1 (Abs. convergent)</td>
                  <td className="px-4 py-2 font-mono">L &gt; 1 (Inconclusive if L = 1)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Convergence Pitfalls and Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Assuming lim a_n = 0 Proves Series Convergence
          </h3>
          <p>
            The most frequent Calculus II error is concluding a series converges just because lim a_n = 0. The n-th Term Test is strictly a one-way test for divergence: if lim a_n ≠ 0, the series definitely diverges; if lim a_n = 0, you still must apply Geometric, p-Series, Ratio, Integral, or Comparison tests to determine whether the terms shrink fast enough.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Watch the Boundary Case L = 1 in Ratio and Root Tests
          </h3>
          <p>
            Whenever you compute a Ratio or Root Test limit and obtain L = 1, the test fails completely—both ∑ 1/n (divergent) and ∑ 1/n² (convergent) yield L = 1. Switch immediately to a p-Series comparison, Limit Comparison Test, or Integral Test whenever factorials and exponentials are absent. For rational functions of n such as (3n + 1) / (n³ + 5n), inspect the highest degree in the numerator and denominator: dividing the leading powers gives 1 / n², which behaves like a convergent p-series with p = 2 &gt; 1. Always cross-check your analytical verdict against the first dozen partial sums S_n to confirm whether terms decay rapidly or stagnate.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Convergence Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is the difference between sequence convergence and series convergence?
              </h3>
              <p className="mt-1 text-sm">
                A sequence converges if its individual terms a_n approach a finite number as n → ∞. A series converges only if the infinite sum of all terms—meaning the limit of its partial sums S_N—approaches a finite number.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. When does a geometric series converge?
              </h3>
              <p className="mt-1 text-sm">
                A geometric series ∑ a·r^(n−1) converges if and only if the absolute value of its common ratio is strictly less than 1 (|r| &lt; 1), or trivially when a = 0. When |r| &lt; 1, its infinite sum equals a / (1 − r).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why does ∑ 1/n diverge while ∑ 1/n² converges?
              </h3>
              <p className="mt-1 text-sm">
                By the p-Series and Integral Tests, ∫₁^∞ x^(−p) dx converges only when p &gt; 1. At p = 1, the antiderivative is ln(x), which grows to infinity without bound; at p = 2, the antiderivative is −1/x, which approaches a finite limit of 1.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What does conditional convergence mean?
              </h3>
              <p className="mt-1 text-sm">
                A series converges conditionally when ∑ a_n converges (typically due to sign cancellations in an alternating series), but the series of absolute values ∑ |a_n| diverges. The Alternating Harmonic Series ∑ (−1)^(n+1)/n is the classic example, converging to ln(2).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Which test works best when factorials (n!) appear in a series?
              </h3>
              <p className="mt-1 text-sm">
                The Ratio Test is almost always the fastest tool when n! or exponential terms like 3^n appear, because dividing (n + 1)! by n! cancels out every factor except (n + 1).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Can a divergent series ever have terms approaching zero?
              </h3>
              <p className="mt-1 text-sm">
                Yes. The Harmonic Series ∑ 1/n and ∑ 1/√n both have terms approaching 0 as n → ∞, yet their partial sums still grow past every finite threshold and diverge to infinity.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How accurate are the partial sums shown in the table?
              </h3>
              <p className="mt-1 text-sm">
                Every partial sum S_n is computed directly from exact floating-point evaluation of terms 1 through 12, giving you a concrete numerical look at whether the running total is stabilizing or growing unbounded.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
