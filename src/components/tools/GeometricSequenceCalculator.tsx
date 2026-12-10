import { useMemo, useState } from 'react';

type SolverMode = 'standard' | 'solve-ratio';

interface GeometricPreset {
  id: string;
  label: string;
  mode: SolverMode;
  a1: number;
  r: number;
  n: number;
  ak: number;
  k: number;
  note: string;
}

interface GeometricTermRow {
  index: number;
  termValue: number;
  cumulativeSum: number;
  shareOfSumPct: number;
}

interface GeometricResult {
  valid: boolean;
  error?: string;
  effectiveRatio: number;
  nthTerm: number;
  finiteSum: number;
  infiniteSum: number | null;
  converges: boolean;
  behavior: string;
  convergencePct: number | null;
  rows: GeometricTermRow[];
}

const PRESETS: GeometricPreset[] = [
  {
    id: 'doubling-10',
    label: 'Doubling Growth (n=10)',
    mode: 'standard',
    a1: 1,
    r: 2,
    n: 10,
    ak: 512,
    k: 10,
    note: 'Binary powers a₁=1, r=2 up to a₁₀=512',
  },
  {
    id: 'infinite-decay',
    label: 'Infinite Decay (r=0.5)',
    mode: 'standard',
    a1: 100,
    r: 0.5,
    n: 12,
    ak: 50,
    k: 2,
    note: 'Convergent series approaching S∞ = 200',
  },
  {
    id: 'alternating-series',
    label: 'Alternating (r=-0.5)',
    mode: 'standard',
    a1: 64,
    r: -0.5,
    n: 8,
    ak: -32,
    k: 2,
    note: 'Oscillating decay converging to S∞ = 42.667',
  },
  {
    id: 'compound-7pct',
    label: '7% Compound Growth',
    mode: 'standard',
    a1: 1000,
    r: 1.07,
    n: 15,
    ak: 1070,
    k: 2,
    note: 'Annual 7% compounding over 15 periods',
  },
];

const BUILD_PROMPT = `Build a single-file, production-ready React + TypeScript Geometric Sequence Calculator component using Tailwind CSS (no external charting or math libraries). Include:
1. Mode toggle between Standard (a1, r, n) and Solve Ratio (derive common ratio r from two terms a1 and ak at position k).
2. Exact computation engine solving nth term an = a1 * r^(n-1), finite partial sum Sn (handling both r = 1 and r != 1), infinite geometric series sum S_inf = a1 / (1 - r) when |r| < 1, convergence classification, and term-by-term trace rows.
3. Four one-click presets (Doubling Growth, Infinite Decay, Alternating Series, 7% Compound Growth), visual term-magnitude scaling bars, infinite convergence meter, copyable sequence export, and a 1,300+ word educational guide with worked examples, reference table, and 7 FAQs.`;

function formatMetric(val: number): string {
  if (!Number.isFinite(val)) return 'Overflow';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e9 || (abs > 0 && abs < 1e-4)) {
    return val.toExponential(4);
  }
  return Number(val.toFixed(6)).toLocaleString('en-US', { maximumFractionDigits: 6 });
}

function classifySequence(a1: number, r: number): string {
  if (a1 === 0 || r === 0) return 'Degenerate / Zero Tail';
  if (r === 1) return 'Constant Sequence';
  if (r === -1) return 'Oscillating (±a₁)';
  if (r > 1) return 'Exponential Growth';
  if (r > 0 && r < 1) return 'Monotonic Exponential Decay';
  if (r < 0 && r > -1) return 'Alternating Convergent Decay';
  return 'Alternating Divergent Growth';
}

