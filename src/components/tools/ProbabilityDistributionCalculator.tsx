import { useState, useMemo } from 'react';

type DistType = 'binomial' | 'poisson' | 'normal';

interface PresetScenario {
  label: string;
  dist: DistType;
  n: string;
  p: string;
  lambda: string;
  mu: string;
  sigma: string;
  k: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Coin Flips (Binomial)',
    dist: 'binomial',
    n: '10',
    p: '0.5',
    lambda: '6',
    mu: '100',
    sigma: '15',
    k: '6',
  },
  {
    label: 'Quality Batch (Binomial)',
    dist: 'binomial',
    n: '40',
    p: '0.05',
    lambda: '6',
    mu: '100',
    sigma: '15',
    k: '3',
  },
  {
    label: 'Hourly Calls (Poisson)',
    dist: 'poisson',
    n: '10',
    p: '0.5',
    lambda: '6',
    mu: '100',
    sigma: '15',
    k: '4',
  },
  {
    label: 'Standard Score (Normal)',
    dist: 'normal',
    n: '10',
    p: '0.5',
    lambda: '6',
    mu: '100',
    sigma: '15',
    k: '115',
  },
];

const BUILD_PROMPT = `Build a single-file React + TypeScript component named ProbabilityDistributionCalculator.tsx using Tailwind CSS and React hooks (useState, useMemo) with zero external local imports.

Requirements:
1. Distribution Modes & Presets: Support Binomial (n, p), Poisson (λ), and Normal (μ, σ) distributions with a segmented mode selector, 4 one-click presets, and a Reset button.
2. Numerical Engine:
   - Use log-gamma computation for numerically stable Binomial PMF/CDF and Poisson PMF/CDF even at larger trial counts.
   - Use an accurate erf approximation for Normal CDF P(X <= x), P(X >= x), z-score, and PDF density f(x).
   - Compute and display P(X = k), P(X <= k), P(X >= k), Mean (μ), Variance (σ²), and Standard Deviation (σ).
3. Visual Chart & Probability Breakdown:
   - Render an SVG bar chart for discrete Binomial/Poisson distributions (highlighting k, <= k, and > k) or an SVG bell curve with shaded cumulative area for Normal distributions.
   - Include a proportional probability split bar separating P(X < k), P(X = k), and P(X > k) and a step-by-step formula trace.
4. SEO Educational Article & Copy Box:
   - Do not render an <h1> tag, header navbar, or footer inside the component. Start sections with <h2> and <h3>.
   - Below the calculator, include a 1,300+ word guide covering an AEO direct answer, step-by-step formulas, 3 worked examples, a GEO comparison table, common pitfalls, 7 FAQs, and this copyable English prompt section with a Copy Prompt button.`;

function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zAdj = z - 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (zAdj + i);
  }
  const t = zAdj + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zAdj + 0.5) * Math.log(t) - t + Math.log(x);
}

function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t);
  const y = 1 - poly * Math.exp(-ax * ax);
  return sign * y;
}

