import React, { useMemo, useState } from 'react';

export type TaxYearMode = '2022' | 'custom';

export type FilingStatus =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';

export type DeductionMode = 'standard' | 'itemized';

export interface TaxBracket {
  rate: number;
  min: number;
  max: number | null;
}

export interface BracketBreakdownRow {
  rate: number;
  rangeLabel: string;
  taxableInBracket: number;
  taxAmount: number;
}

export interface ScenarioPreset {
  id: string;
  label: string;
  summary: string;
  taxYear: TaxYearMode;
  filingStatus: FilingStatus;
  grossIncome: number;
  preTaxDeductions: number;
  deductionMode: DeductionMode;
  itemizedDeductions: number;
  customStandardDeduction: number;
  federalWithheld: number;
  nonRefundableCredits: number;
  refundableCredits: number;
}

export interface TaxCalculationResult {
  adjustedGrossIncome: number;
  standardDeductionForYear: number;
  appliedDeduction: number;
  taxableIncome: number;
  bracketTax: number;
  marginalRate: number;
  effectiveRate: number;
  nonRefundableApplied: number;
  finalTaxLiability: number;
  totalPaymentsAndCredits: number;
  netBalance: number;
  isRefund: boolean;
  netTakeHomeAfterTax: number;
  bracketRows: BracketBreakdownRow[];
  barSegments: {
    label: string;
    amount: number;
    percent: number;
    colorClass: string;
    dotClass: string;
  }[];
}

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  married_jointly: 'Married Filing Jointly',
  married_separately: 'Married Filing Separately',
  head_of_household: 'Head of Household',
};

const STANDARD_DEDUCTIONS_2022: Record<FilingStatus, number> = {
  single: 12950,
  married_jointly: 25900,
  married_separately: 12950,
  head_of_household: 19400,
};

const STANDARD_DEDUCTIONS_CURRENT: Record<FilingStatus, number> = {
  single: 16100,
  married_jointly: 32200,
  married_separately: 16100,
  head_of_household: 24150,
};

const BRACKETS_2022: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { rate: 0.1, min: 0, max: 10275 },
    { rate: 0.12, min: 10275, max: 41775 },
    { rate: 0.22, min: 41775, max: 89075 },
    { rate: 0.24, min: 89075, max: 170050 },
    { rate: 0.32, min: 170050, max: 215950 },
    { rate: 0.35, min: 215950, max: 539900 },
    { rate: 0.37, min: 539900, max: null },
  ],
  married_jointly: [
    { rate: 0.1, min: 0, max: 20550 },
    { rate: 0.12, min: 20550, max: 83550 },
    { rate: 0.22, min: 83550, max: 178150 },
    { rate: 0.24, min: 178150, max: 340100 },
    { rate: 0.32, min: 340100, max: 431900 },
    { rate: 0.35, min: 431900, max: 647850 },
    { rate: 0.37, min: 647850, max: null },
  ],
  married_separately: [
    { rate: 0.1, min: 0, max: 10275 },
    { rate: 0.12, min: 10275, max: 41775 },
    { rate: 0.22, min: 41775, max: 89075 },
    { rate: 0.24, min: 89075, max: 170050 },
    { rate: 0.32, min: 170050, max: 215950 },
    { rate: 0.35, min: 215950, max: 323925 },
    { rate: 0.37, min: 323925, max: null },
  ],
  head_of_household: [
    { rate: 0.1, min: 0, max: 14650 },
    { rate: 0.12, min: 14650, max: 55900 },
    { rate: 0.22, min: 55900, max: 89050 },
    { rate: 0.24, min: 89050, max: 170050 },
    { rate: 0.32, min: 170050, max: 215950 },
    { rate: 0.35, min: 215950, max: 539900 },
    { rate: 0.37, min: 539900, max: null },
  ],
};

