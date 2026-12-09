import { useState, useMemo } from 'react';

type FilingStatus = 'single' | 'mfj' | 'hoh';
type RateMode = 'federal' | 'custom';

interface PresetScenario {
  label: string;
  grossDividends: string;
  qualifiedPct: string;
  otherIncome: string;
  filingStatus: FilingStatus;
  rateMode: RateMode;
  stateRate: string;
  customQualRate: string;
  customOrdRate: string;
  includeNiit: boolean;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Index ETF ($5k · 90% Qual)',
    grossDividends: '5000',
    qualifiedPct: '90',
    otherIncome: '75000',
    filingStatus: 'single',
    rateMode: 'federal',
    stateRate: '4',
    customQualRate: '15',
    customOrdRate: '22',
    includeNiit: true,
  },
  {
    label: 'REIT Income ($12k · 20% Qual)',
    grossDividends: '12000',
    qualifiedPct: '20',
    otherIncome: '110000',
    filingStatus: 'single',
    rateMode: 'federal',
    stateRate: '5',
    customQualRate: '15',
    customOrdRate: '24',
    includeNiit: true,
  },
  {
    label: '0% Bracket ($4k · 100% Qual)',
    grossDividends: '4000',
    qualifiedPct: '100',
    otherIncome: '38000',
    filingStatus: 'single',
    rateMode: 'federal',
    stateRate: '0',
    customQualRate: '0',
    customOrdRate: '12',
    includeNiit: false,
  },
  {
    label: 'High Earner + NIIT ($40k)',
    grossDividends: '40000',
    qualifiedPct: '80',
    otherIncome: '260000',
    filingStatus: 'mfj',
    rateMode: 'federal',
    stateRate: '6',
    customQualRate: '15',
    customOrdRate: '24',
    includeNiit: true,
  },
];

interface Bracket {
  upTo: number;
  rate: number;
}

const ORDINARY_BRACKETS: Record<FilingStatus, Bracket[]> = {
  single: [
    { upTo: 11925, rate: 0.10 },
    { upTo: 48475, rate: 0.12 },
    { upTo: 103350, rate: 0.22 },
    { upTo: 197300, rate: 0.24 },
    { upTo: 250525, rate: 0.32 },
    { upTo: 626350, rate: 0.35 },
    { upTo: Infinity, rate: 0.37 },
  ],
  mfj: [
    { upTo: 23850, rate: 0.10 },
    { upTo: 96950, rate: 0.12 },
    { upTo: 206700, rate: 0.22 },
    { upTo: 394600, rate: 0.24 },
    { upTo: 501050, rate: 0.32 },
    { upTo: 751600, rate: 0.35 },
    { upTo: Infinity, rate: 0.37 },
  ],
  hoh: [
    { upTo: 17000, rate: 0.10 },
    { upTo: 64850, rate: 0.12 },
    { upTo: 103350, rate: 0.22 },
    { upTo: 197300, rate: 0.24 },
    { upTo: 250500, rate: 0.32 },
    { upTo: 626350, rate: 0.35 },
    { upTo: Infinity, rate: 0.37 },
  ],
};

const QUALIFIED_BRACKETS: Record<FilingStatus, Bracket[]> = {
  single: [
    { upTo: 48350, rate: 0.0 },
    { upTo: 533400, rate: 0.15 },
    { upTo: Infinity, rate: 0.20 },
  ],
  mfj: [
    { upTo: 96700, rate: 0.0 },
    { upTo: 600050, rate: 0.15 },
    { upTo: Infinity, rate: 0.20 },
  ],
  hoh: [
    { upTo: 64750, rate: 0.0 },
    { upTo: 566700, rate: 0.15 },
    { upTo: Infinity, rate: 0.20 },
  ],
};

const NIIT_THRESHOLDS: Record<FilingStatus, number> = {
  single: 200000,
  mfj: 250000,
  hoh: 200000,
};

