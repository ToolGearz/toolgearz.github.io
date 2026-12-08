import React, { useState, useMemo } from 'react';

type PowerSeriesTemplate = 'p_power' | 'geometric' | 'entire_exp' | 'point_fact';

interface PresetScenario {
  label: string;
  description: string;
  template: PowerSeriesTemplate;
  center: string;
  scaleB: string;
  pExp: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Half-Open [-1, 5)',
    description: '∑ (x − 2)^n / (n · 3^n)',
    template: 'p_power',
    center: '2',
    scaleB: '3',
    pExp: '1',
  },
  {
    label: 'Closed [-2, 4]',
    description: '∑ (x − 1)^n / (n² · 3^n)',
    template: 'p_power',
    center: '1',
    scaleB: '3',
    pExp: '2',
  },
  {
    label: 'Entire Real Line (−∞, ∞)',
    description: '∑ (x + 1)^n / (2^n · n!)',
    template: 'entire_exp',
    center: '-1',
    scaleB: '2',
    pExp: '1',
  },
  {
    label: 'Single Center Point {3}',
    description: '∑ n! · (x − 3)^n / 5^n',
    template: 'point_fact',
    center: '3',
    scaleB: '5',
    pExp: '1',
  },
];

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  const rounded = Math.round(v * 10000) / 10000;
  return String(rounded);
}

