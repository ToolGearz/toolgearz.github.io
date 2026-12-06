import React, { useMemo, useState } from 'react';

type FilingStatus2021 =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';

type DeductionMethod = 'standard' | 'itemized';

interface TaxBracketThreshold {
  min: number;
  max: number | null;
  defaultRate: number;
}

interface BracketSlice {
  label: string;
  rate: number;
  taxableSlice: number;
  taxAmount: number;
}

interface ScenarioPreset {
  id: string;
  label: string;
  summary: string;
  filingStatus: FilingStatus2021;
  grossIncome: number;
  preTaxDeductions: number;
  deductionMethod: DeductionMethod;
  itemizedDeduction: number;
}

interface TaxCalculationResult {
  grossIncome: number;
  preTaxDeductions: number;
  adjustedGrossIncome: number;
  appliedDeduction: number;
  taxableIncome: number;
  totalTax: number;
  netIncome: number;
  effectiveRate: number;
  marginalRate: number;
  slices: BracketSlice[];
}

const FILING_STATUS_LABELS: Record<FilingStatus2021, string> = {
  single: 'Single',
  married_jointly: 'Married Filing Jointly',
  married_separately: 'Married Filing Separately',
  head_of_household: 'Head of Household',
};

const STANDARD_DEDUCTIONS_2021: Record<FilingStatus2021, number> = {
  single: 12550,
  married_jointly: 25100,
  married_separately: 12550,
  head_of_household: 18800,
};

const BRACKETS_2021: Record<FilingStatus2021, TaxBracketThreshold[]> = {
  single: [
    { min: 0, max: 9950, defaultRate: 10 },
    { min: 9950, max: 40525, defaultRate: 12 },
    { min: 40525, max: 86375, defaultRate: 22 },
    { min: 86375, max: 164925, defaultRate: 24 },
    { min: 164925, max: 209425, defaultRate: 32 },
    { min: 209425, max: 523600, defaultRate: 35 },
    { min: 523600, max: null, defaultRate: 37 },
  ],
  married_jointly: [
    { min: 0, max: 19900, defaultRate: 10 },
    { min: 19900, max: 81050, defaultRate: 12 },
    { min: 81050, max: 172750, defaultRate: 22 },
    { min: 172750, max: 329850, defaultRate: 24 },
    { min: 329850, max: 418850, defaultRate: 32 },
    { min: 418850, max: 628300, defaultRate: 35 },
    { min: 628300, max: null, defaultRate: 37 },
  ],
  married_separately: [
    { min: 0, max: 9950, defaultRate: 10 },
    { min: 9950, max: 40525, defaultRate: 12 },
    { min: 40525, max: 86375, defaultRate: 22 },
    { min: 86375, max: 164925, defaultRate: 24 },
    { min: 164925, max: 209425, defaultRate: 32 },
    { min: 209425, max: 314150, defaultRate: 35 },
    { min: 314150, max: null, defaultRate: 37 },
  ],
  head_of_household: [
    { min: 0, max: 14200, defaultRate: 10 },
    { min: 14200, max: 54200, defaultRate: 12 },
    { min: 54200, max: 86350, defaultRate: 22 },
    { min: 86350, max: 164900, defaultRate: 24 },
    { min: 164900, max: 209400, defaultRate: 32 },
    { min: 209400, max: 523600, defaultRate: 35 },
    { min: 523600, max: null, defaultRate: 37 },
  ],
};

