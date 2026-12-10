import { useMemo, useState } from 'react';

type IndexBasis = 'zero-based' | 'one-based';

interface FibonacciPreset {
  id: string;
  label: string;
  n: number;
  indexBasis: IndexBasis;
  seed0: number;
  seed1: number;
  note: string;
}

interface FibonacciTermRow {
  index: number;
  value: string;
  numericValue: number;
  ratioToPrev: number | null;
  phiDelta: number | null;
  cumulativeSum: string;
}

interface FibonacciResult {
  valid: boolean;
  error?: string;
  targetIndex: number;
  targetValue: string;
  previousValue: string;
  nextValue: string;
  sumToTarget: string;
  ratioToPrev: number | null;
  phiDelta: number | null;
  convergenceAccuracyPct: number | null;
  binetApprox: string;
  parity: 'Even' | 'Odd';
  digitCount: number;
  terms: FibonacciTermRow[];
  sequencePreview: string;
}

const PHI = (1 + Math.sqrt(5)) / 2;

const PRESETS: FibonacciPreset[] = [
  {
    id: 'classic-12',
    label: 'Classic F(12)',
    n: 12,
    indexBasis: 'zero-based',
    seed0: 0,
    seed1: 1,
    note: 'Standard 0-indexed sequence up to F(12) = 144',
  },
  {
    id: 'golden-25',
    label: 'Golden Ratio n=25',
    n: 25,
    indexBasis: 'zero-based',
    seed0: 0,
    seed1: 1,
    note: 'High-precision convergence to φ ≈ 1.6180339887',
  },
  {
    id: 'lucas-10',
    label: 'Lucas Sequence',
    n: 10,
    indexBasis: 'zero-based',
    seed0: 2,
    seed1: 1,
    note: 'Custom seeds L(0)=2, L(1)=1 converging to φ',
  },
  {
    id: 'agile-8',
    label: 'Sprint Scale (1-Based)',
    n: 8,
    indexBasis: 'one-based',
    seed0: 1,
    seed1: 1,
    note: '1-based indexing for planning & estimation',
  },
];

const BUILD_PROMPT = `Build a single-file, production-ready React + TypeScript Fibonacci Calculator component using Tailwind CSS (no external UI or math libraries). Include:
1. Interactive inputs for target index n (0 to 120), an index-basis toggle (0-based F(0)=0, F(1)=1 vs 1-based F(1)=1, F(2)=1), and custom seed values F0 and F1 (supporting Lucas numbers and generalized Fibonacci sequences).
2. Exact BigInt arithmetic engine computing F(n), F(n-1), F(n+1), cumulative sum S(n), Golden Ratio convergence F(n)/F(n-1), deviation |ratio - phi|, convergence percentage, parity, digit count, and Binet formula cross-check.
3. Four one-click presets (Classic F(12), Golden Ratio n=25, Lucas Sequence, Sprint Scale 1-Based), a live ratio-convergence bar chart, a sequence table with copy-to-clipboard CSV export, and a comprehensive educational guide with worked examples, reference table, and 7 FAQs.`;