function binomialPmf(n: number, p: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  const logCoeff = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  return Math.exp(logCoeff + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

function poissonPmf(lambda: number, k: number): number {
  if (k < 0 || lambda <= 0) return 0;
  return Math.exp(k * Math.log(lambda) - lambda - logGamma(k + 1));
}

function fmtProb(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  if (v < 0.0001) return v.toExponential(4);
  return Number(v.toFixed(6)).toString();
}

function fmtPct(v: number): string {
  if (!Number.isFinite(v)) return '—';
  return `${(v * 100).toFixed(2)}%`;
}

function fmtStat(v: number): string {
  if (!Number.isFinite(v)) return '—';
  return Number(v.toFixed(4)).toString();
}

export default function ProbabilityDistributionCalculator() {
  const [dist, setDist] = useState<DistType>('binomial');
  const [nStr, setNStr] = useState<string>('10');
  const [pStr, setPStr] = useState<string>('0.5');
  const [lambdaStr, setLambdaStr] = useState<string>('6');
  const [muStr, setMuStr] = useState<string>('100');
  const [sigmaStr, setSigmaStr] = useState<string>('15');
  const [kStr, setKStr] = useState<string>('6');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const calc = useMemo(() => {
    const kVal = Number(kStr);
    const steps: string[] = [];

    if (dist === 'binomial') {
      const n = Math.floor(Number(nStr));
      const p = Number(pStr);
      const k = Math.floor(kVal);
      if (
        !Number.isFinite(n) ||
        !Number.isFinite(p) ||
        !Number.isFinite(kVal) ||
        n < 1 ||
        n > 1000 ||
        p < 0 ||
        p > 1 ||
        k < 0 ||
        k > n
      ) {
        return {
          valid: false,
          error: 'Enter integer n (1–1000), probability p (0–1), and integer k (0–n).',
          pEq: 0,
          pLe: 0,
          pGe: 0,
          mean: 0,
          variance: 0,
          stdDev: 0,
          extraLabel: '',
          extraValue: '',
          bars: [] as Array<{ x: number; p: number }>,
          steps: ['Check parameter bounds: 1 <= n <= 1000, 0 <= p <= 1, and 0 <= k <= n.'],
        };
      }

      const pEq = binomialPmf(n, p, k);
      let pLe = 0;
      for (let i = 0; i <= k; i++) {
        pLe += binomialPmf(n, p, i);
      }
      pLe = Math.min(1, Math.max(0, pLe));
      const pLess = k > 0 ? Math.max(0, pLe - pEq) : 0;
      const pGe = Math.min(1, Math.max(0, 1 - pLess));

      const mean = n * p;
      const variance = n * p * (1 - p);
      const stdDev = Math.sqrt(variance);

      const startBar = Math.max(0, Math.min(k - 6, Math.floor(mean - 3.5 * Math.max(1, stdDev))));
      const endBar = Math.min(n, Math.max(startBar + 14, k + 6, Math.ceil(mean + 3.5 * Math.max(1, stdDev))));
      const bars: Array<{ x: number; p: number }> = [];
      for (let i = startBar; i <= endBar; i++) {
        bars.push({ x: i, p: binomialPmf(n, p, i) });
      }

      steps.push(`1. Binomial parameters: n = ${n} trials, p = ${p}, target k = ${k}.`);
      steps.push(`2. Exact PMF: P(X = ${k}) = C(${n}, ${k}) · ${p}^${k} · ${fmtStat(1 - p)}^${n - k} = ${fmtProb(pEq)}.`);
      steps.push(`3. Cumulative left tail: P(X <= ${k}) = Σ P(X = i) for i = 0..${k} = ${fmtProb(pLe)}.`);
      steps.push(`4. Upper tail: P(X >= ${k}) = 1 - P(X <= ${k - 1}) = ${fmtProb(pGe)}.`);
      steps.push(`5. Moments: μ = np = ${fmtStat(mean)}, σ² = np(1 - p) = ${fmtStat(variance)}, σ = ${fmtStat(stdDev)}.`);

      return {
        valid: true,
        error: '',
        pEq,
        pLe,
        pGe,
        mean,
        variance,
        stdDev,
        extraLabel: 'P(X > k)',
        extraValue: fmtProb(Math.max(0, 1 - pLe)),
        bars,
        kTarget: k,
        steps,
      };
    }

    if (dist === 'poisson') {
      const lambda = Number(lambdaStr);
      const k = Math.floor(kVal);
      if (
        !Number.isFinite(lambda) ||
        !Number.isFinite(kVal) ||
        lambda <= 0 ||
        lambda > 500 ||
        k < 0 ||
        k > 1000
      ) {
        return {
          valid: false,
          error: 'Enter rate λ (> 0 to 500) and integer k (0 to 1000).',
          pEq: 0,
          pLe: 0,
          pGe: 0,
          mean: 0,
          variance: 0,
          stdDev: 0,
          extraLabel: '',
          extraValue: '',
          bars: [] as Array<{ x: number; p: number }>,
          steps: ['Check parameter bounds: 0 < λ <= 500 and integer k >= 0.'],
        };
      }

      const pEq = poissonPmf(lambda, k);
      let pLe = 0;
      for (let i = 0; i <= k; i++) {
        pLe += poissonPmf(lambda, i);
      }
      pLe = Math.min(1, Math.max(0, pLe));
      const pLess = k > 0 ? Math.max(0, pLe - pEq) : 0;
      const pGe = Math.min(1, Math.max(0, 1 - pLess));

      const mean = lambda;
      const variance = lambda;
      const stdDev = Math.sqrt(lambda);

      const startBar = Math.max(0, Math.min(k - 5, Math.floor(lambda - 3.5 * Math.max(1, stdDev))));
      const endBar = Math.max(startBar + 14, k + 5, Math.ceil(lambda + 3.5 * Math.max(1, stdDev)));
      const bars: Array<{ x: number; p: number }> = [];
      for (let i = startBar; i <= endBar; i++) {
        bars.push({ x: i, p: poissonPmf(lambda, i) });
      }

      steps.push(`1. Poisson parameters: rate λ = ${lambda}, target count k = ${k}.`);
      steps.push(`2. Exact PMF: P(X = ${k}) = (e^(-${lambda}) · ${lambda}^${k}) / ${k}! = ${fmtProb(pEq)}.`);
      steps.push(`3. Cumulative probability: P(X <= ${k}) = ${fmtProb(pLe)}.`);
      steps.push(`4. Upper tail: P(X >= ${k}) = 1 - P(X <= ${k - 1}) = ${fmtProb(pGe)}.`);
      steps.push(`5. Moments: μ = λ = ${fmtStat(mean)}, σ² = λ = ${fmtStat(variance)}, σ = √λ = ${fmtStat(stdDev)}.`);

      return {
        valid: true,
        error: '',
        pEq,
        pLe,
        pGe,
        mean,
        variance,
        stdDev,
        extraLabel: 'P(X > k)',
        extraValue: fmtProb(Math.max(0, 1 - pLe)),
        bars,
        kTarget: k,
        steps,
      };
    }

    const mu = Number(muStr);
    const sigma = Number(sigmaStr);
    if (!Number.isFinite(mu) || !Number.isFinite(sigma) || !Number.isFinite(kVal) || sigma <= 0) {
      return {
        valid: false,
        error: 'Enter finite mean μ, positive standard deviation σ (> 0), and target x.',
        pEq: 0,
        pLe: 0,
        pGe: 0,
        mean: 0,
        variance: 0,
        stdDev: 0,
        extraLabel: '',
        extraValue: '',
        bars: [] as Array<{ x: number; p: number }>,
        steps: ['Standard deviation σ must be strictly greater than 0.'],
      };
    }

    const z = (kVal - mu) / sigma;
    const pdf = Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
    const pLe = Math.min(1, Math.max(0, 0.5 * (1 + erfApprox(z / Math.SQRT2))));
    const pGe = Math.min(1, Math.max(0, 1 - pLe));
    const variance = sigma * sigma;

    steps.push(`1. Normal parameters: μ = ${mu}, σ = ${sigma}, target x = ${kVal}.`);
    steps.push(`2. Z-score standardization: z = (${kVal} - ${mu}) / ${sigma} = ${fmtStat(z)}.`);
    steps.push(`3. Continuous point mass P(X = ${kVal}) = 0; PDF height f(${kVal}) = ${fmtProb(pdf)}.`);
    steps.push(`4. Left-tail CDF: P(X <= ${kVal}) = Φ(${fmtStat(z)}) = ${fmtProb(pLe)}.`);
    steps.push(`5. Right-tail probability: P(X >= ${kVal}) = 1 - P(X <= ${kVal}) = ${fmtProb(pGe)}.`);

    return {
      valid: true,
      error: '',
      pEq: 0,
      pLe,
      pGe,
      mean: mu,
      variance,
      stdDev: sigma,
      extraLabel: 'PDF f(x) & Z-Score',
      extraValue: `${fmtProb(pdf)} (z = ${fmtStat(z)})`,
      bars: [] as Array<{ x: number; p: number }>,
      kTarget: kVal,
      mu,
      sigma,
      steps,
    };
  }, [dist, nStr, pStr, lambdaStr, muStr, sigmaStr, kStr]);

  const normalSvg = useMemo(() => {
    if (dist !== 'normal' || !calc.valid || calc.sigma === undefined || calc.mu === undefined) {
      return null;
    }
    const { mu, sigma, kTarget } = calc;
    const xMin = mu - 4 * sigma;
    const xMax = mu + 4 * sigma;
    const w = 520;
    const h = 190;
    const padX = 24;
    const padY = 20;

    const sx = (x: number) => padX + ((x - xMin) / (xMax - xMin)) * (w - 2 * padX);
    const maxPdf = 1 / (sigma * Math.sqrt(2 * Math.PI));
    const sy = (y: number) => h - padY - (y / maxPdf) * (h - 2 * padY);

    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 120; i++) {
      const xv = xMin + (i / 120) * (xMax - xMin);
      const zv = (xv - mu) / sigma;
      const yv = Math.exp(-0.5 * zv * zv) / (sigma * Math.sqrt(2 * Math.PI));
      pts.push({ x: xv, y: yv });
    }

    const lineD = pts
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(2)} ${sy(pt.y).toFixed(2)}`)
      .join(' ');

    const clampedK = Math.min(xMax, Math.max(xMin, kTarget));
    const shadedPts = pts.filter((pt) => pt.x <= clampedK);
    const kZv = (clampedK - mu) / sigma;
    const kYv = Math.exp(-0.5 * kZv * kZv) / (sigma * Math.sqrt(2 * Math.PI));
    shadedPts.push({ x: clampedK, y: kYv });

    const areaD =
      shadedPts.length > 1
        ? `M ${sx(shadedPts[0].x).toFixed(2)} ${sy(0).toFixed(2)} ` +
          shadedPts.map((pt) => `L ${sx(pt.x).toFixed(2)} ${sy(pt.y).toFixed(2)}`).join(' ') +
          ` L ${sx(clampedK).toFixed(2)} ${sy(0).toFixed(2)} Z`
        : '';

    return {
      w,
      h,
      baseY: sy(0),
      lineD,
      areaD,
      kX: sx(clampedK),
      kY: sy(kYv),
    };
  }, [dist, calc]);

  const applyPreset = (p: PresetScenario) => {
    setDist(p.dist);
    setNStr(p.n);
    setPStr(p.p);
    setLambdaStr(p.lambda);
    setMuStr(p.mu);
    setSigmaStr(p.sigma);
    setKStr(p.k);
  };

  const resetAll = () => {
    applyPreset(PRESETS[0]);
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

  const pLessPct = calc.valid ? Math.max(0, calc.pLe - calc.pEq) * 100 : 0;
  const pEqPct = calc.valid ? calc.pEq * 100 : 0;
  const pGreaterPct = calc.valid ? Math.max(0, 1 - calc.pLe) * 100 : 0;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-10 text-slate-900">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Probability Distribution &amp; Cumulative Odds Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Compute exact point, left-tail, and right-tail probabilities across Binomial, Poisson, and Normal models.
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(['binomial', 'poisson', 'normal'] as DistType[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDist(mode)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  dist === mode
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode === 'binomial'
                  ? 'Binomial (n, p)'
                  : mode === 'poisson'
                    ? 'Poisson (λ)'
                    : 'Normal (μ, σ)'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Presets:</span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-700 hover:text-sky-800 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            {dist === 'binomial' && (
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Trials (n)</span>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    step="1"
                    value={nStr}
                    onChange={(e) => setNStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Prob (p)</span>
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    value={pStr}
                    onChange={(e) => setPStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Target (k)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={kStr}
                    onChange={(e) => setKStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
              </div>
            )}

            {dist === 'poisson' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Mean Rate (λ)</span>
                  <input
                    type="number"
                    min="0.01"
                    max="500"
                    step="any"
                    value={lambdaStr}
                    onChange={(e) => setLambdaStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Events (k)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={kStr}
                    onChange={(e) => setKStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
              </div>
            )}

            {dist === 'normal' && (
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Mean (μ)</span>
                  <input
                    type="number"
                    step="any"
                    value={muStr}
                    onChange={(e) => setMuStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Std Dev (σ)</span>
                  <input
                    type="number"
                    min="0.0001"
                    step="any"
                    value={sigmaStr}
                    onChange={(e) => setSigmaStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">Value (x)</span>
                  <input
                    type="number"
                    step="any"
                    value={kStr}
                    onChange={(e) => setKStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
              </div>
            )}

            {!calc.valid && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {calc.error}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Distribution Moments
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums">
                <div>
                  <div className="text-xs text-slate-500">Mean (μ)</div>
                  <div className="text-sm font-semibold text-slate-900">
                    {calc.valid ? fmtStat(calc.mean) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Variance (σ²)</div>
                  <div className="text-sm font-semibold text-slate-900">
                    {calc.valid ? fmtStat(calc.variance) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Std Dev (σ)</div>
                  <div className="text-sm font-semibold text-slate-900">
                    {calc.valid ? fmtStat(calc.stdDev) : '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Step-by-Step Probability Trace
              </h3>
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700 font-mono">
                {calc.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">
                  {dist === 'normal' ? 'P(X = x)' : 'P(X = k)'}
                </div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-sky-900">
                  {calc.valid ? fmtProb(calc.pEq) : '—'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {calc.valid
                    ? dist === 'normal'
                      ? 'Continuous point = 0'
                      : fmtPct(calc.pEq)
                    : ''}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">
                  {dist === 'normal' ? 'P(X ≤ x)' : 'P(X ≤ k)'}
                </div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                  {calc.valid ? fmtProb(calc.pLe) : '—'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {calc.valid ? fmtPct(calc.pLe) : ''}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">
                  {dist === 'normal' ? 'P(X ≥ x)' : 'P(X ≥ k)'}
                </div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                  {calc.valid ? fmtProb(calc.pGe) : '—'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {calc.valid ? fmtPct(calc.pGe) : ''}
                </div>
              </div>
            </div>

            {calc.valid && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-medium text-slate-800">Cumulative Probability Split</span>
                  <span className="font-mono">{calc.extraLabel}: {calc.extraValue}</span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${pLessPct}%` }}
                    className="bg-sky-700 transition-all duration-150"
                    title={`P(X < k): ${pLessPct.toFixed(2)}%`}
                  />
                  {pEqPct > 0 && (
                    <div
                      style={{ width: `${pEqPct}%` }}
                      className="bg-amber-500 transition-all duration-150"
                      title={`P(X = k): ${pEqPct.toFixed(2)}%`}
                    />
                  )}
                  <div
                    style={{ width: `${pGreaterPct}%` }}
                    className="bg-slate-300 transition-all duration-150"
                    title={`P(X > k): ${pGreaterPct.toFixed(2)}%`}
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600 font-mono">
                  <span>Left (&lt; {kStr}): {pLessPct.toFixed(2)}%</span>
                  {dist !== 'normal' && <span>Exact (= {kStr}): {pEqPct.toFixed(2)}%</span>}
                  <span>Right (&gt; {kStr}): {pGreaterPct.toFixed(2)}%</span>
                </div>
              </div>
            )}

            {calc.valid && dist !== 'normal' && calc.bars.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-medium text-slate-800">Probability Mass Chart</span>
                  <span>Target k highlighted in amber; left tail in blue</span>
                </div>
                {(() => {
                  const maxP = Math.max(...calc.bars.map((b) => b.p), 0.01);
                  const w = 520;
                  const h = 185;
                  const padX = 24;
                  const padY = 24;
                  const barSlot = (w - 2 * padX) / calc.bars.length;
                  const barW = Math.max(4, barSlot * 0.7);
                  return (
                    <svg
                      viewBox={`0 0 ${w} ${h}`}
                      className="w-full h-48 rounded bg-slate-50 border border-slate-100"
                      role="img"
                      aria-label="Discrete probability mass bar chart"
                    >
                      <line
                        x1={padX}
                        x2={w - padX}
                        y1={h - padY}
                        y2={h - padY}
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />
                      {calc.bars.map((bar, idx) => {
                        const bh = ((bar.p / maxP) * (h - padY - 18));
                        const xPos = padX + idx * barSlot + (barSlot - barW) / 2;
                        const yPos = h - padY - bh;
                        const isTarget = bar.x === calc.kTarget;
                        const isLeft = bar.x < (calc.kTarget ?? 0);
                        return (
                          <g key={bar.x}>
                            <rect
                              x={xPos}
                              y={yPos}
                              width={barW}
                              height={Math.max(1, bh)}
                              rx="2"
                              fill={isTarget ? '#D97706' : isLeft ? '#0F4C81' : '#94A3B8'}
                            />
                            {calc.bars.length <= 22 && (
                              <text
                                x={xPos + barW / 2}
                                y={h - 8}
                                textAnchor="middle"
                                className="fill-slate-600 text-[9px] font-mono"
                              >
                                {bar.x}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  );
                })()}
              </div>
            )}

            {normalSvg && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-medium text-slate-800">Normal Bell Curve &amp; Cumulative Area</span>
                  <span>Shaded region equals P(X ≤ x)</span>
                </div>
                <svg
                  viewBox={`0 0 ${normalSvg.w} ${normalSvg.h}`}
                  className="w-full h-48 rounded bg-slate-50 border border-slate-100"
                  role="img"
                  aria-label="Normal distribution curve with shaded cumulative area"
                >
                  {normalSvg.areaD && (
                    <path d={normalSvg.areaD} fill="#0F4C81" fillOpacity="0.22" />
                  )}
                  <line
                    x1={16}
                    x2={normalSvg.w - 16}
                    y1={normalSvg.baseY}
                    y2={normalSvg.baseY}
                    stroke="#94A3B8"
                    strokeWidth="1"
                  />
                  <path d={normalSvg.lineD} fill="none" stroke="#0F4C81" strokeWidth="2.25" />
                  <line
                    x1={normalSvg.kX}
                    x2={normalSvg.kX}
                    y1={normalSvg.kY}
                    y2={normalSvg.baseY}
                    stroke="#D97706"
                    strokeWidth="1.75"
                    strokeDasharray="3 3"
                  />
                  <circle cx={normalSvg.kX} cy={normalSvg.kY} r="4" fill="#D97706" />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1,300+ Word Search-Driven Guide + 7 FAQs + Copyable End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-9 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            How Does a Probability Distribution Calculator Compute P(X = k), CDF, and Moments?
          </h2>
          <p>
            A probability distribution calculator evaluates how likelihood spreads across discrete counts or continuous intervals using exact probability mass functions (PMF) for Binomial and Poisson models and cumulative density integration (CDF) for Normal distributions. It instantly returns <span className="font-mono text-slate-900">P(X = k)</span>, <span className="font-mono text-slate-900">P(X ≤ k)</span>, <span className="font-mono text-slate-900">P(X ≥ k)</span>, mean <span className="font-mono text-slate-900">μ</span>, variance <span className="font-mono text-slate-900">σ²</span>, and standard deviation <span className="font-mono text-slate-900">σ</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How Each Probability Distribution Calculation Works Step by Step
          </h2>
          <p>
            Choosing the right probability model depends on whether your variable counts finite successes, counts random arrivals over time or space, or measures a continuous quantity clustered symmetrically around an average. Each model follows distinct mathematical rules for point probabilities and cumulative tails.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            1. Binomial Distribution: Fixed Independent Trials (n, p)
          </h3>
          <p>
            The Binomial distribution models the number of successes <span className="font-mono">k</span> in <span className="font-mono">n</span> independent yes/no trials where every trial shares success probability <span className="font-mono">p</span>. Its point probability is <span className="font-mono">P(X = k) = C(n, k) · pᵏ · (1 - p)ⁿ⁻ᵏ</span>. Because direct factorials overflow standard floating-point arithmetic above <span className="font-mono">n = 170</span>, this calculator computes log-gamma factorials in logarithmic space before exponentiating, preserving precision up to <span className="font-mono">n = 1,000</span>. Cumulative probabilities sum individual terms from <span className="font-mono">0</span> to <span className="font-mono">k</span>, while moments satisfy <span className="font-mono">μ = np</span> and <span className="font-mono">σ² = np(1 - p)</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            2. Poisson Distribution: Event Arrivals Over Time or Space (λ)
          </h3>
          <p>
            When events occur independently at a constant average rate <span className="font-mono">λ</span> per interval without an upper cap on trials, the Poisson distribution gives <span className="font-mono">P(X = k) = (e⁻^λ · λᵏ) / k!</span>. Both the mean and variance equal the rate parameter (<span className="font-mono">μ = σ² = λ</span>), and the standard deviation is <span className="font-mono">σ = √λ</span>. Computing <span className="font-mono">P(X ≤ k)</span> sums discrete event counts from <span className="font-mono">0</span> through <span className="font-mono">k</span>, and <span className="font-mono">P(X ≥ k)</span> equals <span className="font-mono">1 - P(X ≤ k - 1)</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            3. Normal Distribution: Continuous Bell Curve Standardization (μ, σ)
          </h3>
          <p>
            For continuous measurements like test scores, manufacturing tolerances, or daily returns, the Normal distribution standardizes any input <span className="font-mono">x</span> into a z-score <span className="font-mono">z = (x - μ) / σ</span>. Because the probability of hitting any exact continuous point is zero (<span className="font-mono">P(X = x) = 0</span>), meaningful probabilities describe intervals: <span className="font-mono">P(X ≤ x) = 0.5 · [1 + erf(z / √2)]</span> gives the left-tail area, and <span className="font-mono">P(X ≥ x) = 1 - P(X ≤ x)</span> gives the right-tail exceedance area.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-base font-semibold text-slate-900">
            Example 1 (Beginner — Binomial Coin Flips): n = 10, p = 0.5, k = 6
          </h3>
          <p>
            Suppose you flip a fair coin 10 times and want the odds of getting exactly 6 heads, at most 6 heads, or at least 6 heads. Using <span className="font-mono">C(10, 6) = 210</span>, the exact probability is <span className="font-mono">P(X = 6) = 210 · (0.5)⁶ · (0.5)⁴ = 210 / 1024 ≈ 0.205078</span> (20.51%). Summing <span className="font-mono">i = 0</span> through <span className="font-mono">6</span> yields <span className="font-mono">P(X ≤ 6) ≈ 0.828125</span> (82.81%), leaving <span className="font-mono">P(X ≥ 6) = 1 - P(X ≤ 5) ≈ 0.376953</span> (37.70%). The expected count is <span className="font-mono">μ = 5</span> heads with standard deviation <span className="font-mono">σ = √2.5 ≈ 1.5811</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 2 (Intermediate — Poisson Support Desk Volume): λ = 6, k = 4
          </h3>
          <p>
            A technical support queue averages <span className="font-mono">λ = 6</span> incoming calls per hour. To find the chance of receiving at most 4 calls in the next hour, compute <span className="font-mono">P(X = 4) = (e⁻⁶ · 6⁴) / 4! ≈ 0.133853</span> (13.39%). Adding <span className="font-mono">P(X = 0)</span> through <span className="font-mono">P(X = 4)</span> produces <span className="font-mono">P(X ≤ 4) ≈ 0.285057</span> (28.51%), while <span className="font-mono">P(X ≥ 4) = 1 - P(X ≤ 3) ≈ 0.848796</span> (84.88%). Here mean and variance both equal <span className="font-mono">6</span>, and <span className="font-mono">σ = √6 ≈ 2.4495</span> calls per hour.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 3 (Advanced — Normal Aptitude Score Percentile): μ = 100, σ = 15, x = 115
          </h3>
          <p>
            On a standardized assessment with <span className="font-mono">μ = 100</span> and <span className="font-mono">σ = 15</span>, a candidate scoring <span className="font-mono">x = 115</span> sits exactly one standard deviation above the mean (<span className="font-mono">z = (115 - 100) / 15 = 1.0</span>). Evaluating the cumulative normal integral gives <span className="font-mono">P(X ≤ 115) ≈ 0.841345</span> (84.13th percentile), meaning only <span className="font-mono">P(X ≥ 115) ≈ 0.158655</span> (15.87%) of scores match or exceed 115. The variance is <span className="font-mono">σ² = 225</span> and the probability density at <span className="font-mono">x = 115</span> is <span className="font-mono">f(115) ≈ 0.016131</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Probability Distribution Formulas &amp; Properties Comparison Table
          </h2>
          <p>
            Compare the support domain, parameters, mean, variance, and probability rules across Binomial, Poisson, and Normal models in one quick-reference matrix.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5 font-semibold">Distribution</th>
                  <th className="px-4 py-2.5 font-semibold">Type &amp; Support</th>
                  <th className="px-4 py-2.5 font-semibold">Mean (μ)</th>
                  <th className="px-4 py-2.5 font-semibold">Variance (σ²)</th>
                  <th className="px-4 py-2.5 font-semibold">Primary Formula</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Binomial (n, p)</td>
                  <td className="px-4 py-2.5">Discrete: 0, 1, …, n</td>
                  <td className="px-4 py-2.5 font-mono">n · p</td>
                  <td className="px-4 py-2.5 font-mono">n · p · (1 - p)</td>
                  <td className="px-4 py-2.5 font-mono">C(n, k) pᵏ (1 - p)ⁿ⁻ᵏ</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Poisson (λ)</td>
                  <td className="px-4 py-2.5">Discrete: 0, 1, 2, …</td>
                  <td className="px-4 py-2.5 font-mono">λ</td>
                  <td className="px-4 py-2.5 font-mono">λ</td>
                  <td className="px-4 py-2.5 font-mono">e⁻^λ λᵏ / k!</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Normal (μ, σ)</td>
                  <td className="px-4 py-2.5">Continuous: (-∞, +∞)</td>
                  <td className="px-4 py-2.5 font-mono">μ</td>
                  <td className="px-4 py-2.5 font-mono">σ²</td>
                  <td className="px-4 py-2.5 font-mono">Φ((x - μ) / σ)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Common Mistakes, Boundary Rules &amp; Verification Checks
          </h2>
          <h3 className="text-base font-semibold text-slate-900">
            Off-by-One Errors Between P(X ≥ k) and 1 - P(X ≤ k)
          </h3>
          <p>
            In discrete distributions like Binomial and Poisson, <span className="font-mono">P(X ≥ k)</span> includes <span className="font-mono">k</span> itself. Therefore, <span className="font-mono">P(X ≥ k)</span> does NOT equal <span className="font-mono">1 - P(X ≤ k)</span>; instead it equals <span className="font-mono">1 - P(X ≤ k - 1)</span> (or <span className="font-mono">1 - P(X ≤ k) + P(X = k)</span>). Subtracting <span className="font-mono">P(X ≤ k)</span> gives <span className="font-mono">P(X &gt; k)</span>, which excludes <span className="font-mono">k</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Confusing Normal PDF Density f(x) with Point Probability P(X = x)
          </h3>
          <p>
            For a continuous Normal variable, plugging <span className="font-mono">x</span> into the bell curve equation returns the probability density height <span className="font-mono">f(x)</span>, which can even exceed 1 when <span className="font-mono">σ &lt; 0.3989</span>. Probability on a continuous distribution comes exclusively from area under the curve over an interval, so <span className="font-mono">P(X = x) = 0</span> and <span className="font-mono">P(X ≤ x) + P(X ≥ x) = 1</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Choosing Poisson vs. Binomial When n Is Large and p Is Small
          </h3>
          <p>
            When <span className="font-mono">n ≥ 50</span> and <span className="font-mono">p ≤ 0.05</span> with a fixed expected count <span className="font-mono">λ = np</span>, Poisson closely approximates Binomial. However, whenever exact trial count <span className="font-mono">n</span> and probability <span className="font-mono">p</span> are known, computing the exact Binomial model avoids approximation drift in upper tails.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Frequently Asked Questions About Probability Distributions
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What does a probability distribution calculator do?
              </h3>
              <p className="mt-1">
                A probability distribution calculator computes exact outcome likelihoods (<span className="font-mono">P(X = k)</span>), cumulative left-tail probabilities (<span className="font-mono">P(X ≤ k)</span>), right-tail probabilities (<span className="font-mono">P(X ≥ k)</span>), mean, variance, and standard deviation from distribution parameters like <span className="font-mono">(n, p)</span>, <span className="font-mono">λ</span>, or <span className="font-mono">(μ, σ)</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. When should I use Binomial vs. Poisson distribution?
              </h3>
              <p className="mt-1">
                Use Binomial when you run a known finite number of independent trials <span className="font-mono">n</span> with success chance <span className="font-mono">p</span> per trial (such as 20 coin tosses or 50 inspected parts). Use Poisson when counting random events arriving over continuous time or space with an average rate <span className="font-mono">λ</span> and no fixed upper trial limit.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why is P(X = x) equal to 0 for a Normal distribution?
              </h3>
              <p className="mt-1">
                Because a Normal distribution spans uncountably infinite real values, the area of a single vertical line segment of zero width is zero. Probabilities for Normal variables are always evaluated over intervals such as <span className="font-mono">P(X ≤ x)</span> or <span className="font-mono">P(a ≤ X ≤ b)</span>, while <span className="font-mono">f(x)</span> measures relative density height.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How do I calculate P(a ≤ X ≤ b) using this calculator?
              </h3>
              <p className="mt-1">
                For Normal distributions, compute <span className="font-mono">P(X ≤ b)</span> and subtract <span className="font-mono">P(X ≤ a)</span>. For discrete Binomial or Poisson models, compute <span className="font-mono">P(X ≤ b)</span> and subtract <span className="font-mono">P(X ≤ a - 1)</span> so that the lower integer endpoint <span className="font-mono">a</span> remains included in the interval.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What is the difference between variance and standard deviation?
              </h3>
              <p className="mt-1">
                Variance (<span className="font-mono">σ²</span>) measures average squared deviation from the mean, expressed in squared units. Standard deviation (<span className="font-mono">σ = √σ²</span>) takes the positive square root so dispersion shares the exact same unit as your original data, making it directly comparable to the mean <span className="font-mono">μ</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Can Poisson rate λ be a decimal number?
              </h3>
              <p className="mt-1">
                Yes. The average arrival rate <span className="font-mono">λ</span> can be any positive real number, such as <span className="font-mono">2.4</span> customers per minute or <span className="font-mono">0.75</span> defects per square meter, even though the observed event count <span className="font-mono">k</span> must be a non-negative integer (<span className="font-mono">0, 1, 2, …</span>).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How accurate is the Normal cumulative probability approximation?
              </h3>
              <p className="mt-1">
                This calculator evaluates the error function <span className="font-mono">erf(z / √2)</span> using a seventh-order rational-exponential approximation accurate to better than <span className="font-mono">1.5 × 10⁻⁷</span> across the entire real line, matching standard statistical z-tables to at least six decimal places.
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