const BRACKETS_CURRENT: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { rate: 0.1, min: 0, max: 12400 },
    { rate: 0.12, min: 12400, max: 50400 },
    { rate: 0.22, min: 50400, max: 105700 },
    { rate: 0.24, min: 105700, max: 201775 },
    { rate: 0.32, min: 201775, max: 256225 },
    { rate: 0.35, min: 256225, max: 640600 },
    { rate: 0.37, min: 640600, max: null },
  ],
  married_jointly: [
    { rate: 0.1, min: 0, max: 24800 },
    { rate: 0.12, min: 24800, max: 100800 },
    { rate: 0.22, min: 100800, max: 211400 },
    { rate: 0.24, min: 211400, max: 403550 },
    { rate: 0.32, min: 403550, max: 512450 },
    { rate: 0.35, min: 512450, max: 768700 },
    { rate: 0.37, min: 768700, max: null },
  ],
  married_separately: [
    { rate: 0.1, min: 0, max: 12400 },
    { rate: 0.12, min: 12400, max: 50400 },
    { rate: 0.22, min: 50400, max: 105700 },
    { rate: 0.24, min: 105700, max: 201775 },
    { rate: 0.32, min: 201775, max: 256225 },
    { rate: 0.35, min: 256225, max: 384350 },
    { rate: 0.37, min: 384350, max: null },
  ],
  head_of_household: [
    { rate: 0.1, min: 0, max: 17700 },
    { rate: 0.12, min: 17700, max: 67450 },
    { rate: 0.22, min: 67450, max: 105700 },
    { rate: 0.24, min: 105700, max: 201750 },
    { rate: 0.32, min: 201750, max: 256200 },
    { rate: 0.35, min: 256200, max: 640600 },
    { rate: 0.37, min: 640600, max: null },
  ],
};

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'single-w2-2022',
    label: 'Single W-2 Employee (2022)',
    summary: '$68k income, $4k 401(k)/HSA, $8.2k withheld',
    taxYear: '2022',
    filingStatus: 'single',
    grossIncome: 68000,
    preTaxDeductions: 4000,
    deductionMode: 'standard',
    itemizedDeductions: 14500,
    customStandardDeduction: STANDARD_DEDUCTIONS_CURRENT.single,
    federalWithheld: 8200,
    nonRefundableCredits: 0,
    refundableCredits: 0,
  },
  {
    id: 'mfj-child-credit-2022',
    label: 'Married Filing Jointly + Child Credit (2022)',
    summary: '$118k income, $9k pre-tax, $4k child tax credit',
    taxYear: '2022',
    filingStatus: 'married_jointly',
    grossIncome: 118000,
    preTaxDeductions: 9000,
    deductionMode: 'standard',
    itemizedDeductions: 28000,
    customStandardDeduction: STANDARD_DEDUCTIONS_CURRENT.married_jointly,
    federalWithheld: 9800,
    nonRefundableCredits: 4000,
    refundableCredits: 0,
  },
  {
    id: 'freelancer-1099',
    label: 'Freelancer / 1099 With Estimated Payments',
    summary: '$92k income, $6.5k retirement, $10.5k estimated tax',
    taxYear: '2022',
    filingStatus: 'single',
    grossIncome: 92000,
    preTaxDeductions: 6500,
    deductionMode: 'standard',
    itemizedDeductions: 14500,
    customStandardDeduction: STANDARD_DEDUCTIONS_CURRENT.single,
    federalWithheld: 10500,
    nonRefundableCredits: 0,
    refundableCredits: 0,
  },
  {
    id: 'itemized-deductions',
    label: 'Itemized Deductions Scenario',
    summary: '$195k MFJ, $34.5k itemized, $24.2k withheld',
    taxYear: '2022',
    filingStatus: 'married_jointly',
    grossIncome: 195000,
    preTaxDeductions: 15000,
    deductionMode: 'itemized',
    itemizedDeductions: 34500,
    customStandardDeduction: STANDARD_DEDUCTIONS_CURRENT.married_jointly,
    federalWithheld: 24200,
    nonRefundableCredits: 2000,
    refundableCredits: 0,
  },
];

function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

