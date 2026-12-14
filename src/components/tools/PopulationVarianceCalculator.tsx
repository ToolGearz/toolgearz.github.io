import { useState, useMemo } from 'react';

type VarianceViewTab = 'chart' | 'table' | 'steps';

interface VariancePreset {
  id: string;
  label: string;
  rawInput: string;
  unitLabel: string;
}

interface DeviationRow {
  index: number;
  value: number;
  deviation: number;
  squaredDeviation: number;
}

interface VarianceAnalysis {
  valid: boolean;
  error?: string;
  values: number[];
  count: number;
  sum: number;
  mean: number;
  sumSquaredDeviations: number;
  populationVariance: number;
  populationStdDev: number;
  sampleVariance: number | null;
  sampleStdDev: number | null;
  min: number;
  max: number;
  range: number;
  rows: DeviationRow[];
}

const VARIANCE_PRESETS: VariancePreset[] = [
  {
    id: 'exam',
    label: 'Classroom Exam Scores',
    rawInput: '78, 84, 91, 88, 76, 95, 82, 90',
    unitLabel: 'pts',
  },
  {
    id: 'sensors',
    label: 'Factory Tolerance (mm)',
    rawInput: '10.2, 10.0, 9.9, 10.1, 10.0, 9.8, 10.2, 10.1, 9.9, 10.0',
    unitLabel: 'mm',
  },
  {
    id: 'returns',
    label: 'Annual Fund Returns (%)',
    rawInput: '12.4, -3.2, 8.7, 15.1, 6.4, -1.5, 11.0',
    unitLabel: '%',
  },
  {
    id: 'constant',
    label: 'Zero-Spread Constant Set',
    rawInput: '42, 42, 42, 42, 42',
    unitLabel: 'units',
  },
];

const PROMPT_TEXT = `Build a single-file React + TypeScript Population Variance Calculator component styled with Tailwind CSS in an editorial-utility aesthetic (emerald accents on crisp slate surfaces, tabular numerals, hairline borders, zero pill badges or thick left borders). Accept comma, space, or newline-separated numeric datasets and include 4 one-click presets. Compute population count N, sum, population mean (mu), sum of squared deviations, population variance (sigma^2 = (1/N) * sum((x_i - mu)^2)), population standard deviation (sigma), plus sample variance (s^2 with N - 1) and sample standard deviation for comparison, alongside min, max, and range. Provide view tabs for an interactive SVG bar chart showing values against the mean line, a squared-deviation breakdown table, and a step-by-step trace. Below the calculator, include a 1,300+ word SEO/GEO/AEO/SXO guide with 3 worked examples, a comparison table, 7 FAQs, and a copyable English prompt box.`;

function fmt(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0)) return '0';
  return Number(rounded.toFixed(decimals)).toString();
}

