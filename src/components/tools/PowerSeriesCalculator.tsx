import { useState, useMemo } from 'react';

type SeriesType = 'geometric' | 'exponential' | 'sine' | 'cosine' | 'custom';
type PowerSeriesViewTab = 'chart' | 'terms' | 'steps';

interface SeriesPreset {
  id: string;
  label: string;
  seriesType: SeriesType;
  centerA: string;
  evalX: string;
  termsN: number;
  customCoeffs: string;
}

interface SeriesTermRow {
  n: number;
  coeff: number;
  powerFactor: number;
  termValue: number;
  partialSum: number;
}

interface PowerSeriesAnalysis {
  valid: boolean;
  error?: string;
  seriesName: string;
  formulaLabel: string;
  radiusLabel: string;
  intervalLabel: string;
  withinRadius: boolean;
  partialSum: number;
  exactValue: number | null;
  absError: number | null;
  lastTermMag: number;
  rows: SeriesTermRow[];
}

const SERIES_PRESETS: SeriesPreset[] = [
  {
    id: 'exp',
    label: 'Exponential e^x (x = 1)',
    seriesType: 'exponential',
    centerA: '0',
    evalX: '1',
    termsN: 8,
    customCoeffs: '1, 1, 0.5, 0.166667, 0.041667',
  },
  {
    id: 'geom',
    label: 'Geometric 1/(1 - x) (x = 0.5)',
    seriesType: 'geometric',
    centerA: '0',
    evalX: '0.5',
    termsN: 10,
    customCoeffs: '1, 1, 1, 1, 1, 1',
  },
  {
    id: 'sine',
    label: 'Sine sin(x) (x = 1.0472)',
    seriesType: 'sine',
    centerA: '0',
    evalX: '1.047198',
    termsN: 7,
    customCoeffs: '0, 1, 0, -0.166667, 0, 0.008333',
  },
  {
    id: 'cosine',
    label: 'Cosine cos(x) (x = 0.5)',
    seriesType: 'cosine',
    centerA: '0',
    evalX: '0.5',
    termsN: 6,
    customCoeffs: '1, 0, -0.5, 0, 0.041667',
  },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Power Series Calculator component styled with Tailwind CSS in an editorial-utility style (cobalt blue accents on crisp slate surfaces, tabular numerals, hairline borders, zero pill badges or thick left borders). Evaluate sum_{n=0}^{N-1} c_n (x - a)^n for center a, evaluation point x, and term count N (1 to 12). Support 5 series modes—Geometric 1/(1-x), Exponential e^x, Sine sin(x), Cosine cos(x), and Custom Coefficient List—plus 4 one-click presets. Display the partial sum S_N(x), radius of convergence R, interval of convergence, exact closed-form value and truncation error where applicable, and switchable views for a partial-sum convergence SVG chart, term-by-term table, and step-by-step evaluation trace. Below the workspace, include a complete 1,300+ word SEO/GEO/AEO/SXO guide with 3 worked examples, a reference benchmark table, 7 detailed FAQs, and a copyable prompt box.`;

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function fmt(n: number, decimals = 6): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

export default function PowerSeriesCalculator() {
  const [seriesType, setSeriesType] = useState<SeriesType>('exponential');
  const [centerA, setCenterA] = useState<string>('0');
  const [evalX, setEvalX] = useState<string>('1');
  const [termsN, setTermsN] = useState<number>(8);
  const [customCoeffs, setCustomCoeffs] = useState<string>('1, 1, 0.5, 0.166667, 0.041667, 0.008333');
  const [activePreset, setActivePreset] = useState<string>('exp');
  const [activeView, setActiveView] = useState<PowerSeriesViewTab>('chart');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: SeriesPreset) => {
    setActivePreset(preset.id);
    setSeriesType(preset.seriesType);
    setCenterA(preset.centerA);
    setEvalX(preset.evalX);
    setTermsN(preset.termsN);
    setCustomCoeffs(preset.customCoeffs);
  };

  const analysis = useMemo<PowerSeriesAnalysis>(() => {
    const a = parseFloat(centerA);
    const x = parseFloat(evalX);
    if (!Number.isFinite(a) || !Number.isFinite(x)) {
      return {
        valid: false,
        error: 'Center a and evaluation point x must be valid finite real numbers.',
        seriesName: '',
        formulaLabel: '',
        radiusLabel: '',
        intervalLabel: '',
        withinRadius: false,
        partialSum: 0,
        exactValue: null,
        absError: null,
        lastTermMag: 0,
        rows: [],
      };
    }

    const dx = x - a;
    let parsedCustom: number[] = [];
    if (seriesType === 'custom') {
      const tokens = customCoeffs
        .trim()
        .split(/[\s,;]+/)
        .filter((t) => t.length > 0);
      if (tokens.length === 0) {
        return {
          valid: false,
          error: 'Enter at least one numerical coefficient c₀, c₁, … for custom mode.',
          seriesName: '',
          formulaLabel: '',
          radiusLabel: '',
          intervalLabel: '',
          withinRadius: false,
          partialSum: 0,
          exactValue: null,
          absError: null,
          lastTermMag: 0,
          rows: [],
        };
      }
      for (const tok of tokens) {
        const num = Number(tok);
        if (!Number.isFinite(num)) {
          return {
            valid: false,
            error: `Invalid coefficient "${tok}" in custom coefficient list.`,
            seriesName: '',
            formulaLabel: '',
            radiusLabel: '',
            intervalLabel: '',
            withinRadius: false,
            partialSum: 0,
            exactValue: null,
            absError: null,
            lastTermMag: 0,
            rows: [],
          };
        }
        parsedCustom.push(num);
      }
    }

    const count = seriesType === 'custom' ? Math.min(termsN, parsedCustom.length) : termsN;
    const rows: SeriesTermRow[] = [];
    let runningSum = 0;

    for (let n = 0; n < count; n++) {
      let coeff = 0;
      if (seriesType === 'geometric') {
        coeff = 1;
      } else if (seriesType === 'exponential') {
        coeff = 1 / factorial(n);
      } else if (seriesType === 'sine') {
        coeff = n % 2 === 1 ? (((n - 1) / 2) % 2 === 0 ? 1 : -1) / factorial(n) : 0;
      } else if (seriesType === 'cosine') {
        coeff = n % 2 === 0 ? ((n / 2) % 2 === 0 ? 1 : -1) / factorial(n) : 0;
      } else {
        coeff = parsedCustom[n] ?? 0;
      }

      const powerFactor = Math.pow(dx, n);
      const termValue = coeff * powerFactor;
      runningSum += termValue;

      rows.push({
        n,
        coeff,
        powerFactor,
        termValue,
        partialSum: runningSum,
      });
    }

    let seriesName = '';
    let formulaLabel = '';
    let radiusLabel = '';
    let intervalLabel = '';
    let withinRadius = true;
    let exactValue: number | null = null;

    if (seriesType === 'geometric') {
      seriesName = 'Geometric Power Series';
      formulaLabel = '∑ (x - a)ⁿ';
      radiusLabel = 'R = 1';
      intervalLabel = `(${fmt(a - 1, 2)}, ${fmt(a + 1, 2)})`;
      withinRadius = Math.abs(dx) < 1;
      exactValue = withinRadius ? 1 / (1 - dx) : null;
    } else if (seriesType === 'exponential') {
      seriesName = 'Exponential Taylor Series';
      formulaLabel = '∑ (x - a)ⁿ / n!';
      radiusLabel = 'R = ∞';
      intervalLabel = '(-∞, +∞)';
      withinRadius = true;
      exactValue = Math.exp(dx);
    } else if (seriesType === 'sine') {
      seriesName = 'Sine Maclaurin/Taylor Series';
      formulaLabel = '∑ (-1)^k (x - a)^(2k+1) / (2k+1)!';
      radiusLabel = 'R = ∞';
      intervalLabel = '(-∞, +∞)';
      withinRadius = true;
      exactValue = Math.sin(dx);
    } else if (seriesType === 'cosine') {
      seriesName = 'Cosine Maclaurin/Taylor Series';
      formulaLabel = '∑ (-1)^k (x - a)^(2k) / (2k)!';
      radiusLabel = 'R = ∞';
      intervalLabel = '(-∞, +∞)';
      withinRadius = true;
      exactValue = Math.cos(dx);
    } else {
      seriesName = 'Custom Coefficient Polynomial';
      formulaLabel = '∑ cₙ (x - a)ⁿ';
      radiusLabel = 'Finite Polynomial';
      intervalLabel = '(-∞, +∞) for fixed N';
      withinRadius = true;
      exactValue = null;
    }

    const absError = exactValue !== null ? Math.abs(exactValue - runningSum) : null;
    const lastTermMag = rows.length > 0 ? Math.abs(rows[rows.length - 1].termValue) : 0;

    return {
      valid: true,
      seriesName,
      formulaLabel,
      radiusLabel,
      intervalLabel,
      withinRadius,
      partialSum: runningSum,
      exactValue,
      absError,
      lastTermMag,
      rows,
    };
  }, [seriesType, centerA, evalX, termsN, customCoeffs]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  // SVG partial sum progression
  const svgW = 560;
  const svgH = 220;
  const sums = analysis.rows.map((r) => r.partialSum);
  if (analysis.exactValue !== null) sums.push(analysis.exactValue);
  const minVal = sums.length > 0 ? Math.min(...sums) : 0;
  const maxVal = sums.length > 0 ? Math.max(...sums) : 1;
  const spanVal = Math.max(1e-9, maxVal - minVal);
  const padMin = minVal - spanVal * 0.15;
  const padMax = maxVal + spanVal * 0.15;
  const mapY = (v: number) => svgH - ((v - padMin) / (padMax - padMin)) * svgH;

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-blue-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-blue-800">
                <span>Infinite Series &amp; Taylor Expansions</span>
                <span aria-hidden="true">·</span>
                <span>Partial Sums</span>
                <span aria-hidden="true">·</span>
                <span>Radius of Convergence</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Power Series Calculator &amp; Partial-Sum Evaluator
              </h2>
            </div>

            <div className="text-xs font-mono tabular-nums text-blue-900">
              S_N(x) = ∑ cₙ (x - a)ⁿ
            </div>
          </div>

          {/* Presets */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Series Presets:</span>
            {SERIES_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Controls */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-slate-50/40">
            <div>
              <label htmlFor="series-rule" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Coefficient Rule (cₙ)
              </label>
              <select
                id="series-rule"
                value={seriesType}
                onChange={(e) => {
                  setSeriesType(e.target.value as SeriesType);
                  setActivePreset('custom');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              >
                <option value="exponential">Exponential: e^(x - a) → 1 / n!</option>
                <option value="geometric">Geometric: 1 / (1 - (x - a)) → cₙ = 1</option>
                <option value="sine">Sine: sin(x - a) → (-1)^k / (2k+1)!</option>
                <option value="cosine">Cosine: cos(x - a) → (-1)^k / (2k)!</option>
                <option value="custom">Custom Coefficient List (c₀, c₁, …)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="series-a" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Center (a)
                </label>
                <input
                  id="series-a"
                  type="number"
                  step="any"
                  value={centerA}
                  onChange={(e) => {
                    setCenterA(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <div>
                <label htmlFor="series-x" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Evaluate At (x)
                </label>
                <input
                  id="series-x"
                  type="number"
                  step="any"
                  value={evalX}
                  onChange={(e) => {
                    setEvalX(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="series-n" className="text-xs font-semibold text-slate-700">
                  Terms Count (N)
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-blue-800">
                  N = {termsN} (n = 0..{termsN - 1})
                </span>
              </div>
              <input
                id="series-n"
                type="range"
                min={1}
                max={12}
                value={termsN}
                onChange={(e) => {
                  setTermsN(Number(e.target.value));
                  setActivePreset('custom');
                }}
                className="w-full accent-blue-700"
              />
            </div>

            {seriesType === 'custom' && (
              <div>
                <label htmlFor="series-custom" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Coefficients c₀, c₁, c₂, …
                </label>
                <textarea
                  id="series-custom"
                  rows={3}
                  value={customCoeffs}
                  onChange={(e) => {
                    setCustomCoeffs(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            )}

            {analysis.valid && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Offset (x - a)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(parseFloat(evalX) - parseFloat(centerA), 4)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Interval of Convergence</span>
                  <span className="font-mono font-semibold text-slate-900">{analysis.intervalLabel}</span>
                </div>
              </div>
            )}
          </div>

          {/* Readouts & Visuals */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Series Input</p>
                <p className="mt-1 text-xs">{analysis.error}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3.5">
                    <div className="text-xs font-medium text-blue-800">Partial Sum S_N(x)</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.partialSum, 6)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">{analysis.rows.length} terms summed</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Radius (R)</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {analysis.radiusLabel}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {analysis.withinRadius ? 'Inside convergence domain' : 'Outside |x - a| < R'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Exact Target</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {analysis.exactValue !== null ? fmt(analysis.exactValue, 6) : 'Custom'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {analysis.exactValue !== null ? analysis.seriesName.split(' ')[0] : 'Polynomial sum'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Truncation Error</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {analysis.absError !== null ? fmt(analysis.absError, 6) : fmt(analysis.lastTermMag, 6)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {analysis.absError !== null ? '|Exact - S_N|' : 'Last |term| magnitude'}
                    </div>
                  </div>
                </div>

                {!analysis.withinRadius && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Warning: Because |x - a| ≥ 1 for the geometric series, this partial sum diverges as N grows and does
                    not converge to 1 / (1 - (x - a)).
                  </div>
                )}

                {/* View Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('chart')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'chart'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Convergence Curve
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('terms')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'terms'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Term-by-Term Table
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
                      Expansion Trace
                    </button>
                  </div>

                  <div className="text-xs font-mono text-slate-500">{analysis.formulaLabel}</div>
                </div>

                {activeView === 'chart' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-52 overflow-visible"
                        role="img"
                        aria-label="Partial sum convergence chart across polynomial degrees"
                      >
                        {analysis.exactValue !== null && (
                          <line
                            x1={0}
                            y1={mapY(analysis.exactValue)}
                            x2={svgW}
                            y2={mapY(analysis.exactValue)}
                            stroke="#059669"
                            strokeWidth="1.5"
                            strokeDasharray="5 4"
                          />
                        )}

                        {analysis.rows.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#1d4ed8"
                            strokeWidth="2.5"
                            points={analysis.rows
                              .map((r, idx) => {
                                const px = (idx / Math.max(1, analysis.rows.length - 1)) * (svgW - 40) + 20;
                                const py = mapY(r.partialSum);
                                return `${px.toFixed(2)},${py.toFixed(2)}`;
                              })
                              .join(' ')}
                          />
                        )}

                        {analysis.rows.map((r, idx) => {
                          const px =
                            analysis.rows.length === 1
                              ? svgW / 2
                              : (idx / Math.max(1, analysis.rows.length - 1)) * (svgW - 40) + 20;
                          const py = mapY(r.partialSum);
                          return (
                            <circle
                              key={r.n}
                              cx={px}
                              cy={py}
                              r="4"
                              fill="#1d4ed8"
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                          );
                        })}
                      </svg>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>Cobalt line: Partial sum S_k(x) from n = 0 to {analysis.rows.length - 1}</span>
                      {analysis.exactValue !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Dashed emerald line: Exact target ({fmt(analysis.exactValue, 5)})</span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {activeView === 'terms' && (
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">n</th>
                          <th className="px-4 py-2.5 font-semibold">cₙ</th>
                          <th className="px-4 py-2.5 font-semibold">(x - a)ⁿ</th>
                          <th className="px-4 py-2.5 font-semibold">Term Value</th>
                          <th className="px-4 py-2.5 font-semibold">Partial Sum Sₙ₊₁</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {analysis.rows.map((row) => (
                          <tr key={row.n}>
                            <td className="px-4 py-2 text-slate-500">{row.n}</td>
                            <td className="px-4 py-2 text-slate-900">{fmt(row.coeff, 6)}</td>
                            <td className="px-4 py-2 text-slate-700">{fmt(row.powerFactor, 6)}</td>
                            <td className="px-4 py-2 text-slate-900">{fmt(row.termValue, 6)}</td>
                            <td className="px-4 py-2 font-semibold text-blue-800">{fmt(row.partialSum, 6)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-xs font-mono tabular-nums text-slate-800">
                    <div>
                      <span className="font-sans font-semibold text-slate-900">Expansion Formula: </span>
                      S_{analysis.rows.length}(x) ={' '}
                      {analysis.rows
                        .filter((r) => Math.abs(r.coeff) > 1e-12)
                        .slice(0, 6)
                        .map((r) => `${fmt(r.coeff, 4)}·(x - ${centerA})^${r.n}`)
                        .join(' + ')}
                      {analysis.rows.length > 6 ? ' + …' : ''}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">Evaluated Sum: </span>
                      S_{analysis.rows.length}({evalX}) = {fmt(analysis.partialSum, 6)}
                    </div>
                    {analysis.exactValue !== null && (
                      <div>
                        <span className="font-sans font-semibold text-slate-900">Exact Function Value: </span>
                        f({evalX}) = {fmt(analysis.exactValue, 6)} (error = {fmt(analysis.absError || 0, 6)})
                      </div>
                    )}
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
            What Is a Power Series Calculator and How Are Partial Sums Computed?
          </h2>
          <p>
            A power series calculator evaluates polynomial approximations of the form{' '}
            <strong>∑ cₙ (x - a)ⁿ</strong> centered at <strong>a</strong> up to <strong>N</strong> terms. For each
            index <strong>n = 0, 1, …, N - 1</strong>, it multiplies coefficient <strong>cₙ</strong> by{' '}
            <strong>(x - a)ⁿ</strong>, accumulates the running partial sum <strong>S_N(x)</strong>, reports the radius
            of convergence <strong>R</strong>, and compares accuracy against closed-form Taylor benchmarks.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How Power Series Expansion Works Step by Step
          </h2>
          <p>
            Power series behave like infinite-degree polynomials that represent smooth transcendental functions,
            rational fractions, and differential equation solutions around a chosen center point. Understanding each
            component ensures reliable approximation accuracy.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Identify the Center (a) and Displacement (x - a)
          </h3>
          <p>
            Every term depends on the distance <strong>Δx = x - a</strong> between the evaluation point{' '}
            <strong>x</strong> and the expansion center <strong>a</strong>. When <strong>a = 0</strong>, the expansion
            is called a Maclaurin series. Choosing <strong>a</strong> close to <strong>x</strong> minimizes{' '}
            <strong>|x - a|</strong>, causing higher powers <strong>(x - a)ⁿ</strong> to shrink rapidly and yielding
            accurate approximations with far fewer terms.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Generate the Coefficients (cₙ) via Taylor&apos;s Formula
          </h3>
          <p>
            For any infinitely differentiable function <strong>f(x)</strong>, the Taylor coefficients equal{' '}
            <strong>cₙ = f⁽ⁿ⁾(a) / n!</strong>. For example, <strong>e^x</strong> has <strong>cₙ = 1 / n!</strong>,
            the geometric series <strong>1 / (1 - x)</strong> has <strong>cₙ = 1</strong>, and trigonometric expansions{' '}
            <strong>sin(x)</strong> and <strong>cos(x)</strong> alternate signs across odd and even factorial
            denominators respectively.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Accumulate Partial Sums and Verify the Radius of Convergence (R)
          </h3>
          <p>
            Summing the first <strong>N</strong> terms produces the <strong>(N - 1)</strong>-degree Taylor polynomial{' '}
            <strong>S_N(x)</strong>. Every power series converges on an open interval <strong>(a - R, a + R)</strong>{' '}
            determined by the Ratio Test or Root Test. Exponential, sine, and cosine series have{' '}
            <strong>R = ∞</strong>, meaning they converge everywhere on the real line, while the geometric series has{' '}
            <strong>R = 1</strong> and converges strictly for <strong>|x - a| &lt; 1</strong>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Geometric Series 1 / (1 - x) at x = 0.5
          </h3>
          <p>
            Set <strong>a = 0</strong>, <strong>x = 0.5</strong>, and <strong>cₙ = 1</strong>. Because{' '}
            <strong>|0.5 - 0| = 0.5 &lt; 1</strong>, the point lies inside the radius of convergence{' '}
            <strong>R = 1</strong>, where the exact sum is <strong>1 / (1 - 0.5) = 2</strong>. Summing the first 4
            terms yields <strong>1 + 0.5 + 0.25 + 0.125 = 1.875</strong>. Extending to <strong>N = 10</strong> terms
            produces <strong>S₁₀(0.5) = 1.998047</strong>, leaving a truncation error of just{' '}
            <strong>0.001953</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Approximating Euler&apos;s Number e¹ with 8 Terms
          </h3>
          <p>
            Using the exponential Maclaurin series centered at <strong>a = 0</strong> with <strong>x = 1</strong> and{' '}
            <strong>N = 8</strong> terms (<strong>n = 0</strong> through <strong>7</strong>), the terms are{' '}
            <strong>1, 1, 0.5, 0.166667, 0.041667, 0.008333, 0.001389, 0.000198</strong>. Their cumulative partial sum
            equals <strong>S₈(1) = 2.718254</strong>. Compared to the true value <strong>e ≈ 2.718282</strong>, the
            8-term polynomial achieves five significant figures of accuracy with an absolute error of{' '}
            <strong>0.000028</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Trigonometric Embedded Firmware Lookup sin(π / 3)
          </h3>
          <p>
            Microcontrollers without hardware trigonometric units compute <strong>sin(x)</strong> using odd Taylor
            polynomials. Evaluating <strong>x = π / 3 ≈ 1.047198</strong> radians at <strong>a = 0</strong> with{' '}
            <strong>N = 7</strong> terms (up to <strong>x⁵ / 5!</strong>, since even terms vanish) yields{' '}
            <strong>1.047198 - 0.191397 + 0.010492 = 0.866295</strong>, and adding the <strong>n = 7</strong> term{' '}
            <strong>-0.000274</strong> gives <strong>0.866021</strong>—within <strong>0.000004</strong> of{' '}
            <strong>√3 / 2 ≈ 0.866025</strong>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Standard Power Series Reference &amp; Convergence Benchmark Table
          </h2>
          <p>
            Use the reference table below to verify Maclaurin coefficients, convergence domains, and partial-sum error
            behavior for standard analytical expansions.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Function f(x)</th>
                  <th className="px-4 py-3 font-semibold">Coefficient cₙ (at a = 0)</th>
                  <th className="px-4 py-3 font-semibold">Radius (R)</th>
                  <th className="px-4 py-3 font-semibold">Interval of Convergence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">1 / (1 - x)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">1 for all n ≥ 0</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">R = 1</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-1, 1)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">eˣ</td>
                  <td className="px-4 py-2.5 font-mono text-xs">1 / n!</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">R = ∞</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-∞, +∞)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">sin(x)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-1)^k / (2k+1)! for odd n</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">R = ∞</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-∞, +∞)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">cos(x)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-1)^k / (2k)! for even n</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">R = ∞</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-∞, +∞)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">ln(1 + x)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-1)^(n-1) / n for n ≥ 1</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">R = 1</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(-1, 1]</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Convergence Traps &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Evaluating Outside the Radius of Convergence
          </h3>
          <p>
            A finite partial sum always produces a finite number even when the infinite series diverges. Evaluating the
            geometric series <strong>∑ xⁿ</strong> at <strong>x = 2</strong> yields{' '}
            <strong>1 + 2 + 4 + 8 = 15</strong>, which bears no relationship to <strong>1 / (1 - 2) = -1</strong>.
            Always confirm that <strong>|x - a| &lt; R</strong> before interpreting a partial sum as an approximation of
            the parent function.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Using Degrees Instead of Radians in Trigonometric Series
          </h3>
          <p>
            The Maclaurin expansions for <strong>sin(x)</strong> and <strong>cos(x)</strong> assume{' '}
            <strong>x</strong> is measured in radians because the derivative rule <strong>d/dx sin(x) = cos(x)</strong>{' '}
            only holds in radians. Passing <strong>x = 30</strong> intending 30 degrees causes enormous divergence in
            early terms; convert degrees to radians first via <strong>π / 180</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Alternating Series Error Bound Verification
          </h3>
          <p>
            For alternating series with decreasing term magnitudes such as <strong>sin(x)</strong> or{' '}
            <strong>cos(x)</strong> near the center, the truncation error is strictly bounded by the absolute value of
            the first omitted term. Inspecting the final non-zero entry in the term table provides an instant upper
            bound on approximation error.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Power Series Calculator
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is the difference between a power series and a Taylor series?
              </h3>
              <p className="mt-1 text-sm">
                A power series is any infinite polynomial of the form ∑ cₙ (x - a)ⁿ with arbitrary coefficients cₙ. A
                Taylor series is a specific power series whose coefficients are generated from the derivatives of a
                target function via cₙ = f⁽ⁿ⁾(a) / n! so that the series reproduces f(x) within its interval of
                convergence.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How does the power series calculator determine the radius of convergence?
              </h3>
              <p className="mt-1 text-sm">
                For built-in analytical series, the calculator reports the exact analytical radius derived from the Ratio
                Test: R = 1 for the geometric series 1 / (1 - x) and R = ∞ for exponential, sine, and cosine expansions.
                Any finite custom polynomial with fixed N terms converges for all finite x.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why are half of the terms zero in the sine and cosine presets?
              </h3>
              <p className="mt-1 text-sm">
                Sine is an odd function (sin(-x) = -sin(x)), so all even-powered coefficients c₀, c₂, c₄ equal zero.
                Cosine is an even function (cos(-x) = cos(x)), so all odd-powered coefficients c₁, c₃, c₅ vanish.
                Keeping zero terms in the index table preserves exact alignment with degree n.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How many terms do I need in a power series calculator for accurate results?
              </h3>
              <p className="mt-1 text-sm">
                Required term count N depends on both the distance |x - a| and the growth rate of coefficients. When |x
                - a| ≤ 1 on e^x, sin(x), or cos(x), just 6 to 8 terms deliver five to six decimal digits of accuracy.
                Larger offsets or slowly decaying geometric series near |x - a| = 0.9 require many more terms.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Can I center a power series at a value other than a = 0?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Enter any real number in the Center (a) field. The power series calculator shifts every power
                factor to (x - a)ⁿ and shifts the interval of convergence to (a - R, a + R), allowing you to test local
                approximations around arbitrary anchor points.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What happens if I evaluate the geometric power series at x = 1 when a = 0?
              </h3>
              <p className="mt-1 text-sm">
                At x = 1 with a = 0, the offset equals the radius of convergence (|x - a| = 1). Every term equals 1, so
                the partial sum grows linearly as S_N(1) = N and diverges to infinity, triggering an out-of-domain
                warning in the calculator.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do I enter custom coefficients into the power series calculator?
              </h3>
              <p className="mt-1 text-sm">
                Select &quot;Custom Coefficient List&quot; from the Coefficient Rule dropdown and type comma-separated
                numbers representing c₀, c₁, c₂, and so on. The calculator multiplies each cₙ by (x - a)ⁿ up to the
                selected term slider N and displays every partial sum step.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-blue-700 bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 select-all">
            {PROMPT_TEXT}
          </div>
        </section>
      </article>
    </div>
  );
}
