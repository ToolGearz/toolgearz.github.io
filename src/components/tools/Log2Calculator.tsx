import React, { useMemo, useState } from 'react';

type ViewMode = 'calculator' | 'trace' | 'reference';

interface Log2Analysis {
  valid: boolean;
  x: number;
  log2Value: number;
  lnX: number;
  ln2: number;
  log10X: number;
  log10_2: number;
  floorK: number;
  ceilK: number;
  lowerPow: number;
  upperPow: number;
  mantissa: number;
  bitsNeeded: number;
  intervalProgressPct: number;
  inverseCheck: number;
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  value: string;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'exact-1024',
    label: '1,024 (Exact 2¹⁰)',
    subtitle: '1 Kilobyte / 10-bit address',
    value: '1024',
  },
  {
    id: 'byte-250',
    label: '250 States (8-Bit)',
    subtitle: 'Non-power-of-two bit packing',
    value: '250',
  },
  {
    id: 'million-search',
    label: '1,000,000 Records',
    subtitle: 'Binary search tree depth',
    value: '1000000',
  },
  {
    id: 'entropy-eighth',
    label: '0.125 (1/8 Probability)',
    subtitle: 'Negative log₂ · 3 bits surprise',
    value: '0.125',
  },
];

function fmt(val: number, dec = 6): string {
  if (!Number.isFinite(val)) return '—';
  const cleaned = Math.abs(val) < 1e-12 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function analyzeLog2(x: number): Log2Analysis {
  const valid = Number.isFinite(x) && x > 0;
  if (!valid) {
    return {
      valid: false,
      x: 0,
      log2Value: 0,
      lnX: 0,
      ln2: Math.LN2,
      log10X: 0,
      log10_2: Math.LOG10E * Math.LN2,
      floorK: 0,
      ceilK: 0,
      lowerPow: 1,
      upperPow: 2,
      mantissa: 1,
      bitsNeeded: 0,
      intervalProgressPct: 0,
      inverseCheck: 0,
    };
  }

  const log2Value = Math.log2(x);
  const floorK = Math.floor(log2Value);
  const ceilK = Math.ceil(log2Value);
  const lowerPow = Math.pow(2, floorK);
  const upperPow = Math.pow(2, floorK + 1);
  const mantissa = x / lowerPow;
  const bitsNeeded = x >= 1 ? Math.max(1, Math.ceil(log2Value)) : 0;
  const intervalProgressPct =
    upperPow > lowerPow ? Math.min(100, Math.max(0, ((x - lowerPow) / (upperPow - lowerPow)) * 100)) : 0;

  return {
    valid: true,
    x,
    log2Value,
    lnX: Math.log(x),
    ln2: Math.LN2,
    log10X: Math.log10(x),
    log10_2: Math.log10(2),
    floorK,
    ceilK,
    lowerPow,
    upperPow,
    mantissa,
    bitsNeeded,
    intervalProgressPct,
    inverseCheck: Math.pow(2, log2Value),
  };
}

const QUICK_POWERS = [
  { exp: -3, val: '0.125 (1/8)' },
  { exp: 0, val: '1' },
  { exp: 4, val: '16' },
  { exp: 8, val: '256' },
  { exp: 10, val: '1,024' },
  { exp: 16, val: '65,536' },
  { exp: 20, val: '1,048,576' },
  { exp: 32, val: '4,294,967,296' },
];

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named Log2Calculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Accept any positive real number x > 0 (plus quick power-of-two buttons and 4 real-world presets: 1024, 250, 1000000, and 0.125) and compute log₂(x) with 6-decimal precision.
- Output integer power-of-two bounds (2^k ≤ x < 2^(k+1)), bit-length / binary search comparison depth, binary normalized mantissa (m × 2^k), and change-of-base steps (ln(x)/ln(2) and log10(x)/log10(2)).
- Include a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), a visual bracket progress bar between 2^k and 2^(k+1), and an inverse verification 2^(log₂(x)) = x check.
- Use a crisp slate-and-amber editorial-utility theme with tabular-nums metric cards, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a benchmark table, common mistakes, 7 FAQs, and this copyable prompt section at the bottom.`;

export default function Log2Calculator() {
  const [xRaw, setXRaw] = useState('250');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const parsedX = parseFloat(xRaw);
  const analysis = useMemo(() => analyzeLog2(parsedX), [parsedX]);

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
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-slate-100 via-amber-50/60 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-amber-800 tracking-wide">
                Information Theory · Binary Logarithm Engine
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Base-2 Logarithm (log₂) &amp; Bit-Length Calculator
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Log2 calculator display mode"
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
                      ? 'bg-white text-slate-900 shadow-xs'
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
                  onClick={() => setXRaw(preset.value)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-amber-50/70 border border-slate-200/90 hover:border-amber-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Workspace */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Input Panel */}
              <div className="lg:col-span-5 space-y-5">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <label htmlFor="log2-input" className="block text-xs font-semibold text-slate-800">
                    Positive Input Number (x &gt; 0)
                  </label>
                  <input
                    id="log2-input"
                    type="number"
                    step="any"
                    value={xRaw}
                    onChange={(e) => setXRaw(e.target.value)}
                    placeholder="Enter x > 0 (e.g. 250)"
                    className="w-full px-3.5 py-2.5 text-lg font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                  {!analysis.valid && (
                    <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      Enter a real number strictly greater than 0. log₂(x) is undefined for x ≤ 0 in real numbers.
                    </div>
                  )}

                  <div className="pt-2">
                    <div className="text-[11px] font-medium text-slate-500 mb-1.5">Quick Multipliers</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: '× 2', fn: () => setXRaw(String((parsedX > 0 ? parsedX : 1) * 2)) },
                        { label: '÷ 2', fn: () => setXRaw(String((parsedX > 0 ? parsedX : 1) / 2)) },
                        { label: '× 10', fn: () => setXRaw(String((parsedX > 0 ? parsedX : 1) * 10)) },
                        { label: 'Reset', fn: () => setXRaw('250') },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={btn.fn}
                          className="py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Change of Base Box */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Change-of-Base Evaluation</div>
                  <div className="text-xs font-mono text-slate-700 space-y-1.5 bg-white p-3 rounded-lg border border-slate-200/70">
                    <div>
                      ln(x) / ln(2) = {fmt(analysis.lnX, 6)} / {fmt(analysis.ln2, 6)}
                    </div>
                    <div className="font-semibold text-amber-900">
                      = {analysis.valid ? fmt(analysis.log2Value, 6) : 'Undefined'}
                    </div>
                    <div className="pt-1 border-t border-slate-100 text-slate-500">
                      Inverse check: 2^({fmt(analysis.log2Value, 4)}) = {fmt(analysis.inverseCheck, 4)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Metrics */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80">
                    <div className="text-xs font-medium text-amber-900">log₂(x) Result</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-amber-950 mt-1">
                      {analysis.valid ? fmt(analysis.log2Value, 6) : '—'}
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">Binary logarithm</div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Power-of-2 Bracket</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {analysis.valid ? `2^${analysis.floorK} to 2^${analysis.floorK + 1}` : '—'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {analysis.valid ? `${fmt(analysis.lowerPow, 4)} ≤ x < ${fmt(analysis.upperPow, 4)}` : 'Invalid input'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Bit Length / Comparisons</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {analysis.valid ? (analysis.x >= 1 ? `${analysis.bitsNeeded} bits` : `${fmt(-analysis.log2Value, 2)} bits`) : '—'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {analysis.x >= 1 ? 'ceil(log₂(x)) capacity' : 'Information surprise −log₂(p)'}
                    </div>
                  </div>
                </div>

                {/* Power-of-2 Bracket Progress Bar */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800">
                      Linear Position Between 2^{analysis.floorK} and 2^{analysis.floorK + 1}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {fmt(analysis.intervalProgressPct, 2)}% across octave
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 rounded-full transition-all duration-200"
                      style={{ width: `${analysis.intervalProgressPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
                    <span>2^{analysis.floorK} = {fmt(analysis.lowerPow, 4)}</span>
                    <span>x = {analysis.valid ? fmt(analysis.x, 4) : '—'}</span>
                    <span>2^{analysis.floorK + 1} = {fmt(analysis.upperPow, 4)}</span>
                  </div>
                </div>

                {/* Detailed Breakdown Table */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Binary Normalization &amp; Logarithm Cross-Check
                  </div>
                  <div className="divide-y divide-slate-200/70 text-xs sm:text-sm bg-white">
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Normalized Binary Form (m × 2^k)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {analysis.valid ? `${fmt(analysis.mantissa, 6)} × 2^${analysis.floorK}` : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Floor Exponent (⌊log₂ x⌋)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {analysis.valid ? analysis.floorK : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Ceiling Exponent (⌈log₂ x⌉)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {analysis.valid ? analysis.ceilK : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Natural Log ln(x)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {analysis.valid ? fmt(analysis.lnX, 6) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600 font-medium">Common Log log₁₀(x)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {analysis.valid ? fmt(analysis.log10X, 6) : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 1: Locate Integer Power-of-Two Bracket</h3>
                <p className="text-xs font-mono text-slate-700">
                  For x = {fmt(analysis.x, 6)}, find integer k such that 2^k ≤ x &lt; 2^(k+1):
                  <br />2^{analysis.floorK} ({fmt(analysis.lowerPow, 4)}) ≤ {fmt(analysis.x, 4)} &lt; 2^{analysis.floorK + 1} ({fmt(analysis.upperPow, 4)}) → k = {analysis.floorK}.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 2: Apply Change-of-Base Identity</h3>
                <p className="text-xs font-mono text-slate-700">
                  log₂(x) = ln(x) / ln(2) = {fmt(analysis.lnX, 6)} / 0.693147 = {fmt(analysis.log2Value, 6)}
                  <br />Equivalent via base-10: log₁₀(x) / log₁₀(2) = {fmt(analysis.log10X, 6)} / 0.301030 = {fmt(analysis.log2Value, 6)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
                <h3 className="font-bold text-amber-950">Step 3: Inverse Verification</h3>
                <p className="text-xs font-mono text-amber-900">
                  Raising 2 to {fmt(analysis.log2Value, 6)} returns {fmt(analysis.inverseCheck, 6)}, confirming exactness.
                </p>
              </div>
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {QUICK_POWERS.map((item) => (
                <button
                  key={item.exp}
                  type="button"
                  onClick={() => {
                    setXRaw(String(Math.pow(2, item.exp)));
                    setViewMode('calculator');
                  }}
                  className="p-3.5 text-left rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200/80 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-mono font-bold text-amber-800">log₂(x) = {item.exp}</div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 mt-1">
                    x = {item.val}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word Guide */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is log₂(x) and How Does a Log2 Calculator Work?
          </h2>
          <p className="text-base">
            A <strong>log2 calculator</strong> computes the binary logarithm{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">log₂(x)</code>, which answers the
            question: <em>to what power must 2 be raised to obtain x?</em> Formally,{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">y = log₂(x)</code> if and only if{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">2^y = x</code> for any{' '}
            <code className="font-mono text-sm">x &gt; 0</code>. Using the change-of-base identity{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">log₂(x) = ln(x) / ln(2)</code>, it
            also outputs power-of-two brackets and required bit-length.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How the Base-2 Logarithm Calculation Works Step by Step
          </h2>
          <p>
            Unlike base-10 logarithms (<code className="font-mono text-sm">log₁₀</code>) used for scientific orders of
            magnitude or natural logarithms (<code className="font-mono text-sm">ln</code>) used in continuous growth,
            base-2 logarithms govern every system built on doubling, halving, and binary encoding. Computer memory
            addressing, Shannon entropy, algorithm time complexity <code className="font-mono text-sm">O(n log n)</code>,
            audio octaves, and photographic exposure stops all depend directly on <code className="font-mono text-sm">log₂</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Find the Integer Power-of-Two Bounds
          </h3>
          <p>
            Before reaching for a decimal approximation, locate the consecutive powers of 2 surrounding{' '}
            <code className="font-mono text-sm">x</code>: <code className="font-mono text-sm">2^k ≤ x &lt; 2^(k+1)</code>.
            That integer exponent <code className="font-mono text-sm">k = ⌊log₂(x)⌋</code> gives the exact whole-number
            part of the binary logarithm and reveals the IEEE-754 floating-point binary exponent. Dividing{' '}
            <code className="font-mono text-sm">x</code> by <code className="font-mono text-sm">2^k</code> produces the
            normalized binary mantissa <code className="font-mono text-sm">m ∈ [1, 2)</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Evaluate Exact Decimals via Change of Base
          </h3>
          <p>
            Because standard scientific calculators often provide only <code className="font-mono text-sm">ln</code> and{' '}
            <code className="font-mono text-sm">log₁₀</code> keys, the universal conversion formula is{' '}
            <code className="font-mono text-sm">log₂(x) = ln(x) / ln(2)</code> (where{' '}
            <code className="font-mono text-sm">ln(2) ≈ 0.69314718</code>) or equivalently{' '}
            <code className="font-mono text-sm">log₁₀(x) / log₁₀(2)</code> (where{' '}
            <code className="font-mono text-sm">log₁₀(2) ≈ 0.30102999</code>). Multiplying{' '}
            <code className="font-mono text-sm">log₁₀(x)</code> by <code className="font-mono text-sm">3.321928</code>{' '}
            produces the exact same result.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Compute Bit Capacity and Binary Search Depth
          </h3>
          <p>
            To encode <code className="font-mono text-sm">N</code> distinct items or states in binary without collisions,
            you need <code className="font-mono text-sm">⌈log₂(N)⌉</code> bits. Similarly, searching a sorted array of{' '}
            <code className="font-mono text-sm">N</code> elements via binary search requires at most{' '}
            <code className="font-mono text-sm">⌊log₂(N)⌋ + 1</code> comparisons. In balanced binary trees of height{' '}
            <code className="font-mono text-sm">h</code>, the maximum leaf count is <code className="font-mono text-sm">2^h</code>,
            so any tree storing <code className="font-mono text-sm">N</code> records must have depth at least{' '}
            <code className="font-mono text-sm">log₂(N)</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 4: Apply Logarithm Laws for Multiplication, Division, and Powers
          </h3>
          <p>
            You can simplify complex <code className="font-mono text-sm">log₂</code> expressions mentally by splitting
            factors before evaluating decimals. Product expansion turns{' '}
            <code className="font-mono text-sm">log₂(A × B)</code> into{' '}
            <code className="font-mono text-sm">log₂(A) + log₂(B)</code>, quotient expansion turns{' '}
            <code className="font-mono text-sm">log₂(A / B)</code> into{' '}
            <code className="font-mono text-sm">log₂(A) − log₂(B)</code>, and power extraction converts{' '}
            <code className="font-mono text-sm">log₂(A^p)</code> into{' '}
            <code className="font-mono text-sm">p · log₂(A)</code>. For instance,{' '}
            <code className="font-mono text-sm">log₂(128 × 1024)</code> instantly evaluates to{' '}
            <code className="font-mono text-sm">7 + 10 = 17</code> without touching a calculator, while{' '}
            <code className="font-mono text-sm">log₂(256 / 16)</code> evaluates to{' '}
            <code className="font-mono text-sm">8 − 4 = 4</code>. In audio engineering and signal processing, doubling
            a frequency adds <code className="font-mono text-sm">1</code> octave on a base-2 scale, and doubling signal
            amplitude adds approximately <code className="font-mono text-sm">6.02 dB</code> (or one bit of dynamic range
            in digital PCM quantization). In hardware design, memory bus widths, cache index fields, and subnet masks
            also rely directly on <code className="font-mono text-sm">log₂</code> to partition address spaces cleanly
            without leftover unaddressable blocks.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Log2 Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner): Exact Power of Two — log₂(1024)
            </h3>
            <p>
              Suppose a system addresses <code className="font-mono text-sm">1,024</code> memory slots (1 KiB). Since{' '}
              <code className="font-mono text-sm">2¹⁰ = 1,024</code>, the binary logarithm is exact:{' '}
              <code className="font-mono text-sm">log₂(1024) = 10</code>. Using change of base confirms{' '}
              <code className="font-mono text-sm">ln(1024) / ln(2) = 6.931472 / 0.693147 = 10.000000</code>. Thus, a
              10-bit unsigned integer addresses every slot from <code className="font-mono text-sm">0</code> to{' '}
              <code className="font-mono text-sm">1,023</code> with zero wasted address space.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate): Non-Power-of-Two Bit Packing — log₂(250)
            </h3>
            <p>
              Imagine designing a telemetry protocol that transmits <code className="font-mono text-sm">250</code> unique
              sensor error codes. Evaluating <code className="font-mono text-sm">log₂(250) = ln(250) / ln(2) ≈ 5.521461 / 0.693147 = 7.965784</code>.
              Because <code className="font-mono text-sm">250</code> falls between <code className="font-mono text-sm">2⁷ = 128</code>{' '}
              and <code className="font-mono text-sm">2⁸ = 256</code>, rounding up via{' '}
              <code className="font-mono text-sm">⌈7.965784⌉</code> gives <code className="font-mono text-sm">8 bits</code> (one
              byte), leaving 6 spare code points (<code className="font-mono text-sm">256 − 250</code>).
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Fractional &amp; Entropy Edge Case): log₂(0.125) and 1,000,000-Row Search
            </h3>
            <p>
              For an event with probability <code className="font-mono text-sm">p = 0.125 = 1/8 = 2⁻³</code>, the
              calculator returns <code className="font-mono text-sm">log₂(0.125) = -3</code>, meaning the Shannon
              information surprise is <code className="font-mono text-sm">−log₂(p) = 3 bits</code>. Conversely, for a
              sorted database table with <code className="font-mono text-sm">1,000,000</code> rows,{' '}
              <code className="font-mono text-sm">log₂(1,000,000) ≈ 19.931569</code>, so a B-tree or binary search
              locates any record in at most <code className="font-mono text-sm">20</code> halving steps.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Base-2 Logarithm Benchmark &amp; Powers-of-Two Reference Table
          </h2>
          <p>
            Keep this benchmark table handy for algorithm complexity checks, storage sizing, and rapid mental math
            estimation.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Input Value (x)</th>
                  <th className="py-3 px-4 font-semibold">Exact / Approx log₂(x)</th>
                  <th className="py-3 px-4 font-semibold">Bit Width Needed</th>
                  <th className="py-3 px-4 font-semibold">Engineering Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">0.5 (1/2)</td>
                  <td className="py-3 px-4 font-mono tabular-nums">-1.000000</td>
                  <td className="py-3 px-4 font-mono tabular-nums">1 bit surprise</td>
                  <td className="py-3 px-4">Fair coin flip entropy (−log₂ 0.5)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">256</td>
                  <td className="py-3 px-4 font-mono tabular-nums">8.000000</td>
                  <td className="py-3 px-4 font-mono tabular-nums">8 bits (1 byte)</td>
                  <td className="py-3 px-4">Full uint8 value range (0–255)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">1,000</td>
                  <td className="py-3 px-4 font-mono tabular-nums">9.965784</td>
                  <td className="py-3 px-4 font-mono tabular-nums">10 bits</td>
                  <td className="py-3 px-4">Rule of thumb: 10³ ≈ 2¹⁰ (1,024)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">65,536</td>
                  <td className="py-3 px-4 font-mono tabular-nums">16.000000</td>
                  <td className="py-3 px-4 font-mono tabular-nums">16 bits</td>
                  <td className="py-3 px-4">TCP/UDP port space &amp; 16-bit audio</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">1,048,576</td>
                  <td className="py-3 px-4 font-mono tabular-nums">20.000000</td>
                  <td className="py-3 px-4 font-mono tabular-nums">20 bits</td>
                  <td className="py-3 px-4">1 MiB addressing (2²⁰ bytes)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Mental Estimation Shortcuts &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Confusing log(x) Base-10 with log₂(x) Base-2
          </h3>
          <p>
            In high-school math and most handheld calculators, <code className="font-mono text-sm">log(x)</code> denotes
            base 10, whereas in computer science and algorithms textbooks <code className="font-mono text-sm">log(n)</code>{' '}
            almost always means base 2. Mixing them up introduces a factor of{' '}
            <code className="font-mono text-sm">3.3219</code> error.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            The 10³ ≈ 2¹⁰ Mental Estimation Shortcut
          </h3>
          <p>
            Because <code className="font-mono text-sm">2¹⁰ = 1,024 ≈ 10³</code>, every factor of{' '}
            <code className="font-mono text-sm">1,000</code> adds roughly <code className="font-mono text-sm">10</code>{' '}
            to <code className="font-mono text-sm">log₂(x)</code>. Thus{' '}
            <code className="font-mono text-sm">log₂(1,000,000) ≈ 20</code> and{' '}
            <code className="font-mono text-sm">log₂(1,000,000,000) ≈ 30</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Instant Verification Rule
          </h3>
          <p>
            Confirm every <code className="font-mono text-sm">log₂(x)</code> result by raising{' '}
            <code className="font-mono text-sm">2</code> to your answer: <code className="font-mono text-sm">2^y</code>{' '}
            must recover <code className="font-mono text-sm">x</code>, and <code className="font-mono text-sm">y</code>{' '}
            must be negative when <code className="font-mono text-sm">0 &lt; x &lt; 1</code>, zero when{' '}
            <code className="font-mono text-sm">x = 1</code>, and positive when <code className="font-mono text-sm">x &gt; 1</code>.
            Additionally, verify that your rounded result sits cleanly between the integer floor{' '}
            <code className="font-mono text-sm">k</code> and ceiling <code className="font-mono text-sm">k + 1</code>{' '}
            corresponding to <code className="font-mono text-sm">2^k ≤ x &lt; 2^(k+1)</code>. When sizing hash tables,
            bloom filters, or cryptographic key lengths, always round bit widths upward with{' '}
            <code className="font-mono text-sm">⌈log₂(N)⌉</code> rather than downward so you never lose address
            uniqueness at capacity boundaries.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Log2 Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. How do I calculate log base 2 on a standard calculator without a log2 button?
            </h3>
            <p>
              Use the change-of-base formula by dividing the natural log or base-10 log of your number by the log of 2.
              Specifically, log₂(x) = ln(x) ÷ ln(2) or log₁₀(x) ÷ log₁₀(2). For example, to find log₂(50), compute
              ln(50) ÷ ln(2) = 3.912023 ÷ 0.693147 ≈ 5.643856.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. What is log₂(0) or log₂ of a negative number?
            </h3>
            <p>
              Neither log₂(0) nor log₂ of a negative number is defined in the real number system. No real exponent y can
              make 2^y equal zero or a negative value because 2^y is always strictly positive. As x approaches 0 from the
              positive side, log₂(x) decreases toward negative infinity.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. Why is log₂(1) always equal to 0?
            </h3>
            <p>
              By the zero-exponent law, any non-zero base raised to the 0 power equals 1, so 2⁰ = 1. Rewriting that
              identity in logarithmic form directly gives log₂(1) = 0, regardless of whether you use base 2, base 10,
              or base e.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. Why is log₂ so important in computer science and algorithms?
            </h3>
            <p>
              Computers represent data in binary bits (0 and 1) and many fast algorithms—such as binary search, merge sort,
              quicksort, and balanced tree lookups—repeatedly split datasets in half. The number of halving steps needed
              to reduce n items down to 1 item equals log₂(n), making base-2 logarithms the natural measure of speed and
              bit width.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. How many bits are needed to store N distinct values?
            </h3>
            <p>
              To represent N distinct values in binary, take the ceiling of log₂(N), written ⌈log₂(N)⌉. For example,
              log₂(500) ≈ 8.9658, so you need 9 bits (which can encode up to 2⁹ = 512 distinct states) because 8 bits
              only hold 256 states.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. What does a negative log₂ value mean?
            </h3>
            <p>
              A negative log₂(x) means x lies strictly between 0 and 1. For example, log₂(0.25) = log₂(2⁻²) = -2. In
              information theory and machine learning cross-entropy loss, taking −log₂(p) flips that negative value
              into positive bits of information surprise.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. What is the difference between log₂(x) and log₁₀(x)?
            </h3>
            <p>
              log₂(x) counts factors of 2 (doublings), whereas log₁₀(x) counts factors of 10 (decimal digits). They are
              always proportional by a constant factor: log₂(x) = log₁₀(x) ÷ log₁₀(2) ≈ 3.321928 × log₁₀(x).
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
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
