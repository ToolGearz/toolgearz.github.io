import { useState, useMemo } from 'react';

type SeriesFamily = 'geometric' | 'factorial' | 'power_exp' | 'direct';
type RatioViewTab = 'trajectory' | 'table' | 'steps';

interface RatioPreset {
  id: string;
  label: string;
  family: SeriesFamily;
  cParam: string;
  rParam: string;
  pParam: string;
  xParam: string;
  directRatio: string;
  maxN: number;
}

interface RatioRow {
  n: number;
  termValue: number;
  nextTermValue: number;
  ratio: number;
}

interface RatioAnalysis {
  valid: boolean;
  error?: string;
  formulaDisplay: string;
  limitL: number;
  verdict: 'Absolutely Convergent (L < 1)' | 'Divergent (L > 1)' | 'Inconclusive (L = 1)';
  verdictShort: 'Convergent' | 'Divergent' | 'Inconclusive';
  rows: RatioRow[];
  finalSampleRatio: number;
}

const RATIO_PRESETS: RatioPreset[] = [
  {
    id: 'factorial_conv',
    label: 'Factorial Series 3^n / n!',
    family: 'factorial',
    cParam: '1',
    rParam: '0.5',
    pParam: '2',
    xParam: '3',
    directRatio: '0.5',
    maxN: 12,
  },
  {
    id: 'power_exp',
    label: 'Power × Exp: n² · (0.6)^n',
    family: 'power_exp',
    cParam: '1',
    rParam: '0.6',
    pParam: '2',
    xParam: '1',
    directRatio: '0.6',
    maxN: 16,
  },
  {
    id: 'geom_div',
    label: 'Divergent Geometric 2 · (1.25)^n',
    family: 'geometric',
    cParam: '2',
    rParam: '1.25',
    pParam: '1',
    xParam: '1',
    directRatio: '1.25',
    maxN: 12,
  },
  {
    id: 'inconclusive',
    label: 'Inconclusive p-Series (r = 1)',
    family: 'power_exp',
    cParam: '1',
    rParam: '1',
    pParam: '-2',
    xParam: '1',
    directRatio: '1',
    maxN: 16,
  },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Ratio Test Calculator component styled with Tailwind CSS in an editorial-utility aesthetic (violet accents on crisp slate surfaces, tabular numerals, hairline borders, zero pill badges or thick left borders). Evaluate the Ratio Test limit L = lim_{n->infinity} |a_{n+1} / a_n| across 4 series families—Geometric (c * r^n), Factorial (x^n / n!), Power-times-Exponential (n^p * r^n), and Direct Ratio Input—plus 4 one-click presets. Compute successive ratio values |a_{n+1} / a_n|, analytical limit L, and exact convergence verdict (Absolutely Convergent L < 1, Divergent L > 1, or Inconclusive L = 1). Include view tabs for an interactive SVG ratio convergence trajectory with a threshold line at L = 1, a successive-ratio table, and an analytical derivation trace. Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with 3 worked examples, a convergence benchmark table, 7 FAQs, and a copyable prompt box.`;

function fmt(n: number, decimals = 6): string {
  if (!Number.isFinite(n)) return '∞';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

export default function RatioTestCalculator() {
  const [family, setFamily] = useState<SeriesFamily>('power_exp');
  const [cParam, setCParam] = useState<string>('1');
  const [rParam, setRParam] = useState<string>('0.6');
  const [pParam, setPParam] = useState<string>('2');
  const [xParam, setXParam] = useState<string>('3');
  const [directRatio, setDirectRatio] = useState<string>('0.5');
  const [maxN, setMaxN] = useState<number>(16);
  const [activePreset, setActivePreset] = useState<string>('power_exp');
  const [activeView, setActiveView] = useState<RatioViewTab>('trajectory');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: RatioPreset) => {
    setActivePreset(preset.id);
    setFamily(preset.family);
    setCParam(preset.cParam);
    setRParam(preset.rParam);
    setPParam(preset.pParam);
    setXParam(preset.xParam);
    setDirectRatio(preset.directRatio);
    setMaxN(preset.maxN);
  };

  const analysis = useMemo<RatioAnalysis>(() => {
    const c = parseFloat(cParam);
    const r = parseFloat(rParam);
    const p = parseFloat(pParam);
    const x = parseFloat(xParam);
    const dRatio = parseFloat(directRatio);

    if (family === 'geometric' && (!Number.isFinite(c) || !Number.isFinite(r) || c === 0)) {
      return {
        valid: false,
        error: 'Enter a non-zero finite constant c and finite ratio r for c · rⁿ.',
        formulaDisplay: '',
        limitL: 0,
        verdict: 'Inconclusive (L = 1)',
        verdictShort: 'Inconclusive',
        rows: [],
        finalSampleRatio: 0,
      };
    }

    if (family === 'factorial' && !Number.isFinite(x)) {
      return {
        valid: false,
        error: 'Enter a finite real value for x in xⁿ / n!.',
        formulaDisplay: '',
        limitL: 0,
        verdict: 'Inconclusive (L = 1)',
        verdictShort: 'Inconclusive',
        rows: [],
        finalSampleRatio: 0,
      };
    }

    if (family === 'power_exp' && (!Number.isFinite(p) || !Number.isFinite(r))) {
      return {
        valid: false,
        error: 'Enter finite real values for exponent p and ratio r in nᵖ · rⁿ.',
        formulaDisplay: '',
        limitL: 0,
        verdict: 'Inconclusive (L = 1)',
        verdictShort: 'Inconclusive',
        rows: [],
        finalSampleRatio: 0,
      };
    }

    if (family === 'direct' && (!Number.isFinite(dRatio) || dRatio < 0)) {
      return {
        valid: false,
        error: 'Direct ratio |aₙ₊₁ / aₙ| must be a non-negative finite number.',
        formulaDisplay: '',
        limitL: 0,
        verdict: 'Inconclusive (L = 1)',
        verdictShort: 'Inconclusive',
        rows: [],
        finalSampleRatio: 0,
      };
    }

    const rows: RatioRow[] = [];
    let limitL = 0;
    let formulaDisplay = '';

    if (family === 'geometric') {
      formulaDisplay = `aₙ = ${fmt(c, 3)} · (${fmt(r, 3)})ⁿ`;
      limitL = Math.abs(r);
      for (let n = 1; n <= maxN; n++) {
        const term = c * Math.pow(r, n);
        const nextTerm = c * Math.pow(r, n + 1);
        rows.push({
          n,
          termValue: term,
          nextTermValue: nextTerm,
          ratio: Math.abs(r),
        });
      }
    } else if (family === 'factorial') {
      formulaDisplay = `aₙ = (${fmt(x, 3)})ⁿ / n!`;
      limitL = 0;
      let fact = 1;
      for (let n = 1; n <= maxN; n++) {
        fact *= n;
        const term = Math.pow(x, n) / fact;
        const nextFact = fact * (n + 1);
        const nextTerm = Math.pow(x, n + 1) / nextFact;
        const ratio = Math.abs(x) / (n + 1);
        rows.push({
          n,
          termValue: term,
          nextTermValue: nextTerm,
          ratio,
        });
      }
    } else if (family === 'power_exp') {
      formulaDisplay = `aₙ = n^(${fmt(p, 2)}) · (${fmt(r, 3)})ⁿ`;
      limitL = Math.abs(r);
      for (let n = 1; n <= maxN; n++) {
        const term = Math.pow(n, p) * Math.pow(r, n);
        const nextTerm = Math.pow(n + 1, p) * Math.pow(r, n + 1);
        const ratio = Math.pow((n + 1) / n, p) * Math.abs(r);
        rows.push({
          n,
          termValue: term,
          nextTermValue: nextTerm,
          ratio,
        });
      }
    } else {
      formulaDisplay = `|aₙ₊₁ / aₙ| → ${fmt(dRatio, 4)}`;
      limitL = dRatio;
      let curr = 1;
      for (let n = 1; n <= maxN; n++) {
        const nextVal = curr * dRatio;
        rows.push({
          n,
          termValue: curr,
          nextTermValue: nextVal,
          ratio: dRatio,
        });
        curr = nextVal;
      }
    }

    let verdict: RatioAnalysis['verdict'] = 'Inconclusive (L = 1)';
    let verdictShort: RatioAnalysis['verdictShort'] = 'Inconclusive';
    if (Math.abs(limitL - 1) < 1e-10) {
      verdict = 'Inconclusive (L = 1)';
      verdictShort = 'Inconclusive';
    } else if (limitL < 1) {
      verdict = 'Absolutely Convergent (L < 1)';
      verdictShort = 'Convergent';
    } else {
      verdict = 'Divergent (L > 1)';
      verdictShort = 'Divergent';
    }

    const finalSampleRatio = rows.length > 0 ? rows[rows.length - 1].ratio : limitL;

    return {
      valid: true,
      formulaDisplay,
      limitL,
      verdict,
      verdictShort,
      rows,
      finalSampleRatio,
    };
  }, [family, cParam, rParam, pParam, xParam, directRatio, maxN]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  // SVG scale
  const svgW = 560;
  const svgH = 220;
  const allRatios = analysis.rows.map((r) => r.ratio).concat([1, analysis.limitL]);
  const maxYVal = Math.max(1.4, ...allRatios) * 1.1;
  const minYVal = 0;
  const mapY = (v: number) => svgH - ((v - minYVal) / (maxYVal - minYVal)) * (svgH - 20) - 10;

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Tool Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-violet-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-violet-800">
                <span>Infinite Series Convergence</span>
                <span aria-hidden="true">·</span>
                <span>D&apos;Alembert&apos;s Criterion</span>
                <span aria-hidden="true">·</span>
                <span>Limit Analysis</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Ratio Test Calculator &amp; Convergence Limit Analyzer
              </h2>
            </div>
            <div className="text-xs font-mono tabular-nums text-violet-900">
              L = lim |aₙ₊₁ / aₙ|
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Series Presets:</span>
            {RATIO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'border-violet-700 bg-violet-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:text-violet-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Inputs */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-slate-50/40">
            <div>
              <label htmlFor="ratio-family" className="block text-xs font-semibold text-slate-700 mb-1.5">
                General Term Form (aₙ)
              </label>
              <select
                id="ratio-family"
                value={family}
                onChange={(e) => {
                  setFamily(e.target.value as SeriesFamily);
                  setActivePreset('custom');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
              >
                <option value="power_exp">Power × Exponential: nᵖ · rⁿ</option>
                <option value="factorial">Factorial Ratio: xⁿ / n!</option>
                <option value="geometric">Geometric: c · rⁿ</option>
                <option value="direct">Direct Ratio Limit Input</option>
              </select>
            </div>

            {family === 'geometric' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ratio-c" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Scale (c)
                  </label>
                  <input
                    id="ratio-c"
                    type="number"
                    step="any"
                    value={cParam}
                    onChange={(e) => {
                      setCParam(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                  />
                </div>
                <div>
                  <label htmlFor="ratio-r-geom" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Base Ratio (r)
                  </label>
                  <input
                    id="ratio-r-geom"
                    type="number"
                    step="any"
                    value={rParam}
                    onChange={(e) => {
                      setRParam(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                  />
                </div>
              </div>
            )}

            {family === 'factorial' && (
              <div>
                <label htmlFor="ratio-x" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Numerator Base (x in xⁿ / n!)
                </label>
                <input
                  id="ratio-x"
                  type="number"
                  step="any"
                  value={xParam}
                  onChange={(e) => {
                    setXParam(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                />
              </div>
            )}

            {family === 'power_exp' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ratio-p" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Power Exponent (p)
                  </label>
                  <input
                    id="ratio-p"
                    type="number"
                    step="any"
                    value={pParam}
                    onChange={(e) => {
                      setPParam(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                  />
                </div>
                <div>
                  <label htmlFor="ratio-r-pe" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Base Ratio (r)
                  </label>
                  <input
                    id="ratio-r-pe"
                    type="number"
                    step="any"
                    value={rParam}
                    onChange={(e) => {
                      setRParam(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                  />
                </div>
              </div>
            )}

            {family === 'direct' && (
              <div>
                <label htmlFor="ratio-direct" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Constant / Limiting Ratio |aₙ₊₁ / aₙ|
                </label>
                <input
                  id="ratio-direct"
                  type="number"
                  min={0}
                  step="any"
                  value={directRatio}
                  onChange={(e) => {
                    setDirectRatio(e.target.value);
                    setActivePreset('custom');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-700/15"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="ratio-maxn" className="text-xs font-semibold text-slate-700">
                  Trace Depth (Terms n)
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-violet-800">
                  n = 1..{maxN}
                </span>
              </div>
              <input
                id="ratio-maxn"
                type="range"
                min={5}
                max={25}
                value={maxN}
                onChange={(e) => {
                  setMaxN(Number(e.target.value));
                  setActivePreset('custom');
                }}
                className="w-full accent-violet-700"
              />
            </div>

            {analysis.valid && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Series Term</span>
                  <span className="font-mono font-semibold text-slate-900">{analysis.formulaDisplay}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Threshold Comparison</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {analysis.limitL < 1 ? 'L < 1' : analysis.limitL > 1 ? 'L > 1' : 'L = 1'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Series Parameters</p>
                <p className="mt-1 text-xs">{analysis.error}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-3.5">
                    <div className="text-xs font-medium text-violet-800">Limit L = lim |aₙ₊₁ / aₙ|</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.limitL, 5)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">Asymptotic ratio limit</div>
                  </div>

                  <div
                    className={`rounded-lg border p-3.5 ${
                      analysis.verdictShort === 'Convergent'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : analysis.verdictShort === 'Divergent'
                        ? 'border-rose-200 bg-rose-50/50'
                        : 'border-amber-200 bg-amber-50/50'
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-600">Ratio Test Verdict</div>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {analysis.verdict}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {analysis.verdictShort === 'Inconclusive'
                        ? 'Use Integral, Comparison, or p-Test'
                        : 'Definitive Ratio Test result'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Ratio at n = {maxN}</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.finalSampleRatio, 5)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">Observed finite term ratio</div>
                  </div>
                </div>

                {/* View Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('trajectory')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeView === 'trajectory'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Ratio Trajectory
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
                      Successive Ratios ({maxN})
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
                      Limit Proof Trace
                    </button>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-500">
                    Critical Boundary: L = 1
                  </div>
                </div>

                {activeView === 'trajectory' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-52 overflow-visible"
                        role="img"
                        aria-label="Successive ratio trajectory approaching limit L compared to boundary L = 1"
                      >
                        {/* Critical boundary L = 1 */}
                        <line
                          x1={0}
                          y1={mapY(1)}
                          x2={svgW}
                          y2={mapY(1)}
                          stroke="#dc2626"
                          strokeWidth="1.5"
                          strokeDasharray="6 4"
                        />

                        {/* Analytical limit L */}
                        <line
                          x1={0}
                          y1={mapY(analysis.limitL)}
                          x2={svgW}
                          y2={mapY(analysis.limitL)}
                          stroke="#059669"
                          strokeWidth="1.25"
                          strokeDasharray="3 3"
                        />

                        {/* Ratio polyline */}
                        <polyline
                          fill="none"
                          stroke="#6d28d9"
                          strokeWidth="2.5"
                          points={analysis.rows
                            .map((row, idx) => {
                              const px = (idx / Math.max(1, analysis.rows.length - 1)) * (svgW - 40) + 20;
                              const py = mapY(row.ratio);
                              return `${px.toFixed(2)},${py.toFixed(2)}`;
                            })
                            .join(' ')}
                        />

                        {analysis.rows.map((row, idx) => {
                          const px = (idx / Math.max(1, analysis.rows.length - 1)) * (svgW - 40) + 20;
                          const py = mapY(row.ratio);
                          return (
                            <circle
                              key={row.n}
                              cx={px}
                              cy={py}
                              r="3.5"
                              fill="#6d28d9"
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                          );
                        })}
                      </svg>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>Violet points: |aₙ₊₁ / aₙ| for n = 1..{maxN}</span>
                      <span aria-hidden="true">·</span>
                      <span>Dashed red line: Threshold L = 1</span>
                      <span aria-hidden="true">·</span>
                      <span>Dotted emerald line: Asymptotic limit L = {fmt(analysis.limitL, 4)}</span>
                    </div>
                  </div>
                )}

                {activeView === 'table' && (
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">n</th>
                          <th className="px-4 py-2.5 font-semibold">aₙ</th>
                          <th className="px-4 py-2.5 font-semibold">aₙ₊₁</th>
                          <th className="px-4 py-2.5 font-semibold">|aₙ₊₁ / aₙ|</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {analysis.rows.map((row) => (
                          <tr key={row.n}>
                            <td className="px-4 py-2 text-slate-500">{row.n}</td>
                            <td className="px-4 py-2 text-slate-900">{row.termValue.toExponential(4)}</td>
                            <td className="px-4 py-2 text-slate-700">{row.nextTermValue.toExponential(4)}</td>
                            <td className="px-4 py-2 font-semibold text-violet-800">{fmt(row.ratio, 6)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-xs font-mono tabular-nums text-slate-800 leading-relaxed">
                    <div>
                      <span className="font-sans font-semibold text-slate-900">1. Ratio Expression: </span>
                      {family === 'geometric' && `|aₙ₊₁ / aₙ| = |(${fmt(cParam ? Number(cParam) : 1, 2)} · rⁿ⁺¹) / (${fmt(cParam ? Number(cParam) : 1, 2)} · rⁿ)| = |r| = ${fmt(analysis.limitL, 5)}`}
                      {family === 'factorial' && `|aₙ₊₁ / aₙ| = |xⁿ⁺¹ / (n+1)!| · |n! / xⁿ| = |x| / (n + 1)`}
                      {family === 'power_exp' && `|aₙ₊₁ / aₙ| = ((n + 1) / n)^p · |r|`}
                      {family === 'direct' && `|aₙ₊₁ / aₙ| = ${fmt(analysis.limitL, 5)}`}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">2. Limit as n → ∞: </span>
                      L = lim_(n→∞) |aₙ₊₁ / aₙ| = {fmt(analysis.limitL, 5)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">3. Conclusion: </span>
                      {analysis.verdict}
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
            What Is the Ratio Test and How Do You Interpret Limit L?
          </h2>
          <p>
            A ratio test calculator determines whether an infinite series <strong>∑ aₙ</strong> converges absolutely or
            diverges by evaluating <strong>L = lim_(n→∞) |aₙ₊₁ / aₙ|</strong>. If <strong>L &lt; 1</strong>, the series
            converges absolutely; if <strong>L &gt; 1</strong> (or <strong>∞</strong>), the series diverges; and if{' '}
            <strong>L = 1</strong>, D&apos;Alembert&apos;s Ratio Test is inconclusive and requires another convergence
            test.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How the Ratio Test Calculation Works Step by Step
          </h2>
          <p>
            Introduced by Jean le Rond d&apos;Alembert, the Ratio Test compares consecutive terms to measure whether
            the series eventually decays faster than a convergent geometric sequence. It is especially effective for
            series containing factorials, exponentials, and power-series variables.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Form the Successive Quotient |aₙ₊₁ / aₙ|
          </h3>
          <p>
            Replace every occurrence of <strong>n</strong> in the general term <strong>aₙ</strong> with{' '}
            <strong>n + 1</strong> to obtain <strong>aₙ₊₁</strong>, then multiply by the reciprocal{' '}
            <strong>1 / aₙ</strong> inside absolute value bars. Taking absolute values discards alternating signs such
            as <strong>(-1)ⁿ</strong> and tests for absolute convergence—the strongest form of series convergence. If
            any terms vanish identically for finite indices, focus exclusively on the tail where terms remain non-zero.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Cancel Shared Exponential and Factorial Factors
          </h3>
          <p>
            Simplify algebraically before taking the limit. Factorials obey <strong>n! / (n + 1)! = 1 / (n + 1)</strong>
            , double factorials cancel pairwise via <strong>(2n)! / (2n + 2)! = 1 / ((2n + 2)(2n + 1))</strong>, and
            exponential powers satisfy <strong>rⁿ⁺¹ / rⁿ = r</strong>. Polynomial factors combine into ratios such as{' '}
            <strong>((n + 1) / n)ᵖ</strong>, which approach <strong>1ᵖ = 1</strong> as <strong>n</strong> grows
            without bound because the ratio of any fixed polynomial degree cancels asymptotically.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Evaluate L as n Approaches Infinity and Classify
          </h3>
          <p>
            Compute <strong>L = lim_(n→∞) |aₙ₊₁ / aₙ|</strong>. Whenever <strong>L &lt; 1</strong>, terms shrink
            geometrically in the tail, proving <strong>∑ |aₙ|</strong> (and therefore <strong>∑ aₙ</strong>) converges.
            Whenever <strong>L &gt; 1</strong>, terms eventually grow or fail to approach zero, forcing divergence by the
            nth-Term Divergence Test. When <strong>L = 1</strong>, polynomial decay rates vary too subtly for ratios to
            distinguish convergence from divergence, so switch to the Integral Test, Comparison Test, or Alternating
            Series Test.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Connect Ratio Limits to Power Series Radius of Convergence
          </h3>
          <p>
            In calculus and differential equations, the Ratio Test is the primary tool for finding the interval of
            convergence of a power series <strong>∑ cₙ (x - a)ⁿ</strong>. Applying the limit gives{' '}
            <strong>L = |x - a| · lim_(n→∞) |cₙ₊₁ / cₙ|</strong>, which converges strictly whenever{' '}
            <strong>|x - a| &lt; R</strong> and requires separate endpoint checks where <strong>L = 1</strong>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Factorial Series ∑ 3ⁿ / n!
          </h3>
          <p>
            Let <strong>aₙ = 3ⁿ / n!</strong>. Forming the ratio gives{' '}
            <strong>|aₙ₊₁ / aₙ| = (3ⁿ⁺¹ / (n + 1)!) · (n! / 3ⁿ) = 3 / (n + 1)</strong>. At <strong>n = 1</strong>,
            the ratio is <strong>1.5</strong>; at <strong>n = 5</strong>, it drops to <strong>0.5</strong>; and at{' '}
            <strong>n = 12</strong>, it reaches <strong>0.230769</strong>. Taking the limit as{' '}
            <strong>n → ∞</strong> gives <strong>L = lim 3 / (n + 1) = 0</strong>. Since <strong>0 &lt; 1</strong>,
            the series converges absolutely (in fact, its sum equals <strong>e³ - 1</strong>).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Power-Exponential Series ∑ n² · (0.6)ⁿ
          </h3>
          <p>
            Here <strong>aₙ = n² · (0.6)ⁿ</strong>. The ratio simplifies to{' '}
            <strong>|aₙ₊₁ / aₙ| = ((n + 1) / n)² · 0.6</strong>. At <strong>n = 1</strong>, the ratio starts at{' '}
            <strong>4 × 0.6 = 2.4</strong> (terms briefly grow!). By <strong>n = 5</strong>, the ratio is{' '}
            <strong>1.44 × 0.6 = 0.864</strong>, and by <strong>n = 16</strong> it settles to{' '}
            <strong>0.677344</strong>. In the limit, <strong>((n + 1)/n)² → 1</strong>, so <strong>L = 0.6 &lt; 1</strong>
            , proving absolute convergence despite initial term growth.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced / Edge Case): p-Series Boundary ∑ n⁻² (r = 1, p = -2)
          </h3>
          <p>
            For <strong>aₙ = 1 / n² = n⁻² · 1ⁿ</strong>, the successive ratio is{' '}
            <strong>|aₙ₊₁ / aₙ| = (n / (n + 1))²</strong>. At <strong>n = 16</strong>, the ratio equals{' '}
            <strong>0.885802</strong>, approaching <strong>L = 1</strong> from below. Because <strong>L = 1</strong>,
            the Ratio Test is strictly inconclusive—even though we know <strong>∑ 1 / n² = π² / 6</strong> converges by
            the p-series rule (<strong>p = 2 &gt; 1</strong>).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Ratio Test Decision Matrix &amp; Benchmark Comparison Table
          </h2>
          <p>
            Compare how limit <strong>L</strong> behaves across classic series families and verify when the Ratio Test
            yields a definitive verdict versus when an auxiliary test is needed.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Series Example</th>
                  <th className="px-4 py-3 font-semibold">Simplified Ratio |aₙ₊₁/aₙ|</th>
                  <th className="px-4 py-3 font-semibold">Limit (L)</th>
                  <th className="px-4 py-3 font-semibold">Ratio Test Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">∑ 3ⁿ / n!</td>
                  <td className="px-4 py-2.5 font-mono text-xs">3 / (n + 1)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">L = 0</td>
                  <td className="px-4 py-2.5 font-medium text-emerald-800">Absolutely Convergent</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">∑ n² · (0.6)ⁿ</td>
                  <td className="px-4 py-2.5 font-mono text-xs">((n+1)/n)² · 0.6</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">L = 0.6</td>
                  <td className="px-4 py-2.5 font-medium text-emerald-800">Absolutely Convergent</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">∑ 2 · (1.25)ⁿ</td>
                  <td className="px-4 py-2.5 font-mono text-xs">1.25</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">L = 1.25</td>
                  <td className="px-4 py-2.5 font-medium text-rose-800">Divergent</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">∑ 1 / n (Harmonic)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">n / (n + 1)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">L = 1</td>
                  <td className="px-4 py-2.5 font-medium text-amber-800">Inconclusive (Diverges)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">∑ 1 / n² (p-Series)</td>
                  <td className="px-4 py-2.5 font-mono text-xs">(n / (n + 1))²</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">L = 1</td>
                  <td className="px-4 py-2.5 font-medium text-amber-800">Inconclusive (Converges)</td>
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
            Misinterpreting Early Terms Greater Than 1
          </h3>
          <p>
            Never judge convergence from the first few ratios alone. In <strong>∑ n² · (0.6)ⁿ</strong>, the ratio at{' '}
            <strong>n = 1</strong> is <strong>2.4 &gt; 1</strong>, yet the series converges because the Ratio Test
            depends strictly on the asymptotic limit as <strong>n → ∞</strong>. Always inspect tail behavior or simplify
            the closed-form ratio algebraically.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Assuming L = 1 Implies Divergence or Convergence
          </h3>
          <p>
            Both the divergent harmonic series <strong>∑ 1 / n</strong> and the convergent Basel series{' '}
            <strong>∑ 1 / n²</strong> produce <strong>L = 1</strong>. Whenever your ratio limit equals 1, pivot
            immediately to the Integral Test, Direct/Limit Comparison Test, or Alternating Series Test.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Inverting the Fraction |aₙ / aₙ₊₁| by Mistake
          </h3>
          <p>
            Putting <strong>aₙ</strong> in the numerator flips the inequality: a convergent geometric series with{' '}
            <strong>r = 0.5</strong> would appear to have ratio 2. Keep <strong>aₙ₊₁</strong> on top so{' '}
            <strong>L &lt; 1</strong> consistently indicates shrinking terms.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Ratio Test Calculator
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What does the ratio test calculator tell me when L is less than 1?
              </h3>
              <p className="mt-1 text-sm">
                When L &lt; 1, the ratio test calculator confirms that the infinite series converges absolutely. That
                means both ∑ |aₙ| and ∑ aₙ converge to finite values, and the terms shrink at least geometrically fast in
                the long run regardless of sign alternations.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Why is the ratio test inconclusive when L equals 1?
              </h3>
              <p className="mt-1 text-sm">
                When L = 1, consecutive terms shrink or stabilize at a sub-exponential rate where ratios alone cannot
                separate convergent p-series (like ∑ 1/n²) from divergent ones (like ∑ 1/n). Switching to the Integral
                Test or Limit Comparison Test resolves L = 1 cases cleanly.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. When is the ratio test better than the root test or integral test?
              </h3>
              <p className="mt-1 text-sm">
                The ratio test excels whenever aₙ contains factorials (n!, (2n)!), products of consecutive integers, or
                mixed exponentials and powers (nᵖ · rⁿ). Factorials cancel cleanly in |aₙ₊₁ / aₙ|, whereas integrating
                factorials directly is impractical.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Can the ratio test find the exact sum of a convergent series?
              </h3>
              <p className="mt-1 text-sm">
                No. Like all convergence tests, the ratio test only determines whether a series converges or diverges—it
                does not compute the numerical sum of the series. Once convergence is verified, you can approximate the
                sum using partial sums in a power series calculator.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How is the ratio test used to find a power series radius of convergence?
              </h3>
              <p className="mt-1 text-sm">
                For a power series ∑ cₙ (x - a)ⁿ, applying the ratio test produces L = |x - a| · lim |cₙ₊₁ / cₙ|. Setting
                L &lt; 1 gives the inequality |x - a| &lt; R, directly revealing the radius of convergence R = lim |cₙ /
                cₙ₊₁|.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Does the ratio test work for alternating series with negative terms?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Because the ratio test takes the absolute value |aₙ₊₁ / aₙ|, alternating factors such as (-1)ⁿ equal
                1 in magnitude. If L &lt; 1, the series converges absolutely; if L &gt; 1, terms do not approach zero and
                even the alternating series diverges.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why do successive ratios in n² · (0.6)ⁿ start above 1 before dropping below 1?
              </h3>
              <p className="mt-1 text-sm">
                For small n, polynomial growth from ((n + 1) / n)² outweighs the 0.6 exponential decay factor. At n = 1,
                (2/1)² × 0.6 = 2.4. As n increases, (n + 1) / n approaches 1, pulling the successive ratio steadily down
                toward its true limit L = 0.6.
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
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-violet-700 bg-violet-700 text-white hover:bg-violet-800 transition-colors whitespace-nowrap shrink-0"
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