function computeStackedTax(baseIncome: number, addedIncome: number, brackets: Bracket[]): number {
  if (addedIncome <= 0) return 0;
  let remaining = addedIncome;
  let cursor = Math.max(0, baseIncome);
  let tax = 0;

  for (const br of brackets) {
    if (remaining <= 0) break;
    if (cursor >= br.upTo) continue;
    const room = br.upTo - cursor;
    const taxableInBand = Math.min(remaining, room);
    tax += taxableInBand * br.rate;
    cursor += taxableInBand;
    remaining -= taxableInBand;
  }
  return tax;
}

const BUILD_PROMPT = `Build a single-file React + TypeScript component named DividendTaxCalculator.tsx using Tailwind CSS and React hooks (useState, useMemo) with zero external local imports.

Requirements:
1. Inputs & Presets: Provide inputs for Gross Dividend Income ($), Qualified Dividend Split (%), Other Taxable Income ($), Filing Status (Single, Married Filing Jointly, Head of Household), State Tax Rate (%), optional 3.8% Net Investment Income Tax (NIIT) toggle, plus a Rate Mode switch (Federal Stacked Brackets vs Custom Rates) and 4 one-click presets.
2. Tax Stacking Calculation Engine:
   - Split gross dividends into Qualified Dividends and Ordinary (Non-Qualified) Dividends.
   - In Federal Stacked mode, stack ordinary dividends above other taxable income through progressive ordinary brackets (10%–37%), then stack qualified dividends on top of total ordinary income through 0% / 15% / 20% brackets, plus optional 3.8% NIIT above $200k/$250k thresholds and state tax.
   - In Custom mode, apply direct user-supplied qualified and ordinary dividend tax rates plus optional state tax.
   - Compute Total Estimated Dividend Tax, Net After-Tax Dividend Income, Effective Dividend Tax Rate, and separate tax subtotals.
3. Visual Breakdown & Trace:
   - Render a proportional horizontal split bar dividing Net After-Tax Dividends, Qualified Tax, Ordinary Tax, and State/NIIT Tax.
   - Display a step-by-step calculation breakdown table and trace.
4. SEO Educational Article & Copy Box:
   - Do not render an <h1> tag, header navbar, or footer inside the component. Start sections with <h2> and <h3>.
   - Below the calculator, include a 1,300+ word guide with an AEO direct answer, step-by-step tax stacking explanation, 3 worked examples, a GEO comparison table, tax optimization tips, 7 FAQs, and this copyable English prompt section with a Copy Prompt button.`;