export default function PopulationVarianceCalculator() {
  const [rawInput, setRawInput] = useState<string>(VARIANCE_PRESETS[0].rawInput);
  const [activePreset, setActivePreset] = useState<string>(VARIANCE_PRESETS[0].id);
  const [activeView, setActiveView] = useState<VarianceViewTab>('chart');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const applyPreset = (preset: VariancePreset) => {
    setActivePreset(preset.id);
    setRawInput(preset.rawInput);
  };

  const analysis = useMemo<VarianceAnalysis>(() => {
    const tokens = rawInput
      .trim()
      .split(/[\s,;]+/)
      .filter((t) => t.length > 0);

    if (tokens.length === 0) {
      return {
        valid: false,
        error: 'Enter at least one numerical observation separated by commas, spaces, or line breaks.',
        values: [],
        count: 0,
        sum: 0,
        mean: 0,
        sumSquaredDeviations: 0,
        populationVariance: 0,
        populationStdDev: 0,
        sampleVariance: null,
        sampleStdDev: null,
        min: 0,
        max: 0,
        range: 0,
        rows: [],
      };
    }

    const values: number[] = [];
    for (const token of tokens) {
      const parsed = Number(token);
      if (!Number.isFinite(parsed)) {
        return {
          valid: false,
          error: `Unrecognized entry "${token}". Please enter only valid real numbers.`,
          values: [],
          count: 0,
          sum: 0,
          mean: 0,
          sumSquaredDeviations: 0,
          populationVariance: 0,
          populationStdDev: 0,
          sampleVariance: null,
          sampleStdDev: null,
          min: 0,
          max: 0,
          range: 0,
          rows: [],
        };
      }
      values.push(parsed);
    }

    const count = values.length;
    const sum = values.reduce((acc, v) => acc + v, 0);
    const mean = sum / count;

    const rows: DeviationRow[] = values.map((value, idx) => {
      const deviation = value - mean;
      return {
        index: idx + 1,
        value,
        deviation,
        squaredDeviation: deviation * deviation,
      };
    });

    const sumSquaredDeviations = rows.reduce((acc, r) => acc + r.squaredDeviation, 0);
    const populationVariance = sumSquaredDeviations / count;
    const populationStdDev = Math.sqrt(populationVariance);
    const sampleVariance = count > 1 ? sumSquaredDeviations / (count - 1) : null;
    const sampleStdDev = sampleVariance !== null ? Math.sqrt(sampleVariance) : null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min;

    return {
      valid: true,
      values,
      count,
      sum,
      mean,
      sumSquaredDeviations,
      populationVariance,
      populationStdDev,
      sampleVariance,
      sampleStdDev,
      min,
      max,
      range,
      rows,
    };
  }, [rawInput]);

  const handleCopyPrompt = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PROMPT_TEXT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    }
  };

  // SVG chart scaling
  const svgW = 560;
  const svgH = 240;
  const chartMin = analysis.valid ? Math.min(0, analysis.min) : 0;
  const chartMax = analysis.valid ? Math.max(0, analysis.max) : 10;
  const chartSpan = Math.max(1e-9, chartMax - chartMin);
  const padMin = chartMin - chartSpan * 0.1;
  const padMax = chartMax + chartSpan * 0.1;
  const totalSpan = Math.max(1e-9, padMax - padMin);
  const mapChartY = (val: number) => svgH - ((val - padMin) / totalSpan) * svgH;

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Tool Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Tinted Header Banner */}
        <div className="border-b border-slate-200 bg-emerald-50/60 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                <span>Descriptive Statistics</span>
                <span aria-hidden="true">·</span>
                <span>Entire Population (N)</span>
                <span aria-hidden="true">·</span>
                <span>Dispersion Analysis</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Population Variance Calculator (σ²) &amp; Standard Deviation (σ)
              </h2>
            </div>

            <div className="text-xs font-mono tabular-nums text-emerald-900">
              σ² = (1 / N) Σ(xᵢ - μ)²
            </div>
          </div>

          {/* 4 Scenario Presets */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 mr-1">Datasets:</span>
            {VARIANCE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Panel: Dataset Input */}
          <div className="lg:col-span-4 p-6 space-y-5 bg-slate-50/40">
            <div>
              <label htmlFor="variance-dataset" className="block text-sm font-semibold text-slate-900">
                Population Observations (x₁, x₂, …, x_N)
              </label>
              <p className="mt-1 text-xs text-slate-600">
                Separate values with commas, spaces, semicolons, or new lines.
              </p>
              <textarea
                id="variance-dataset"
                rows={5}
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  setActivePreset('custom');
                }}
                placeholder="e.g., 78, 84, 91, 88, 76"
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm font-mono tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            {analysis.valid && (
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Population Size (N)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">{analysis.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Sum (Σxᵢ)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">{fmt(analysis.sum, 4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Minimum / Maximum</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(analysis.min, 3)} / {fmt(analysis.max, 3)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Range (Max - Min)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">{fmt(analysis.range, 4)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Metrics & Visualization */}
          <div className="lg:col-span-8 p-6 space-y-6">
            {!analysis.valid ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-semibold">Invalid Dataset Input</p>
                <p className="mt-1 text-xs leading-relaxed">{analysis.error}</p>
              </div>
            ) : (
              <>
                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
                    <div className="text-xs font-medium text-emerald-800">Population Variance (σ²)</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.populationVariance, 4)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">Divided by N = {analysis.count}</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Pop. Std Dev (σ)</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.populationStdDev, 4)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">Square root of σ²</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Population Mean (μ)</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {fmt(analysis.mean, 4)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">Arithmetic center</div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-medium text-slate-500">Sample Variance (s²)</div>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {analysis.sampleVariance !== null ? fmt(analysis.sampleVariance, 4) : 'N/A'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {analysis.sampleStdDev !== null ? `s = ${fmt(analysis.sampleStdDev, 3)} (N - 1)` : 'Needs N ≥ 2'}
                    </div>
                  </div>
                </div>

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
                      Deviation Visual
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
                      Squared Deviations ({analysis.count})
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
                      Step-by-Step Formula
                    </button>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-500">
                    Σ(xᵢ - μ)² = {fmt(analysis.sumSquaredDeviations, 4)}
                  </div>
                </div>

                {activeView === 'chart' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-56 overflow-visible"
                        role="img"
                        aria-label="Bar and deviation plot showing observations relative to the population mean"
                      >
                        {/* Zero line */}
                        <line
                          x1={0}
                          y1={mapChartY(0)}
                          x2={svgW}
                          y2={mapChartY(0)}
                          stroke="#cbd5e1"
                          strokeWidth="1"
                        />

                        {/* Bars / Stems from mean */}
                        {analysis.rows.map((row, idx) => {
                          const slotW = svgW / analysis.count;
                          const barW = Math.min(36, Math.max(6, slotW * 0.62));
                          const cx = idx * slotW + slotW / 2;
                          const yMean = mapChartY(analysis.mean);
                          const yVal = mapChartY(row.value);
                          const topY = Math.min(yMean, yVal);
                          const rectH = Math.max(2, Math.abs(yVal - yMean));
                          const above = row.value >= analysis.mean;
                          return (
                            <g key={row.index}>
                              <rect
                                x={cx - barW / 2}
                                y={topY}
                                width={barW}
                                height={rectH}
                                rx="2"
                                fill={above ? '#047857' : '#0f766e'}
                                fillOpacity="0.22"
                                stroke={above ? '#047857' : '#0f766e'}
                                strokeWidth="1.25"
                              />
                              <circle
                                cx={cx}
                                cy={yVal}
                                r="3.5"
                                fill={above ? '#047857' : '#0f766e'}
                              />
                            </g>
                          );
                        })}

                        {/* Mean line */}
                        <line
                          x1={0}
                          y1={mapChartY(analysis.mean)}
                          x2={svgW}
                          y2={mapChartY(analysis.mean)}
                          stroke="#0f172a"
                          strokeWidth="1.75"
                          strokeDasharray="5 4"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>Dashed line: Population Mean μ = {fmt(analysis.mean, 3)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Shaded bars: Distance |xᵢ - μ| from mean</span>
                      <span aria-hidden="true">·</span>
                      <span>Points: Observations (N = {analysis.count})</span>
                    </div>
                  </div>
                )}

                {activeView === 'table' && (
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Index (i)</th>
                          <th className="px-4 py-2.5 font-semibold">Value (xᵢ)</th>
                          <th className="px-4 py-2.5 font-semibold">Deviation (xᵢ - μ)</th>
                          <th className="px-4 py-2.5 font-semibold">Squared (xᵢ - μ)²</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {analysis.rows.map((row) => (
                          <tr key={row.index}>
                            <td className="px-4 py-2 text-slate-500">{row.index}</td>
                            <td className="px-4 py-2 text-slate-900">{fmt(row.value, 4)}</td>
                            <td className="px-4 py-2 text-slate-700">
                              {row.deviation >= 0 ? `+${fmt(row.deviation, 4)}` : fmt(row.deviation, 4)}
                            </td>
                            <td className="px-4 py-2 font-semibold text-emerald-800">
                              {fmt(row.squaredDeviation, 4)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeView === 'steps' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2.5 text-xs font-mono tabular-nums text-slate-800 leading-relaxed">
                    <div>
                      <span className="font-sans font-semibold text-slate-900">1. Count &amp; Sum: </span>
                      N = {analysis.count}, Σxᵢ = {fmt(analysis.sum, 4)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">2. Population Mean (μ): </span>
                      μ = Σxᵢ / N = {fmt(analysis.sum, 4)} / {analysis.count} = {fmt(analysis.mean, 4)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">3. Sum of Squared Deviations (SS): </span>
                      SS = Σ(xᵢ - μ)² = {fmt(analysis.sumSquaredDeviations, 4)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">4. Population Variance (σ²): </span>
                      σ² = SS / N = {fmt(analysis.sumSquaredDeviations, 4)} / {analysis.count} ={' '}
                      {fmt(analysis.populationVariance, 4)}
                    </div>
                    <div>
                      <span className="font-sans font-semibold text-slate-900">5. Population Std Dev (σ): </span>
                      σ = √σ² = √{fmt(analysis.populationVariance, 4)} = {fmt(analysis.populationStdDev, 4)}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Editorial Guide + FAQs + Prompt Box */}
      <article className="space-y-10 text-slate-700 leading-relaxed">
        {/* 1. AEO Direct Answer & Formula Summary */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is Population Variance and How Is It Calculated?
          </h2>
          <p>
            A population variance calculator measures how widely every observation in a complete dataset spreads around
            the population mean <strong>μ</strong>. Using the exact formula{' '}
            <strong>σ² = (1 / N) Σ(xᵢ - μ)²</strong>, it squares each deviation from the mean, sums those squared
            differences, and divides by the total population size <strong>N</strong>—yielding variance{' '}
            <strong>σ²</strong> and standard deviation <strong>σ = √σ²</strong>.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How the Population Variance Calculation Works Step by Step
          </h2>
          <p>
            Unlike inferential sample statistics that estimate dispersion from a subset, population variance treats
            your dataset as the entire group of interest. That distinction determines the denominator, the interpretation
            of every spread metric, and how extreme values influence the final result.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Compute the Population Mean (μ)
          </h3>
          <p>
            Add every numerical observation <strong>x₁, x₂, …, x_N</strong> to obtain the total sum <strong>Σxᵢ</strong>,
            then divide by the exact count of observations <strong>N</strong>. The population mean{' '}
            <strong>μ = (Σxᵢ) / N</strong> serves as the balance point of the dataset. Notice that if you sum all raw
            deviations <strong>(xᵢ - μ)</strong> without squaring them, positive and negative differences cancel out
            precisely to zero, which is why squaring is mathematically necessary.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Calculate Each Deviation and Square It
          </h3>
          <p>
            For every data point <strong>xᵢ</strong>, subtract the mean to obtain the signed deviation{' '}
            <strong>dᵢ = xᵢ - μ</strong>. Values larger than the average produce positive deviations, whereas values
            below the average produce negative deviations. Squaring every <strong>dᵢ</strong> guarantees non-negative
            terms and amplifies points far from the center, making variance sensitive to outliers and heavy tails.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Sum Squared Deviations and Divide by N
          </h3>
          <p>
            Adding all squared terms yields the Sum of Squares, denoted <strong>SS = Σ(xᵢ - μ)²</strong>. Dividing{' '}
            <strong>SS</strong> by the total population size <strong>N</strong> gives the population variance{' '}
            <strong>σ²</strong>. Because every deviation was squared, the units of <strong>σ²</strong> are squared
            units (for example, square meters or squared dollars).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Take the Square Root for Standard Deviation (σ) and Compare with Sample Variance (s²)
          </h3>
          <p>
            Taking the principal square root <strong>σ = √σ²</strong> restores the original measurement units so you can
            compare dispersion directly with the mean. For comparison, sample variance <strong>s² = SS / (N - 1)</strong>{' '}
            applies Bessel&apos;s correction when observations represent a partial sample rather than a complete census.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Complete Cohort of 8 Exam Scores
          </h3>
          <p>
            Suppose an instructor grades all <strong>N = 8</strong> students in a seminar:{' '}
            <strong>78, 84, 91, 88, 76, 95, 82, 90</strong>. The sum is <strong>684</strong>, making the population
            mean <strong>μ = 684 / 8 = 85.5</strong> points. The individual deviations from 85.5 are{' '}
            <strong>-7.5, -1.5, +5.5, +2.5, -9.5, +9.5, -3.5, +4.5</strong>. Squaring each yields{' '}
            <strong>56.25, 2.25, 30.25, 6.25, 90.25, 90.25, 12.25, 20.25</strong>, which sum to{' '}
            <strong>SS = 308</strong>. Dividing by <strong>N = 8</strong> yields exact population variance{' '}
            <strong>σ² = 308 / 8 = 38.5</strong> squared points, and population standard deviation{' '}
            <strong>σ = √38.5 ≈ 6.2048</strong> points.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Precision Manufacturing Tolerance Audit
          </h3>
          <p>
            A quality engineer measures every single bracket from a micro-batch of <strong>N = 10</strong> parts in
            millimeters: <strong>10.2, 10.0, 9.9, 10.1, 10.0, 9.8, 10.2, 10.1, 9.9, 10.0</strong>. The sum is{' '}
            <strong>100.2 mm</strong>, so the mean is <strong>μ = 10.02 mm</strong>. Computing{' '}
            <strong>(xᵢ - 10.02)²</strong> for all 10 measurements gives a sum of squared deviations{' '}
            <strong>SS = 0.1560</strong>. Dividing by 10 results in population variance{' '}
            <strong>σ² = 0.0156 mm²</strong> and standard deviation <strong>σ ≈ 0.1249 mm</strong>. By contrast, if
            those 10 brackets were treated as a random sample from a larger shift, sample variance would be{' '}
            <strong>s² = 0.1560 / 9 ≈ 0.0173 mm²</strong>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced / Edge Case): Zero-Spread Constant Dataset
          </h3>
          <p>
            Consider a calibrated sensor reading identical output across <strong>N = 5</strong> cycles:{' '}
            <strong>42, 42, 42, 42, 42</strong>. Here, <strong>μ = 210 / 5 = 42</strong>, every deviation{' '}
            <strong>xᵢ - μ</strong> equals <strong>0</strong>, and <strong>SS = 0</strong>. Consequently,{' '}
            <strong>σ² = 0</strong> and <strong>σ = 0</strong>. Whenever variance equals zero, every observation in the
            population is strictly identical.
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Population Variance vs. Sample Variance Reference Table
          </h2>
          <p>
            Choosing between population and sample formulas depends on whether your dataset represents a complete census
            or a subset used to infer properties of a larger group.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Statistical Metric</th>
                  <th className="px-4 py-3 font-semibold">Population Formula</th>
                  <th className="px-4 py-3 font-semibold">Sample Formula</th>
                  <th className="px-4 py-3 font-semibold">Benchmark (Exam Set, N = 8)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Mean</td>
                  <td className="px-4 py-2.5 font-mono text-xs">μ = (Σxᵢ) / N</td>
                  <td className="px-4 py-2.5 font-mono text-xs">x̄ = (Σxᵢ) / n</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">85.5000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Denominator</td>
                  <td className="px-4 py-2.5 font-mono text-xs">N</td>
                  <td className="px-4 py-2.5 font-mono text-xs">n - 1 (Bessel&apos;s)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">8 vs. 7</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Variance</td>
                  <td className="px-4 py-2.5 font-mono text-xs">σ² = SS / N</td>
                  <td className="px-4 py-2.5 font-mono text-xs">s² = SS / (n - 1)</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">38.5000 vs. 44.0000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Standard Deviation</td>
                  <td className="px-4 py-2.5 font-mono text-xs">σ = √σ²</td>
                  <td className="px-4 py-2.5 font-mono text-xs">s = √s²</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">6.2048 vs. 6.6332</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Primary Use Case</td>
                  <td className="px-4 py-2.5">Complete census, closed cohorts</td>
                  <td className="px-4 py-2.5">Random polls, experimental samples</td>
                  <td className="px-4 py-2.5">Full class roster</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Common Mistakes, Optimization Tips & Verification Rules */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Dividing by N - 1 When You Have the Full Population
          </h3>
          <p>
            Statistical software tools like Excel&apos;s <code>VAR.S</code> or default R <code>var()</code> apply{' '}
            <strong>n - 1</strong> automatically because most scientific data comes from samples. If you possess every
            member of a small cohort—such as all 12 departments in a company or all 8 test scores in a lab—dividing by{' '}
            <strong>N - 1</strong> artificially inflates variance by <strong>N / (N - 1)</strong>. Always use{' '}
            <code>VAR.P</code> or this population variance calculator when your dataset is exhaustive.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting to Take the Square Root for Physical Units
          </h3>
          <p>
            Variance is always expressed in squared units. Reporting that test scores have a variance of 38.5 points can
            mislead stakeholders unless you specify &quot;38.5 squared points&quot; or convert to standard deviation{' '}
            <strong>σ = 6.20 points</strong>. Use variance for additive mathematical modeling (ANOVA, portfolio
            covariance) and standard deviation for intuitive communication.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Verification Checks for Manual Calculations
          </h3>
          <p>
            Verify manual arithmetic using two quick sanity tests: first, ensure the signed deviations{' '}
            <strong>Σ(xᵢ - μ)</strong> sum to zero; second, confirm that the population standard deviation{' '}
            <strong>σ</strong> never exceeds half of the dataset&apos;s range (<strong>σ ≤ (max - min) / 2</strong>),
            which holds universally for every bounded dataset (Popoviciu&apos;s inequality).
          </p>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About Population Variance
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. When should I use a population variance calculator instead of a sample variance calculator?
              </h3>
              <p className="mt-1 text-sm">
                Use a population variance calculator whenever your dataset includes every single member of the group you
                are studying—such as every employee in a firm, all students in a specific class, or every unit in a
                completed manufacturing batch. Use sample variance with N - 1 only when extrapolating from a subset to a
                larger unobserved population.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Why is population variance always smaller than sample variance for the same numbers?
              </h3>
              <p className="mt-1 text-sm">
                For any dataset with at least two observations, the sum of squared deviations SS is identical, yet
                population variance divides by N while sample variance divides by N - 1. Because dividing by a larger
                denominator yields a smaller quotient, σ² is strictly smaller than s² whenever SS &gt; 0.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Can population variance ever be a negative number?
              </h3>
              <p className="mt-1 text-sm">
                No. Population variance can never be negative because every deviation from the mean is squared before
                summing, and the square of any real number is zero or positive. The smallest possible population
                variance is 0, which occurs only when all observations in the dataset have the exact same numerical
                value.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How do outliers affect the population variance calculator result?
              </h3>
              <p className="mt-1 text-sm">
                Outliers strongly inflate population variance because deviations are squared. A single observation that
                sits 10 units from the mean contributes 100 to the sum of squared deviations, whereas an observation 2
                units away contributes only 4. Inspecting the squared-deviation table reveals which observations drive
                overall spread.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What happens to population variance if I add a constant to every data point?
              </h3>
              <p className="mt-1 text-sm">
                Adding or subtracting a constant k to every observation shifts the population mean μ by k, but leaves
                every deviation (xᵢ + k) - (μ + k) = xᵢ - μ unchanged. As a result, population variance σ² and standard
                deviation σ remain completely invariant under translation.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What happens if I multiply every value in the dataset by a constant c?
              </h3>
              <p className="mt-1 text-sm">
                Multiplying every observation by a constant c scales the mean and standard deviation by |c|, and scales
                the population variance by c². For instance, converting measurements from meters to centimeters multiplies
                every observation by 100, increasing the population standard deviation 100-fold and variance 10,000-fold.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. What is the shortcut computational formula for population variance?
              </h3>
              <p className="mt-1 text-sm">
                The algebraic shortcut formula is σ² = (Σxᵢ² / N) - μ², often remembered as &quot;mean of the squares
                minus the square of the mean.&quot; While useful for mental arithmetic, centering each term around μ as
                done in this population variance calculator avoids floating-point catastrophic cancellation on large
                offsets.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Prompt to Build This Tool */}
        <section className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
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