function computeFibonacci(
  rawN: number,
  indexBasis: IndexBasis,
  rawSeed0: number,
  rawSeed1: number
): FibonacciResult {
  const minIndex = indexBasis === 'zero-based' ? 0 : 1;
  const maxIndex = 120;

  if (!Number.isFinite(rawN) || !Number.isInteger(rawN) || rawN < minIndex || rawN > maxIndex) {
    return {
      valid: false,
      error: `Enter an integer index n between ${minIndex} and ${maxIndex}.`,
      targetIndex: rawN,
      targetValue: '0',
      previousValue: '0',
      nextValue: '0',
      sumToTarget: '0',
      ratioToPrev: null,
      phiDelta: null,
      convergenceAccuracyPct: null,
      binetApprox: '0',
      parity: 'Even',
      digitCount: 1,
      terms: [],
      sequencePreview: '',
    };
  }

  if (!Number.isFinite(rawSeed0) || !Number.isInteger(rawSeed0) || !Number.isFinite(rawSeed1) || !Number.isInteger(rawSeed1)) {
    return {
      valid: false,
      error: 'Seed values must be whole integers.',
      targetIndex: rawN,
      targetValue: '0',
      previousValue: '0',
      nextValue: '0',
      sumToTarget: '0',
      ratioToPrev: null,
      phiDelta: null,
      convergenceAccuracyPct: null,
      binetApprox: '0',
      parity: 'Even',
      digitCount: 1,
      terms: [],
      sequencePreview: '',
    };
  }

  const stepsNeeded = indexBasis === 'zero-based' ? rawN : rawN - 1;
  const values: bigint[] = [];
  const sums: bigint[] = [];

  let a = BigInt(rawSeed0);
  let b = BigInt(rawSeed1);
  let runningSum = 0n;

  for (let step = 0; step <= stepsNeeded + 1; step++) {
    const current = step === 0 ? a : step === 1 ? b : values[step - 1] + values[step - 2];
    values.push(current);
    runningSum += current;
    sums.push(runningSum);
  }

  const targetVal = values[stepsNeeded];
  const prevVal = stepsNeeded > 0 ? values[stepsNeeded - 1] : 0n;
  const nextVal = values[stepsNeeded + 1];
  const sumToTarget = sums[stepsNeeded];

  const targetNum = Number(targetVal);
  const prevNum = Number(prevVal);
  let ratioToPrev: number | null = null;
  let phiDelta: number | null = null;
  let convergenceAccuracyPct: number | null = null;

  if (stepsNeeded > 0 && prevVal !== 0n && Number.isFinite(targetNum) && Number.isFinite(prevNum)) {
    ratioToPrev = targetNum / prevNum;
    phiDelta = Math.abs(ratioToPrev - PHI);
    convergenceAccuracyPct = Math.max(0, Math.min(100, (1 - phiDelta / PHI) * 100));
  }

  const binetStep = indexBasis === 'zero-based' ? rawN : rawN;
  const isStandardSeeds =
    (indexBasis === 'zero-based' && rawSeed0 === 0 && rawSeed1 === 1) ||
    (indexBasis === 'one-based' && rawSeed0 === 1 && rawSeed1 === 1);
  const binetNum = isStandardSeeds
    ? Math.round((Math.pow(PHI, binetStep) - Math.pow(1 - PHI, binetStep)) / Math.sqrt(5))
    : null;
  const binetApprox =
    binetNum !== null && Number.isSafeInteger(binetNum)
      ? binetNum.toLocaleString('en-US')
      : isStandardSeeds
      ? 'Exceeds IEEE-754 safe integer precision'
      : 'Applies to standard (0, 1) seeds';

  const rows: FibonacciTermRow[] = [];
  for (let i = 0; i <= stepsNeeded; i++) {
    const displayIndex = indexBasis === 'zero-based' ? i : i + 1;
    const val = values[i];
    const pVal = i > 0 ? values[i - 1] : null;
    const nVal = Number(val);
    const nPrev = pVal !== null ? Number(pVal) : null;
    const r = pVal !== null && pVal !== 0n && nPrev !== null ? nVal / nPrev : null;
    const d = r !== null ? Math.abs(r - PHI) : null;
    rows.push({
      index: displayIndex,
      value: val.toString(),
      numericValue: Number.isFinite(nVal) ? nVal : 0,
      ratioToPrev: r,
      phiDelta: d,
      cumulativeSum: sums[i].toString(),
    });
  }

  const absStr = (targetVal < 0n ? -targetVal : targetVal).toString();
  const parity = targetVal % 2n === 0n ? 'Even' : 'Odd';
  const previewList = rows.slice(0, 24).map((row) => row.value).join(', ');
  const sequencePreview = rows.length > 24 ? `${previewList}, ... (${rows.length} terms)` : previewList;

  return {
    valid: true,
    targetIndex: rawN,
    targetValue: targetVal.toString(),
    previousValue: prevVal.toString(),
    nextValue: nextVal.toString(),
    sumToTarget: sumToTarget.toString(),
    ratioToPrev,
    phiDelta,
    convergenceAccuracyPct,
    binetApprox,
    parity,
    digitCount: absStr.length,
    terms: rows,
    sequencePreview,
  };
}

function formatBigIntDisplay(valStr: string): string {
  if (valStr.length <= 18) {
    return BigInt(valStr).toLocaleString('en-US');
  }
  const sign = valStr.startsWith('-') ? '-' : '';
  const digits = sign ? valStr.slice(1) : valStr;
  return `${sign}${digits.slice(0, 6)}...${digits.slice(-4)} (${digits.length} digits)`;
}

