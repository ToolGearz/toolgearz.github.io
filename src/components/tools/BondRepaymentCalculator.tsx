import React, { useMemo, useState } from 'react';

type PaymentFrequency = 'semi_annual' | 'annual' | 'quarterly' | 'monthly';
type BondStructure = 'amortizing' | 'bullet_coupon';

interface FrequencyMeta {
  label: string;
  periodsPerYear: number;
  unitLabel: string;
}

interface BondPreset {
  id: string;
  label: string;
  summary: string;
  principal: number;
  annualRate: number;
  frequency: PaymentFrequency;
  termYears: number;
  extraPrincipal: number;
  structure: BondStructure;
}

interface YearlyScheduleRow {
  year: number;
  openingBalance: number;
  interestPaid: number;
  principalPaid: number;
  extraPaid: number;
  totalPaid: number;
  endingBalance: number;
}

interface BondCalculationResult {
  scheduledPeriodicPayment: number;
  totalPeriodicOutlay: number;
  totalInterestPaid: number;
  totalPrincipalRepaid: number;
  totalAmountRepaid: number;
  baselineTotalInterest: number;
  interestSaved: number;
  actualPeriods: number;
  scheduledPeriods: number;
  periodsSaved: number;
  periodicRatePct: number;
  yearlySchedule: YearlyScheduleRow[];
}

const FREQUENCY_MAP: Record<PaymentFrequency, FrequencyMeta> = {
  semi_annual: { label: 'Semi-Annual (2/yr)', periodsPerYear: 2, unitLabel: 'Half-Year' },
  annual: { label: 'Annual (1/yr)', periodsPerYear: 1, unitLabel: 'Year' },
  quarterly: { label: 'Quarterly (4/yr)', periodsPerYear: 4, unitLabel: 'Quarter' },
  monthly: { label: 'Monthly (12/yr)', periodsPerYear: 12, unitLabel: 'Month' },
};