const DEFAULT_BRACKET_RATES = [10, 12, 22, 24, 32, 35, 37];

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'early-career',
    label: 'Single · $58,000',
    summary: 'W-2 earner with $3,000 401(k) deferral and standard deduction',
    filingStatus: 'single',
    grossIncome: 58000,
    preTaxDeductions: 3000,
    deductionMethod: 'standard',
    itemizedDeduction: 14000,
  },
  {
    id: 'dual-income',
    label: 'Joint · $145,000',
    summary: 'Married household contributing $12,000 pre-tax with standard deduction',
    filingStatus: 'married_jointly',
    grossIncome: 145000,
    preTaxDeductions: 12000,
    deductionMethod: 'standard',
    itemizedDeduction: 28500,
  },
  {
    id: 'hoh-family',
    label: 'Head of Household · $92,000',
    summary: 'Single parent with $4,500 HSA/retirement deferral and standard deduction',
    filingStatus: 'head_of_household',
    grossIncome: 92000,
    preTaxDeductions: 4500,
    deductionMethod: 'standard',
    itemizedDeduction: 21000,
  },
  {
    id: 'high-itemizer',
    label: 'Itemized · $225,000',
    summary: 'Single homeowner itemizing $28,400 in mortgage interest, SALT, and charity',
    filingStatus: 'single',
    grossIncome: 225000,
    preTaxDeductions: 19500,
    deductionMethod: 'itemized',
    itemizedDeduction: 28400,
  },
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyExact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function TaxCalculator2021() {
  const [filingStatus, setFilingStatus] = useState<FilingStatus2021>('single');
  const [grossIncome, setGrossIncome] = useState<number>(75000);
  const [preTaxDeductions, setPreTaxDeductions] = useState<number>(5500);
  const [deductionMethod, setDeductionMethod] = useState<DeductionMethod>('standard');
  const [itemizedDeduction, setItemizedDeduction] = useState<number>(16500);
  const [customRates, setCustomRates] = useState<number[]>([...DEFAULT_BRACKET_RATES]);
  const [showBracketEditor, setShowBracketEditor] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string>('');

  const standardDeduction = STANDARD_DEDUCTIONS_2021[filingStatus];

  const result: TaxCalculationResult = useMemo(() => {
    const safeGross = Math.max(0, Number.isFinite(grossIncome) ? grossIncome : 0);
    const safePreTax = Math.min(
      safeGross,
      Math.max(0, Number.isFinite(preTaxDeductions) ? preTaxDeductions : 0)
    );
    const agi = Math.max(0, safeGross - safePreTax);

    const appliedDeduction =
      deductionMethod === 'standard'
        ? standardDeduction
        : Math.max(0, Number.isFinite(itemizedDeduction) ? itemizedDeduction : 0);

    const taxableIncome = Math.max(0, agi - appliedDeduction);
    const brackets = BRACKETS_2021[filingStatus];

    const slices: BracketSlice[] = [];
    let totalTax = 0;
    let marginalRate = customRates[0] ?? 10;

    brackets.forEach((bracket, idx) => {
      const rate = Math.max(0, Math.min(100, customRates[idx] ?? bracket.defaultRate));
      const upper = bracket.max ?? Infinity;
      const sliceAmount = Math.max(0, Math.min(taxableIncome, upper) - bracket.min);

      if (sliceAmount > 0) {
        marginalRate = rate;
      }

      const taxForSlice = sliceAmount * (rate / 100);
      totalTax += taxForSlice;

      slices.push({
        label:
          bracket.max === null
            ? `Over ${formatCurrency(bracket.min)}`
            : `${formatCurrency(bracket.min)} – ${formatCurrency(bracket.max)}`,
        rate,
        taxableSlice: sliceAmount,
        taxAmount: taxForSlice,
      });
    });

    if (taxableIncome === 0) {
      marginalRate = 0;
    }

    const netIncome = Math.max(0, safeGross - safePreTax - totalTax);
    const effectiveRate = safeGross > 0 ? (totalTax / safeGross) * 100 : 0;

    return {
      grossIncome: safeGross,
      preTaxDeductions: safePreTax,
      adjustedGrossIncome: agi,
      appliedDeduction,
      taxableIncome,
      totalTax,
      netIncome,
      effectiveRate,
      marginalRate,
      slices,
    };
  }, [
    filingStatus,
    grossIncome,
    preTaxDeductions,
    deductionMethod,
    itemizedDeduction,
    standardDeduction,
    customRates,
  ]);

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePreset(preset.id);
    setFilingStatus(preset.filingStatus);
    setGrossIncome(preset.grossIncome);
    setPreTaxDeductions(preset.preTaxDeductions);
    setDeductionMethod(preset.deductionMethod);
    setItemizedDeduction(preset.itemizedDeduction);
  };

  const handleRateChange = (index: number, value: string) => {
    const parsed = parseFloat(value);
    setCustomRates((prev) => {
      const next = [...prev];
      next[index] = Number.isFinite(parsed) ? Math.max(0, Math.min(99, parsed)) : 0;
      return next;
    });
  };

  const resetRates = () => {
    setCustomRates([...DEFAULT_BRACKET_RATES]);
  };

  const taxPctOfGross =
    result.grossIncome > 0 ? Math.min(100, (result.totalTax / result.grossIncome) * 100) : 0;
  const preTaxPctOfGross =
    result.grossIncome > 0
      ? Math.min(100 - taxPctOfGross, (result.preTaxDeductions / result.grossIncome) * 100)
      : 0;
  const netPctOfGross = Math.max(0, 100 - taxPctOfGross - preTaxPctOfGross);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 text-slate-900">
      {/* Interactive Scenario Presets */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Quick 2021 Tax Scenarios
            </h2>
            <p className="text-sm text-slate-500">
              Load a realistic 2021 taxpayer profile or customize every input below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActivePreset('');
              setFilingStatus('single');
              setGrossIncome(75000);
              setPreTaxDeductions(5500);
              setDeductionMethod('standard');
              setItemizedDeduction(16500);
              resetRates();
            }}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SCENARIO_PRESETS.map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 tabular-nums">
                  {preset.label}
                </div>
                <div className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {preset.summary}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Calculator Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Controls */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              2021 Tax Inputs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              2021 IRS Federal Income Tax Brackets · Tax Year 2021
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="tax2021-filing-status"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Filing Status (2021)
              </label>
              <select
                id="tax2021-filing-status"
                value={filingStatus}
                onChange={(e) => {
                  setActivePreset('');
                  setFilingStatus(e.target.value as FilingStatus2021);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              >
                {Object.entries(FILING_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label} (Std: {formatCurrency(STANDARD_DEDUCTIONS_2021[key as FilingStatus2021])})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tax2021-gross-income"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Annual Gross Income (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="tax2021-gross-income"
                  type="number"
                  min={0}
                  step={500}
                  value={grossIncome}
                  onChange={(e) => {
                    setActivePreset('');
                    setGrossIncome(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <input
                type="range"
                min={0}
                max={400000}
                step={1000}
                aria-label="Annual Gross Income Slider"
                value={Math.min(400000, grossIncome)}
                onChange={(e) => {
                  setActivePreset('');
                  setGrossIncome(Number(e.target.value));
                }}
                className="w-full mt-2 accent-emerald-700 cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="tax2021-pretax"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Pre-Tax Deductions (401(k), HSA, Traditional IRA)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="tax2021-pretax"
                  type="number"
                  min={0}
                  step={250}
                  value={preTaxDeductions}
                  onChange={(e) => {
                    setActivePreset('');
                    setPreTaxDeductions(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                2021 401(k) limit: $19,500 · HSA self-only limit: $3,600
              </p>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Deduction Type
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setDeductionMethod('standard');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    deductionMethod === 'standard'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2021 Standard ({formatCurrency(standardDeduction)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setDeductionMethod('itemized');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    deductionMethod === 'itemized'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Itemized Deduction
                </button>
              </div>
            </div>

            {deductionMethod === 'itemized' && (
              <div>
                <label
                  htmlFor="tax2021-itemized"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Itemized Deductions Amount (Schedule A)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                    $
                  </span>
                  <input
                    id="tax2021-itemized"
                    type="number"
                    min={0}
                    step={250}
                    value={itemizedDeduction}
                    onChange={(e) => {
                      setActivePreset('');
                      setItemizedDeduction(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
                {itemizedDeduction < standardDeduction && (
                  <p className="text-xs text-amber-700 mt-1">
                    Note: Your itemized amount is below the {formatCurrency(standardDeduction)} standard deduction for {FILING_STATUS_LABELS[filingStatus]}.
                  </p>
                )}
              </div>
            )}

            {/* Editable 2021 Bracket Rates */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowBracketEditor((prev) => !prev)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                >
                  {showBracketEditor
                    ? 'Hide Editable 2021 Bracket Rates'
                    : 'Customize 2021 Bracket Rates'}
                </button>
                {showBracketEditor && (
                  <button
                    type="button"
                    onClick={resetRates}
                    className="text-xs text-slate-500 hover:text-slate-800 underline"
                  >
                    Restore IRS 2021 Rates
                  </button>
                )}
              </div>

              {showBracketEditor && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {customRates.map((rate, index) => (
                    <div key={index}>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Tier {index + 1} (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        step={0.5}
                        value={rate}
                        onChange={(e) => handleRateChange(index, e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results & Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Primary KPI Output */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-medium text-slate-500">
                  Estimated 2021 Federal Income Tax
                </h2>
                <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {formatCurrencyExact(result.totalTax)}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">Net Take-Home (Before FICA/State)</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                  {formatCurrencyExact(result.netIncome)}
                </div>
              </div>
            </div>

            {/* Key Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Taxable Income</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(result.taxableIncome)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Marginal Bracket</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {result.marginalRate.toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Effective Tax Rate</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {result.effectiveRate.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Monthly Federal Tax</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrencyExact(result.totalTax / 12)}
                </div>
              </div>
            </div>

            {/* Visual Income Allocation Bar */}
            <div className="pt-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
                <span>Gross Income Allocation</span>
                <span className="font-mono tabular-nums text-slate-500">
                  100% ({formatCurrency(result.grossIncome)})
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${netPctOfGross}%` }}
                  className="bg-emerald-600 h-full transition-all duration-200"
                  title={`Net After Federal Tax: ${netPctOfGross.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${preTaxPctOfGross}%` }}
                  className="bg-slate-400 h-full transition-all duration-200"
                  title={`Pre-Tax Deductions: ${preTaxPctOfGross.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${taxPctOfGross}%` }}
                  className="bg-amber-600 h-full transition-all duration-200"
                  title={`2021 Federal Tax: ${taxPctOfGross.toFixed(1)}%`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Net After Federal Tax ({netPctOfGross.toFixed(1)}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" />
                  Pre-Tax Deferrals ({preTaxPctOfGross.toFixed(1)}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
                  Federal Income Tax ({taxPctOfGross.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              Step-by-Step 2021 Calculation Trace
            </h2>
            <div className="space-y-2 text-sm border-b border-slate-100 pb-4 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-600">1. Gross Annual Income</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrencyExact(result.grossIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">2. Less Pre-Tax Deductions (401k / HSA)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  -{formatCurrencyExact(result.preTaxDeductions)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-100">
                <span className="text-slate-700 font-medium">3. Adjusted Gross Income (AGI)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrencyExact(result.adjustedGrossIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  4. Less {deductionMethod === 'standard' ? '2021 Standard' : 'Itemized'} Deduction
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  -{formatCurrencyExact(result.appliedDeduction)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-100">
                <span className="text-slate-900 font-semibold">5. 2021 Federal Taxable Income</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {formatCurrencyExact(result.taxableIncome)}
                </span>
              </div>
            </div>

            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Progressive Bracket Breakdown ({FILING_STATUS_LABELS[filingStatus]})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">2021 Income Range</th>
                    <th className="py-2 px-3 font-medium text-right">Rate</th>
                    <th className="py-2 px-3 font-medium text-right">Taxed Amount</th>
                    <th className="py-2 pl-3 font-medium text-right">Tax Owed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.slices.map((slice, idx) => (
                    <tr
                      key={idx}
                      className={slice.taxableSlice > 0 ? 'text-slate-900' : 'text-slate-400'}
                    >
                      <td className="py-2 pr-3 font-mono tabular-nums">{slice.label}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-right">
                        {slice.rate.toFixed(1)}%
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-right">
                        {formatCurrencyExact(slice.taxableSlice)}
                      </td>
                      <td className="py-2 pl-3 font-mono tabular-nums font-medium text-right">
                        {formatCurrencyExact(slice.taxAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 font-semibold text-slate-900">
                    <td colSpan={3} className="py-2.5 pr-3">
                      Total Estimated 2021 Federal Income Tax
                    </td>
                    <td className="py-2.5 pl-3 font-mono tabular-nums text-right">
                      {formatCurrencyExact(result.totalTax)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            2021 Tax Calculator Summary: How 2021 Federal Income Tax Is Calculated
          </h2>
          <p className="text-base text-slate-700">
            A 2021 tax calculator determines your federal income tax liability by subtracting pre-tax retirement or health savings contributions and your 2021 standard or itemized deduction from gross income, then applying the seven progressive IRS tax brackets (10% to 37%) to each slice of taxable income. The core formula is: <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Taxable Income = Gross Income − Pre-Tax Deductions − Standard/Itemized Deduction</span>, followed by <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Total Tax = Σ (Bracket Income Slice × Bracket Rate)</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How the 2021 Tax Calculation Works Step by Step
          </h2>
          <p>
            Understanding how a tax calculator 2021 computes your final federal obligation requires separating your total earnings from the portion of income that the Internal Revenue Service actually taxes. Many filers mistakenly multiply their entire salary by their highest marginal bracket, which significantly overstates their real tax bill. Because the United States uses a progressive marginal system, only the dollars inside each tier are taxed at that tier&apos;s rate.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Determine Gross Income and Above-the-Line Pre-Tax Deductions
          </h3>
          <p>
            Start with total annual gross income across W-2 wages, freelance 1099 earnings, taxable interest, and dividends. Next, subtract eligible above-the-line adjustments and payroll pre-tax deferrals. For tax year 2021, employees could defer up to $19,500 into a traditional 401(k) or 403(b) plan (plus $6,500 catch-up for age 50 and older), contribute up to $3,600 for self-only or $7,200 for family coverage in a Health Savings Account (HSA), and deduct eligible student loan interest up to $2,500. Subtracting these amounts produces your Adjusted Gross Income (AGI).
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Apply the 2021 Standard Deduction or Schedule A Itemized Deductions
          </h3>
          <p>
            From AGI, you subtract whichever is larger: your filing status&apos;s 2021 standard deduction or your total itemized deductions from Schedule A. For 2021, the IRS set the standard deduction at $12,550 for Single and Married Filing Separately filers, $18,800 for Head of Household filers, and $25,100 for Married Filing Jointly filers. Taxpayers who itemize typically combine mortgage interest on up to $750,000 of qualified acquisition debt, state and local taxes (capped at $10,000 under SALT rules), and qualified charitable donations. Note that in 2021 specifically, non-itemizers could also claim an above-the-line charitable cash deduction of up to $300 ($600 if married filing jointly), which you can add to your pre-tax deduction input if applicable.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Slice Taxable Income Across 2021 Progressive Brackets
          </h3>
          <p>
            Once you arrive at taxable income, the calculator distributes those dollars sequentially from the lowest 10% bracket upward through 12%, 22%, 24%, 32%, 35%, and 37%. Every taxpayer pays 10% on their initial taxable dollars, regardless of whether their total income reaches six or seven figures. The highest bracket touched by your final dollar of taxable income is your marginal tax rate, while your total federal tax divided by total gross income yields your effective tax rate.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked 2021 Tax Calculator Examples with Exact Numbers
          </h2>
          <p>
            Reviewing concrete numbers makes it easier to benchmark your 2021 return, amend a prior-year filing using Form 1040-X, or audit prior-year withholding accuracy. Below are three realistic scenarios modeled using official 2021 IRS thresholds.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Early-Career Single Filer ($58,000 Gross Income)
          </h3>
          <p>
            Suppose an unmarried marketing specialist earned $58,000 in 2021 and contributed $3,000 to a traditional 401(k). Their AGI equals $55,000 ($58,000 − $3,000). Taking the 2021 Single standard deduction of $12,550 reduces taxable income to $42,450. Applying the 2021 Single brackets: the first $9,950 is taxed at 10% ($995.00), the next $30,575 from $9,950 to $40,525 is taxed at 12% ($3,669.00), and the remaining $1,925 above $40,525 is taxed at 22% ($423.50). Total 2021 federal income tax equals $5,087.50, resulting in a 22% marginal rate, an 8.77% effective tax rate on gross income, and $49,912.50 in net income after federal income tax and 401(k) deferral.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Dual-Income Married Household ($145,000 Gross Income)
          </h3>
          <p>
            Consider a married couple filing jointly with combined W-2 earnings of $145,000 and $12,000 in combined pre-tax 401(k) and HSA deferrals. Their 2021 AGI is $133,000. Subtracting the $25,100 Married Filing Jointly standard deduction leaves $107,900 in taxable income. Under 2021 joint brackets, the first $19,900 is taxed at 10% ($1,990.00), the next $61,150 up to $81,050 is taxed at 12% ($7,338.00), and the remaining $26,850 above $81,050 falls into the 22% bracket ($5,907.00). Their total 2021 federal income tax is $15,235.00—an effective rate of just 10.51% despite sitting in the 22% marginal bracket.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: High-Income Single Homeowner Itemizing Deductions ($225,000 Gross Income)
          </h3>
          <p>
            A single software engineer earning $225,000 maxed out their 2021 traditional 401(k) at $19,500, lowering AGI to $205,500. Because they paid $15,400 in mortgage interest, $10,000 in state and local taxes, and $3,000 to charity ($28,400 total), itemizing beats the $12,550 standard deduction by $15,850. Their 2021 taxable income becomes $177,100 ($205,500 − $28,400). Tax across the brackets totals $995.00 (10%) + $3,669.00 (12%) + $10,087.00 (22%) + $18,852.00 (24%) + $3,896.00 (32% on $12,175 above $164,925), yielding $37,499.00 in total federal income tax, a 32% marginal rate, and a 16.67% effective tax rate.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            2021 Federal Income Tax Brackets &amp; Standard Deduction Reference Table
          </h2>
          <p>
            The table below compiles the official IRS Revenue Procedure 2020-45 taxable income thresholds and standard deductions for tax year 2021 across all four primary filing statuses.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">2021 Rate</th>
                  <th className="py-2.5 px-3 font-semibold">Single</th>
                  <th className="py-2.5 px-3 font-semibold">Married Filing Jointly</th>
                  <th className="py-2.5 px-3 font-semibold">Married Filing Separately</th>
                  <th className="py-2.5 px-3 font-semibold">Head of Household</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">10%</td>
                  <td className="py-2 px-3">$0 – $9,950</td>
                  <td className="py-2 px-3">$0 – $19,900</td>
                  <td className="py-2 px-3">$0 – $9,950</td>
                  <td className="py-2 px-3">$0 – $14,200</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">12%</td>
                  <td className="py-2 px-3">$9,951 – $40,525</td>
                  <td className="py-2 px-3">$19,901 – $81,050</td>
                  <td className="py-2 px-3">$9,951 – $40,525</td>
                  <td className="py-2 px-3">$14,201 – $54,200</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">22%</td>
                  <td className="py-2 px-3">$40,526 – $86,375</td>
                  <td className="py-2 px-3">$81,051 – $172,750</td>
                  <td className="py-2 px-3">$40,526 – $86,375</td>
                  <td className="py-2 px-3">$54,201 – $86,350</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">24%</td>
                  <td className="py-2 px-3">$86,376 – $164,925</td>
                  <td className="py-2 px-3">$172,751 – $329,850</td>
                  <td className="py-2 px-3">$86,376 – $164,925</td>
                  <td className="py-2 px-3">$86,351 – $164,900</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">32%</td>
                  <td className="py-2 px-3">$164,926 – $209,425</td>
                  <td className="py-2 px-3">$329,851 – $418,850</td>
                  <td className="py-2 px-3">$164,926 – $209,425</td>
                  <td className="py-2 px-3">$164,901 – $209,400</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">35%</td>
                  <td className="py-2 px-3">$209,426 – $523,600</td>
                  <td className="py-2 px-3">$418,851 – $628,300</td>
                  <td className="py-2 px-3">$209,426 – $314,150</td>
                  <td className="py-2 px-3">$209,401 – $523,600</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">37%</td>
                  <td className="py-2 px-3">Over $523,600</td>
                  <td className="py-2 px-3">Over $628,300</td>
                  <td className="py-2 px-3">Over $314,150</td>
                  <td className="py-2 px-3">Over $523,600</td>
                </tr>
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td className="py-2.5 px-3">Std. Deduction</td>
                  <td className="py-2.5 px-3">$12,550</td>
                  <td className="py-2.5 px-3">$25,100</td>
                  <td className="py-2.5 px-3">$12,550</td>
                  <td className="py-2.5 px-3">$18,800</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Mistakes, Tax Optimization Tips &amp; 2021 Filing Rules
          </h2>
          <p>
            When reviewing a 2021 return or running retrospective projections in a 2021 tax calculator, small classification errors can skew results by thousands of dollars. Keep these practical verification rules in mind:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Confusing Ordinary Income with FICA Payroll Taxes:</strong> This calculator estimates federal ordinary income tax. W-2 workers also paid 6.2% Social Security tax (up to the 2021 wage base limit of $142,800) and 1.45% Medicare tax (plus 0.9% Additional Medicare Tax above $200,000 single / $250,000 joint). Self-employed filers paid both halves (15.3% SE tax) before deducting half of self-employment tax above the line.
            </li>
            <li>
              <strong>Overlooking 2021-Specific Relief &amp; Credits:</strong> Tax year 2021 featured major one-time expansions under the American Rescue Plan Act, including the third Economic Impact Payment ($1,400 per eligible person), an expanded Child Tax Credit ($3,600 under age 6; $3,000 ages 6–17), and an expanded Child and Dependent Care Credit. Credits reduce tax owed dollar-for-dollar after brackets are applied.
            </li>
            <li>
              <strong>Applying Current-Year Brackets to a 2021 Return:</strong> Inflation adjustments widen federal brackets every year. Using 2023 or 2024 brackets on 2021 income understates 2021 tax liability. Always match income to the exact tax year when preparing back taxes or Form 1040-X amendments.
            </li>
            <li>
              <strong>Filing Status Verification for Head of Household:</strong> Unmarried taxpayers who paid more than half the cost of keeping up a home for a qualifying child or dependent qualify for Head of Household, gaining a $6,250 larger standard deduction and wider 10% and 12% brackets compared to Single status.
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the 2021 Tax Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. What was the standard deduction for the 2021 tax year?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              For the 2021 tax year, the IRS standard deduction was $12,550 for Single filers and Married individuals filing separately, $18,800 for Head of Household filers, and $25,100 for Married couples filing jointly. Taxpayers age 65 or older or legally blind received an additional $1,700 (unmarried) or $1,350 per qualifying spouse (married).
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. How is effective tax rate different from marginal tax bracket in 2021?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Your marginal tax bracket is the highest percentage rate applied to your last dollar of taxable income (such as 22% or 24%). Your effective tax rate is your total federal income tax divided by your total gross income. Because deductions shelter part of your income and lower slices are taxed at 10% and 12%, your effective rate is always lower than your marginal bracket.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Can I still file or amend a 2021 tax return?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Under IRS rules, taxpayers generally have three years from the original filing deadline (or two years from the date tax was paid, whichever is later) to claim a refund on an original or amended 2021 Form 1040-X. However, if you owe unpaid taxes for 2021, there is no statute of limitations on filing unfiled returns, and prompt filing limits failure-to-file penalties.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Does this tax calculator 2021 include state income tax or Social Security?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              No. This 2021 tax calculator isolates federal ordinary income tax liability based on IRS Form 1040 rules. State income taxes vary from 0% (in states like Texas and Florida) to over 13% (in California), and FICA payroll taxes add 7.65% for W-2 employees up to the $142,800 Social Security wage cap in 2021.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Should I choose standard or itemized deductions in the 2021 tax calculator?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              You should select whichever method produces the larger deduction for your filing status. Most taxpayers in 2021 used the standard deduction because the 2017 Tax Cuts and Jobs Act nearly doubled standard thresholds and capped state and local tax (SALT) deductions at $10,000. Itemizing makes sense only when mortgage interest, SALT, and charitable gifts exceed your standard deduction.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. How do 401(k) and HSA contributions lower my 2021 federal income tax?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Traditional 401(k) and HSA contributions reduce your taxable income dollar-for-dollar at your highest marginal tax rate. For example, a Single filer in the 22% marginal bracket who contributed $5,000 to a pre-tax 401(k) in 2021 lowered their Adjusted Gross Income by $5,000 and saved $1,100 in federal income tax ($5,000 × 22%).
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Are long-term capital gains taxed at the same 2021 ordinary brackets?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              No. Assets held longer than one year and qualified dividends received preferential 2021 long-term capital gains rates of 0%, 15%, or 20% depending on total taxable income. Short-term capital gains on assets held for one year or less are taxed at the ordinary 2021 income tax brackets shown in this calculator.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