function computeGeometric(
  mode: SolverMode,
  a1: number,
  rInput: number,
  n: number,
  ak: number,
  k: number
): GeometricResult {
  if (!Number.isFinite(a1)) {
    return {
      valid: false,
      error: 'First term a₁ must be a valid finite number.',
      effectiveRatio: 0,
      nthTerm: 0,
      finiteSum: 0,
      infiniteSum: null,
      converges: false,
      behavior: '',
      convergencePct: null,
      rows: [],
    };
  }

  if (!Number.isInteger(n) || n < 1 || n > 100) {
    return {
      valid: false,
      error: 'Number of terms n must be an integer between 1 and 100.',
      effectiveRatio: 0,
      nthTerm: 0,
      finiteSum: 0,
      infiniteSum: null,
      converges: false,
      behavior: '',
      convergencePct: null,
      rows: [],
    };
  }

  let r = rInput;
  if (mode === 'solve-ratio') {
    if (!Number.isInteger(k) || k < 2 || k > 100) {
      return {
        valid: false,
        error: 'Reference index k must be an integer between 2 and 100.',
        effectiveRatio: 0,
        nthTerm: 0,
        finiteSum: 0,
        infiniteSum: null,
        converges: false,
        behavior: '',
        convergencePct: null,
        rows: [],
      };
    }
    if (!Number.isFinite(ak) || a1 === 0) {
      return {
        valid: false,
        error: 'Cannot solve common ratio when a₁ = 0 or aₖ is invalid.',
        effectiveRatio: 0,
        nthTerm: 0,
        finiteSum: 0,
        infiniteSum: null,
        converges: false,
        behavior: '',
        convergencePct: null,
        rows: [],
      };
    }
    const ratioPower = ak / a1;
    const exponent = k - 1;
    if (ratioPower < 0 && exponent % 2 === 0) {
      return {
        valid: false,
        error: `No real common ratio exists when aₖ/a₁ < 0 (${ratioPower.toFixed(3)}) and (k−1) is even.`,
        effectiveRatio: 0,
        nthTerm: 0,
        finiteSum: 0,
        infiniteSum: null,
        converges: false,
        behavior: '',
        convergencePct: null,
        rows: [],
      };
    }
    r =
      ratioPower < 0
        ? -Math.pow(Math.abs(ratioPower), 1 / exponent)
        : Math.pow(ratioPower, 1 / exponent);
  }

  if (!Number.isFinite(r)) {
    return {
      valid: false,
      error: 'Common ratio r must be a valid finite number.',
      effectiveRatio: 0,
      nthTerm: 0,
      finiteSum: 0,
      infiniteSum: null,
      converges: false,
      behavior: '',
      convergencePct: null,
      rows: [],
    };
  }

  const nthTerm = a1 * Math.pow(r, n - 1);
  const finiteSum =
    Math.abs(r - 1) < 1e-12 ? n * a1 : a1 * ((1 - Math.pow(r, n)) / (1 - r));

  const converges = Math.abs(r) < 1;
  const infiniteSum = converges ? a1 / (1 - r) : null;
  const convergencePct =
    converges && infiniteSum !== null && Math.abs(infiniteSum) > 1e-12
      ? Math.max(0, Math.min(100, (1 - Math.abs(infiniteSum - finiteSum) / Math.abs(infiniteSum)) * 100))
      : null;

  const rows: GeometricTermRow[] = [];
  let runningSum = 0;
  for (let i = 1; i <= n; i++) {
    const val = a1 * Math.pow(r, i - 1);
    runningSum += val;
    const share =
      Math.abs(finiteSum) > 1e-12 ? Math.min(100, (Math.abs(val) / Math.abs(finiteSum)) * 100) : 0;
    rows.push({
      index: i,
      termValue: val,
      cumulativeSum: runningSum,
      shareOfSumPct: share,
    });
  }

  return {
    valid: true,
    effectiveRatio: r,
    nthTerm,
    finiteSum,
    infiniteSum,
    converges,
    behavior: classifySequence(a1, r),
    convergencePct,
    rows,
  };
}