const BOND_PRESETS: BondPreset[] = [
  {
    id: 'property-bond',
    label: 'Property Bond · $250,000',
    summary: '20-year amortizing bond at 8.50% with monthly repayments',
    principal: 250000,
    annualRate: 8.5,
    frequency: 'monthly',
    termYears: 20,
    extraPrincipal: 0,
    structure: 'amortizing',
  },
  {
    id: 'accelerated-bond',
    label: 'Accelerated · +$350/mo',
    summary: '$250,000 bond at 8.50% with $350 extra monthly principal payment',
    principal: 250000,
    annualRate: 8.5,
    frequency: 'monthly',
    termYears: 20,
    extraPrincipal: 350,
    structure: 'amortizing',
  },
  {
    id: 'corporate-semi',
    label: 'Corporate Bond · $100,000',
    summary: '10-year semi-annual fixed-coupon bond at 5.75% coupon rate',
    principal: 100000,
    annualRate: 5.75,
    frequency: 'semi_annual',
    termYears: 10,
    extraPrincipal: 0,
    structure: 'bullet_coupon',
  },
  {
    id: 'municipal-quarterly',
    label: 'Amortizing Note · $50,000',
    summary: '7-year quarterly amortizing bond at 4.80% with $250 extra principal',
    principal: 50000,
    annualRate: 4.8,
    frequency: 'quarterly',
    termYears: 7,
    extraPrincipal: 250,
    structure: 'amortizing',
  },
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

function formatWholeCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function simulateBondSchedule(
  principal: number,
  annualRate: number,
  periodsPerYear: number,
  termYears: number,
  extraPrincipal: number,
  structure: BondStructure
): {
  scheduledPeriodicPayment: number;
  totalInterestPaid: number;
  totalPrincipalRepaid: number;
  totalAmountRepaid: number;
  actualPeriods: number;
  yearlySchedule: YearlyScheduleRow[];
} {
  const scheduledPeriods = Math.max(1, Math.round(termYears * periodsPerYear));
  const periodicRate = Math.max(0, annualRate) / 100 / periodsPerYear;

  let scheduledPeriodicPayment = 0;
  if (structure === 'amortizing') {
    if (periodicRate === 0) {
      scheduledPeriodicPayment = principal / scheduledPeriods;
    } else {
      const factor = Math.pow(1 + periodicRate, scheduledPeriods);
      scheduledPeriodicPayment = (principal * (periodicRate * factor)) / (factor - 1);
    }
  } else {
    scheduledPeriodicPayment = principal * periodicRate;
  }

  let balance = principal;
  let totalInterestPaid = 0;
  let totalPrincipalRepaid = 0;
  let actualPeriods = 0;
  const yearlySchedule: YearlyScheduleRow[] = [];

  for (let year = 1; year <= termYears && balance > 0.005; year++) {
    const openingBalance = balance;
    let yearInterest = 0;
    let yearPrincipal = 0;
    let yearExtra = 0;

    for (let p = 1; p <= periodsPerYear && balance > 0.005; p++) {
      actualPeriods += 1;
      const interestForPeriod = balance * periodicRate;
      let principalForPeriod = 0;

      if (structure === 'amortizing') {
        principalForPeriod = Math.min(balance, Math.max(0, scheduledPeriodicPayment - interestForPeriod));
      } else {
        const isFinalPeriod = year === termYears && p === periodsPerYear;
        principalForPeriod = isFinalPeriod ? balance : 0;
      }

      const remainingAfterScheduled = Math.max(0, balance - principalForPeriod);
      const extraForPeriod = Math.min(remainingAfterScheduled, Math.max(0, extraPrincipal));

      balance = Math.max(0, remainingAfterScheduled - extraForPeriod);
      yearInterest += interestForPeriod;
      yearPrincipal += principalForPeriod;
      yearExtra += extraForPeriod;
    }

    totalInterestPaid += yearInterest;
    totalPrincipalRepaid += yearPrincipal + yearExtra;

    yearlySchedule.push({
      year,
      openingBalance,
      interestPaid: yearInterest,
      principalPaid: yearPrincipal,
      extraPaid: yearExtra,
      totalPaid: yearInterest + yearPrincipal + yearExtra,
      endingBalance: balance,
    });
  }

  return {
    scheduledPeriodicPayment,
    totalInterestPaid,
    totalPrincipalRepaid,
    totalAmountRepaid: totalInterestPaid + totalPrincipalRepaid,
    actualPeriods,
    yearlySchedule,
  };
}

export default function BondRepaymentCalculator() {
  const [principal, setPrincipal] = useState<number>(250000);
  const [annualRate, setAnnualRate] = useState<number>(8.5);
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [termYears, setTermYears] = useState<number>(20);
  const [extraPrincipal, setExtraPrincipal] = useState<number>(0);
  const [structure, setStructure] = useState<BondStructure>('amortizing');
  const [activePreset, setActivePreset] = useState<string>('property-bond');

  const freqMeta = FREQUENCY_MAP[frequency];

  const result: BondCalculationResult = useMemo(() => {
    const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
    const safeRate = Math.max(0, Math.min(50, Number.isFinite(annualRate) ? annualRate : 0));
    const safeYears = Math.max(1, Math.min(50, Math.round(Number.isFinite(termYears) ? termYears : 1)));
    const safeExtra = Math.max(0, Number.isFinite(extraPrincipal) ? extraPrincipal : 0);

    const activeSim = simulateBondSchedule(
      safePrincipal,
      safeRate,
      freqMeta.periodsPerYear,
      safeYears,
      safeExtra,
      structure
    );

    const baselineSim =
      safeExtra > 0
        ? simulateBondSchedule(
            safePrincipal,
            safeRate,
            freqMeta.periodsPerYear,
            safeYears,
            0,
            structure
          )
        : activeSim;

    const scheduledPeriods = safeYears * freqMeta.periodsPerYear;
    const interestSaved = Math.max(0, baselineSim.totalInterestPaid - activeSim.totalInterestPaid);
    const periodsSaved = Math.max(0, baselineSim.actualPeriods - activeSim.actualPeriods);

    return {
      scheduledPeriodicPayment: activeSim.scheduledPeriodicPayment,
      totalPeriodicOutlay: activeSim.scheduledPeriodicPayment + safeExtra,
      totalInterestPaid: activeSim.totalInterestPaid,
      totalPrincipalRepaid: activeSim.totalPrincipalRepaid,
      totalAmountRepaid: activeSim.totalAmountRepaid,
      baselineTotalInterest: baselineSim.totalInterestPaid,
      interestSaved,
      actualPeriods: activeSim.actualPeriods,
      scheduledPeriods,
      periodsSaved,
      periodicRatePct: safeRate / freqMeta.periodsPerYear,
      yearlySchedule: activeSim.yearlySchedule,
    };
  }, [principal, annualRate, freqMeta.periodsPerYear, termYears, extraPrincipal, structure]);

  const applyPreset = (preset: BondPreset) => {
    setActivePreset(preset.id);
    setPrincipal(preset.principal);
    setAnnualRate(preset.annualRate);
    setFrequency(preset.frequency);
    setTermYears(preset.termYears);
    setExtraPrincipal(preset.extraPrincipal);
    setStructure(preset.structure);
  };

  const principalPct =
    result.totalAmountRepaid > 0
      ? (result.totalPrincipalRepaid / result.totalAmountRepaid) * 100
      : 100;
  const interestPct = Math.max(0, 100 - principalPct);

  const payoffYearsFormatted = (result.actualPeriods / freqMeta.periodsPerYear).toFixed(1);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 text-slate-900">
      {/* Scenario Presets */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Bond Repayment Scenarios
            </h2>
            <p className="text-sm text-slate-500">
              Compare amortizing property bonds, accelerated payoff plans, or fixed-coupon bonds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(BOND_PRESETS[0])}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BOND_PRESETS.map((preset) => {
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
              Bond &amp; Repayment Inputs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Face or principal amount · Coupon / interest rate · Payment schedule
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Repayment Structure
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setStructure('amortizing');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    structure === 'amortizing'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Amortizing Bond
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setStructure('bullet_coupon');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    structure === 'bullet_coupon'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bullet / Coupon Bond
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="bond-principal"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Face / Principal Value (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="bond-principal"
                  type="number"
                  min={0}
                  step={1000}
                  value={principal}
                  onChange={(e) => {
                    setActivePreset('');
                    setPrincipal(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <input
                type="range"
                min={5000}
                max={1000000}
                step={5000}
                aria-label="Bond Principal Slider"
                value={Math.min(1000000, principal)}
                onChange={(e) => {
                  setActivePreset('');
                  setPrincipal(Number(e.target.value));
                }}
                className="w-full mt-2 accent-emerald-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bond-rate"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Coupon / Interest Rate (%)
                </label>
                <div className="relative">
                  <input
                    id="bond-rate"
                    type="number"
                    min={0}
                    max={50}
                    step={0.125}
                    value={annualRate}
                    onChange={(e) => {
                      setActivePreset('');
                      setAnnualRate(Math.max(0, Math.min(50, Number(e.target.value) || 0)));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-8 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="bond-term"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Bond Term (Years)
                </label>
                <input
                  id="bond-term"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  value={termYears}
                  onChange={(e) => {
                    setActivePreset('');
                    setTermYears(Math.max(1, Math.min(50, Math.round(Number(e.target.value) || 1))));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bond-frequency"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Payment Frequency
              </label>
              <select
                id="bond-frequency"
                value={frequency}
                onChange={(e) => {
                  setActivePreset('');
                  setFrequency(e.target.value as PaymentFrequency);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              >
                <option value="semi_annual">Semi-Annual (2 payments/year)</option>
                <option value="annual">Annual (1 payment/year)</option>
                <option value="quarterly">Quarterly (4 payments/year)</option>
                <option value="monthly">Monthly (12 payments/year)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="bond-extra"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Optional Extra Principal Payment (Per {freqMeta.unitLabel})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="bond-extra"
                  type="number"
                  min={0}
                  step={50}
                  value={extraPrincipal}
                  onChange={(e) => {
                    setActivePreset('');
                    setExtraPrincipal(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Applies directly to principal balance each {freqMeta.unitLabel.toLowerCase()} to reduce future interest.
              </p>
            </div>
          </div>
        </div>

        {/* Outputs & Schedule */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-medium text-slate-500">
                  {structure === 'amortizing'
                    ? `Periodic Repayment (${freqMeta.label})`
                    : `Periodic Coupon Payment (${freqMeta.label})`}
                </h2>
                <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {formatCurrency(result.scheduledPeriodicPayment)}
                </div>
                {extraPrincipal > 0 && (
                  <p className="text-xs text-emerald-700 font-medium mt-1 font-mono tabular-nums">
                    Total Outlay w/ Extra Principal: {formatCurrency(result.totalPeriodicOutlay)} per{' '}
                    {freqMeta.unitLabel.toLowerCase()}
                  </p>
                )}
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">Total Amount Repaid</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(result.totalAmountRepaid)}
                </div>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Principal / Face</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatWholeCurrency(result.totalPrincipalRepaid)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Interest Paid</div>
                <div className="text-base font-semibold font-mono tabular-nums text-amber-700 mt-0.5">
                  {formatCurrency(result.totalInterestPaid)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Interest Saved</div>
                <div className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                  {formatCurrency(result.interestSaved)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Actual Payoff Time</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {payoffYearsFormatted} yrs ({result.actualPeriods})
                </div>
              </div>
            </div>

            {/* Principal vs Interest Split Bar */}
            <div className="pt-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
                <span>Total Repayment Split (Principal vs. Interest)</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {principalPct.toFixed(1)}% / {interestPct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${principalPct}%` }}
                  className="bg-emerald-600 h-full transition-all duration-200"
                  title={`Principal Repaid: ${principalPct.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${interestPct}%` }}
                  className="bg-amber-600 h-full transition-all duration-200"
                  title={`Total Interest: ${interestPct.toFixed(1)}%`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Principal / Face Value ({formatWholeCurrency(result.totalPrincipalRepaid)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
                  Total Interest Cost ({formatCurrency(result.totalInterestPaid)})
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Trace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              Step-by-Step Bond Calculation Trace
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  1. Periodic Interest Rate ({annualRate.toFixed(3)}% ÷ {freqMeta.periodsPerYear})
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.periodicRatePct.toFixed(4)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  2. Scheduled Payment Periods ({termYears} yrs × {freqMeta.periodsPerYear})
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.scheduledPeriods} periods
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  3. Base {structure === 'amortizing' ? 'Amortized Payment' : 'Coupon'} per Period
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.scheduledPeriodicPayment)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">4. Baseline Total Interest (No Extra Principal)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.baselineTotalInterest)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-900 font-semibold">
                  5. Actual Total Interest ({result.periodsSaved} periods shaved)
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {formatCurrency(result.totalInterestPaid)}
                </span>
              </div>
            </div>
          </div>

          {/* Amortization / Payoff Summary Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Annual Bond Payoff &amp; Amortization Schedule
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {result.yearlySchedule.length} Active Years
              </span>
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-medium">Year</th>
                    <th className="py-2 px-3 font-medium text-right">Opening</th>
                    <th className="py-2 px-3 font-medium text-right">Interest</th>
                    <th className="py-2 px-3 font-medium text-right">Principal</th>
                    <th className="py-2 px-3 font-medium text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.yearlySchedule.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-semibold text-slate-900">Yr {row.year}</td>
                      <td className="py-2 px-3 text-right text-slate-700">
                        {formatWholeCurrency(row.openingBalance)}
                      </td>
                      <td className="py-2 px-3 text-right text-amber-700">
                        {formatCurrency(row.interestPaid)}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-700">
                        {formatCurrency(row.principalPaid + row.extraPaid)}
                      </td>
                      <td className="py-2 px-3 text-right font-medium text-slate-900">
                        {formatCurrency(row.endingBalance)}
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
            Bond Repayment Calculator Direct Answer &amp; Core Formulas
          </h2>
          <p className="text-base text-slate-700">
            A bond repayment calculator determines the periodic installment or coupon payment, lifetime interest cost, and payoff timeline for an amortizing property bond or fixed-income coupon bond. For an amortizing bond, the periodic payment formula is <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">PMT = P × [r(1 + r)^n] / [(1 + r)^n − 1]</span>, where <span className="font-mono text-sm">P</span> is principal, <span className="font-mono text-sm">r</span> is periodic interest rate, and <span className="font-mono text-sm">n</span> is total payment periods. For a bullet coupon bond, each coupon equals <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Coupon = Face Value × (Annual Coupon Rate / Frequency)</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Bond Repayment Calculations Work Step by Step
          </h2>
          <p>
            The term &ldquo;bond repayment&rdquo; is used across two distinct financial contexts worldwide: residential mortgage bonds (often called home bonds or property bonds in South Africa, the UK, and Commonwealth markets) and fixed-income debt securities (corporate, treasury, and municipal bonds). Both structures rely on time-value-of-money compounding, but they distribute principal differently over the life of the contract.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Convert Annual Rate and Term to Periodic Units
          </h3>
          <p>
            Before computing any payment, the calculator aligns your interest rate and term to the chosen payment frequency. If a bond carries an 8.50% annual rate with monthly repayments over 20 years, the periodic rate becomes 0.7083% per month (0.085 ÷ 12), and the total period count becomes 240 months (20 × 12). If a corporate bond pays semi-annually at a 5.75% coupon over 10 years, the periodic rate is 2.875% per half-year across 20 coupon periods.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Calculate Scheduled Principal vs. Interest Allocation
          </h3>
          <p>
            In an amortizing bond, every scheduled installment remains identical across the term, yet its internal composition shifts continuously. During Period 1, interest is charged against 100% of the starting balance, leaving a relatively small portion for principal reduction. Each month, as the unpaid balance shrinks, the interest slice drops slightly and a larger share of the same fixed payment retires principal—creating the classic amortization curve. By contrast, in a bullet coupon bond, 100% of each interim payment is interest, and the entire face value is redeemed in a single lump sum on the maturity date.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Apply Extra Principal Prepayments to Compress Payoff
          </h3>
          <p>
            When you add an optional extra principal payment, every extra dollar reduces the remaining principal immediately rather than paying future interest. Because the next period&apos;s interest charge is multiplied by a smaller balance, prepayments create a compounding savings snowball. Even modest recurring prepayments on long-term amortizing bonds eliminate years of trailing installments and cut total interest dramatically.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Real-World Bond Repayment Examples with Exact Numbers
          </h2>
          <p>
            Testing real numbers across different bond structures shows how payment frequency, coupon rate, and extra principal contributions reshape total borrowing or issuance cost.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Standard 20-Year Property Bond ($250,000 at 8.50% Monthly)
          </h3>
          <p>
            A buyer finances a $250,000 residential property bond over 20 years (240 months) at an 8.50% annual interest rate with zero extra payments. Dividing 8.50% by 12 gives a monthly rate of 0.00708333. Plugging these figures into the standard amortization formula produces a fixed monthly bond repayment of $2,169.56. Over the full 20-year term, total payments equal $520,694.14, consisting of $250,000.00 in principal and $270,694.14 in cumulative interest—meaning interest exceeds the original bond face value by $20,694.14.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Accelerated Property Bond with $350 Extra Monthly Principal
          </h3>
          <p>
            Keeping the exact same $250,000 principal, 8.50% rate, and 20-year schedule, suppose the borrower adds $350 per month toward principal, raising total monthly cash outflow to $2,519.56. That extra $350 accelerates balance decay immediately: in Year 1 alone, ending balance drops to $240,663.65 instead of $245,031.26. The bond is paid off completely in roughly 14.3 years (172 months) instead of 20 years, cutting 68 monthly payments and reducing total interest paid from $270,694.14 to $180,295.07—a direct savings of $90,399.07.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: 10-Year Semi-Annual Corporate Coupon Bond ($100,000 at 5.75%)
          </h3>
          <p>
            Switch the structure to Bullet / Coupon Bond for a $100,000 corporate bond paying a 5.75% annual coupon semi-annually over 10 years. The periodic rate is 2.875% per half-year across 20 periods. Every six months, the issuer pays $2,875.00 in coupon interest ($100,000 × 2.875%). Across 10 years, cumulative coupon interest totals $57,500.00, and on the final maturity date the issuer repays the $100,000.00 face value, bringing total repayment to $157,500.00.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Bond Repayment Comparison Table: Impact of Rate, Term &amp; Extra Principal
          </h2>
          <p>
            The benchmark matrix below uses a $250,000 amortizing bond with monthly payments to illustrate how interest rate, term length, and extra principal change periodic cost and lifetime interest.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Scenario ($250k Principal)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Rate</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Term</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Monthly Payment</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total Interest</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total Repaid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">Baseline 20-Yr Bond</td>
                  <td className="py-2 px-3 text-right">8.50%</td>
                  <td className="py-2 px-3 text-right">20 yrs</td>
                  <td className="py-2 px-3 text-right">$2,169.56</td>
                  <td className="py-2 px-3 text-right">$270,694.14</td>
                  <td className="py-2 px-3 text-right">$520,694.14</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">+$350 Extra / Month</td>
                  <td className="py-2 px-3 text-right">8.50%</td>
                  <td className="py-2 px-3 text-right">14.3 yrs</td>
                  <td className="py-2 px-3 text-right">$2,519.56</td>
                  <td className="py-2 px-3 text-right">$180,295.07</td>
                  <td className="py-2 px-3 text-right">$430,295.07</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">Shorter 15-Yr Term</td>
                  <td className="py-2 px-3 text-right">8.50%</td>
                  <td className="py-2 px-3 text-right">15 yrs</td>
                  <td className="py-2 px-3 text-right">$2,461.85</td>
                  <td className="py-2 px-3 text-right">$193,132.78</td>
                  <td className="py-2 px-3 text-right">$443,132.78</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">Lower Rate (6.50%)</td>
                  <td className="py-2 px-3 text-right">6.50%</td>
                  <td className="py-2 px-3 text-right">20 yrs</td>
                  <td className="py-2 px-3 text-right">$1,863.93</td>
                  <td className="py-2 px-3 text-right">$197,343.92</td>
                  <td className="py-2 px-3 text-right">$447,343.92</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900">Extended 30-Yr Term</td>
                  <td className="py-2 px-3 text-right">8.50%</td>
                  <td className="py-2 px-3 text-right">30 yrs</td>
                  <td className="py-2 px-3 text-right">$1,922.28</td>
                  <td className="py-2 px-3 text-right">$442,022.40</td>
                  <td className="py-2 px-3 text-right">$692,022.40</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Bond Repayment Mistakes &amp; Optimization Strategies
          </h2>
          <p>
            Whether you are managing a long-term property bond or modeling debt service on a commercial note, avoiding structural misunderstandings protects your cash flow:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Ignoring Prepayment or Call Penalties:</strong> Many commercial and corporate bonds carry non-callable periods or yield-maintenance penalties, and some residential bonds require 90-day written notice before early settlement. Always verify whether extra principal payments are penalty-free in your bond deed.
            </li>
            <li>
              <strong>Confusing Nominal Coupon Rate with Yield to Maturity (YTM):</strong> When buying a bond on the secondary market above or below par value, your actual return (YTM) differs from the stated coupon rate. This calculator computes scheduled issuer cash flows based on face/principal value and contractual interest rate.
            </li>
            <li>
              <strong>Extending Terms Solely for Lower Monthly Outflow:</strong> Stretching a $250,000 bond at 8.50% from 20 years to 30 years lowers the monthly payment by $247.28, yet adds $171,328.26 in extra lifetime interest. Keeping the shorter term or making voluntary extra principal payments during high-cash-flow months preserves equity far more efficiently.
            </li>
            <li>
              <strong>Forgetting Escrow, Service Fees, or Insurance Costs:</strong> Lenders frequently bundle monthly administration fees, property taxes, or homeowner insurance alongside the core bond installment. Add those non-interest charges separately when planning household budgets.
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About Bond Repayments
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How do I calculate monthly bond repayments manually?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              To calculate an amortizing monthly bond repayment manually, divide the annual interest rate by 12 to obtain the monthly rate r, multiply the term in years by 12 to get n months, and apply PMT = P × [r(1 + r)^n] / [(1 + r)^n − 1]. For example, $250,000 at 8.5% over 20 years yields $2,169.56 per month.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. What is the difference between an amortizing bond and a bullet bond?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              An amortizing bond repays both principal and interest in every scheduled installment until the balance hits zero at maturity. A bullet (coupon-only) bond pays only interest at each coupon date and requires the entire face value to be repaid in one lump sum on the final maturity date.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. How much does paying extra principal save on a bond?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Extra principal reduces your unpaid balance immediately, eliminating all future compound interest that would have accrued on those dollars. On a $250,000 20-year bond at 8.5%, adding just $350 per month cuts total interest by $90,399 and finishes repayment 5.7 years ahead of schedule.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Does payment frequency affect total bond interest paid?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Yes. More frequent repayments reduce the principal balance slightly earlier throughout each year, lowering average daily or periodic interest accrual. Moving from annual to quarterly or monthly repayments trims cumulative interest over multi-decade terms, especially at higher interest rates.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Why is mostly interest paid during the first years of a bond?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Because periodic interest is always computed on the current remaining principal, the interest charge is highest in Year 1 when the balance is largest. As principal gradually declines over the schedule, less of each fixed payment is absorbed by interest and progressively more goes toward retiring principal.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Can a bond repayment calculator work in any currency?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Yes. Amortization and coupon formulas are completely currency-agnostic. Although figures are formatted with a dollar symbol for display consistency, entering your bond face value in ZAR, GBP, EUR, or AUD with the exact contractual rate and term produces identical mathematical payment ratios and payoff schedules.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. When should I refinance an existing property bond?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Refinancing or switching bond providers typically makes financial sense when prevailing rates drop by at least 0.75% to 1.00% below your current rate and your cumulative interest savings exceed legal registration, valuation, and cancellation fees before you sell or pay off the bond.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