function fmtUsd(val: number): string {
  if (!Number.isFinite(val)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(val);
}

export default function DividendTaxCalculator() {
  const [grossStr, setGrossStr] = useState<string>('5000');
  const [qualPctStr, setQualPctStr] = useState<string>('90');
  const [otherIncomeStr, setOtherIncomeStr] = useState<string>('75000');
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [rateMode, setRateMode] = useState<RateMode>('federal');
  const [stateRateStr, setStateRateStr] = useState<string>('4');
  const [customQualRateStr, setCustomQualRateStr] = useState<string>('15');
  const [customOrdRateStr, setCustomOrdRateStr] = useState<string>('22');
  const [includeNiit, setIncludeNiit] = useState<boolean>(true);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const calc = useMemo(() => {
    const gross = Math.max(0, Number(grossStr) || 0);
    const qualPct = Math.min(100, Math.max(0, Number(qualPctStr) || 0));
    const otherIncome = Math.max(0, Number(otherIncomeStr) || 0);
    const stateRate = Math.min(20, Math.max(0, Number(stateRateStr) || 0)) / 100;
    const customQualRate = Math.min(60, Math.max(0, Number(customQualRateStr) || 0)) / 100;
    const customOrdRate = Math.min(60, Math.max(0, Number(customOrdRateStr) || 0)) / 100;

    const qualifiedDiv = gross * (qualPct / 100);
    const ordinaryDiv = gross - qualifiedDiv;

    let ordinaryTax = 0;
    let qualifiedTax = 0;
    let niitTax = 0;

    if (rateMode === 'federal') {
      ordinaryTax = computeStackedTax(
        otherIncome,
        ordinaryDiv,
        ORDINARY_BRACKETS[filingStatus]
      );
      qualifiedTax = computeStackedTax(
        otherIncome + ordinaryDiv,
        qualifiedDiv,
        QUALIFIED_BRACKETS[filingStatus]
      );
      if (includeNiit) {
        const totalIncome = otherIncome + gross;
        const threshold = NIIT_THRESHOLDS[filingStatus];
        const excessIncome = Math.max(0, totalIncome - threshold);
        const niitBase = Math.min(gross, excessIncome);
        niitTax = niitBase * 0.038;
      }
    } else {
      ordinaryTax = ordinaryDiv * customOrdRate;
      qualifiedTax = qualifiedDiv * customQualRate;
    }

    const stateTax = gross * stateRate;
    const totalTax = ordinaryTax + qualifiedTax + niitTax + stateTax;
    const netDividend = Math.max(0, gross - totalTax);
    const effectiveRate = gross > 0 ? (totalTax / gross) * 100 : 0;

    const steps = [
      `1. Gross Dividends = ${fmtUsd(gross)} split into ${qualPct.toFixed(0)}% Qualified (${fmtUsd(qualifiedDiv)}) and ${(100 - qualPct).toFixed(0)}% Ordinary (${fmtUsd(ordinaryDiv)}).`,
      rateMode === 'federal'
        ? `2. Federal Ordinary Dividend Tax stacked above ${fmtUsd(otherIncome)} other income = ${fmtUsd(ordinaryTax)}.`
        : `2. Custom Ordinary Dividend Tax (${(customOrdRate * 100).toFixed(1)}% × ${fmtUsd(ordinaryDiv)}) = ${fmtUsd(ordinaryTax)}.`,
      rateMode === 'federal'
        ? `3. Federal Qualified Dividend Tax stacked above ${fmtUsd(otherIncome + ordinaryDiv)} ordinary base = ${fmtUsd(qualifiedTax)}.`
        : `3. Custom Qualified Dividend Tax (${(customQualRate * 100).toFixed(1)}% × ${fmtUsd(qualifiedDiv)}) = ${fmtUsd(qualifiedTax)}.`,
      rateMode === 'federal'
        ? `4. Net Investment Income Tax (3.8% NIIT above ${fmtUsd(NIIT_THRESHOLDS[filingStatus])}) = ${fmtUsd(niitTax)}.`
        : `4. NIIT disabled in Custom Rate mode (${fmtUsd(0)}).`,
      `5. State Dividend Tax (${(stateRate * 100).toFixed(2)}% × ${fmtUsd(gross)}) = ${fmtUsd(stateTax)}.`,
      `6. Total Tax = ${fmtUsd(totalTax)} (${effectiveRate.toFixed(2)}% effective) → Net After-Tax Dividend = ${fmtUsd(netDividend)}.`,
    ];

    return {
      gross,
      qualifiedDiv,
      ordinaryDiv,
      ordinaryTax,
      qualifiedTax,
      niitTax,
      stateTax,
      totalTax,
      netDividend,
      effectiveRate,
      steps,
    };
  }, [
    grossStr,
    qualPctStr,
    otherIncomeStr,
    filingStatus,
    rateMode,
    stateRateStr,
    customQualRateStr,
    customOrdRateStr,
    includeNiit,
  ]);

  const applyPreset = (p: PresetScenario) => {
    setGrossStr(p.grossDividends);
    setQualPctStr(p.qualifiedPct);
    setOtherIncomeStr(p.otherIncome);
    setFilingStatus(p.filingStatus);
    setRateMode(p.rateMode);
    setStateRateStr(p.stateRate);
    setCustomQualRateStr(p.customQualRate);
    setCustomOrdRateStr(p.customOrdRate);
    setIncludeNiit(p.includeNiit);
  };

  const resetAll = () => applyPreset(PRESETS[0]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const netPct = calc.gross > 0 ? (calc.netDividend / calc.gross) * 100 : 100;
  const qualTaxPct = calc.gross > 0 ? (calc.qualifiedTax / calc.gross) * 100 : 0;
  const ordTaxPct = calc.gross > 0 ? (calc.ordinaryTax / calc.gross) * 100 : 0;
  const extraTaxPct = calc.gross > 0 ? ((calc.stateTax + calc.niitTax) / calc.gross) * 100 : 0;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-10 text-slate-900">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Dividend Tax &amp; Net Yield Estimator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Calculate tax on qualified and ordinary dividends using progressive bracket stacking or custom tax rates.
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
            <button
              type="button"
              onClick={() => setRateMode('federal')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                rateMode === 'federal'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Federal Stacked Brackets
            </button>
            <button
              type="button"
              onClick={() => setRateMode('custom')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                rateMode === 'custom'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Tax Rates
            </button>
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
          {/* Inputs */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Gross Dividends ($)
                </span>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={grossStr}
                  onChange={(e) => setGrossStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">
                  Qualified Share (%)
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={qualPctStr}
                  onChange={(e) => setQualPctStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>
            </div>

            {rateMode === 'federal' ? (
              <>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700">
                      Other Taxable Income ($)
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={otherIncomeStr}
                      onChange={(e) => setOtherIncomeStr(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700">
                      Filing Status
                    </span>
                    <select
                      value={filingStatus}
                      onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                    >
                      <option value="single">Single</option>
                      <option value="mfj">Married Filing Jointly</option>
                      <option value="hoh">Head of Household</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3.5 items-end">
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700">
                      State Tax Rate (%)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.25"
                      value={stateRateStr}
                      onChange={(e) => setStateRateStr(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                    />
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeNiit}
                      onChange={(e) => setIncludeNiit(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                    />
                    Include 3.8% NIIT
                  </label>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">
                    Qualified Rate (%)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={customQualRateStr}
                    onChange={(e) => setCustomQualRateStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">
                    Ordinary Rate (%)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={customOrdRateStr}
                    onChange={(e) => setCustomOrdRateStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700">
                    State Rate (%)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.25"
                    value={stateRateStr}
                    onChange={(e) => setStateRateStr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                  />
                </label>
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Step-by-Step Tax Trace
              </h3>
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700 font-mono">
                {calc.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Results */}
          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Estimated Dividend Tax</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {fmtUsd(calc.totalTax)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Net After-Tax Income</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-900">
                  {fmtUsd(calc.netDividend)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Effective Tax Rate</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {calc.effectiveRate.toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                <span className="font-medium text-slate-800">
                  Gross Dividend Allocation Bar
                </span>
                <span className="font-mono tabular-nums">
                  {netPct.toFixed(1)}% Retained · {(100 - netPct).toFixed(1)}% Tax
                </span>
              </div>
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{ width: `${netPct}%` }}
                  className="bg-sky-700 transition-all duration-150"
                  title={`Net Retained: ${fmtUsd(calc.netDividend)}`}
                />
                <div
                  style={{ width: `${qualTaxPct}%` }}
                  className="bg-amber-500 transition-all duration-150"
                  title={`Qualified Tax: ${fmtUsd(calc.qualifiedTax)}`}
                />
                <div
                  style={{ width: `${ordTaxPct}%` }}
                  className="bg-rose-600 transition-all duration-150"
                  title={`Ordinary Tax: ${fmtUsd(calc.ordinaryTax)}`}
                />
                <div
                  style={{ width: `${extraTaxPct}%` }}
                  className="bg-slate-500 transition-all duration-150"
                  title={`State + NIIT: ${fmtUsd(calc.stateTax + calc.niitTax)}`}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 font-mono">
                <span>Net: {fmtUsd(calc.netDividend)}</span>
                <span>Qual Tax: {fmtUsd(calc.qualifiedTax)}</span>
                <span>Ord Tax: {fmtUsd(calc.ordinaryTax)}</span>
                <span>State + NIIT: {fmtUsd(calc.stateTax + calc.niitTax)}</span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-2.5 font-medium">Dividend Component</th>
                    <th className="px-4 py-2.5 font-medium text-right">Gross Amount</th>
                    <th className="px-4 py-2.5 font-medium text-right">Estimated Tax</th>
                    <th className="px-4 py-2.5 font-medium text-right">Effective Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  <tr>
                    <td className="px-4 py-2.5 font-sans text-slate-800">
                      Qualified Dividends
                    </td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.qualifiedDiv)}</td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.qualifiedTax)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {calc.qualifiedDiv > 0
                        ? ((calc.qualifiedTax / calc.qualifiedDiv) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-sans text-slate-800">
                      Ordinary (Non-Qualified)
                    </td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.ordinaryDiv)}</td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.ordinaryTax)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {calc.ordinaryDiv > 0
                        ? ((calc.ordinaryTax / calc.ordinaryDiv) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-sans text-slate-800">
                      3.8% NIIT Surtax
                    </td>
                    <td className="px-4 py-2.5 text-right">—</td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.niitTax)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {calc.gross > 0
                        ? ((calc.niitTax / calc.gross) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-sans text-slate-800">
                      State Dividend Tax
                    </td>
                    <td className="px-4 py-2.5 text-right">—</td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.stateTax)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {calc.gross > 0
                        ? ((calc.stateTax / calc.gross) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="px-4 py-2.5 font-sans text-slate-900">
                      Total Dividend Tax
                    </td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.gross)}</td>
                    <td className="px-4 py-2.5 text-right">{fmtUsd(calc.totalTax)}</td>
                    <td className="px-4 py-2.5 text-right">{calc.effectiveRate.toFixed(2)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 1,300+ Word Search-Driven Guide + 7 FAQs + Copyable End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-9 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            How Is Dividend Tax Calculated on Qualified vs. Ordinary Dividends?
          </h2>
          <p>
            Dividend taxes depend on whether payouts meet IRS holding-period rules to qualify for preferential long-term capital gains rates (<span className="font-mono text-slate-900">0%</span>, <span className="font-mono text-slate-900">15%</span>, or <span className="font-mono text-slate-900">20%</span>) or are taxed as ordinary income (<span className="font-mono text-slate-900">10%–37%</span>). This dividend tax calculator splits gross dividends into qualified and non-qualified portions, stacks them over other taxable income, adds any applicable <span className="font-mono text-slate-900">3.8%</span> NIIT and state tax, and outputs net after-tax yield.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How the Dividend Tax Calculation Works Step by Step
          </h2>
          <p>
            Estimating dividend tax accurately requires understanding income stacking—the order in which ordinary earnings, non-qualified dividends, and qualified dividends fill progressive tax brackets. Unlike flat sales taxes, dividend rates depend directly on how much other taxable income you earn during the year.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 1: Separate Qualified Dividends from Ordinary Dividends
          </h3>
          <p>
            On Form 1099-DIV, Box 1a lists total ordinary dividends and Box 1b identifies the subset that qualifies for lower long-term rates. Most common U.S. corporate stocks and broad equity index ETFs generate primarily qualified dividends once held for more than 60 days during the 121-day window around the ex-dividend date. Conversely, REIT distributions, money market funds, bond ETFs, and short-term holdings generally count as non-qualified ordinary dividends (<span className="font-mono">Ordinary = Gross - Qualified</span>).
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 2: Stack Ordinary Dividends Above Other Taxable Income
          </h3>
          <p>
            Taxable wages, salary, business profit, and interest fill the ordinary federal brackets first (10% through 37%). Any non-qualified ordinary dividends stack directly on top of that ordinary income base. If your other taxable income sits near a bracket boundary, part of your non-qualified dividends may be taxed at one marginal rate while the remainder crosses into the next bracket.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 3: Stack Qualified Dividends Into 0%, 15%, or 20% Bands and Add Surtaxes
          </h3>
          <p>
            Qualified dividends sit at the very top of your taxable income stack (<span className="font-mono">Base = Other Taxable Income + Ordinary Dividends</span>). Portions falling below the 0% threshold ($48,350 Single / $96,700 Married Filing Jointly) pay zero federal tax; dollars between that floor and the 20% threshold ($533,400 Single / $600,050 Joint) pay 15%; and dollars above pay 20%. High earners with modified adjusted gross income above $200,000 (Single) or $250,000 (Joint) also owe the 3.8% Net Investment Income Tax (NIIT) on the lesser of net investment income or excess MAGI, plus applicable state income tax.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-base font-semibold text-slate-900">
            Example 1 (Beginner — 0% Qualified Dividend Bracket): $4,000 Dividends, $38,000 Other Income
          </h3>
          <p>
            Consider a single filer with <span className="font-mono">$38,000</span> in taxable salary (after deductions) and <span className="font-mono">$4,000</span> in 100% qualified index-fund dividends in a state with no income tax. Stacking <span className="font-mono">$4,000</span> on top of <span className="font-mono">$38,000</span> brings total taxable income to <span className="font-mono">$42,000</span>—safely below the <span className="font-mono">$48,350</span> Single 0% ceiling. Federal qualified dividend tax is <span className="font-mono">$0.00</span>, NIIT is <span className="font-mono">$0.00</span>, effective dividend tax rate is <span className="font-mono">0.00%</span>, and the investor keeps all <span className="font-mono">$4,000.00</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 2 (Intermediate — Mixed REIT &amp; Stock Portfolio): $12,000 Dividends (20% Qualified)
          </h3>
          <p>
            A single investor with <span className="font-mono">$110,000</span> other taxable income receives <span className="font-mono">$12,000</span> in gross dividends—only 20% qualified (<span className="font-mono">$2,400</span>) and 80% ordinary REIT payouts (<span className="font-mono">$9,600</span>) in a 5% state tax jurisdiction. Because <span className="font-mono">$110,000</span> already sits inside the 24% federal ordinary bracket, the <span className="font-mono">$9,600</span> ordinary dividends incur <span className="font-mono">$9,600 × 24% = $2,304.00</span>. The <span className="font-mono">$2,400</span> qualified slice falls in the 15% band (<span className="font-mono">$360.00</span>), and state tax adds <span className="font-mono">$12,000 × 5% = $600.00</span>. Total dividend tax equals <span className="font-mono">$3,264.00</span> (27.20% effective), leaving <span className="font-mono">$8,736.00</span> net.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 3 (Advanced — High-Income Household With NIIT): $40,000 Dividends (80% Qualified)
          </h3>
          <p>
            A married couple filing jointly reports <span className="font-mono">$260,000</span> in other taxable income, <span className="font-mono">$40,000</span> in dividends (80% qualified = <span className="font-mono">$32,000</span>; 20% ordinary = <span className="font-mono">$8,000</span>), and a 6% state tax rate. Stacking <span className="font-mono">$8,000</span> ordinary dividends into the 24% joint bracket adds <span className="font-mono">$1,920.00</span>. Stacking <span className="font-mono">$32,000</span> qualified dividends into the 15% bracket adds <span className="font-mono">$4,800.00</span>. Because total income (<span className="font-mono">$300,000</span>) exceeds the <span className="font-mono">$250,000</span> joint NIIT threshold by <span className="font-mono">$50,000</span>, all <span className="font-mono">$40,000</span> of dividends face the 3.8% surtax (<span className="font-mono">$1,520.00</span>). Adding <span className="font-mono">$2,400.00</span> state tax produces <span className="font-mono">$10,640.00</span> total tax (26.60% effective) and <span className="font-mono">$29,360.00</span> after-tax income.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            2025 Federal Qualified Dividend Brackets &amp; NIIT Reference Table
          </h2>
          <p>
            Use the reference schedule below to check taxable income cutoffs for 0%, 15%, and 20% qualified dividend rates alongside the 3.8% Net Investment Income Tax threshold by filing status.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5 font-semibold">Filing Status</th>
                  <th className="px-4 py-2.5 font-semibold">0% Rate Up To</th>
                  <th className="px-4 py-2.5 font-semibold">15% Rate Band</th>
                  <th className="px-4 py-2.5 font-semibold">20% Rate Above</th>
                  <th className="px-4 py-2.5 font-semibold">3.8% NIIT Floor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-sans font-medium text-slate-900">Single</td>
                  <td className="px-4 py-2.5">$48,350</td>
                  <td className="px-4 py-2.5">$48,351 – $533,400</td>
                  <td className="px-4 py-2.5">$533,400</td>
                  <td className="px-4 py-2.5">$200,000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-medium text-slate-900">Married Filing Jointly</td>
                  <td className="px-4 py-2.5">$96,700</td>
                  <td className="px-4 py-2.5">$96,701 – $600,050</td>
                  <td className="px-4 py-2.5">$600,050</td>
                  <td className="px-4 py-2.5">$250,000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-sans font-medium text-slate-900">Head of Household</td>
                  <td className="px-4 py-2.5">$64,750</td>
                  <td className="px-4 py-2.5">$64,751 – $566,700</td>
                  <td className="px-4 py-2.5">$566,700</td>
                  <td className="px-4 py-2.5">$200,000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Common Mistakes &amp; Tax-Efficient Dividend Optimization Tips
          </h2>
          <h3 className="text-base font-semibold text-slate-900">
            Assuming Reinvested DRIP Dividends Are Tax-Free
          </h3>
          <p>
            Automatically reinvesting dividends through a Dividend Reinvestment Plan (DRIP) does not defer taxes in a standard taxable brokerage account. The IRS taxes cash and reinvested dividends identically in the year paid, though your reinvested payout increases your share cost basis so you are not taxed twice when selling later.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Holding High-Yield Non-Qualified Assets in Taxable Accounts
          </h3>
          <p>
            Asset location can save 10% to 20% annually on investment tax drag. Placing ordinary-income generators like REITs, high-yield corporate bond funds, and covered-call ETFs inside tax-advantaged accounts (Roth IRA, Traditional 401(k)), while holding qualified index ETFs in taxable brokerage accounts, keeps effective tax rates low.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Violating the 61-Day Qualified Holding Period
          </h3>
          <p>
            Buying a stock right before its ex-dividend date and selling shortly after disqualifies the payout from preferential 0%/15%/20% rates. Ensure you hold common shares unhedged for at least 61 days during the 121-day window surrounding the ex-dividend date (or 91 days for certain preferred shares).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Frequently Asked Questions About Dividend Taxes
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How are dividends taxed in the United States?
              </h3>
              <p className="mt-1">
                Qualified dividends are taxed at long-term capital gains rates of 0%, 15%, or 20% depending on filing status and total taxable income. Non-qualified (ordinary) dividends are taxed at your regular federal marginal income tax rate from 10% to 37%, plus any applicable 3.8% NIIT and state income tax.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. What makes a dividend &ldquo;qualified&rdquo; vs. &ldquo;ordinary&rdquo;?
              </h3>
              <p className="mt-1">
                A dividend is qualified if it is paid by a U.S. corporation or eligible foreign corporation and you satisfy the IRS holding period (more than 60 days within the 121-day window beginning 60 days before the ex-dividend date). Payouts from REITs, money market accounts, and short-term trades are typically ordinary.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Do dividends count toward the 0% or 15% income threshold?
              </h3>
              <p className="mt-1">
                Yes. Dividends are included in your total taxable income when determining which bracket applies. If your salary sits $3,000 below the 15% threshold and you earn $5,000 in qualified dividends, the first $3,000 of dividends is taxed at 0% and the remaining $2,000 is taxed at 15%.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. When does the 3.8% Net Investment Income Tax (NIIT) apply?
              </h3>
              <p className="mt-1">
                The 3.8% NIIT applies when your modified adjusted gross income exceeds $200,000 for Single or Head of Household filers, or $250,000 for Married Filing Jointly. The 3.8% surtax is assessed on the smaller of your net investment income or the dollar amount by which MAGI exceeds that threshold.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Are dividends in a Roth IRA or 401(k) taxed?
              </h3>
              <p className="mt-1">
                No. Dividends earned inside tax-advantaged retirement accounts such as a Roth IRA, Traditional IRA, or 401(k) are not subject to annual dividend taxation. You only report Form 1099-DIV dividends earned inside standard taxable brokerage accounts.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Do all U.S. states tax dividend income?
              </h3>
              <p className="mt-1">
                Most states with a personal income tax treat both qualified and ordinary dividends as regular state taxable income, though a handful of states have no income tax (such as Florida, Texas, and Nevada) and a few apply specialized investment rules. Use the State Tax Rate field to enter your state&apos;s rate.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why should I check effective dividend tax rate instead of marginal rate?
              </h3>
              <p className="mt-1">
                Because dividends often span multiple tax layers—such as a mix of qualified and ordinary payouts, bracket boundary crossings, and state taxes—your effective dividend tax rate (<span className="font-mono">Total Dividend Tax ÷ Gross Dividends</span>) reveals the true percentage drag on your portfolio yield.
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