export default function IntervalOfConvergenceCalculator() {
  const [template, setTemplate] = useState<PowerSeriesTemplate>('p_power');
  const [centerInput, setCenterInput] = useState<string>('2');
  const [scaleBInput, setScaleBInput] = useState<string>('3');
  const [pExpInput, setPExpInput] = useState<string>('1');

  const analysis = useMemo(() => {
    const c = parseFloat(centerInput);
    const b = parseFloat(scaleBInput);
    const p = parseFloat(pExpInput);

    if (Number.isNaN(c) || Number.isNaN(b) || (template === 'p_power' && Number.isNaN(p))) {
      return { error: 'Enter valid numeric values for center c, radius factor b, and exponent p.' };
    }
    if (b === 0) {
      return { error: 'Scale factor b cannot be 0 (division by zero).' };
    }

    const absB = Math.abs(b);
    let radiusLabel = '';
    let radiusNum: number | null = null;
    let intervalNotation = '';
    let inequalityNotation = '';
    let leftIncluded = false;
    let rightIncluded = false;
    let leftEndpointVal: number | null = null;
    let rightEndpointVal: number | null = null;
    let leftTestTitle = '';
    let leftTestResult = '';
    let rightTestTitle = '';
    let rightTestResult = '';
    let ratioLimitFormula = '';
    let seriesPreview = '';

    if (template === 'entire_exp') {
      seriesPreview = `∑ (x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`})^n / (${b}^n · n!)`;
      radiusLabel = '∞ (Infinite Radius)';
      radiusNum = Infinity;
      intervalNotation = '(−∞, ∞)';
      inequalityNotation = '−∞ < x < ∞ (All real numbers)';
      ratioLimitFormula = `lim (n→∞) |x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`}| / (${absB} · (n + 1)) = 0 < 1`;
      leftTestTitle = 'No finite left endpoint';
      leftTestResult = 'Converges for every real x ∈ ℝ.';
      rightTestTitle = 'No finite right endpoint';
      rightTestResult = 'Factorial n! in denominator forces convergence everywhere.';
    } else if (template === 'point_fact') {
      seriesPreview = `∑ n! · (x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`})^n / ${b}^n`;
      radiusLabel = '0';
      radiusNum = 0;
      intervalNotation = `{${fmtNum(c)}}`;
      inequalityNotation = `x = ${fmtNum(c)} only`;
      ratioLimitFormula = `lim (n→∞) (n + 1) · |x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`}| / ${absB} = ∞ (unless x = ${fmtNum(c)})`;
      leftTestTitle = 'Center Point Check';
      leftTestResult = `At x = ${fmtNum(c)}, every term for n ≥ 1 is 0, so the series converges trivially.`;
      rightTestTitle = 'Off-Center Check (x ≠ c)';
      rightTestResult = 'Factorial numerator grows faster than any exponential, causing divergence for all x ≠ c.';
    } else if (template === 'geometric') {
      seriesPreview = `∑ (x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`})^n / ${b}^n`;
      const R = absB;
      const left = c - R;
      const right = c + R;
      radiusLabel = fmtNum(R);
      radiusNum = R;
      leftEndpointVal = left;
      rightEndpointVal = right;
      leftIncluded = false;
      rightIncluded = false;
      intervalNotation = `(${fmtNum(left)}, ${fmtNum(right)})`;
      inequalityNotation = `${fmtNum(left)} < x < ${fmtNum(right)}`;
      ratioLimitFormula = `|x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`}| / ${fmtNum(R)} < 1`;
      leftTestTitle = `Left Endpoint x = ${fmtNum(left)}`;
      leftTestResult = 'Geometric ratio equals −1 → ∑ (−1)^n diverges by n-th Term Test.';
      rightTestTitle = `Right Endpoint x = ${fmtNum(right)}`;
      rightTestResult = 'Geometric ratio equals +1 → ∑ 1^n diverges by n-th Term Test.';
    } else {
      // p_power: ∑ (x - c)^n / (n^p * b^n)
      const pDisp = p === 1 ? 'n' : `n^${p}`;
      seriesPreview = `∑ (x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`})^n / (${pDisp} · ${b}^n)`;
      const R = absB;
      const left = c - R;
      const right = c + R;
      radiusLabel = fmtNum(R);
      radiusNum = R;
      leftEndpointVal = left;
      rightEndpointVal = right;

      // Left endpoint substitutes (x - c)/b = -1 -> ∑ (-1)^n / n^p (or +1 if b < 0, wait: if b < 0, at x = c - R = c + b, (x-c)/b = +1! Careful!)
      // Let's handle sign of b accurately!
      // At x = c - R: (x - c) / b = -|b| / b = -sign(b).
      // At x = c + R: (x - c) / b = +|b| / b = +sign(b).
      const leftRatioSign = b > 0 ? -1 : 1;
      const rightRatioSign = b > 0 ? 1 : -1;

      const evalEndpoint = (ratioSign: number) => {
        if (ratioSign === -1) {
          // ∑ (-1)^n / n^p
          if (p > 1) {
            return {
              included: true,
              msg: `Yields ∑ (−1)^n / n^${p}. Converges Absolutely (p = ${p} > 1).`,
            };
          }
          if (p > 0) {
            return {
              included: true,
              msg: `Yields ∑ (−1)^n / n^${p}. Converges Conditionally by Alternating Series Test (p = ${p} > 0).`,
            };
          }
          return {
            included: false,
            msg: `Yields ∑ (−1)^n / n^${p}. Diverges by n-th Term Test (p ≤ 0).`,
          };
        } else {
          // ∑ 1 / n^p
          if (p > 1) {
            return {
              included: true,
              msg: `Yields p-Series ∑ 1 / n^${p}. Converges since p = ${p} > 1.`,
            };
          }
          return {
            included: false,
            msg: `Yields p-Series ∑ 1 / n^${p}. Diverges since p = ${p} ≤ 1.`,
          };
        }
      };

      const leftRes = evalEndpoint(leftRatioSign);
      const rightRes = evalEndpoint(rightRatioSign);

      leftIncluded = leftRes.included;
      rightIncluded = rightRes.included;

      const lBracket = leftIncluded ? '[' : '(';
      const rBracket = rightIncluded ? ']' : ')';
      intervalNotation = `${lBracket}${fmtNum(left)}, ${fmtNum(right)}${rBracket}`;
      inequalityNotation = `${fmtNum(left)} ${leftIncluded ? '≤' : '<'} x ${
        rightIncluded ? '≤' : '<'
      } ${fmtNum(right)}`;

      ratioLimitFormula = `lim (n→∞) |a_(n+1)/a_n| = |x ${
        c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`
      }| / ${fmtNum(R)} < 1`;
      leftTestTitle = `Left Endpoint x = ${fmtNum(left)}`;
      leftTestResult = leftRes.msg;
      rightTestTitle = `Right Endpoint x = ${fmtNum(right)}`;
      rightTestResult = rightRes.msg;
    }

    return {
      error: null,
      c,
      b,
      p,
      seriesPreview,
      radiusLabel,
      radiusNum,
      intervalNotation,
      inequalityNotation,
      leftIncluded,
      rightIncluded,
      leftEndpointVal,
      rightEndpointVal,
      leftTestTitle,
      leftTestResult,
      rightTestTitle,
      rightTestResult,
      ratioLimitFormula,
    };
  }, [template, centerInput, scaleBInput, pExpInput]);

  const applyPreset = (pr: PresetScenario) => {
    setTemplate(pr.template);
    setCenterInput(pr.center);
    setScaleBInput(pr.scaleB);
    setPExpInput(pr.pExp);
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Power Series Interval & Radius of Convergence Solver
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Find the center c, radius of convergence R, open/closed interval notation, and left/right endpoint test verdicts.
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

        {/* Controls */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="ioc-template" className="block text-sm font-semibold text-slate-800">
              Power Series Structure
            </label>
            <select
              id="ioc-template"
              value={template}
              onChange={(e) => setTemplate(e.target.value as PowerSeriesTemplate)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
            >
              <option value="p_power">p-Power: ∑ (x − c)^n / (n^p · b^n)</option>
              <option value="geometric">Geometric: ∑ (x − c)^n / b^n</option>
              <option value="entire_exp">Factorial Denominator: ∑ (x − c)^n / (b^n · n!)</option>
              <option value="point_fact">Factorial Numerator: ∑ n! · (x − c)^n / b^n</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="ioc-c" className="block text-sm font-semibold text-slate-800">
              Center (c)
            </label>
            <input
              id="ioc-c"
              type="number"
              step="any"
              value={centerInput}
              onChange={(e) => setCenterInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ioc-b" className="block text-sm font-semibold text-slate-800">
              Radius Scale Base (b)
            </label>
            <input
              id="ioc-b"
              type="number"
              step="any"
              value={scaleBInput}
              onChange={(e) => setScaleBInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          {template === 'p_power' && (
            <div className="md:col-span-2">
              <label htmlFor="ioc-p" className="block text-sm font-semibold text-slate-800">
                Power (p)
              </label>
              <input
                id="ioc-p"
                type="number"
                step="any"
                value={pExpInput}
                onChange={(e) => setPExpInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
          )}
        </div>

        {analysis.error && (
          <div className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {analysis.error}
          </div>
        )}

        {!analysis.error && analysis.intervalNotation && (
          <div className="mt-8 space-y-6">
            {/* Primary Output */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Interval of Convergence
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900">
                    {analysis.intervalNotation}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-600">
                    Inequality: {analysis.inequalityNotation}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <div className="text-xs text-slate-500">Power Series</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {analysis.seriesPreview}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Center of Series (c)</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                    x = {fmtNum(analysis.c)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Radius of Convergence (R)</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-blue-700">
                    R = {analysis.radiusLabel}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Ratio Test Criterion</div>
                  <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {analysis.ratioLimitFormula}
                  </div>
                </div>
              </div>
            </div>

            {/* Number Line Visualization */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                Number Line Convergence Graph
              </h3>
              <svg
                viewBox="0 0 600 90"
                className="h-24 w-full"
                aria-label="Number line showing center, radius, and interval of convergence"
              >
                <line x1="30" y1="44" x2="570" y2="44" stroke="#cbd5e1" strokeWidth="2" />
                {/* Arrows */}
                <polygon points="24,44 34,39 34,49" fill="#94a3b8" />
                <polygon points="576,44 566,39 566,49" fill="#94a3b8" />

                {analysis.radiusNum === Infinity ? (
                  <>
                    <line x1="34" y1="44" x2="566" y2="44" stroke="#2563eb" strokeWidth="5" />
                    <circle cx="300" cy="44" r="4" fill="#0f172a" />
                    <text x="300" y="70" textAnchor="middle" className="fill-slate-700 font-mono text-[11px] font-bold">
                      c = {fmtNum(analysis.c)} (Converges ∀ x ∈ ℝ)
                    </text>
                  </>
                ) : analysis.radiusNum === 0 ? (
                  <>
                    <circle cx="300" cy="44" r="6" fill="#2563eb" stroke="#1e40af" strokeWidth="2" />
                    <text x="300" y="72" textAnchor="middle" className="fill-slate-800 font-mono text-[12px] font-bold">
                      x = {fmtNum(analysis.c)} (R = 0)
                    </text>
                  </>
                ) : (
                  <>
                    <line x1="150" y1="44" x2="450" y2="44" stroke="#2563eb" strokeWidth="5" />
                    {/* Center tick */}
                    <line x1="300" y1="34" x2="300" y2="54" stroke="#0f172a" strokeWidth="2" />
                    <text x="300" y="24" textAnchor="middle" className="fill-slate-600 font-mono text-[11px]">
                      c = {fmtNum(analysis.c)}
                    </text>
                    {/* Left endpoint */}
                    <circle
                      cx="150"
                      cy="44"
                      r="6"
                      fill={analysis.leftIncluded ? '#2563eb' : '#ffffff'}
                      stroke="#2563eb"
                      strokeWidth="2.5"
                    />
                    <text x="150" y="72" textAnchor="middle" className="fill-slate-900 font-mono text-[12px] font-bold">
                      {fmtNum(analysis.leftEndpointVal ?? 0)} ({analysis.leftIncluded ? 'Closed' : 'Open'})
                    </text>
                    {/* Right endpoint */}
                    <circle
                      cx="450"
                      cy="44"
                      r="6"
                      fill={analysis.rightIncluded ? '#2563eb' : '#ffffff'}
                      stroke="#2563eb"
                      strokeWidth="2.5"
                    />
                    <text x="450" y="72" textAnchor="middle" className="fill-slate-900 font-mono text-[12px] font-bold">
                      {fmtNum(analysis.rightEndpointVal ?? 0)} ({analysis.rightIncluded ? 'Closed' : 'Open'})
                    </text>
                  </>
                )}
              </svg>
            </div>

            {/* Endpoint Testing Breakdown */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {analysis.leftTestTitle}
                  </h3>
                  <span
                    className={`text-xs font-bold ${
                      analysis.leftIncluded || analysis.radiusNum === Infinity || analysis.radiusNum === 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {analysis.radiusNum === Infinity
                      ? 'Converges'
                      : analysis.radiusNum === 0
                      ? 'Converges at c'
                      : analysis.leftIncluded
                      ? 'Included [ '
                      : 'Excluded ('}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {analysis.leftTestResult}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {analysis.rightTestTitle}
                  </h3>
                  <span
                    className={`text-xs font-bold ${
                      analysis.rightIncluded || analysis.radiusNum === Infinity
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {analysis.radiusNum === Infinity
                      ? 'Converges'
                      : analysis.radiusNum === 0
                      ? 'Diverges'
                      : analysis.rightIncluded
                      ? 'Included ]'
                      : 'Excluded )'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {analysis.rightTestResult}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is the Interval of Convergence and How Do You Find It?
          </h2>
          <p>
            The interval of convergence is the complete set of real numbers x for which a power series ∑ c_n(x − c)ⁿ converges. To find it, apply the Ratio or Root Test to determine the open interval (c − R, c + R) centered at c with radius R, then substitute both endpoints x = c − R and x = c + R individually to decide whether to use square brackets or parentheses.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How to Calculate Radius and Interval of Convergence Step by Step
          </h2>
          <p>
            Every power series centered at x = c exhibits one of exactly three convergence behaviors: it converges only at its center point x = c (R = 0), converges across the entire real number line (−∞, ∞) (R = ∞), or converges on a finite symmetric interval of width 2R centered at c. Finding that exact interval always follows a clean three-step workflow.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Apply the Ratio Test to Solve for the Radius R
          </h3>
          <p>
            Write the general term as u_n(x) = c_n(x − c)ⁿ and evaluate L = lim (n→∞) |u_(n+1)(x) / u_n(x)|. Because |x − c| does not depend on n, factor |x − c| outside the limit to obtain |x − c| · lim |c_(n+1)/c_n|. Setting L &lt; 1 isolates |x − c| &lt; R, giving the Radius of Convergence R = 1 / lim |c_(n+1)/c_n|. If the limit of coefficients goes to 0, R = ∞; if it explodes to ∞, R = 0.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Identify the Open Interior (c − R, c + R)
          </h3>
          <p>
            Rewrite the absolute-value inequality |x − c| &lt; R as −R &lt; x − c &lt; R, and add c to all three parts: c − R &lt; x &lt; c + R. Every single value strictly inside this open interval is guaranteed to converge absolutely by the Ratio Test. Conversely, every x strictly outside [c − R, c + R] makes L &gt; 1 and diverges.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Test the Left and Right Endpoints Separately
          </h3>
          <p>
            At the boundary points x = c − R and x = c + R, the Ratio Test always yields L = 1, which is inconclusive. Plug x = c − R directly into the original power series to convert it into an ordinary numerical series (no x remaining), and test it using p-Series, Alternating Series, or n-th Term tests. Repeat for x = c + R. Use a closed bracket [ or ] whenever an endpoint converges, and an open parenthesis ( or ) whenever it diverges.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Interval of Convergence Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Half-Open Interval ∑ (x − 2)ⁿ / (n · 3ⁿ)
          </h3>
          <p>
            Here the center is c = 2. Running the Ratio Test gives lim (n→∞) [|x − 2|^(n+1) / ((n+1)·3^(n+1))] · [(n·3ⁿ) / |x − 2|ⁿ] = |x − 2| / 3. Setting |x − 2| / 3 &lt; 1 produces |x − 2| &lt; 3, so R = 3 and the open interval is (2 − 3, 2 + 3) = (−1, 5). Now check endpoints. At x = −1: ∑ (−3)ⁿ / (n · 3ⁿ) = ∑ (−1)ⁿ / n, the Alternating Harmonic Series, which converges conditionally—so include −1 with [. At x = 5: ∑ 3ⁿ / (n · 3ⁿ) = ∑ 1/n, the divergent Harmonic Series—so exclude 5 with ). Final interval: [−1, 5).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Closed Interval ∑ (x − 1)ⁿ / (n² · 3ⁿ)
          </h3>
          <p>
            With c = 1, b = 3, and p = 2, the Ratio Test again gives |x − 1| / 3 &lt; 1, yielding R = 3 and open core (−2, 4). Testing x = −2 yields ∑ (−1)ⁿ / n², which converges absolutely because p = 2 &gt; 1. Testing x = 4 yields ∑ 1 / n², which also converges because p = 2 &gt; 1. Because both endpoints pass, the interval of convergence is completely closed: [−2, 4].
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Edge Case): Infinite Radius ∑ (x + 1)ⁿ / (2ⁿ · n!)
          </h3>
          <p>
            Note that (x + 1) means c = −1. Applying the Ratio Test yields lim (n→∞) |x + 1| / (2(n + 1)). For any fixed real number x—whether x = 10 or x = 10,000,000—the denominator 2(n + 1) grows to infinity while the numerator stays constant, forcing the limit L = 0 &lt; 1. Therefore R = ∞ and the interval of convergence spans all real numbers: (−∞, ∞).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Power Series Endpoint Behavior & Interval Notation Reference Table
          </h2>
          <p>
            The reference table below shows how the p-exponent in ∑ (x − c)ⁿ / (n^p · bⁿ) (with b &gt; 0) directly determines all four possible bracket combinations around (c − b, c + b).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Power Series Family</th>
                  <th className="px-4 py-2.5 font-semibold">Radius (R)</th>
                  <th className="px-4 py-2.5 font-semibold">Left Endpoint (c − b)</th>
                  <th className="px-4 py-2.5 font-semibold">Right Endpoint (c + b)</th>
                  <th className="px-4 py-2.5 font-semibold">Interval Shape</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-sans font-semibold text-slate-900">p &gt; 1 (e.g., n²)</td>
                  <td className="px-4 py-2">|b|</td>
                  <td className="px-4 py-2">Converges</td>
                  <td className="px-4 py-2">Converges</td>
                  <td className="px-4 py-2 font-bold text-blue-700">[c − R, c + R]</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans font-semibold text-slate-900">0 &lt; p ≤ 1 (e.g., n)</td>
                  <td className="px-4 py-2">|b|</td>
                  <td className="px-4 py-2">Converges (Alt.)</td>
                  <td className="px-4 py-2">Diverges</td>
                  <td className="px-4 py-2 font-bold text-blue-700">[c − R, c + R)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans font-semibold text-slate-900">p ≤ 0 or Geometric</td>
                  <td className="px-4 py-2">|b|</td>
                  <td className="px-4 py-2">Diverges</td>
                  <td className="px-4 py-2">Diverges</td>
                  <td className="px-4 py-2 font-bold text-blue-700">(c − R, c + R)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans font-semibold text-slate-900">n! in Denominator</td>
                  <td className="px-4 py-2">∞</td>
                  <td className="px-4 py-2">N/A</td>
                  <td className="px-4 py-2">N/A</td>
                  <td className="px-4 py-2 font-bold text-blue-700">(−∞, ∞)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans font-semibold text-slate-900">n! in Numerator</td>
                  <td className="px-4 py-2">0</td>
                  <td className="px-4 py-2">N/A</td>
                  <td className="px-4 py-2">N/A</td>
                  <td className="px-4 py-2 font-bold text-blue-700">{'{c}'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Mistakes When Finding Intervals of Convergence
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Skipping Endpoint Checks or Misreading Center Signs
          </h3>
          <p>
            The most frequent error in interval-of-convergence problems is stopping right after the Ratio Test and writing (c − R, c + R) without checking the two boundary points. In Calculus II grading rubrics, endpoint tests typically carry half the problem’s credit. Also watch the sign inside (x − c): the series ∑ (x + 4)ⁿ is centered at c = −4, not +4.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Handling Scaled Coefficients Inside (kx − d)ⁿ
          </h3>
          <p>
            If a series contains (2x − 6)ⁿ, factor out the coefficient of x first: (2(x − 3))ⁿ = 2ⁿ(x − 3)ⁿ. That reveals the true center c = 3 and adjusts the effective radius by dividing by |k| = 2. Always make sure the coefficient multiplying x inside the parentheses is 1 before reading off c and R.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Interval of Convergence Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is the difference between radius of convergence and interval of convergence?
              </h3>
              <p className="mt-1 text-sm">
                The radius of convergence R is a single non-negative number (or ∞) representing half the length of the convergence interval around center c. The interval of convergence is the full set of x-values—including whether the endpoints c − R and c + R are open or closed.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Why do we always have to test endpoints manually?
              </h3>
              <p className="mt-1 text-sm">
                Both the Ratio Test and Root Test automatically evaluate to L = 1 at x = c − R and x = c + R, which gives no information about convergence. Substituting each endpoint transforms the power series into a constant series that must be tested directly.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Can an interval of convergence be (−∞, ∞) or a single point?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Exponential and Taylor series like e^x, sin(x), and cos(x) have R = ∞ and converge on (−∞, ∞). Conversely, series with factorials in the numerator like ∑ n!·xⁿ have R = 0 and converge only at the single center point x = 0.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. When do I use parentheses versus square brackets in the interval?
              </h3>
              <p className="mt-1 text-sm">
                Use square brackets [ or ] whenever substituting that endpoint value into the original power series produces a convergent numerical series. Use parentheses ( or ) whenever that endpoint yields a divergent series—and always use parentheses for −∞ and ∞.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Does differentiating or integrating a power series change its radius of convergence?
              </h3>
              <p className="mt-1 text-sm">
                No. Differentiating or integrating a power series term-by-term preserves the exact same center c and radius of convergence R, though endpoint inclusion can change (differentiating may lose an endpoint, while integrating may gain one).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What happens if the scale base b is negative?
              </h3>
              <p className="mt-1 text-sm">
                A negative base b does not change the radius of convergence R = |b|, because the Ratio Test takes absolute values. However, it flips which endpoint alternates in sign—the calculator above tracks the exact sign of b so left and right endpoint brackets always stay accurate.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Is the interval of convergence always symmetric around the center c?
              </h3>
              <p className="mt-1 text-sm">
                The open core (c − R, c + R) is always perfectly symmetric around c, meaning c is the exact midpoint between c − R and c + R. Only the inclusion or exclusion of the two endpoints can differ, creating half-open intervals like [c − R, c + R).
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
