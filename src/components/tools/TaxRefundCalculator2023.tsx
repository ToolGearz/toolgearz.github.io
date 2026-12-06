import React, { useMemo, useState } from 'react';

type FilingStatus2023 =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';

type DeductionMethod = 'standard' | 'itemized';

interface TaxBracket2023 {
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

interface RefundPreset {
  id: string;
  label: string;
  summary: string;
  filingStatus: FilingStatus2023;
  grossIncome: number;
  preTaxDeductions: number;
  deductionMethod: DeductionMethod;
  itemizedDeduction: number;
  federalWithheld: number;
  taxCredits: number;
}

interface RefundCalculationResult {
  grossIncome: number;
  preTaxDeductions: number;
  adjustedGrossIncome: number;
  appliedDeduction: number;
  taxableIncome: number;
  taxBeforeCredits: number;
  taxCredits: number;
  netTaxLiability: number;
  federalWithheld: number;
  refundOrOwedDelta: number; // positive = refund, negative = owed
  isRefund: boolean;
  effectiveRate: number;
  marginalRate: number;
  slices: BracketSlice[];
}

const FILING_STATUS_LABELS: Record<FilingStatus2023, string> = {
  single: 'Single',
  married_jointly: 'Married Filing Jointly',
  married_separately: 'Married Filing Separately',
  head_of_household: 'Head of Household',
};

const STANDARD_DEDUCTIONS_2023: Record<FilingStatus2023, number> = {
  single: 13850,
  married_jointly: 27700,
  married_separately: 13850,
  head_of_household: 20800,
};

const BRACKETS_2023: Record<FilingStatus2023, TaxBracket2023[]> = {
  single: [
    { min: 0, max: 11000, defaultRate: 10 },
    { min: 11000, max: 44725, defaultRate: 12 },
    { min: 44725, max: 95375, defaultRate: 22 },
    { min: 95375, max: 182100, defaultRate: 24 },
    { min: 182100, max: 231250, defaultRate: 32 },
    { min: 231250, max: 578125, defaultRate: 35 },
    { min: 578125, max: null, defaultRate: 37 },
  ],
  married_jointly: [
    { min: 0, max: 22000, defaultRate: 10 },
    { min: 22000, max: 89450, defaultRate: 12 },
    { min: 89450, max: 190750, defaultRate: 22 },
    { min: 190750, max: 364200, defaultRate: 24 },
    { min: 364200, max: 462500, defaultRate: 32 },
    { min: 462500, max: 693750, defaultRate: 35 },
    { min: 693750, max: null, defaultRate: 37 },
  ],
  married_separately: [
    { min: 0, max: 11000, defaultRate: 10 },
    { min: 11000, max: 44725, defaultRate: 12 },
    { min: 44725, max: 95375, defaultRate: 22 },
    { min: 95375, max: 182100, defaultRate: 24 },
    { min: 182100, max: 231250, defaultRate: 32 },
    { min: 231250, max: 346875, defaultRate: 35 },
    { min: 346875, max: null, defaultRate: 37 },
  ],
  head_of_household: [
    { min: 0, max: 15700, defaultRate: 10 },
    { min: 15700, max: 59850, defaultRate: 12 },
    { min: 59850, max: 95350, defaultRate: 22 },
    { min: 95350, max: 182100, defaultRate: 24 },
    { min: 182100, max: 231250, defaultRate: 32 },
    { min: 231250, max: 578100, defaultRate: 35 },
    { min: 578100, max: null, defaultRate: 37 },
  ],
};

const DEFAULT_RATES_2023 = [10, 12, 22, 24, 32, 35, 37];

const REFUND_PRESETS: RefundPreset[] = [
  {
    id: 'single-refund',
    label: 'Single Refund · $68,000',
    summary: 'W-2 earner with $4,000 401(k), $8,200 withheld, $0 credits',
    filingStatus: 'single',
    grossIncome: 68000,
    preTaxDeductions: 4000,
    deductionMethod: 'standard',
    itemizedDeduction: 15000,
    federalWithheld: 8200,
    taxCredits: 0,
  },
  {
    id: 'family-ctc',
    label: 'Joint Family · $135,000',
    summary: 'Married couple with 2 children ($4,000 CTC) & $10,500 withheld',
    filingStatus: 'married_jointly',
    grossIncome: 135000,
    preTaxDeductions: 10000,
    deductionMethod: 'standard',
    itemizedDeduction: 29000,
    federalWithheld: 10500,
    taxCredits: 4000,
  },
  {
    id: 'balance-owed',
    label: 'Balance Owed · $110,000',
    summary: 'Single earner with side income ($9,800 withheld, under-withheld)',
    filingStatus: 'single',
    grossIncome: 110000,
    preTaxDeductions: 5000,
    deductionMethod: 'standard',
    itemizedDeduction: 16000,
    federalWithheld: 9800,
    taxCredits: 0,
  },
  {
    id: 'hoh-refund',
    label: 'Head of Household · $74,000',
    summary: 'Single parent with $3,000 HSA, $2,000 credit, and $4,900 withheld',
    filingStatus: 'head_of_household',
    grossIncome: 74000,
    preTaxDeductions: 3000,
    deductionMethod: 'standard',
    itemizedDeduction: 22000,
    federalWithheld: 4900,
    taxCredits: 2000,
  },
];

function formatWholeCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function TaxRefundCalculator2023() {
  const [filingStatus, setFilingStatus] = useState<FilingStatus2023>('single');
  const [grossIncome, setGrossIncome] = useState<number>(68000);
  const [preTaxDeductions, setPreTaxDeductions] = useState<number>(4000);
  const [deductionMethod, setDeductionMethod] = useState<DeductionMethod>('standard');
  const [itemizedDeduction, setItemizedDeduction] = useState<number>(15500);
  const [federalWithheld, setFederalWithheld] = useState<number>(8200);
  const [taxCredits, setTaxCredits] = useState<number>(0);
  const [customRates, setCustomRates] = useState<number[]>([...DEFAULT_RATES_2023]);
  const [showBracketEditor, setShowBracketEditor] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string>('single-refund');

  const standardDeduction = STANDARD_DEDUCTIONS_2023[filingStatus];

  const result: RefundCalculationResult = useMemo(() => {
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
    const brackets = BRACKETS_2023[filingStatus];

    const slices: BracketSlice[] = [];
    let taxBeforeCredits = 0;
    let marginalRate = customRates[0] ?? 10;

    brackets.forEach((bracket, idx) => {
      const rate = Math.max(0, Math.min(100, customRates[idx] ?? bracket.defaultRate));
      const upper = bracket.max ?? Infinity;
      const sliceAmount = Math.max(0, Math.min(taxableIncome, upper) - bracket.min);

      if (sliceAmount > 0) {
        marginalRate = rate;
      }

      const taxForSlice = sliceAmount * (rate / 100);
      taxBeforeCredits += taxForSlice;

      slices.push({
        label:
          bracket.max === null
            ? `Over ${formatWholeCurrency(bracket.min)}`
            : `${formatWholeCurrency(bracket.min)} – ${formatWholeCurrency(bracket.max)}`,
        rate,
        taxableSlice: sliceAmount,
        taxAmount: taxForSlice,
      });
    });

    if (taxableIncome === 0) {
      marginalRate = 0;
    }

    const safeCredits = Math.max(0, Number.isFinite(taxCredits) ? taxCredits : 0);
    const safeWithheld = Math.max(0, Number.isFinite(federalWithheld) ? federalWithheld : 0);
    const netTaxLiability = Math.max(0, taxBeforeCredits - safeCredits);
    const refundOrOwedDelta = safeWithheld - netTaxLiability;
    const isRefund = refundOrOwedDelta >= 0;
    const effectiveRate = safeGross > 0 ? (netTaxLiability / safeGross) * 100 : 0;

    return {
      grossIncome: safeGross,
      preTaxDeductions: safePreTax,
      adjustedGrossIncome: agi,
      appliedDeduction,
      taxableIncome,
      taxBeforeCredits,
      taxCredits: safeCredits,
      netTaxLiability,
      federalWithheld: safeWithheld,
      refundOrOwedDelta,
      isRefund,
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
    federalWithheld,
    taxCredits,
    customRates,
  ]);

  const applyPreset = (preset: RefundPreset) => {
    setActivePreset(preset.id);
    setFilingStatus(preset.filingStatus);
    setGrossIncome(preset.grossIncome);
    setPreTaxDeductions(preset.preTaxDeductions);
    setDeductionMethod(preset.deductionMethod);
    setItemizedDeduction(preset.itemizedDeduction);
    setFederalWithheld(preset.federalWithheld);
    setTaxCredits(preset.taxCredits);
  };

  const handleRateChange = (index: number, value: string) => {
    const parsed = parseFloat(value);
    setCustomRates((prev) => {
      const next = [...prev];
      next[index] = Number.isFinite(parsed) ? Math.max(0, Math.min(99, parsed)) : 0;
      return next;
    });
  };

  const maxBarBaseline = Math.max(1, result.federalWithheld, result.netTaxLiability);
  const withheldBarPct = (result.federalWithheld / maxBarBaseline) * 100;
  const taxBarPct = (result.netTaxLiability / maxBarBaseline) * 100;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 text-slate-900">
      {/* Quick Scenarios */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Quick 2023 Refund &amp; Balance Due Scenarios
            </h2>
            <p className="text-sm text-slate-500">
              Test refund vs. under-withholding situations using official 2023 IRS thresholds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              applyPreset(REFUND_PRESETS[0]);
              setCustomRates([...DEFAULT_RATES_2023]);
            }}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {REFUND_PRESETS.map((preset) => {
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
        {/* Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              2023 Income, Withholding &amp; Credits
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              2023 IRS Standard Deductions &amp; Brackets · Tax Year 2023
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="refund2023-status"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Filing Status (2023)
              </label>
              <select
                id="refund2023-status"
                value={filingStatus}
                onChange={(e) => {
                  setActivePreset('');
                  setFilingStatus(e.target.value as FilingStatus2023);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              >
                {Object.entries(FILING_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label} (Std: {formatWholeCurrency(STANDARD_DEDUCTIONS_2023[key as FilingStatus2023])})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="refund2023-gross"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Annual Gross Income (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="refund2023-gross"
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
                aria-label="2023 Gross Income Slider"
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
                htmlFor="refund2023-pretax"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Pre-Tax Deductions (401(k), HSA, Traditional IRA)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="refund2023-pretax"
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
                  2023 Standard ({formatWholeCurrency(standardDeduction)})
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
                  htmlFor="refund2023-itemized"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Itemized Deductions Amount (Schedule A)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                    $
                  </span>
                  <input
                    id="refund2023-itemized"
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
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="refund2023-withheld"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Federal Tax Withheld / Est. Paid
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                    $
                  </span>
                  <input
                    id="refund2023-withheld"
                    type="number"
                    min={0}
                    step={100}
                    value={federalWithheld}
                    onChange={(e) => {
                      setActivePreset('');
                      setFederalWithheld(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="refund2023-credits"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  2023 Tax Credits (CTC, Edu, EV)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                    $
                  </span>
                  <input
                    id="refund2023-credits"
                    type="number"
                    min={0}
                    step={100}
                    value={taxCredits}
                    onChange={(e) => {
                      setActivePreset('');
                      setTaxCredits(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Editable 2023 Bracket Rates */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowBracketEditor((prev) => !prev)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                >
                  {showBracketEditor
                    ? 'Hide Editable 2023 Bracket Rates'
                    : 'Customize 2023 Bracket Rates'}
                </button>
                {showBracketEditor && (
                  <button
                    type="button"
                    onClick={() => setCustomRates([...DEFAULT_RATES_2023])}
                    className="text-xs text-slate-500 hover:text-slate-800 underline"
                  >
                    Restore IRS 2023 Rates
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

        {/* Outputs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-medium text-slate-500">
                  {result.isRefund ? 'Estimated 2023 Tax Refund' : 'Estimated 2023 Balance Owed'}
                </h2>
                <div
                  className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums mt-1 ${
                    result.isRefund ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {formatCurrency(Math.abs(result.refundOrOwedDelta))}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {result.isRefund
                    ? 'Overpaid via payroll withholding or estimated payments — refund due from IRS.'
                    : 'Withholding fell short of net tax liability — balance due upon filing.'}
                </p>
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">Net 2023 Tax Liability</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(result.netTaxLiability)}
                </div>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Taxable Income</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatWholeCurrency(result.taxableIncome)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Tax Before Credits</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(result.taxBeforeCredits)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Effective Tax Rate</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {result.effectiveRate.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Marginal Bracket</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {result.marginalRate.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Visual Withholding vs Tax Liability Comparison */}
            <div className="pt-5 space-y-3">
              <div className="text-xs font-medium text-slate-700">
                Payments Withheld vs. Net 2023 Tax Liability
              </div>
              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1">
                    <span>Federal Tax Withheld / Estimated Paid</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(result.federalWithheld)}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${withheldBarPct}%` }}
                      className="h-full bg-emerald-600 transition-all duration-200"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1">
                    <span>Net 2023 Federal Tax Liability (After Credits)</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(result.netTaxLiability)}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${taxBarPct}%` }}
                      className={`h-full transition-all duration-200 ${
                        result.isRefund ? 'bg-slate-600' : 'bg-red-600'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              Step-by-Step 2023 Refund Calculation Trace
            </h2>
            <div className="space-y-2 text-sm border-b border-slate-100 pb-4 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-600">1. Gross Income − Pre-Tax Deductions (AGI)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.adjustedGrossIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  2. Less {deductionMethod === 'standard' ? '2023 Standard' : 'Itemized'} Deduction
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  -{formatCurrency(result.appliedDeduction)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-700 font-medium">3. 2023 Taxable Income</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(result.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">4. Gross Tax Before Credits (Bracket Sum)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.taxBeforeCredits)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">5. Less 2023 Tax Credits</span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  -{formatCurrency(result.taxCredits)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-100">
                <span className="text-slate-700 font-medium">6. Net 2023 Federal Tax Liability</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(result.netTaxLiability)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">7. Federal Tax Withheld / Estimated Paid</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.federalWithheld)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-100">
                <span className="font-semibold text-slate-900">
                  8. {result.isRefund ? 'Estimated Tax Refund' : 'Estimated Balance Owed'}
                </span>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    result.isRefund ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {result.isRefund ? '+' : '-'}
                  {formatCurrency(Math.abs(result.refundOrOwedDelta))}
                </span>
              </div>
            </div>

            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              2023 Bracket Breakdown ({FILING_STATUS_LABELS[filingStatus]})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">2023 Income Range</th>
                    <th className="py-2 px-3 font-medium text-right">Rate</th>
                    <th className="py-2 px-3 font-medium text-right">Taxed Amount</th>
                    <th className="py-2 pl-3 font-medium text-right">Tax</th>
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
                        {formatCurrency(slice.taxableSlice)}
                      </td>
                      <td className="py-2 pl-3 font-mono tabular-nums font-medium text-right">
                        {formatCurrency(slice.taxAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            2023 Tax Refund Calculator Summary &amp; Refund Formula
          </h2>
          <p className="text-base text-slate-700">
            A 2023 tax refund calculator estimates whether you will receive an IRS refund or owe a remaining balance by comparing your total federal tax withheld and tax credits against your 2023 net tax liability. The core refund equation is: <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Refund (or Balance Owed) = Federal Tax Withheld − max(0, Gross Bracket Tax − Tax Credits)</span>, using 2023 IRS standard deductions ($13,850 Single / $27,700 Joint) and inflation-adjusted 2023 tax brackets.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Your 2023 Federal Tax Refund Is Calculated Step by Step
          </h2>
          <p>
            Receiving a tax refund—or writing a check to the Treasury—comes down to the gap between what you owed across the entire 2023 calendar year and what was already remitted on your behalf through paycheck W-2 withholding (Box 2) or quarterly estimated payments (Form 1040-ES). Because 2023 experienced one of the largest inflation adjustments in decades (~7.1% bracket expansion under IRS Revenue Procedure 2022-38), many workers whose paychecks did not fully keep pace with inflation saw larger refunds or lower effective tax rates.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Compute Adjusted Gross Income and 2023 Taxable Income
          </h3>
          <p>
            Start with total 2023 gross earnings across W-2 wages, side business revenue, bank interest, and taxable investment income. Subtract pre-tax payroll deferrals such as traditional 401(k) contributions (up to $22,500 in 2023, or $30,000 if age 50+), Health Savings Account contributions ($3,850 individual / $7,750 family in 2023), and deductible traditional IRA contributions to find Adjusted Gross Income (AGI). Next, subtract the larger of your 2023 standard deduction ($13,850 Single, $20,800 Head of Household, $27,700 Married Filing Jointly) or your Schedule A itemized deductions.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Apply 2023 Progressive Brackets and Subtract Tax Credits
          </h3>
          <p>
            Your taxable income flows through the seven 2023 marginal tiers—10%, 12%, 22%, 24%, 32%, 35%, and 37%—to establish gross tax before credits. Unlike deductions, which reduce taxable income, tax credits reduce your actual tax bill dollar-for-dollar. Common 2023 credits include the Child Tax Credit ($2,000 per qualifying child under age 17), Child and Dependent Care Credit, American Opportunity or Lifetime Learning education credits, and Clean Vehicle / residential energy credits. Subtracting credits yields your Net 2023 Federal Tax Liability.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Compare Net Tax Liability Against Total Tax Withheld
          </h3>
          <p>
            Finally, compare total federal income tax withheld across all W-2s, 1099s, and quarterly Form 1040-ES payments against your Net Tax Liability. If withholding exceeds net liability, the difference is your Estimated Tax Refund. If net liability exceeds withholding, the shortfall is your Estimated Balance Owed.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked 2023 Tax Refund Calculator Examples
          </h2>
          <p>
            The three scenarios below illustrate how paycheck withholding, retirement deferrals, and family tax credits swing a 2023 return between a refund and a balance due.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Single W-2 Employee Receiving a Refund ($68,000 Gross Income)
          </h3>
          <p>
            An unmarried analyst earned $68,000 in 2023, deferred $4,000 into a traditional 401(k), and had $8,200 in federal income tax withheld on Form W-2 Box 2. AGI equals $64,000. Subtracting the $13,850 Single standard deduction yields $50,150 in taxable income. Under 2023 Single brackets, tax equals $1,100.00 (10% on $11,000) + $4,047.00 (12% on $33,725 from $11,000 to $44,725) + $1,193.50 (22% on $5,425 above $44,725), totaling $6,340.50. Because $8,200.00 was withheld, the taxpayer receives an estimated 2023 tax refund of $1,859.50 ($8,200.00 − $6,340.50).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Married Couple with Two Children ($135,000 Gross Income)
          </h3>
          <p>
            A married couple filing jointly earned $135,000 in 2023, contributed $10,000 pre-tax, claimed two children qualifying for $4,000 in Child Tax Credit, and had $10,500 withheld. AGI is $125,000; minus the $27,700 joint standard deduction, taxable income is $97,300. Bracket tax before credits equals $2,200.00 (10% on $22,000) + $8,094.00 (12% on $67,450) + $1,727.00 (22% on $7,850 above $89,450) = $12,021.00. Applying the $4,000.00 Child Tax Credit lowers net tax liability to $8,021.00. With $10,500.00 withheld, the couple receives a $2,479.00 refund.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Under-Withheld Earner Owing a Balance ($110,000 Gross Income)
          </h3>
          <p>
            A single consultant earned $110,000 across a day job and un-withheld side income, deferred $5,000 into an HSA/IRA, and remitted only $9,800 in combined withholding. AGI is $105,000, and taxable income after the $13,850 standard deduction is $91,150. Bracket tax totals $1,100.00 (10%) + $4,047.00 (12%) + $10,213.50 (22% on $46,425 above $44,725) = $15,360.50. Comparing $9,800.00 paid against $15,360.50 owed leaves an estimated balance due of $5,560.50.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            2023 IRS Tax Brackets &amp; Standard Deduction Reference Table
          </h2>
          <p>
            Reference the official 2023 IRS Revenue Procedure 2022-38 thresholds below when auditing your W-2 or Form 1040 return.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">2023 Rate</th>
                  <th className="py-2.5 px-3 font-semibold">Single</th>
                  <th className="py-2.5 px-3 font-semibold">Married Filing Jointly</th>
                  <th className="py-2.5 px-3 font-semibold">Married Filing Separately</th>
                  <th className="py-2.5 px-3 font-semibold">Head of Household</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">10%</td>
                  <td className="py-2 px-3">$0 – $11,000</td>
                  <td className="py-2 px-3">$0 – $22,000</td>
                  <td className="py-2 px-3">$0 – $11,000</td>
                  <td className="py-2 px-3">$0 – $15,700</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">12%</td>
                  <td className="py-2 px-3">$11,001 – $44,725</td>
                  <td className="py-2 px-3">$22,001 – $89,450</td>
                  <td className="py-2 px-3">$11,001 – $44,725</td>
                  <td className="py-2 px-3">$15,701 – $59,850</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">22%</td>
                  <td className="py-2 px-3">$44,726 – $95,375</td>
                  <td className="py-2 px-3">$89,451 – $190,750</td>
                  <td className="py-2 px-3">$44,726 – $95,375</td>
                  <td className="py-2 px-3">$59,851 – $95,350</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">24%</td>
                  <td className="py-2 px-3">$95,376 – $182,100</td>
                  <td className="py-2 px-3">$190,751 – $364,200</td>
                  <td className="py-2 px-3">$95,376 – $182,100</td>
                  <td className="py-2 px-3">$95,351 – $182,100</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">32%</td>
                  <td className="py-2 px-3">$182,101 – $231,250</td>
                  <td className="py-2 px-3">$364,201 – $462,500</td>
                  <td className="py-2 px-3">$182,101 – $231,250</td>
                  <td className="py-2 px-3">$182,101 – $231,250</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">35%</td>
                  <td className="py-2 px-3">$231,251 – $578,125</td>
                  <td className="py-2 px-3">$462,501 – $693,750</td>
                  <td className="py-2 px-3">$231,251 – $346,875</td>
                  <td className="py-2 px-3">$231,251 – $578,100</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">37%</td>
                  <td className="py-2 px-3">Over $578,125</td>
                  <td className="py-2 px-3">Over $693,750</td>
                  <td className="py-2 px-3">Over $346,875</td>
                  <td className="py-2 px-3">Over $578,100</td>
                </tr>
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td className="py-2.5 px-3">Std. Deduction</td>
                  <td className="py-2.5 px-3">$13,850</td>
                  <td className="py-2.5 px-3">$27,700</td>
                  <td className="py-2.5 px-3">$13,850</td>
                  <td className="py-2.5 px-3">$20,800</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Refund Mistakes &amp; IRS Verification Rules
          </h2>
          <p>
            Before relying on any 2023 tax refund calculator estimate, verify these frequently overlooked items that commonly shift final Form 1040 balances:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Do Not Enter Social Security &amp; Medicare Taxes as Federal Withholding:</strong> Only enter W-2 Box 2 (Federal income tax withheld)—not Box 4 (Social Security) or Box 6 (Medicare)—when calculating an ordinary income tax refund.
            </li>
            <li>
              <strong>Account for Multiple Jobs or Spousal W-2s:</strong> If you or a spouse held two jobs simultaneously without checking Step 2 on Form W-4, each employer withheld as if theirs were your only income, often leading to unexpected balances owed at tax time.
            </li>
            <li>
              <strong>Watch 2023 Self-Employment Tax:</strong> Freelancers and 1099 contractors owe 15.3% self-employment tax on 92.35% of net business profit in addition to ordinary income tax, though half of self-employment tax is deductible above the line.
            </li>
            <li>
              <strong>Check the Three-Year Refund Claim Window:</strong> Under IRS rules, taxpayers generally have three years from the original April 2024 due date (through April 2027) to file an original or amended 2023 return and still claim an unclaimed refund.
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the 2023 Tax Refund Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How does the 2023 tax refund calculator know if I get a refund or owe?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              The calculator computes your 2023 net federal tax liability by subtracting pre-tax deductions and your 2023 standard or itemized deduction from gross income, applying the 2023 IRS brackets, and subtracting tax credits. If your federal tax withheld exceeds that net liability, the surplus is your estimated refund; if withholding is lower, the gap is your balance owed.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. What was the 2023 standard deduction for each filing status?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              For tax year 2023, the IRS standard deduction increased to $13,850 for Single and Married Filing Separately filers, $20,800 for Head of Household filers, and $27,700 for Married Filing Jointly filers—a roughly 7% inflation bump over 2022 levels.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. What is the difference between a tax deduction and a tax credit in 2023?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              A tax deduction lowers your taxable income, saving you tax equal to the deduction multiplied by your marginal bracket (e.g., 22%). A tax credit reduces your actual tax bill dollar-for-dollar. A $2,000 Child Tax Credit lowers your tax owed by a full $2,000 regardless of bracket.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Where do I find my federal tax withheld for the 2023 tax year?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Check Box 2 (&ldquo;Federal income tax withheld&rdquo;) on every 2023 Form W-2 you received, plus any withholding reported on Forms 1099-R, 1099-G, 1099-NEC, or 1099-INT, and add any quarterly estimated payments sent via Form 1040-ES.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Can I still claim an unclaimed 2023 tax refund?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Yes. For most 2023 returns originally due April 15, 2024, the IRS allows up to three years—until April 15, 2027—to file an unfiled 2023 Form 1040 or amend an existing return via Form 1040-X to claim a refund. After three years, unclaimed refunds expire permanently.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Why is my refund smaller even though my income stayed the same?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Because employers also updated payroll withholding tables in 2023 to match wider IRS brackets, less tax may have been withheld from each paycheck—giving you more take-home pay during the year rather than a large lump-sum refund in April.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Should I aim for a huge tax refund or break even?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Financially, breaking even (a small refund or minor balance owed under $1,000) is optimal because a large refund is an interest-free loan to the Treasury. Adjusting Form W-4 keeps extra cash in your monthly budget or high-yield savings account all year.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