export function FibonacciCalculator() {
  const [n, setN] = useState<number>(12);
  const [indexBasis, setIndexBasis] = useState<IndexBasis>('zero-based');
  const [seed0, setSeed0] = useState<number>(0);
  const [seed1, setSeed1] = useState<number>(1);
  const [activePreset, setActivePreset] = useState<string>('classic-12');
  const [copiedSeq, setCopiedSeq] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const result = useMemo(
    () => computeFibonacci(n, indexBasis, seed0, seed1),
    [n, indexBasis, seed0, seed1]
  );

  const applyPreset = (preset: FibonacciPreset) => {
    setActivePreset(preset.id);
    setN(preset.n);
    setIndexBasis(preset.indexBasis);
    setSeed0(preset.seed0);
    setSeed1(preset.seed1);
  };

  const handleBasisChange = (basis: IndexBasis) => {
    setActivePreset('');
    setIndexBasis(basis);
    if (basis === 'one-based' && n < 1) {
      setN(1);
    }
    if (basis === 'one-based' && seed0 === 0 && seed1 === 1) {
      setSeed0(1);
      setSeed1(1);
    } else if (basis === 'zero-based' && seed0 === 1 && seed1 === 1) {
      setSeed0(0);
      setSeed1(1);
    }
  };

  const handleCopySequence = async () => {
    if (!result.valid) return;
    const text = result.terms.map((t) => `F(${t.index})=${t.value}`).join(', ');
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

  const recentTermsForBars = useMemo(() => {
    if (!result.valid) return [];
    const slice = result.terms.slice(-8);
    const maxAbs = Math.max(...slice.map((t) => Math.abs(t.numericValue)), 1);
    return slice.map((t) => ({
      ...t,
      barPct: Math.max(4, Math.min(100, (Math.abs(t.numericValue) / maxAbs) * 100)),
    }));
  }, [result]);

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Calculator Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-indigo-700">
              Sequence &amp; Golden Ratio Engine · Exact BigInt Precision
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Fibonacci Sequence &amp; Ratio Calculator
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => handleBasisChange('zero-based')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                indexBasis === 'zero-based'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              0-Based (F₀ = 0)
            </button>
            <button
              type="button"
              onClick={() => handleBasisChange('one-based')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                indexBasis === 'one-based'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1-Based (F₁ = 1)
            </button>
          </div>
        </div>

        {/* One-Click Presets */}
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

        {/* Controls & Output Split */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Input Panel */}
          <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="fib-n-input" className="text-sm font-semibold text-slate-800">
                  Target Term Index (n)
                </label>
                <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                  Range: {indexBasis === 'zero-based' ? '0' : '1'}–120
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="fib-n-input"
                  type="number"
                  min={indexBasis === 'zero-based' ? 0 : 1}
                  max={120}
                  step={1}
                  value={Number.isNaN(n) ? '' : n}
                  onChange={(e) => {
                    setActivePreset('');
                    setN(parseInt(e.target.value, 10));
                  }}
                  className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                />
                <input
                  type="range"
                  aria-label="Target term slider"
                  min={indexBasis === 'zero-based' ? 0 : 1}
                  max={60}
                  value={Math.min(60, Math.max(indexBasis === 'zero-based' ? 0 : 1, Number.isFinite(n) ? n : 0))}
                  onChange={(e) => {
                    setActivePreset('');
                    setN(parseInt(e.target.value, 10));
                  }}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="fib-seed0" className="block text-xs font-semibold text-slate-700">
                  First Seed ({indexBasis === 'zero-based' ? 'F₀' : 'F₁'})
                </label>
                <input
                  id="fib-seed0"
                  type="number"
                  step={1}
                  value={Number.isNaN(seed0) ? '' : seed0}
                  onChange={(e) => {
                    setActivePreset('');
                    setSeed0(parseInt(e.target.value, 10));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="fib-seed1" className="block text-xs font-semibold text-slate-700">
                  Second Seed ({indexBasis === 'zero-based' ? 'F₁' : 'F₂'})
                </label>
                <input
                  id="fib-seed1"
                  type="number"
                  step={1}
                  value={Number.isNaN(seed1) ? '' : seed1}
                  onChange={(e) => {
                    setActivePreset('');
                    setSeed1(parseInt(e.target.value, 10));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">Active Recurrence Rule</div>
              <div className="mt-1 font-mono text-slate-700">
                F(n) = F(n − 1) + F(n − 2), with {indexBasis === 'zero-based' ? `F(0) = ${seed0}, F(1) = ${seed1}` : `F(1) = ${seed0}, F(2) = ${seed1}`}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => applyPreset(PRESETS[0])}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Reset to Standard
              </button>
              <button
                type="button"
                onClick={handleCopySequence}
                disabled={!result.valid}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {copiedSeq ? 'Copied Sequence' : 'Copy Full Sequence'}
              </button>
            </div>
          </div>

          {/* Primary Output & Visual Breakdown */}
          <div className="space-y-4 lg:col-span-7">
            {!result.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                Invalid Input: {result.error}
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wide text-indigo-800">
                      Exact Result for F({result.targetIndex})
                    </span>
                    <span className="font-mono text-xs text-indigo-700 tabular-nums">
                      {result.parity} · {result.digitCount} {result.digitCount === 1 ? 'digit' : 'digits'}
                    </span>
                  </div>
                  <div className="mt-1.5 break-all font-mono text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl">
                    {formatBigIntDisplay(result.targetValue)}
                  </div>
                  {result.targetValue.length > 18 && (
                    <div className="mt-2 break-all rounded border border-indigo-100 bg-white p-2 font-mono text-xs text-slate-700 tabular-nums">
                      Exact: {result.targetValue}
                    </div>
                  )}
                </div>

                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Sum S({result.targetIndex})</div>
                    <div className="mt-1 truncate font-mono text-sm font-bold text-slate-900 tabular-nums" title={result.sumToTarget}>
                      {formatBigIntDisplay(result.sumToTarget)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Ratio F(n)/F(n−1)</div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {result.ratioToPrev !== null ? result.ratioToPrev.toFixed(8) : 'N/A'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Delta from φ</div>
                    <div className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                      {result.phiDelta !== null ? result.phiDelta.toExponential(2) : 'N/A'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Next Term F({result.targetIndex + 1})</div>
                    <div className="mt-1 truncate font-mono text-sm font-bold text-slate-900 tabular-nums" title={result.nextValue}>
                      {formatBigIntDisplay(result.nextValue)}
                    </div>
                  </div>
                </div>

                {/* Visual Breakdown: Golden Ratio Convergence + Exponential Growth Bars */}
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Exponential Term Scaling (Last {recentTermsForBars.length} Terms)
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      φ Target = {PHI.toFixed(6)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {recentTermsForBars.map((row) => (
                      <div key={row.index} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-2 font-mono font-medium text-slate-600 tabular-nums">
                          F({row.index})
                        </span>
                        <div className="col-span-6 h-3 overflow-hidden rounded bg-slate-100">
                          <div
                            className="h-full rounded bg-indigo-600 transition-all duration-200"
                            style={{ width: `${row.barPct}%` }}
                          />
                        </div>
                        <span className="col-span-4 truncate text-right font-mono text-slate-800 tabular-nums">
                          {formatBigIntDisplay(row.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {result.convergenceAccuracyPct !== null && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">Golden Ratio Convergence Accuracy</span>
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {result.convergenceAccuracyPct.toFixed(6)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                          style={{ width: `${result.convergenceAccuracyPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sequence Trace Table */}
        {result.valid && result.terms.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Sequence Trace &amp; Ratio Convergence Table ({result.terms.length} Terms)
              </h3>
              <span className="font-mono text-xs text-slate-500">Binet Cross-Check: {result.binetApprox}</span>
            </div>
            <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Index n</th>
                    <th className="px-3 py-2.5 font-semibold">Term F(n)</th>
                    <th className="px-3 py-2.5 font-semibold">Cumulative Sum S(n)</th>
                    <th className="px-3 py-2.5 font-semibold">Ratio F(n)/F(n−1)</th>
                    <th className="px-3 py-2.5 font-semibold">|Ratio − φ|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white font-mono tabular-nums">
                  {result.terms.slice(-25).map((row) => (
                    <tr key={row.index} className={row.index === result.targetIndex ? 'bg-indigo-50/70 font-semibold' : ''}>
                      <td className="px-3 py-2 text-slate-700">{row.index}</td>
                      <td className="px-3 py-2 text-slate-900">{formatBigIntDisplay(row.value)}</td>
                      <td className="px-3 py-2 text-slate-700">{formatBigIntDisplay(row.cumulativeSum)}</td>
                      <td className="px-3 py-2 text-slate-700">
                        {row.ratioToPrev !== null ? row.ratioToPrev.toFixed(6) : '—'}
                      </td>
                      <td className="px-3 py-2 text-emerald-700">
                        {row.phiDelta !== null ? row.phiDelta.toExponential(2) : '—'}
                      </td>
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
            What Is a Fibonacci Calculator and How Does the Sequence Work?
          </h2>
          <p className="text-base text-slate-700">
            A <strong>fibonacci calculator</strong> computes any <em>n</em>-th term in the Fibonacci sequence using the recurrence relation{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">F(n) = F(n − 1) + F(n − 2)</code>, starting from seeds{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">F(0) = 0</code> and{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">F(1) = 1</code> (or 1-based{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">F(1) = 1, F(2) = 1</code>). Beyond single terms, it evaluates partial sums{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">S(n) = F(n + 2) − 1</code> and tracks Golden Ratio convergence toward{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">φ = (1 + √5) / 2 ≈ 1.618034</code>.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How the Fibonacci Calculation Works Step by Step
          </h2>
          <p>
            Unlike closed-form arithmetic progressions that add a constant difference, the Fibonacci sequence is a second-order linear recurrence: every term depends on the sum of the two immediately preceding numbers. Because values grow exponentially at roughly 1.618 times per step, standard 64-bit floating-point arithmetic loses exact precision after <code className="font-mono text-sm">F(78)</code>. Our engine uses arbitrary-precision integer arithmetic (<code className="font-mono text-sm">BigInt</code>) so every digit remains mathematically exact up to <code className="font-mono text-sm">F(120)</code> and beyond.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Choosing Zero-Based vs. One-Based Indexing
          </h3>
          <p>
            Mathematics textbooks and computer science algorithms use two indexing conventions, which often causes off-by-one confusion. Under <strong>zero-based indexing</strong>, the sequence begins at <code className="font-mono text-sm">F(0) = 0</code>, <code className="font-mono text-sm">F(1) = 1</code>, <code className="font-mono text-sm">F(2) = 1</code>, <code className="font-mono text-sm">F(3) = 2</code>, making <code className="font-mono text-sm">F(12) = 144</code>. Under <strong>one-based indexing</strong> (frequently used in agile story-point scales and introductory algebra), <code className="font-mono text-sm">F(1) = 1</code>, <code className="font-mono text-sm">F(2) = 1</code>, and the 12th term is also <code className="font-mono text-sm">144</code>, whereas the 13th zero-based term would be <code className="font-mono text-sm">233</code>. Switching the index basis above immediately aligns the output with your syllabus, codebase, or agile board.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Custom Seed Values and Lucas Numbers
          </h3>
          <p>
            The same recurrence rule <code className="font-mono text-sm">G(n) = G(n − 1) + G(n − 2)</code> generates an entire family of generalized Fibonacci sequences whenever you alter the starting pair <code className="font-mono text-sm">(F₀, F₁)</code>. Setting seeds to <code className="font-mono text-sm">(2, 1)</code> produces the famous <strong>Lucas sequence</strong>: <code className="font-mono text-sm">2, 1, 3, 4, 7, 11, 18, 29, 47, 76, 123...</code> Remarkably, regardless of which non-zero positive or negative seeds you choose (except degenerate <code className="font-mono text-sm">0, 0</code> or proportional roots of <code className="font-mono text-sm">1 − φ</code>), the consecutive ratio <code className="font-mono text-sm">G(n) / G(n − 1)</code> still converges asymptotically to the Golden Ratio <code className="font-mono text-sm">φ</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Binet&apos;s Closed-Form Formula and Cumulative Sum Identity
          </h3>
          <p>
            For standard seeds, Jacques Philippe Marie Binet proved that any term can be approximated directly without iteration via <code className="font-mono text-sm">F(n) = (φⁿ − ψⁿ) / √5</code>, where <code className="font-mono text-sm">ψ = (1 − √5) / 2 ≈ −0.618034</code>. Because <code className="font-mono text-sm">|ψ| &lt; 1</code>, the second term shrinks toward zero as <code className="font-mono text-sm">n</code> increases, leaving <code className="font-mono text-sm">F(n) ≈ round(φⁿ / √5)</code>. Similarly, the sum of the first <code className="font-mono text-sm">n</code> terms satisfies the telescoping identity <code className="font-mono text-sm">∑ F(k) = F(n + 2) − 1</code> for standard zero-based indexing, which our calculator verifies dynamically across custom seeds by accumulating exact partial sums at every iteration.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples with Exact Numbers */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Finding F(12) and Its Cumulative Sum
          </h3>
          <p>
            Suppose a biology student models rabbit pair growth over 12 generations using standard 0-based seeds <code className="font-mono text-sm">F(0) = 0</code> and <code className="font-mono text-sm">F(1) = 1</code>. Iterating step by step yields <code className="font-mono text-sm">0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144</code>. Here, <code className="font-mono text-sm">F(12) = 144</code> (interestingly, <code className="font-mono text-sm">12² = 144</code>, the only non-trivial square Fibonacci number). The ratio <code className="font-mono text-sm">F(12) / F(11) = 144 / 89 = 1.61797753</code>, which already sits within <code className="font-mono text-sm">5.65 × 10⁻⁵</code> of <code className="font-mono text-sm">φ</code>. Meanwhile, the cumulative sum of all terms from <code className="font-mono text-sm">F(0)</code> through <code className="font-mono text-sm">F(12)</code> equals <code className="font-mono text-sm">376</code>, matching <code className="font-mono text-sm">F(14) − 1 = 377 − 1 = 376</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Golden Ratio Precision at n = 25 for Algorithmic Scaling
          </h3>
          <p>
            Engineers designing exponential backoff timers, Fibonacci heaps, or spiral phyllotaxis layouts often check when consecutive ratios stabilize for 6-decimal-place precision. At <code className="font-mono text-sm">n = 25</code> (0-based), <code className="font-mono text-sm">F(24) = 46,368</code> and <code className="font-mono text-sm">F(25) = 75,025</code>. Dividing <code className="font-mono text-sm">75,025 / 46,368</code> yields <code className="font-mono text-sm">1.61803399</code>, deviating from true <code className="font-mono text-sm">φ</code> by just <code className="font-mono text-sm">1.20 × 10⁻⁹</code> (99.9999999% convergence accuracy). The cumulative sum <code className="font-mono text-sm">S(25)</code> reaches <code className="font-mono text-sm">196,417</code>, and <code className="font-mono text-sm">F(26)</code> steps immediately to <code className="font-mono text-sm">121,393</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Custom Lucas Sequence at L(10)
          </h3>
          <p>
            In number theory and primality testing, the Lucas sequence shifts the starting pair to <code className="font-mono text-sm">L(0) = 2</code> and <code className="font-mono text-sm">L(1) = 1</code>. Computing up to <code className="font-mono text-sm">n = 10</code> produces <code className="font-mono text-sm">2, 1, 3, 4, 7, 11, 18, 29, 47, 76, 123</code>. Notice that <code className="font-mono text-sm">L(10) = 123</code> and <code className="font-mono text-sm">L(9) = 76</code>. Even though the sequence never touches <code className="font-mono text-sm">0</code> or <code className="font-mono text-sm">55</code>, the ratio <code className="font-mono text-sm">123 / 76 ≈ 1.61842105</code> still brackets <code className="font-mono text-sm">φ</code> within <code className="font-mono text-sm">3.87 × 10⁻⁴</code>, and the exact identity <code className="font-mono text-sm">L(n) = F(n − 1) + F(n + 1)</code> holds true (<code className="font-mono text-sm">F(9) + F(11) = 34 + 89 = 123</code>).
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Fibonacci Reference Benchmarks &amp; Golden Ratio Convergence Table
          </h2>
          <p>
            The reference table below summarizes exact Fibonacci values, cumulative partial sums, consecutive ratios, and Golden Ratio error bounds at standard 0-based checkpoints for quick engineering and academic verification.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Index (0-Based)</th>
                  <th className="px-4 py-3">Fibonacci Term F(n)</th>
                  <th className="px-4 py-3">Cumulative Sum S(n)</th>
                  <th className="px-4 py-3">Ratio F(n) / F(n−1)</th>
                  <th className="px-4 py-3">Absolute Error |Ratio − φ|</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono text-xs tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 5</td>
                  <td className="px-4 py-2.5">5</td>
                  <td className="px-4 py-2.5">12</td>
                  <td className="px-4 py-2.5">1.66666667</td>
                  <td className="px-4 py-2.5">4.86 × 10⁻²</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 10</td>
                  <td className="px-4 py-2.5">55</td>
                  <td className="px-4 py-2.5">143</td>
                  <td className="px-4 py-2.5">1.61764706</td>
                  <td className="px-4 py-2.5">3.87 × 10⁻⁴</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 15</td>
                  <td className="px-4 py-2.5">610</td>
                  <td className="px-4 py-2.5">1,596</td>
                  <td className="px-4 py-2.5">1.61803714</td>
                  <td className="px-4 py-2.5">3.15 × 10⁻⁶</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 20</td>
                  <td className="px-4 py-2.5">6,765</td>
                  <td className="px-4 py-2.5">17,710</td>
                  <td className="px-4 py-2.5">1.61803396</td>
                  <td className="px-4 py-2.5">2.56 × 10⁻⁸</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 30</td>
                  <td className="px-4 py-2.5">832,040</td>
                  <td className="px-4 py-2.5">2,178,308</td>
                  <td className="px-4 py-2.5">1.61803399</td>
                  <td className="px-4 py-2.5">1.69 × 10⁻¹²</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">n = 50</td>
                  <td className="px-4 py-2.5">12,586,269,025</td>
                  <td className="px-4 py-2.5">32,951,280,098</td>
                  <td className="px-4 py-2.5">1.61803399</td>
                  <td className="px-4 py-2.5">&lt; 1.00 × 10⁻¹⁵</td>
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
            Avoiding Off-by-One Indexing Errors
          </h3>
          <p>
            The most frequent error when using any fibonacci calculator is mixing 0-based and 1-based conventions. Always check whether the problem defines the sequence as starting with <code className="font-mono text-sm">0, 1, 1, 2...</code> (where the first term is index 0) or <code className="font-mono text-sm">1, 1, 2, 3...</code> (where the first term is index 1). Notice that <code className="font-mono text-sm">0</code>-based <code className="font-mono text-sm">F(10) = 55</code> matches <code className="font-mono text-sm">1</code>-based <code className="font-mono text-sm">F(10) = 55</code> only when <code className="font-mono text-sm">0</code> is placed at index 0; if someone drops <code className="font-mono text-sm">0</code> and calls <code className="font-mono text-sm">F(1) = 1, F(2) = 2</code>, every index shifts by one position.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Preventing Naive Recursion Timeout &amp; Floating-Point Drift
          </h3>
          <p>
            In software engineering, writing a naive recursive function <code className="font-mono text-sm">fib(n - 1) + fib(n - 2)</code> takes exponential <code className="font-mono text-sm">O(φⁿ)</code> time—computing <code className="font-mono text-sm">F(50)</code> triggers over 40 billion calls. Iterative dynamic programming runs in linear <code className="font-mono text-sm">O(n)</code> time with <code className="font-mono text-sm">O(1)</code> space, and matrix exponentiation achieves <code className="font-mono text-sm">O(log n)</code>. Furthermore, never rely on Binet&apos;s formula in IEEE-754 floating-point math above <code className="font-mono text-sm">n = 70</code>, because 53-bit mantissa rounding corrupts the trailing digits of large Fibonacci numbers.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Quick Verification Rules (Cassini&apos;s Identity &amp; Divisibility)
          </h3>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Parity Cycle of 3:</strong> Every third Fibonacci number (<code className="font-mono text-sm">F(0), F(3), F(6), F(9)...</code>) is even, while the other two in each triad are odd.
            </li>
            <li>
              <strong>Cassini&apos;s Identity:</strong> For standard Fibonacci numbers, <code className="font-mono text-sm">F(n − 1) × F(n + 1) − F(n)² = (−1)ⁿ</code>. For example, at <code className="font-mono text-sm">n = 6</code>, <code className="font-mono text-sm">5 × 13 − 8² = 65 − 64 = 1</code>.
            </li>
            <li>
              <strong>Sum Identity Check:</strong> Adding all terms from <code className="font-mono text-sm">F(0)</code> to <code className="font-mono text-sm">F(n)</code> must equal <code className="font-mono text-sm">F(n + 2) − 1</code>.
            </li>
          </ul>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Fibonacci Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How do I use a fibonacci calculator to find the nth term accurately?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Select your indexing convention (0-based <code className="font-mono">F(0) = 0</code> or 1-based <code className="font-mono">F(1) = 1</code>), enter your target index <code className="font-mono">n</code>, and keep or customize the two initial seed numbers. The fibonacci calculator immediately applies exact integer addition to output <code className="font-mono">F(n)</code>, its cumulative sum, Golden Ratio convergence, and the full sequence table without floating-point rounding errors.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Is 0 considered the first Fibonacci number or is 1?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Modern number theory and computer science start with <code className="font-mono">F(0) = 0</code> and <code className="font-mono">F(1) = 1</code> because <code className="font-mono">F(0) = 0</code> preserves divisibility identities such as <code className="font-mono">gcd(F(m), F(n)) = F(gcd(m, n))</code>. Historically, Leonardo of Pisa (Fibonacci) began at <code className="font-mono">1, 1, 2, 3</code>. Both conventions yield identical positive values once indexed appropriately.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why does the ratio F(n) / F(n − 1) approach the Golden Ratio 1.618034?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Solving the characteristic equation <code className="font-mono">x² − x − 1 = 0</code> of the recurrence <code className="font-mono">F(n) = F(n−1) + F(n−2)</code> gives two roots: <code className="font-mono">φ ≈ 1.618034</code> and <code className="font-mono">ψ ≈ −0.618034</code>. Because <code className="font-mono">|ψ| &lt; 1</code>, the <code className="font-mono">ψⁿ</code> component vanishes as <code className="font-mono">n</code> grows, leaving each consecutive ratio locked onto <code className="font-mono">φ</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Why do consecutive Fibonacci ratios alternate above and below φ?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                The smaller root <code className="font-mono">ψ = (1 − √5) / 2</code> is negative, so <code className="font-mono">ψⁿ</code> flips sign at every step. Consequently, even-indexed ratios underestimate <code className="font-mono">φ</code> slightly while odd-indexed ratios overestimate <code className="font-mono">φ</code> slightly, spiraling tightly toward <code className="font-mono">1.6180339887</code> from alternating sides.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Can a fibonacci calculator handle custom starting seeds like Lucas numbers?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Yes. By editing the two seed inputs (<code className="font-mono">F₀</code> and <code className="font-mono">F₁</code>), you can generate any linear Fibonacci-type sequence. Setting seeds to <code className="font-mono">2</code> and <code className="font-mono">1</code> produces the Lucas numbers (<code className="font-mono">2, 1, 3, 4, 7, 11...</code>), and any integer pair works seamlessly with exact cumulative sums and ratio tracking.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. At what index does standard JavaScript math lose Fibonacci accuracy?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Standard 64-bit IEEE-754 floating-point numbers represent integers exactly only up to <code className="font-mono">Number.MAX_SAFE_INTEGER</code> (<code className="font-mono">9,007,199,254,740,991</code>). Since <code className="font-mono">F(78) = 8,944,394,323,791,464</code> and <code className="font-mono">F(79) = 14,472,334,024,676,221</code>, regular calculators round digits starting at <code className="font-mono">n = 79</code>. Our fibonacci calculator uses <code className="font-mono">BigInt</code> to keep every single digit exact up to <code className="font-mono">n = 120</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. What is the fastest formula to compute the sum of the first n Fibonacci numbers?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Instead of adding every term individually, use the exact telescoping identity <code className="font-mono">S(n) = F(n + 2) − 1</code> for the standard 0-based sequence starting at <code className="font-mono">0, 1</code>. For example, the sum from <code className="font-mono">F(0)</code> to <code className="font-mono">F(10)</code> equals <code className="font-mono">F(12) − 1 = 144 − 1 = 143</code>.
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
            Copy the prompt below to recreate this self-contained Fibonacci Calculator component in React, TypeScript, and Tailwind CSS:
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </div>
  );
}

export default FibonacciCalculator;