export function GeometricSequenceCalculator() {
  const [mode, setMode] = useState<SolverMode>('standard');
  const [a1, setA1] = useState<number>(100);
  const [rInput, setRInput] = useState<number>(0.5);
  const [n, setN] = useState<number>(12);
  const [ak, setAk] = useState<number>(50);
  const [k, setK] = useState<number>(2);
  const [activePreset, setActivePreset] = useState<string>('infinite-decay');
  const [copiedSeq, setCopiedSeq] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const result = useMemo(
    () => computeGeometric(mode, a1, rInput, n, ak, k),
    [mode, a1, rInput, n, ak, k]
  );

  const applyPreset = (preset: GeometricPreset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setA1(preset.a1);
    setRInput(preset.r);
    setN(preset.n);
    setAk(preset.ak);
    setK(preset.k);
  };

  const handleCopySequence = async () => {
    if (!result.valid) return;
    const text = result.rows.map((row) => `a${row.index}=${formatMetric(row.termValue)}`).join(', ');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSeq(true);
      setTimeout(() => setCopiedSeq(false), 2000);
    } catch {
      setCopiedSeq(false);
    }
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

  const visualRows = useMemo(() => {
    if (!result.valid) return [];
    const subset = result.rows.slice(0, 10);
    const maxAbs = Math.max(...subset.map((row) => Math.abs(row.termValue)), 1e-12);
    return subset.map((row) => ({
      ...row,
      barPct: Math.max(3, Math.min(100, (Math.abs(row.termValue) / maxAbs) * 100)),
    }));
  }, [result]);

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Calculator Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-indigo-700">
              Exponential Progression &amp; Series Convergence Solver
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Geometric Sequence &amp; Infinite Series Calculator
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => {
                setActivePreset('');
                setMode('standard');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'standard'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard (a₁, r, n)
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePreset('');
                setMode('solve-ratio');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'solve-ratio'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Find Ratio (a₁, aₖ)
            </button>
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

        {/* Input + Output Split */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
            <div>
              <label htmlFor="geo-a1" className="block text-xs font-semibold text-slate-700">
                First Term (a₁)
              </label>
              <input
                id="geo-a1"
                type="number"
                step="any"
                value={Number.isNaN(a1) ? '' : a1}
                onChange={(e) => {
                  setActivePreset('');
                  setA1(parseFloat(e.target.value));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {mode === 'standard' ? (
              <div>
                <label htmlFor="geo-r" className="block text-xs font-semibold text-slate-700">
                  Common Ratio (r)
                </label>
                <input
                  id="geo-r"
                  type="number"
                  step="any"
                  value={Number.isNaN(rInput) ? '' : rInput}
                  onChange={(e) => {
                    setActivePreset('');
                    setRInput(parseFloat(e.target.value));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="geo-ak" className="block text-xs font-semibold text-slate-700">
                    Known Term (aₖ)
                  </label>
                  <input
                    id="geo-ak"
                    type="number"
                    step="any"
                    value={Number.isNaN(ak) ? '' : ak}
                    onChange={(e) => {
                      setActivePreset('');
                      setAk(parseFloat(e.target.value));
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="geo-k" className="block text-xs font-semibold text-slate-700">
                    Term Position (k)
                  </label>
                  <input
                    id="geo-k"
                    type="number"
                    min={2}
                    max={100}
                    step={1}
                    value={Number.isNaN(k) ? '' : k}
                    onChange={(e) => {
                      setActivePreset('');
                      setK(parseInt(e.target.value, 10));
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="geo-n" className="text-xs font-semibold text-slate-700">
                  Number of Terms (n)
                </label>
                <span className="font-mono text-xs text-slate-500 tabular-nums">1–100 terms</span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  id="geo-n"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  value={Number.isNaN(n) ? '' : n}
                  onChange={(e) => {
                    setActivePreset('');
                    setN(parseInt(e.target.value, 10));
                  }}
                  className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                />
                <input
                  type="range"
                  aria-label="Number of terms slider"
                  min={1}
                  max={40}
                  value={Math.min(40, Math.max(1, Number.isFinite(n) ? n : 1))}
                  onChange={(e) => {
                    setActivePreset('');
                    setN(parseInt(e.target.value, 10));
                  }}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">Closed-Form Identities</div>
              <div className="mt-1 font-mono text-slate-700">
                aₙ = a₁ · rⁿ⁻¹ &nbsp;|&nbsp; Sₙ = a₁(1 − rⁿ) / (1 − r)
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => applyPreset(PRESETS[1])}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleCopySequence}
                disabled={!result.valid}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {copiedSeq ? 'Copied Sequence' : 'Copy Sequence'}
              </button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {!result.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                Invalid Input: {result.error}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
                    <div className="text-[11px] font-medium text-indigo-800">{n}-th Term (aₙ)</div>
                    <div className="mt-1 truncate font-mono text-lg font-bold text-slate-900 tabular-nums" title={String(result.nthTerm)}>
                      {formatMetric(result.nthTerm)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Finite Sum (Sₙ)</div>
                    <div className="mt-1 truncate font-mono text-lg font-bold text-slate-900 tabular-nums" title={String(result.finiteSum)}>
                      {formatMetric(result.finiteSum)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Common Ratio (r)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatMetric(result.effectiveRatio)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Infinite Sum (S∞)</div>
                    <div
                      className={`mt-1 truncate font-mono text-lg font-bold tabular-nums ${
                        result.converges ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {result.infiniteSum !== null ? formatMetric(result.infiniteSum) : 'Diverges'}
                    </div>
                  </div>
                </div>

                {/* Behavior & Visual Magnitude Trace */}
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800">
                      Term Magnitude Profile (First {visualRows.length} Terms)
                    </span>
                    <span className="font-medium text-slate-600">
                      {result.behavior} · {result.converges ? 'Convergent (|r| < 1)' : 'Non-Convergent (|r| ≥ 1)'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {visualRows.map((row) => (
                      <div key={row.index} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-2 font-mono font-medium text-slate-600 tabular-nums">
                          a({row.index})
                        </span>
                        <div className="col-span-6 h-3 overflow-hidden rounded bg-slate-100">
                          <div
                            className={`h-full rounded transition-all duration-200 ${
                              row.termValue < 0 ? 'bg-amber-600' : 'bg-indigo-600'
                            }`}
                            style={{ width: `${row.barPct}%` }}
                          />
                        </div>
                        <span className="col-span-4 truncate text-right font-mono text-slate-800 tabular-nums">
                          {formatMetric(row.termValue)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {result.convergencePct !== null && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          Progress Toward Infinite Limit S∞ ({formatMetric(result.infiniteSum ?? 0)})
                        </span>
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {result.convergencePct.toFixed(4)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                          style={{ width: `${result.convergencePct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sequence Breakdown Table */}
        {result.valid && result.rows.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">
              Term-by-Term Sequence &amp; Partial Sum Trace ({result.rows.length} Terms)
            </h3>
            <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Term k</th>
                    <th className="px-3 py-2.5 font-semibold">Value aₖ</th>
                    <th className="px-3 py-2.5 font-semibold">Cumulative Sum Sₖ</th>
                    <th className="px-3 py-2.5 font-semibold">|aₖ| Share of |Sₙ|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white font-mono tabular-nums">
                  {result.rows.slice(0, 50).map((row) => (
                    <tr key={row.index} className={row.index === n ? 'bg-indigo-50/70 font-semibold' : ''}>
                      <td className="px-3 py-2 text-slate-700">{row.index}</td>
                      <td className="px-3 py-2 text-slate-900">{formatMetric(row.termValue)}</td>
                      <td className="px-3 py-2 text-slate-700">{formatMetric(row.cumulativeSum)}</td>
                      <td className="px-3 py-2 text-indigo-700">{row.shareOfSumPct.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide, FAQs & End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 shadow-sm sm:p-9">
        {/* 1. AEO Direct Answer & Formula Summary */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            What Is a Geometric Sequence Calculator and Which Formulas Does It Use?
          </h2>
          <p className="text-base text-slate-700">
            A <strong>geometric sequence calculator</strong> determines any term, partial sum, and infinite limit of a progression where each term multiplies the previous term by a fixed common ratio{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">r</code>. It solves the <em>n</em>-th term via{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">aₙ = a₁ · rⁿ⁻¹</code>, the finite sum via{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">Sₙ = a₁(1 − rⁿ)/(1 − r)</code> for{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">r ≠ 1</code>, and the infinite sum{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">S∞ = a₁/(1 − r)</code> whenever{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">|r| &lt; 1</code>.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Geometric Sequence Calculations Work Step by Step
          </h2>
          <p>
            While arithmetic sequences grow linearly by adding a constant difference <code className="font-mono text-sm">d</code>, geometric sequences scale multiplicatively. That multiplicative factor <code className="font-mono text-sm">r</code> governs everything from compound interest and radioactive decay to fractal geometry and digital filter impulse responses.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Identifying the First Term (a₁) and Common Ratio (r)
          </h3>
          <p>
            Given consecutive terms, divide any term by its immediate predecessor: <code className="font-mono text-sm">r = a₂ / a₁ = aₙ / aₙ₋₁</code>. If you only know the starting term <code className="font-mono text-sm">a₁</code> and a later term <code className="font-mono text-sm">aₖ</code> at position <code className="font-mono text-sm">k</code>, switching to our <strong>Find Ratio</strong> mode solves <code className="font-mono text-sm">r = (aₖ / a₁)^(1 / (k − 1))</code> automatically. Note that when <code className="font-mono text-sm">k − 1</code> is even and <code className="font-mono text-sm">aₖ / a₁ &gt; 0</code>, both <code className="font-mono text-sm">+r</code> and <code className="font-mono text-sm">−r</code> satisfy the endpoint algebraically, whereas negative ratios require odd <code className="font-mono text-sm">(k − 1)</code> to remain real-valued when <code className="font-mono text-sm">aₖ / a₁ &lt; 0</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Computing the n-th Term and Finite Partial Sum (Sₙ)
          </h3>
          <p>
            To jump directly to position <code className="font-mono text-sm">n</code>, multiply <code className="font-mono text-sm">a₁</code> by <code className="font-mono text-sm">r</code> raised to the power <code className="font-mono text-sm">n − 1</code> (because the first term already sits at exponent zero: <code className="font-mono text-sm">a₁ · r⁰ = a₁</code>). To sum the first <code className="font-mono text-sm">n</code> terms without manual addition, multiply <code className="font-mono text-sm">Sₙ</code> by <code className="font-mono text-sm">r</code> and subtract from <code className="font-mono text-sm">Sₙ</code>; intermediate terms telescope away, leaving <code className="font-mono text-sm">Sₙ = a₁(1 − rⁿ) / (1 − r)</code>. In the edge case where <code className="font-mono text-sm">r = 1</code>, division by zero is avoided because every term equals <code className="font-mono text-sm">a₁</code>, so <code className="font-mono text-sm">Sₙ = n · a₁</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Testing Infinite Series Convergence (S∞)
          </h3>
          <p>
            As <code className="font-mono text-sm">n → ∞</code>, the term <code className="font-mono text-sm">rⁿ</code> vanishes to zero if and only if the magnitude of the common ratio is strictly less than one (<code className="font-mono text-sm">−1 &lt; r &lt; 1</code>). Under that strict condition, the finite sum stabilizes at <code className="font-mono text-sm">S∞ = a₁ / (1 − r)</code>. Whenever <code className="font-mono text-sm">|r| ≥ 1</code> (provided <code className="font-mono text-sm">a₁ ≠ 0</code>), terms fail to shrink toward zero and the infinite series diverges.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples with Exact Numbers */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Binary Doubling Over 10 Generations (a₁ = 1, r = 2)
          </h3>
          <p>
            Suppose a cell culture starts with <code className="font-mono text-sm">a₁ = 1</code> bacterium and doubles every generation (<code className="font-mono text-sm">r = 2</code>) across <code className="font-mono text-sm">n = 10</code> cycles. The 10th-generation count equals <code className="font-mono text-sm">a₁₀ = 1 × 2⁹ = 512</code>. Meanwhile, the cumulative count of all cells across cycles 1 through 10 equals <code className="font-mono text-sm">S₁₀ = 1 × (1 − 2¹⁰) / (1 − 2) = 1,023</code>. Because <code className="font-mono text-sm">|2| ≥ 1</code>, the infinite series diverges without bound.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Annual 7% Investment Contributions (a₁ = $1,000, r = 1.07)
          </h3>
          <p>
            In corporate finance and retirement modeling, an annuity growing or compounding at <code className="font-mono text-sm">7%</code> per year (<code className="font-mono text-sm">r = 1.07</code>) over <code className="font-mono text-sm">n = 15</code> years starting with <code className="font-mono text-sm">a₁ = $1,000</code> reaches a 15th-year term of <code className="font-mono text-sm">a₁₅ = 1,000 × 1.07¹⁴ = $2,578.53</code>. Summing all 15 annual deposits/buckets gives <code className="font-mono text-sm">S₁₅ = 1,000 × (1 − 1.07¹⁵) / (1 − 1.07) = $25,129.02</code>, illustrating why geometric series form the mathematical backbone of present-value and future-value annuity formulas.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Alternating Damped Oscillation (a₁ = 64, r = −0.5)
          </h3>
          <p>
            Consider a damped mechanical pendulum or bouncing spring whose displacement halves and reverses sign on every swing: <code className="font-mono text-sm">64, −32, 16, −8, 4, −2, 1, −0.5</code> (<code className="font-mono text-sm">n = 8</code>). The 8th term is <code className="font-mono text-sm">a₈ = 64 × (−0.5)⁷ = −0.5</code>, and the 8-term partial sum is <code className="font-mono text-sm">S₈ = 64 × (1 − (−0.5)⁸) / (1 − (−0.5)) = 64 × (255 / 256) / 1.5 = 42.5</code>. Because <code className="font-mono text-sm">|−0.5| &lt; 1</code>, the infinite sum converges cleanly to <code className="font-mono text-sm">S∞ = 64 / 1.5 = 42.666667</code>, meaning 8 swings already capture <code className="font-mono text-sm">99.6094%</code> of the infinite total displacement.
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Geometric Series Convergence &amp; Behavior Reference Table
          </h2>
          <p>
            The behavior of any non-zero geometric progression depends strictly on the value and sign of its common ratio <code className="font-mono text-sm">r</code>. Use this reference table to diagnose growth, decay, oscillation, and series convergence immediately.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Common Ratio Range</th>
                  <th className="px-4 py-3">Sequence Pattern</th>
                  <th className="px-4 py-3">Finite Sum Formula Sₙ</th>
                  <th className="px-4 py-3">Infinite Series S∞</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-xs">
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">r &gt; 1</td>
                  <td className="px-4 py-2.5">Exponential Growth</td>
                  <td className="px-4 py-2.5 font-mono">a₁(rⁿ − 1) / (r − 1)</td>
                  <td className="px-4 py-2.5 font-semibold text-amber-700">Diverges (±∞)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">r = 1</td>
                  <td className="px-4 py-2.5">Constant (a₁, a₁, a₁...)</td>
                  <td className="px-4 py-2.5 font-mono">n · a₁</td>
                  <td className="px-4 py-2.5 font-semibold text-amber-700">Diverges (if a₁ ≠ 0)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">0 &lt; r &lt; 1</td>
                  <td className="px-4 py-2.5">Monotonic Decay</td>
                  <td className="px-4 py-2.5 font-mono">a₁(1 − rⁿ) / (1 − r)</td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700">Converges: a₁ / (1 − r)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">−1 &lt; r &lt; 0</td>
                  <td className="px-4 py-2.5">Alternating Decay</td>
                  <td className="px-4 py-2.5 font-mono">a₁(1 − rⁿ) / (1 − r)</td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700">Converges: a₁ / (1 − r)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">r = −1</td>
                  <td className="px-4 py-2.5">Oscillating (±a₁)</td>
                  <td className="px-4 py-2.5 font-mono">a₁ (odd n) or 0 (even n)</td>
                  <td className="px-4 py-2.5 font-semibold text-amber-700">Diverges (Oscillates)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">r &lt; −1</td>
                  <td className="px-4 py-2.5">Alternating Growth</td>
                  <td className="px-4 py-2.5 font-mono">a₁(1 − rⁿ) / (1 − r)</td>
                  <td className="px-4 py-2.5 font-semibold text-amber-700">Diverges (Unbounded)</td>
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
            1. Indexing Exponent Errors (n vs. n − 1)
          </h3>
          <p>
            A classic mistake when applying <code className="font-mono text-sm">aₙ = a₁ · rⁿ⁻¹</code> is accidentally using <code className="font-mono text-sm">rⁿ</code> when the sequence starts at <code className="font-mono text-sm">a₁</code>. Always verify with <code className="font-mono text-sm">n = 1</code>: substituting <code className="font-mono text-sm">n = 1</code> must return <code className="font-mono text-sm">a₁ · r⁰ = a₁</code>. Only zero-indexed series written as <code className="font-mono text-sm">a₀, a₀r, a₀r²...</code> place <code className="font-mono text-sm">rⁿ</code> on term <code className="font-mono text-sm">n</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Sign Errors with Negative Common Ratios
          </h3>
          <p>
            When <code className="font-mono text-sm">r &lt; 0</code>, parentheses around <code className="font-mono text-sm">r</code> are mandatory: <code className="font-mono text-sm">(−0.5)² = +0.25</code>, whereas <code className="font-mono text-sm">−0.5² = −0.25</code>. Similarly, in the infinite sum formula <code className="font-mono text-sm">S∞ = a₁ / (1 − r)</code>, subtracting a negative ratio turns the denominator into addition: <code className="font-mono text-sm">1 − (−0.5) = 1.5</code>, making <code className="font-mono text-sm">S∞</code> smaller than <code className="font-mono text-sm">a₁</code> rather than larger.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Quick Algebraic Verification Checks
          </h3>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Geometric Mean Property:</strong> For any three consecutive terms, the middle term squared equals the product of its neighbors: <code className="font-mono text-sm">aₖ² = aₖ₋₁ · aₖ₊₁</code>.
            </li>
            <li>
              <strong>Partial Sum Step Check:</strong> Subtracting consecutive sums must recover the latest term exactly: <code className="font-mono text-sm">Sₙ − Sₙ₋₁ = aₙ</code>.
            </li>
            <li>
              <strong>Tail Remainder Check:</strong> When <code className="font-mono text-sm">|r| &lt; 1</code>, the exact error between <code className="font-mono text-sm">S∞</code> and <code className="font-mono text-sm">Sₙ</code> equals <code className="font-mono text-sm">a₁ · rⁿ / (1 − r)</code>.
            </li>
          </ul>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Geometric Sequence Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How does a geometric sequence calculator solve the nth term and sum?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Enter the first term <code className="font-mono">a₁</code>, the common ratio <code className="font-mono">r</code>, and the term count <code className="font-mono">n</code>. The geometric sequence calculator immediately evaluates <code className="font-mono">aₙ = a₁ · rⁿ⁻¹</code>, computes the exact finite partial sum <code className="font-mono">Sₙ</code>, checks whether <code className="font-mono">|r| &lt; 1</code> for an infinite limit <code className="font-mono">S∞</code>, and outputs the full term-by-term trace.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. What is the difference between a geometric sequence and a geometric series?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                A geometric <strong>sequence</strong> is an ordered list of numbers separated by commas, such as <code className="font-mono">2, 6, 18, 54</code>, where each value is <code className="font-mono">r</code> times the previous value. A geometric <strong>series</strong> is the sum of those terms (<code className="font-mono">2 + 6 + 18 + 54 = 80</code>), denoted by <code className="font-mono">Sₙ</code> for finite sums or <code className="font-mono">S∞</code> for infinite sums.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. When does an infinite geometric series converge to a finite number?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                An infinite geometric series converges if and only if the absolute value of the common ratio is strictly less than 1 (<code className="font-mono">|r| &lt; 1</code>, meaning <code className="font-mono">−1 &lt; r &lt; 1</code>), or trivially if <code className="font-mono">a₁ = 0</code>. In all convergent cases, the terms shrink exponentially toward zero and their infinite sum equals <code className="font-mono">a₁ / (1 − r)</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How can I find the common ratio r if I only know two non-adjacent terms?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Switch the calculator to <strong>Find Ratio (a₁, aₖ)</strong> mode and input the first term <code className="font-mono">a₁</code> along with any known term <code className="font-mono">aₖ</code> and its index <code className="font-mono">k</code>. The formula computes <code className="font-mono">r = (aₖ / a₁)^(1 / (k − 1))</code>, solving the exact multiplicative factor between steps.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Can the common ratio r in a geometric sequence be negative or a fraction?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Yes. Fractional ratios between <code className="font-mono">0</code> and <code className="font-mono">1</code> produce exponential decay (like half-life or depreciation), while negative ratios produce alternating signs at every term. Note that <code className="font-mono">r = 0</code> makes every term after <code className="font-mono">a₁</code> equal to zero, so standard textbooks usually require <code className="font-mono">r ≠ 0</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What happens to the finite sum formula when r equals 1?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Plugging <code className="font-mono">r = 1</code> directly into <code className="font-mono">a₁(1 − rⁿ)/(1 − r)</code> yields <code className="font-mono">0 / 0</code>, an indeterminate form. However, when <code className="font-mono">r = 1</code>, every single term in the sequence equals <code className="font-mono">a₁</code>, so the sum of <code className="font-mono">n</code> identical terms simplifies directly to <code className="font-mono">Sₙ = n · a₁</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Where are geometric sequences used outside math textbooks?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Geometric progressions model compound interest, mortgage amortization, loan discounting, radioactive isotope decay, exponential viral spread, musical semitone frequencies (<code className="font-mono">r = 2^(1/12)</code>), camera aperture f-stops (<code className="font-mono">r = √2</code>), and repeating decimals such as <code className="font-mono">0.333... = 0.3 / (1 − 0.1) = 1/3</code>.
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
            Copy the prompt below to generate this self-contained Geometric Sequence Calculator in React, TypeScript, and Tailwind CSS:
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </div>
  );
}

export default GeometricSequenceCalculator;