function formatCurrencyPrecise(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(1)}%`;
}

function parseNumericInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export default function TaxRefundCalculator2022() {
  const defaultPreset = SCENARIO_PRESETS[0];

  const [activePresetId, setActivePresetId] = useState<string>(defaultPreset.id);
  const [taxYear, setTaxYear] = useState<TaxYearMode>(defaultPreset.taxYear);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>(defaultPreset.filingStatus);
  const [grossIncome, setGrossIncome] = useState<number>(defaultPreset.grossIncome);
  const [preTaxDeductions, setPreTaxDeductions] = useState<number>(defaultPreset.preTaxDeductions);
  const [deductionMode, setDeductionMode] = useState<DeductionMode>(defaultPreset.deductionMode);
  const [itemizedDeductions, setItemizedDeductions] = useState<number>(
    defaultPreset.itemizedDeductions
  );
  const [customStandardDeduction, setCustomStandardDeduction] = useState<number>(
    defaultPreset.customStandardDeduction
  );
  const [federalWithheld, setFederalWithheld] = useState<number>(defaultPreset.federalWithheld);
  const [nonRefundableCredits, setNonRefundableCredits] = useState<number>(
    defaultPreset.nonRefundableCredits
  );
  const [refundableCredits, setRefundableCredits] = useState<number>(
    defaultPreset.refundableCredits
  );
  const [showBracketTrace, setShowBracketTrace] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    setTaxYear(preset.taxYear);
    setFilingStatus(preset.filingStatus);
    setGrossIncome(preset.grossIncome);
    setPreTaxDeductions(preset.preTaxDeductions);
    setDeductionMode(preset.deductionMode);
    setItemizedDeductions(preset.itemizedDeductions);
    setCustomStandardDeduction(preset.customStandardDeduction);
    setFederalWithheld(preset.federalWithheld);
    setNonRefundableCredits(preset.nonRefundableCredits);
    setRefundableCredits(preset.refundableCredits);
  };

  const handleReset = () => {
    applyPreset(defaultPreset);
    setShowBracketTrace(false);
    setCopied(false);
  };

  const handleTaxYearChange = (nextYear: TaxYearMode) => {
    setActivePresetId('custom');
    setTaxYear(nextYear);
    if (nextYear === 'custom') {
      setCustomStandardDeduction(STANDARD_DEDUCTIONS_CURRENT[filingStatus]);
    }
  };

  const handleFilingStatusChange = (nextStatus: FilingStatus) => {
    setActivePresetId('custom');
    setFilingStatus(nextStatus);
    if (taxYear === 'custom') {
      setCustomStandardDeduction(STANDARD_DEDUCTIONS_CURRENT[nextStatus]);
    }
  };

  const calculation = useMemo<TaxCalculationResult>(() => {
    const safeGross = Math.max(0, grossIncome);
    const safePreTax = Math.min(safeGross, Math.max(0, preTaxDeductions));
    const adjustedGrossIncome = Math.max(0, safeGross - safePreTax);

    const standardDeductionForYear =
      taxYear === '2022'
        ? STANDARD_DEDUCTIONS_2022[filingStatus]
        : Math.max(0, customStandardDeduction);

    const appliedDeduction =
      deductionMode === 'standard'
        ? standardDeductionForYear
        : Math.max(0, itemizedDeductions);

    const taxableIncome = Math.max(0, adjustedGrossIncome - appliedDeduction);

    const brackets =
      taxYear === '2022' ? BRACKETS_2022[filingStatus] : BRACKETS_CURRENT[filingStatus];

    let bracketTax = 0;
    let marginalRate = brackets[0].rate * 100;
    const bracketRows: BracketBreakdownRow[] = [];

    for (const bracket of brackets) {
      const upper = bracket.max ?? Infinity;
      const taxableInBracket = Math.max(
        0,
        Math.min(taxableIncome, upper) - bracket.min
      );
      const taxAmount = taxableInBracket * bracket.rate;

      if (taxableIncome > bracket.min) {
        marginalRate = bracket.rate * 100;
      }

      if (taxableInBracket > 0 || bracket.min === 0) {
        bracketRows.push({
          rate: bracket.rate * 100,
          rangeLabel:
            bracket.max === null
              ? `Over ${formatCurrency(bracket.min)}`
              : `${formatCurrency(bracket.min)} – ${formatCurrency(bracket.max)}`,
          taxableInBracket,
          taxAmount,
        });
      }

      bracketTax += taxAmount;
    }

    const safeNonRefundable = Math.max(0, nonRefundableCredits);
    const nonRefundableApplied = Math.min(bracketTax, safeNonRefundable);
    const finalTaxLiability = Math.max(0, bracketTax - nonRefundableApplied);

    const safeWithheld = Math.max(0, federalWithheld);
    const safeRefundable = Math.max(0, refundableCredits);
    const totalPaymentsAndCredits = safeWithheld + safeRefundable;

    const netBalance = totalPaymentsAndCredits - finalTaxLiability;
    const isRefund = netBalance >= 0;

    const effectiveRate = safeGross > 0 ? (finalTaxLiability / safeGross) * 100 : 0;
    const netTakeHomeAfterTax = Math.max(
      0,
      safeGross + safeRefundable - finalTaxLiability
    );

    const barSegments: TaxCalculationResult['barSegments'] = [];

    if (isRefund) {
      const refundAmount = Math.max(0, netBalance);
      const keptDuringYear = Math.max(0, safeGross - safeWithheld);
      const totalBar = Math.max(1, keptDuringYear + finalTaxLiability + refundAmount);

      barSegments.push(
        {
          label: 'Net Take-Home (Kept in Pay)',
          amount: keptDuringYear,
          percent: (keptDuringYear / totalBar) * 100,
          colorClass: 'bg-slate-800',
          dotClass: 'bg-slate-800',
        },
        {
          label: 'Final Tax Liability',
          amount: finalTaxLiability,
          percent: (finalTaxLiability / totalBar) * 100,
          colorClass: 'bg-sky-600',
          dotClass: 'bg-sky-600',
        },
        {
          label: 'Estimated Refund / Overpayment',
          amount: refundAmount,
          percent: (refundAmount / totalBar) * 100,
          colorClass: 'bg-emerald-600',
          dotClass: 'bg-emerald-600',
        }
      );
    } else {
      const amountOwed = Math.abs(netBalance);
      const netKeptAfterTax = Math.max(0, safeGross - finalTaxLiability);
      const paidViaWithholding = Math.min(finalTaxLiability, totalPaymentsAndCredits);
      const totalBar = Math.max(1, netKeptAfterTax + paidViaWithholding + amountOwed);

      barSegments.push(
        {
          label: 'Net Take-Home After Tax',
          amount: netKeptAfterTax,
          percent: (netKeptAfterTax / totalBar) * 100,
          colorClass: 'bg-slate-800',
          dotClass: 'bg-slate-800',
        },
        {
          label: 'Tax Covered by Withholding',
          amount: paidViaWithholding,
          percent: (paidViaWithholding / totalBar) * 100,
          colorClass: 'bg-sky-600',
          dotClass: 'bg-sky-600',
        },
        {
          label: 'Estimated Amount Owed',
          amount: amountOwed,
          percent: (amountOwed / totalBar) * 100,
          colorClass: 'bg-rose-600',
          dotClass: 'bg-rose-600',
        }
      );
    }

    return {
      adjustedGrossIncome,
      standardDeductionForYear,
      appliedDeduction,
      taxableIncome,
      bracketTax,
      marginalRate,
      effectiveRate,
      nonRefundableApplied,
      finalTaxLiability,
      totalPaymentsAndCredits,
      netBalance,
      isRefund,
      netTakeHomeAfterTax,
      bracketRows,
      barSegments,
    };
  }, [
    taxYear,
    filingStatus,
    grossIncome,
    preTaxDeductions,
    deductionMode,
    itemizedDeductions,
    customStandardDeduction,
    federalWithheld,
    nonRefundableCredits,
    refundableCredits,
  ]);

  const handleCopySummary = async () => {
    const statusLabel = FILING_STATUS_LABELS[filingStatus];
    const yearLabel =
      taxYear === '2022' ? '2022 Tax Year (IRS Rev. Proc. 2021-45)' : 'Custom / Current Year';
    const outcomeLine = calculation.isRefund
      ? `Estimated Tax Refund: ${formatCurrency(calculation.netBalance)}`
      : `Estimated Amount Owed: ${formatCurrency(Math.abs(calculation.netBalance))}`;

    const summaryText = [
      `Tax Refund Calculation Summary (${yearLabel})`,
      `Filing Status: ${statusLabel}`,
      `Gross Annual Income: ${formatCurrency(grossIncome)}`,
      `Pre-Tax Deductions: ${formatCurrency(preTaxDeductions)}`,
      `Adjusted Gross Income (AGI): ${formatCurrency(calculation.adjustedGrossIncome)}`,
      `${deductionMode === 'standard' ? 'Standard' : 'Itemized'} Deduction: ${formatCurrency(calculation.appliedDeduction)}`,
      `Taxable Income: ${formatCurrency(calculation.taxableIncome)}`,
      `Total Tax Before Credits: ${formatCurrency(calculation.bracketTax)}`,
      `Non-Refundable Credits Applied: ${formatCurrency(calculation.nonRefundableApplied)}`,
      `Final Tax Liability: ${formatCurrency(calculation.finalTaxLiability)}`,
      `Federal Tax Withheld: ${formatCurrency(federalWithheld)}`,
      `Refundable Credits: ${formatCurrency(refundableCredits)}`,
      `Effective Tax Rate: ${formatPercent(calculation.effectiveRate)} | Marginal Bracket: ${calculation.marginalRate}%`,
      outcomeLine,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-12 text-slate-900">
      {/* PART A: SXO INTERACTIVE CALCULATOR */}
      <div className="space-y-6">
        {/* Scenario Presets */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Quick Scenario Presets
            </h2>
            <span className="text-xs text-slate-500">
              Select a profile to prefill inputs or adjust values manually
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {SCENARIO_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                    isActive
                      ? 'border-emerald-600 bg-emerald-50/70 text-slate-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70'
                  }`}
                >
                  <span className="text-xs font-semibold leading-snug text-slate-900">
                    {preset.label}
                  </span>
                  <span className="mt-1 text-xs leading-snug text-slate-500">
                    {preset.summary}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Interactive Workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: INPUTS */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                  Tax Return Inputs
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter figures from your W-2, 1099s, and deduction records
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-4">
              {/* Tax Year Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tax Year
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => handleTaxYearChange('2022')}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      taxYear === '2022'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    2022 Tax Year
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTaxYearChange('custom')}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      taxYear === 'custom'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Custom / Current Year
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {taxYear === '2022'
                    ? 'Prior-year filing using official 2022 IRS Rev. Proc. 2021-45 brackets.'
                    : 'Uses current inflation-adjusted brackets with an editable standard deduction.'}
                </p>
              </div>

              {/* Filing Status */}
              <div>
                <label
                  htmlFor="filing-status-select"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Filing Status
                </label>
                <select
                  id="filing-status-select"
                  value={filingStatus}
                  onChange={(e) => handleFilingStatusChange(e.target.value as FilingStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="single">Single</option>
                  <option value="married_jointly">Married Filing Jointly</option>
                  <option value="married_separately">Married Filing Separately</option>
                  <option value="head_of_household">Head of Household</option>
                </select>
              </div>

              {/* Gross Annual Income */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="gross-income-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Gross Annual Income
                  </label>
                  <span className="text-xs text-slate-500">W-2 wages + 1099</span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                    $
                  </span>
                  <input
                    id="gross-income-input"
                    type="number"
                    min={0}
                    step={500}
                    value={grossIncome}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setGrossIncome(parseNumericInput(e.target.value));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              {/* Pre-Tax Deductions */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="pretax-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Pre-Tax Deductions
                  </label>
                  <span className="text-xs text-slate-500">401(k) / HSA / Trad. IRA</span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                    $
                  </span>
                  <input
                    id="pretax-input"
                    type="number"
                    min={0}
                    step={250}
                    value={preTaxDeductions}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setPreTaxDeductions(parseNumericInput(e.target.value));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              {/* Deduction Mode */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Deduction Type
                  </label>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {taxYear === '2022' ? '2022 Std:' : 'Custom Std:'}{' '}
                    {formatCurrency(calculation.standardDeductionForYear)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setDeductionMode('standard');
                    }}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      deductionMode === 'standard'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standard Deduction
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setDeductionMode('itemized');
                    }}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      deductionMode === 'itemized'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Itemized Deductions
                  </button>
                </div>

                {deductionMode === 'standard' && taxYear === 'custom' && (
                  <div className="mt-2.5">
                    <label
                      htmlFor="custom-std-deduction"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Custom Standard Deduction Override
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                        $
                      </span>
                      <input
                        id="custom-std-deduction"
                        type="number"
                        min={0}
                        step={50}
                        value={customStandardDeduction}
                        onChange={(e) => {
                          setActivePresetId('custom');
                          setCustomStandardDeduction(parseNumericInput(e.target.value));
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>
                  </div>
                )}

                {deductionMode === 'itemized' && (
                  <div className="mt-2.5">
                    <label
                      htmlFor="itemized-deduction-input"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Total Itemized Deductions (Schedule A)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                        $
                      </span>
                      <input
                        id="itemized-deduction-input"
                        type="number"
                        min={0}
                        step={250}
                        value={itemizedDeductions}
                        onChange={(e) => {
                          setActivePresetId('custom');
                          setItemizedDeductions(parseNumericInput(e.target.value));
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>
                    {itemizedDeductions < calculation.standardDeductionForYear && (
                      <p className="mt-1.5 text-xs text-amber-700">
                        Note: Your itemized total is below the{' '}
                        {formatCurrency(calculation.standardDeductionForYear)} standard deduction.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Federal Tax Withheld */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="withheld-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Federal Tax Withheld
                  </label>
                  <span className="text-xs text-slate-500">W-2 Box 2 / Est. Paid</span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                    $
                  </span>
                  <input
                    id="withheld-input"
                    type="number"
                    min={0}
                    step={100}
                    value={federalWithheld}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setFederalWithheld(parseNumericInput(e.target.value));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              {/* Tax Credits (Non-Refundable & Refundable) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="non-refundable-credits"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Tax Credits
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                      $
                    </span>
                    <input
                      id="non-refundable-credits"
                      type="number"
                      min={0}
                      step={100}
                      value={nonRefundableCredits}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setNonRefundableCredits(parseNumericInput(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Non-refundable (CTC, Saver&apos;s)
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="refundable-credits"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Refundable Credits
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-400">
                      $
                    </span>
                    <input
                      id="refundable-credits"
                      type="number"
                      min={0}
                      step={100}
                      value={refundableCredits}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setRefundableCredits(parseNumericInput(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    EITC / Additional CTC / AOTC
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE RESULTS */}
          <div className="space-y-5 lg:col-span-7">
            {/* Primary Result Hero Card */}
            <div
              className={`rounded-xl border p-6 sm:p-7 ${
                calculation.isRefund
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-rose-200 bg-rose-50/50'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p
                    className={`text-xs font-semibold tracking-wide ${
                      calculation.isRefund ? 'text-emerald-800' : 'text-rose-800'
                    }`}
                  >
                    {calculation.isRefund
                      ? 'Estimated Tax Refund'
                      : 'Estimated Amount Owed'}
                  </p>
                  <div
                    className={`mt-2 font-mono text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl ${
                      calculation.isRefund ? 'text-emerald-900' : 'text-rose-900'
                    }`}
                  >
                    {formatCurrency(Math.abs(calculation.netBalance))}
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    {calculation.isRefund ? (
                      <>
                        Your payments and refundable credits exceed your{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(calculation.finalTaxLiability)}
                        </span>{' '}
                        federal tax liability.
                      </>
                    ) : (
                      <>
                        Your{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(calculation.finalTaxLiability)}
                        </span>{' '}
                        federal tax liability exceeds total withholding and credits.
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    {copied ? (
                      <>
                        <svg
                          className="h-3.5 w-3.5 text-emerald-700"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span className="text-emerald-800">Copied</span>
                      </>
                    ) : (
                      <>
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200/80 pt-3.5 text-xs text-slate-600">
                <span>
                  {taxYear === '2022' ? '2022 Federal Brackets' : 'Current/Custom Brackets'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{FILING_STATUS_LABELS[filingStatus]}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {deductionMode === 'standard' ? 'Standard' : 'Itemized'} Deduction{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    ({formatCurrency(calculation.appliedDeduction)})
                  </span>
                </span>
              </div>
            </div>

            {/* Secondary Mini-Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Taxable Income</p>
                <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrency(calculation.taxableIncome)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Tax Before Credits</p>
                <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrency(calculation.bracketTax)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Effective Tax Rate</p>
                <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatPercent(calculation.effectiveRate)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Marginal Bracket</p>
                <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {calculation.marginalRate.toFixed(0)}%
                </p>
              </div>
            </div>

            {/* Visual Breakdown Bar */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Income &amp; Tax Breakdown
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Net Take-Home: {formatCurrency(calculation.netTakeHomeAfterTax)}
                </span>
              </div>

              <div
                className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100"
                role="img"
                aria-label="Stacked breakdown of net take-home pay, final tax liability, and refund or balance due"
              >
                {calculation.barSegments.map((segment) => (
                  <div
                    key={segment.label}
                    style={{ width: `${Math.max(0, segment.percent)}%` }}
                    className={`${segment.colorClass} h-full transition-all duration-200`}
                    title={`${segment.label}: ${formatCurrency(segment.amount)} (${formatPercent(segment.percent)})`}
                  />
                ))}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {calculation.barSegments.map((segment) => (
                  <div key={segment.label} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${segment.dotClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-600">{segment.label}</p>
                      <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatCurrency(segment.amount)}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({formatPercent(segment.percent)})
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step-by-Step Calculation Trace */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Step-by-Step Calculation Trace
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBracketTrace((prev) => !prev)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  {showBracketTrace ? 'Hide Bracket Math' : 'Show Bracket Math'}
                </button>
              </div>

              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">Gross Annual Income</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900">
                    {formatCurrency(grossIncome)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">
                    Less Pre-Tax Deductions (401k / HSA / IRA)
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-700">
                    −{formatCurrency(Math.min(grossIncome, preTaxDeductions))}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="font-medium text-slate-800">
                    Adjusted Gross Income (AGI)
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrency(calculation.adjustedGrossIncome)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">
                    Less {deductionMode === 'standard' ? 'Standard' : 'Itemized'} Deduction
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-700">
                    −{formatCurrency(calculation.appliedDeduction)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="font-medium text-slate-800">Taxable Income</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrency(calculation.taxableIncome)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">
                    Progressive Bracket Tax ({taxYear === '2022' ? '2022' : 'Current'})
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-900">
                    {formatCurrencyPrecise(calculation.bracketTax)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">Less Non-Refundable Credits</span>
                  <span className="font-mono font-medium tabular-nums text-slate-700">
                    −{formatCurrencyPrecise(calculation.nonRefundableApplied)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="font-semibold text-slate-900">Final Tax Liability</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrencyPrecise(calculation.finalTaxLiability)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600">
                    Federal Withheld ({formatCurrency(federalWithheld)}) + Refundable Credits (
                    {formatCurrency(refundableCredits)})
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-900">
                    {formatCurrencyPrecise(calculation.totalPaymentsAndCredits)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-3 font-semibold">
                  <span
                    className={
                      calculation.isRefund ? 'text-emerald-800' : 'text-rose-800'
                    }
                  >
                    {calculation.isRefund ? 'Estimated Tax Refund' : 'Estimated Amount Owed'}
                  </span>
                  <span
                    className={`font-mono text-base tabular-nums ${
                      calculation.isRefund ? 'text-emerald-800' : 'text-rose-800'
                    }`}
                  >
                    {formatCurrency(Math.abs(calculation.netBalance))}
                  </span>
                </div>
              </div>

              {showBracketTrace && (
                <div className="mt-4 overflow-x-auto border-t border-slate-200 pt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-2 font-semibold">Bracket</th>
                        <th className="pb-2 font-semibold">Taxable Range</th>
                        <th className="pb-2 text-right font-semibold">Income in Bracket</th>
                        <th className="pb-2 text-right font-semibold">Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {calculation.bracketRows.map((row) => (
                        <tr key={`${row.rate}-${row.rangeLabel}`}>
                          <td className="py-2 font-mono font-semibold tabular-nums text-slate-900">
                            {row.rate.toFixed(0)}%
                          </td>
                          <td className="py-2 font-mono tabular-nums text-slate-600">
                            {row.rangeLabel}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-800">
                            {formatCurrency(row.taxableInBracket)}
                          </td>
                          <td className="py-2 text-right font-mono font-medium tabular-nums text-slate-900">
                            {formatCurrencyPrecise(row.taxAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PART B: COMPLETE IN-PAGE BLOG / GUIDE SECTION */}
      <article className="space-y-10 border-t border-slate-200 pt-10 text-slate-700">
        {/* 1. AEO Quick Answer & Formula Box */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            How a 2022 Tax Refund Is Calculated
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-700">
            Your 2022 federal tax refund equals{' '}
            <strong className="font-semibold text-slate-900">
              Total Tax Withheld + Refundable Credits − Final Tax Liability
            </strong>
            . After subtracting pre-tax contributions and your 2022 standard or itemized
            deduction from gross income, progressive IRS brackets determine your tax before
            credits. When withholding and refundable credits exceed your final tax, you receive
            a refund; otherwise, the difference is owed.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            For prior-year 2022 returns or amended filings on Form 1040-X, always verify your
            exact W-2 Box 2 withholding, 1099 totals, and IRS wage transcripts before
            submitting, and check statutory refund deadlines that apply to prior tax years.
          </p>
        </section>

        {/* 2. 2022 Standard Deductions & Federal Tax Brackets Reference Table */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              2022 Federal Standard Deductions and Income Tax Brackets
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              This tax refund calculator 2022 uses the official inflation-adjusted thresholds
              published in IRS Revenue Procedure 2021-45. The 2022 standard deduction removes
              $12,950 of income for Single and Married Filing Separately filers, $25,900 for
              Married Filing Jointly, and $19,400 for Head of Household before marginal tax
              rates apply.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">2022 Marginal Rate</th>
                  <th className="px-4 py-3">Single (Std. Ded: $12,950)</th>
                  <th className="px-4 py-3">Married Filing Jointly (Std. Ded: $25,900)</th>
                  <th className="px-4 py-3">Head of Household (Std. Ded: $19,400)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">10%</td>
                  <td className="px-4 py-3">$0 to $10,275</td>
                  <td className="px-4 py-3">$0 to $20,550</td>
                  <td className="px-4 py-3">$0 to $14,650</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">12%</td>
                  <td className="px-4 py-3">$10,276 to $41,775</td>
                  <td className="px-4 py-3">$20,551 to $83,550</td>
                  <td className="px-4 py-3">$14,651 to $55,900</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">22%</td>
                  <td className="px-4 py-3">$41,776 to $89,075</td>
                  <td className="px-4 py-3">$83,551 to $178,150</td>
                  <td className="px-4 py-3">$55,901 to $89,050</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">24%</td>
                  <td className="px-4 py-3">$89,076 to $170,050</td>
                  <td className="px-4 py-3">$178,151 to $340,100</td>
                  <td className="px-4 py-3">$89,051 to $170,050</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">32%</td>
                  <td className="px-4 py-3">$170,051 to $215,950</td>
                  <td className="px-4 py-3">$340,101 to $431,900</td>
                  <td className="px-4 py-3">$170,051 to $215,950</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">35%</td>
                  <td className="px-4 py-3">$215,951 to $539,900</td>
                  <td className="px-4 py-3">$431,901 to $647,850</td>
                  <td className="px-4 py-3">$215,951 to $539,900</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">37%</td>
                  <td className="px-4 py-3">Over $539,900</td>
                  <td className="px-4 py-3">Over $647,850</td>
                  <td className="px-4 py-3">Over $539,900</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Married Filing Separately filers share the 2022 Single standard deduction ($12,950)
            and identical bracket thresholds up to the 32% tier, with the 35% bracket ending at
            $323,925. Taxpayers age 65 or older or blind qualify for an additional 2022
            standard deduction ($1,750 unmarried, $1,400 per qualifying married spouse).
          </p>
        </section>

        {/* 3. Worked Example, Deductions vs. Credits, Balance Due Triggers & Prior-Year Notes */}
        <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Worked Example: Single 2022 W-2 Filer
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Suppose a Single employee earned <strong className="text-slate-900">$68,000</strong>{' '}
              in 2022, contributed <strong className="text-slate-900">$4,000</strong> to a
              traditional 401(k) and HSA, and had <strong className="text-slate-900">$8,200</strong>{' '}
              in federal income tax withheld (W-2 Box 2).
            </p>
            <ol className="space-y-2 pl-4 text-sm text-slate-700 list-decimal">
              <li>
                <strong className="text-slate-900">Adjusted Gross Income:</strong> $68,000 −
                $4,000 = <span className="font-mono tabular-nums">$64,000</span>.
              </li>
              <li>
                <strong className="text-slate-900">Taxable Income:</strong> $64,000 − $12,950
                (2022 Single standard deduction) ={' '}
                <span className="font-mono tabular-nums">$51,050</span>.
              </li>
              <li>
                <strong className="text-slate-900">Progressive Bracket Tax:</strong> 10% on the
                first $10,275 ($1,027.50) + 12% on the next $31,500 ($3,780.00) + 22% on the
                remaining $9,275 ($2,040.50) ={' '}
                <span className="font-mono tabular-nums font-semibold">$6,848.00</span>.
              </li>
              <li>
                <strong className="text-slate-900">Estimated 2022 Refund:</strong> $8,200
                withheld − $6,848 tax ={' '}
                <span className="font-mono tabular-nums font-semibold text-emerald-800">
                  $1,352 refund
                </span>
                .
              </li>
            </ol>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Tax Deductions vs. Tax Credits
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Understanding the difference between deductions and credits explains why two
              similar households can see very different refund outcomes in a 2022 tax refund
              calculator.
            </p>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <li>
                <strong className="text-slate-900">Tax deductions lower taxable income:</strong>{' '}
                Pre-tax 401(k)/HSA contributions and the standard or itemized deduction shrink
                the income subject to brackets. A $1,000 deduction saves $220 if your top
                marginal rate is 22%.
              </li>
              <li>
                <strong className="text-slate-900">Tax credits lower your tax bill directly:</strong>{' '}
                A $1,000 tax credit reduces your federal tax liability dollar-for-dollar by the
                full $1,000 regardless of bracket.
              </li>
              <li>
                <strong className="text-slate-900">Non-refundable vs. refundable:</strong>{' '}
                Non-refundable credits can reduce your tax liability to $0, whereas refundable
                credits (such as the Earned Income Tax Credit or refundable Additional Child Tax
                Credit) can increase your refund even when your tax liability reaches zero.
              </li>
            </ul>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Why a Refund Shrinks or Turns Into a Balance Due
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Even when your income stays steady, several common payroll and filing changes can
              reduce your expected refund or create an unexpected tax bill:
            </p>
            <ul className="space-y-2 text-sm leading-relaxed text-slate-700">
              <li>
                <strong className="text-slate-900">Multiple W-2 jobs:</strong> Each employer
                withholds taxes as if that paycheck were your only income, often under-withholding
                when combined wages cross into the 22% or 24% bracket.
              </li>
              <li>
                <strong className="text-slate-900">1099 freelance or gig income:</strong>{' '}
                Independent contractor earnings have no automatic federal withholding and require
                quarterly Form 1040-ES payments plus self-employment tax calculations.
              </li>
              <li>
                <strong className="text-slate-900">Outdated Form W-4 or status changes:</strong>{' '}
                Switching from Married Filing Jointly to Single, losing a dependent credit, or
                claiming extra W-4 adjustments lowers payroll withholding throughout the year.
              </li>
            </ul>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Checking Prior-Year 2022 Returns and Form 1040-X
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Many taxpayers revisit a tax refund calculator 2022 estimate while reviewing an
              IRS notice, preparing an unfiled prior-year return, or checking whether an
              amendment makes sense.
            </p>
            <ul className="space-y-2 text-sm leading-relaxed text-slate-700">
              <li>
                <strong className="text-slate-900">Compare against IRS transcripts:</strong>{' '}
                Pull your 2022 Wage and Income Transcript and Account Transcript to verify exact
                W-2 Box 2 withholding and prior estimated payments.
              </li>
              <li>
                <strong className="text-slate-900">Use Form 1040-X to amend:</strong> If you
                missed a 2022 credit, deduction, or W-2, an amended return recalculates your
                liability against the original return.
              </li>
              <li>
                <strong className="text-slate-900">Check the 3-year refund rule:</strong> Under
                federal law, claims for a prior-year refund generally expire 3 years from the
                original filing due date (April 15, 2026 for most timely 2022 returns) or 2
                years from when the tax was paid, unless an extension applied.
              </li>
            </ul>
          </div>
        </section>

        {/* 4. 6 Question-Based FAQs (AEO Featured Snippet Ready) */}
        <section className="space-y-5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Frequently Asked Questions About 2022 Tax Refunds
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                How does a 2022 tax refund calculator estimate my refund?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                A 2022 tax refund calculator subtracts pre-tax deductions and your 2022 standard
                or itemized deduction from gross income to find taxable income. It then applies
                the seven 2022 IRS brackets, subtracts tax credits, and compares the resulting
                liability against your total W-2 withholding and refundable credits.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                How accurate is this tax refund calculator 2022 compared to filing software?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                For standard W-2 wages, pre-tax retirement deductions, and common credits, this
                tax refund calculator 2022 matches official IRS bracket math closely. Complex
                items such as self-employment tax, qualified dividends, capital gains, or
                phase-outs require dedicated Schedule C, D, or SE worksheets for final filing
                precision.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                How does W-2 federal withholding affect my 2022 refund?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Your W-2 Box 2 amount is the federal income tax already prepaid to the IRS
                across your paychecks. It does not change your underlying tax liability, but
                every dollar withheld above your final tax bill increases your refund dollar-for-dollar,
                while under-withholding leaves a remaining balance due.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                What is the difference between refundable and non-refundable credits?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Non-refundable credits reduce your federal income tax down to zero, with any
                unused excess forfeited unless carryforward rules apply. Refundable credits,
                such as the Earned Income Tax Credit or Additional Child Tax Credit, are paid
                out as part of your refund even after tax liability hits zero.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                Should I use the 2022 standard deduction or itemize deductions?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Choose whichever deduction is larger for your filing status. For 2022, you
                should only itemize on Schedule A if eligible expenses like mortgage interest,
                charitable gifts, and capped state and local taxes exceed $12,950 (Single),
                $19,400 (Head of Household), or $25,900 (Married Filing Jointly).
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                Can I still claim a refund or amend a 2022 tax return?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                The IRS generally allows three years from the original filing due date—or two
                years from the date tax was paid, whichever is later—to claim a refund on an
                original or Form 1040-X amended return. If you filed a 2022 extension or paid
                later, verify your exact eligibility window.
              </p>
            </div>
          </div>
        </section>
      </article>
    </section>
  );
}
