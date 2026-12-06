import React, { useMemo, useState } from 'react';

type TenureUnit = 'years' | 'months';
type RepaymentFrequency = 'monthly' | 'annual';

interface LoanPreset {
  id: string;
  label: string;
  summary: string;
  principal: number;
  annualRate: number;
  tenureValue: number;
  tenureUnit: TenureUnit;
  frequency: RepaymentFrequency;
  extraMonthlyPayment: number;
}

interface AnnualAmortizationRow {
  year: number;
  openingBalance: number;
  interestPaid: number;
  principalPaid: number;
  extraPaid: number;
  totalPayment: number;
  endingBalance: number;
}

interface LoanCalculationResult {
  totalMonths: number;
  periodicRatePct: number;
  scheduledPayment: number;
  totalPeriodicOutlay: number;
  totalInterestPayable: number;
  totalLoanCost: number;
  baselineTotalInterest: number;
  interestSaved: number;
  actualMonthsToPayoff: number;
  monthsSaved: number;
  principalPct: number;
  interestPct: number;
  annualSchedule: AnnualAmortizationRow[];
}

const LOAN_PRESETS: LoanPreset[] = [
  {
    id: 'auto-loan',
    label: 'Auto Loan · $32,000',
    summary: '5-year car loan at 6.90% APR with monthly EMI repayments',
    principal: 32000,
    annualRate: 6.9,
    tenureValue: 5,
    tenureUnit: 'years',
    frequency: 'monthly',
    extraMonthlyPayment: 0,
  },
  {
    id: 'personal-loan',
    label: 'Personal Loan · $15,000',
    summary: '36-month personal loan at 11.25% APR with $75 extra/month',
    principal: 15000,
    annualRate: 11.25,
    tenureValue: 36,
    tenureUnit: 'months',
    frequency: 'monthly',
    extraMonthlyPayment: 75,
  },
  {
    id: 'home-mortgage',
    label: 'Home Loan · $350,000',
    summary: '30-year fixed bank mortgage at 6.50% APR with monthly payments',
    principal: 350000,
    annualRate: 6.5,
    tenureValue: 30,
    tenureUnit: 'years',
    frequency: 'monthly',
    extraMonthlyPayment: 0,
  },
  {
    id: 'sme-accelerated',
    label: 'Business Loan · $120,000',
    summary: '7-year term loan at 8.20% APR with $400 extra monthly principal',
    principal: 120000,
    annualRate: 8.2,
    tenureValue: 7,
    tenureUnit: 'years',
    frequency: 'monthly',
    extraMonthlyPayment: 400,
  },
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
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

function runLoanAmortization(
  principal: number,
  annualRate: number,
  totalMonths: number,
  frequency: RepaymentFrequency,
  extraMonthlyPayment: number
): {
  scheduledPayment: number;
  totalInterestPayable: number;
  totalLoanCost: number;
  actualMonthsToPayoff: number;
  annualSchedule: AnnualAmortizationRow[];
} {
  const periodsPerYear = frequency === 'monthly' ? 12 : 1;
  const totalPeriods =
    frequency === 'monthly' ? totalMonths : Math.max(1, Math.ceil(totalMonths / 12));
  const periodicRate = Math.max(0, annualRate) / 100 / periodsPerYear;
  const extraPerPeriod =
    frequency === 'monthly' ? Math.max(0, extraMonthlyPayment) : Math.max(0, extraMonthlyPayment) * 12;

  let scheduledPayment = 0;
  if (periodicRate === 0) {
    scheduledPayment = principal / totalPeriods;
  } else {
    const factor = Math.pow(1 + periodicRate, totalPeriods);
    scheduledPayment = (principal * (periodicRate * factor)) / (factor - 1);
  }

  let balance = principal;
  let totalInterestPayable = 0;
  let actualPeriods = 0;
  const annualSchedule: AnnualAmortizationRow[] = [];

  const maxYears = Math.max(1, Math.ceil(totalPeriods / periodsPerYear));
  for (let year = 1; year <= maxYears && balance > 0.005; year++) {
    const openingBalance = balance;
    let yearInterest = 0;
    let yearPrincipal = 0;
    let yearExtra = 0;

    for (let p = 1; p <= periodsPerYear && balance > 0.005 && actualPeriods < totalPeriods; p++) {
      actualPeriods += 1;
      const interestForPeriod = balance * periodicRate;
      const scheduledPrincipal = Math.min(
        balance,
        Math.max(0, scheduledPayment - interestForPeriod)
      );
      const afterScheduled = Math.max(0, balance - scheduledPrincipal);
      const extraForPeriod = Math.min(afterScheduled, extraPerPeriod);

      balance = Math.max(0, afterScheduled - extraForPeriod);
      yearInterest += interestForPeriod;
      yearPrincipal += scheduledPrincipal;
      yearExtra += extraForPeriod;
    }

    totalInterestPayable += yearInterest;

    annualSchedule.push({
      year,
      openingBalance,
      interestPaid: yearInterest,
      principalPaid: yearPrincipal,
      extraPaid: yearExtra,
      totalPayment: yearInterest + yearPrincipal + yearExtra,
      endingBalance: balance,
    });
  }

  const actualMonthsToPayoff = frequency === 'monthly' ? actualPeriods : actualPeriods * 12;

  return {
    scheduledPayment,
    totalInterestPayable,
    totalLoanCost: principal + totalInterestPayable,
    actualMonthsToPayoff,
    annualSchedule,
  };
}

export default function BankLoanInterestCalculator() {
  const [principal, setPrincipal] = useState<number>(32000);
  const [annualRate, setAnnualRate] = useState<number>(6.9);
  const [tenureValue, setTenureValue] = useState<number>(5);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years');
  const [frequency, setFrequency] = useState<RepaymentFrequency>('monthly');
  const [extraMonthlyPayment, setExtraMonthlyPayment] = useState<number>(0);
  const [activePreset, setActivePreset] = useState<string>('auto-loan');

  const result: LoanCalculationResult = useMemo(() => {
    const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
    const safeRate = Math.max(0, Math.min(60, Number.isFinite(annualRate) ? annualRate : 0));
    const safeTenure = Math.max(1, Math.round(Number.isFinite(tenureValue) ? tenureValue : 1));
    const totalMonths =
      tenureUnit === 'years'
        ? Math.min(600, safeTenure * 12)
        : Math.min(600, safeTenure);
    const safeExtra = Math.max(0, Number.isFinite(extraMonthlyPayment) ? extraMonthlyPayment : 0);

    const active = runLoanAmortization(
      safePrincipal,
      safeRate,
      totalMonths,
      frequency,
      safeExtra
    );

    const baseline =
      safeExtra > 0
        ? runLoanAmortization(safePrincipal, safeRate, totalMonths, frequency, 0)
        : active;

    const periodsPerYear = frequency === 'monthly' ? 12 : 1;
    const periodicRatePct = safeRate / periodsPerYear;
    const interestSaved = Math.max(0, baseline.totalInterestPayable - active.totalInterestPayable);
    const monthsSaved = Math.max(0, baseline.actualMonthsToPayoff - active.actualMonthsToPayoff);

    const principalPct =
      active.totalLoanCost > 0 ? (safePrincipal / active.totalLoanCost) * 100 : 100;
    const interestPct = Math.max(0, 100 - principalPct);

    return {
      totalMonths,
      periodicRatePct,
      scheduledPayment: active.scheduledPayment,
      totalPeriodicOutlay:
        active.scheduledPayment + (frequency === 'monthly' ? safeExtra : safeExtra * 12),
      totalInterestPayable: active.totalInterestPayable,
      totalLoanCost: active.totalLoanCost,
      baselineTotalInterest: baseline.totalInterestPayable,
      interestSaved,
      actualMonthsToPayoff: active.actualMonthsToPayoff,
      monthsSaved,
      principalPct,
      interestPct,
      annualSchedule: active.annualSchedule,
    };
  }, [principal, annualRate, tenureValue, tenureUnit, frequency, extraMonthlyPayment]);

  const applyPreset = (preset: LoanPreset) => {
    setActivePreset(preset.id);
    setPrincipal(preset.principal);
    setAnnualRate(preset.annualRate);
    setTenureValue(preset.tenureValue);
    setTenureUnit(preset.tenureUnit);
    setFrequency(preset.frequency);
    setExtraMonthlyPayment(preset.extraMonthlyPayment);
  };

  const handleTenureUnitSwitch = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    setActivePreset('');
    if (nextUnit === 'months') {
      setTenureValue(Math.max(1, Math.round(tenureValue * 12)));
    } else {
      setTenureValue(Math.max(1, Math.round(tenureValue / 12)));
    }
    setTenureUnit(nextUnit);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 text-slate-900">
      {/* Quick Loan Scenarios */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Common Bank Loan Scenarios
            </h2>
            <p className="text-sm text-slate-500">
              Load a typical bank loan benchmark or customize principal, APR, and extra payments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(LOAN_PRESETS[0])}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {LOAN_PRESETS.map((preset) => {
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
              Bank Loan Parameters
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Loan principal · Interest rate · Tenure · Extra payment
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="loan-principal"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Loan Principal Amount (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="loan-principal"
                  type="number"
                  min={0}
                  step={500}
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
                min={1000}
                max={750000}
                step={1000}
                aria-label="Loan Principal Slider"
                value={Math.min(750000, principal)}
                onChange={(e) => {
                  setActivePreset('');
                  setPrincipal(Number(e.target.value));
                }}
                className="w-full mt-2 accent-emerald-700 cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="loan-rate"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Annual Interest Rate (APR %)
              </label>
              <div className="relative">
                <input
                  id="loan-rate"
                  type="number"
                  min={0}
                  max={60}
                  step={0.1}
                  value={annualRate}
                  onChange={(e) => {
                    setActivePreset('');
                    setAnnualRate(Math.max(0, Math.min(60, Number(e.target.value) || 0)));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-8 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  %
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="loan-tenure"
                  className="text-sm font-medium text-slate-700"
                >
                  Loan Tenure
                </label>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => handleTenureUnitSwitch('years')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                      tenureUnit === 'years'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Years
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTenureUnitSwitch('months')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                      tenureUnit === 'months'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Months
                  </button>
                </div>
              </div>
              <input
                id="loan-tenure"
                type="number"
                min={1}
                max={tenureUnit === 'years' ? 50 : 600}
                value={tenureValue}
                onChange={(e) => {
                  setActivePreset('');
                  const maxVal = tenureUnit === 'years' ? 50 : 600;
                  setTenureValue(Math.max(1, Math.min(maxVal, Math.round(Number(e.target.value) || 1))));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Repayment Frequency
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setFrequency('monthly');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    frequency === 'monthly'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly (EMI)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('');
                    setFrequency('annual');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    frequency === 'annual'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Annual Installment
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="loan-extra"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Optional Extra Monthly Payment
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="loan-extra"
                  type="number"
                  min={0}
                  step={25}
                  value={extraMonthlyPayment}
                  onChange={(e) => {
                    setActivePreset('');
                    setExtraMonthlyPayment(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Extra principal reduces your remaining loan balance and slashes lifetime bank interest.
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
                  {frequency === 'monthly' ? 'Scheduled Monthly EMI Payment' : 'Scheduled Annual Payment'}
                </h2>
                <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {formatCurrency(result.scheduledPayment)}
                </div>
                {extraMonthlyPayment > 0 && (
                  <p className="text-xs text-emerald-700 font-medium mt-1 font-mono tabular-nums">
                    With Extra Principal: {formatCurrency(result.totalPeriodicOutlay)} /{' '}
                    {frequency === 'monthly' ? 'mo' : 'yr'}
                  </p>
                )}
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">Total Interest Payable</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-amber-700 mt-0.5">
                  {formatCurrency(result.totalInterestPayable)}
                </div>
              </div>
            </div>

            {/* Key KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Loan Principal</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatWholeCurrency(principal)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Loan Cost</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(result.totalLoanCost)}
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
                  {(result.actualMonthsToPayoff / 12).toFixed(1)} yrs ({result.actualMonthsToPayoff} mo)
                </div>
              </div>
            </div>

            {/* Principal vs Interest Split Bar */}
            <div className="pt-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
                <span>Principal vs. Interest Breakdown</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {result.principalPct.toFixed(1)}% Principal / {result.interestPct.toFixed(1)}% Interest
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${result.principalPct}%` }}
                  className="bg-emerald-600 h-full transition-all duration-200"
                  title={`Principal: ${result.principalPct.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${result.interestPct}%` }}
                  className="bg-amber-600 h-full transition-all duration-200"
                  title={`Total Interest: ${result.interestPct.toFixed(1)}%`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Loan Principal ({formatWholeCurrency(principal)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
                  Bank Interest Payable ({formatCurrency(result.totalInterestPayable)})
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Trace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              Step-by-Step Bank Loan Calculation Trace
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  1. Periodic Interest Rate ({annualRate.toFixed(2)}% ÷ {frequency === 'monthly' ? 12 : 1})
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.periodicRatePct.toFixed(4)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">2. Scheduled Loan Tenure</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.totalMonths} months ({(result.totalMonths / 12).toFixed(1)} years)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  3. Base {frequency === 'monthly' ? 'Monthly EMI' : 'Annual Installment'}
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.scheduledPayment)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">4. Baseline Interest (Without Extra Payment)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(result.baselineTotalInterest)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-900 font-semibold">
                  5. Actual Total Interest ({result.monthsSaved} months saved)
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {formatCurrency(result.totalInterestPayable)}
                </span>
              </div>
            </div>
          </div>

          {/* Year-by-Year Amortization Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Year-by-Year Amortization Summary
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {result.annualSchedule.length} Active Years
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
                  {result.annualSchedule.map((row) => (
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
            Bank Loan Interest Calculator Summary &amp; EMI Formula
          </h2>
          <p className="text-base text-slate-700">
            A bank loan interest calculator computes your fixed Equated Monthly Installment (EMI), lifetime interest payable, and principal-versus-interest amortization schedule for personal, auto, business, or mortgage loans. The standard reducing-balance EMI formula is: <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">EMI = P × r × (1 + r)^n / [(1 + r)^n − 1]</span>, where <span className="font-mono text-sm">P</span> is loan principal, <span className="font-mono text-sm">r</span> is periodic interest rate (<span className="font-mono text-sm">APR ÷ 12</span>), and <span className="font-mono text-sm">n</span> is total monthly payments. Total interest equals <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">(EMI × n) − P</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Bank Loan Interest Is Calculated Step by Step
          </h2>
          <p>
            Almost all modern bank installment loans—including auto financing, personal term loans, small-business term notes, and fixed-rate residential mortgages—use the reducing-balance amortization method. Unlike flat-rate loans that charge interest on the original principal for the entire term, reducing-balance loans recalculate interest every billing cycle solely on the remaining unpaid principal.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Convert Stated Annual Interest Rate (APR) into a Periodic Rate
          </h3>
          <p>
            Banks quote loans as an annual percentage rate, such as 6.90% or 11.25%. For monthly repayments, the calculator divides that annual rate by 12 to determine the monthly compounding factor. At 6.90% APR, the monthly interest rate is 0.575% (0.00575). For an annual repayment schedule, the periodic rate equals the full annual rate and the period count equals the number of years.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Solve for Fixed Equated Monthly Installment (EMI)
          </h3>
          <p>
            Using the periodic rate and total payment count, the amortization equation determines the exact fixed payment required to bring your loan balance to $0.00 on the final due date. During Month 1, your interest charge equals the full starting principal multiplied by the monthly rate. Subtracting that Month 1 interest from your fixed EMI gives the Month 1 principal reduction.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Recalculate Declining Interest and Extra Payment Acceleration
          </h3>
          <p>
            In Month 2 and every subsequent month, interest is charged only on the newly lowered balance, freeing a slightly larger slice of the same payment to pay down principal. Adding an optional extra monthly payment accelerates this curve dramatically because 100% of every extra dollar eliminates principal directly, preventing all future interest from ever accruing on that slice.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Real-World Bank Loan Interest Examples with Exact Numbers
          </h2>
          <p>
            Examining exact repayment figures across different loan sizes and tenures reveals why interest rate and tenure length carry such dramatic financial weight.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: 5-Year Auto Loan ($32,000 at 6.90% APR)
          </h3>
          <p>
            Suppose you finance $32,000 for a vehicle over 5 years (60 months) at 6.90% APR with no extra monthly payment. The monthly interest rate is 0.575%. Applying the EMI formula produces a monthly payment of $632.13. In Month 1, $184.00 covers interest ($32,000 × 0.00575) and $448.13 reduces principal. Across all 60 months, total payments equal $37,927.51, meaning total bank interest payable is $5,927.51 (15.6% of total loan cost).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: 36-Month Personal Loan with Extra Payment ($15,000 at 11.25% APR)
          </h3>
          <p>
            A borrower takes a $15,000 personal loan over 36 months at 11.25% APR. The scheduled baseline EMI is $492.86, which would accumulate $2,742.90 in total interest over three full years. By paying an extra $75 per month (totaling $567.86 monthly), the borrower cuts payoff duration from 36 months to 31 months and lowers total interest payable to $2,300.64—saving $442.26 in interest and finishing five months early.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: 30-Year Fixed Bank Mortgage ($350,000 at 6.50% APR)
          </h3>
          <p>
            On a $350,000 home loan amortized over 30 years (360 months) at 6.50% APR, the scheduled monthly principal-and-interest EMI is $2,212.24. In Year 1 alone, interest totals $22,621.84 while principal drops by just $3,925.04. Over all 30 years without extra payments, total interest reaches $446,405.71—bringing total loan cost to $796,405.71, where interest accounts for 56.1% of every dollar paid.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Bank Loan Cost Comparison Table ($50,000 Principal Across Rates &amp; Tenures)
          </h2>
          <p>
            The reference matrix below compares monthly EMI and total interest payable on a $50,000 bank loan across common interest rates and repayment tenures.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Annual Rate (APR)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">3-Year EMI</th>
                  <th className="py-2.5 px-3 font-semibold text-right">3-Year Interest</th>
                  <th className="py-2.5 px-3 font-semibold text-right">5-Year EMI</th>
                  <th className="py-2.5 px-3 font-semibold text-right">5-Year Interest</th>
                  <th className="py-2.5 px-3 font-semibold text-right">7-Year Interest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">5.00%</td>
                  <td className="py-2 px-3 text-right">$1,498.54</td>
                  <td className="py-2 px-3 text-right">$3,947.62</td>
                  <td className="py-2 px-3 text-right">$943.56</td>
                  <td className="py-2 px-3 text-right">$6,613.70</td>
                  <td className="py-2 px-3 text-right">$9,362.42</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">7.50%</td>
                  <td className="py-2 px-3 text-right">$1,555.31</td>
                  <td className="py-2 px-3 text-right">$5,991.21</td>
                  <td className="py-2 px-3 text-right">$1,001.90</td>
                  <td className="py-2 px-3 text-right">$10,113.84</td>
                  <td className="py-2 px-3 text-right">$14,414.54</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">10.00%</td>
                  <td className="py-2 px-3 text-right">$1,613.36</td>
                  <td className="py-2 px-3 text-right">$8,080.93</td>
                  <td className="py-2 px-3 text-right">$1,062.35</td>
                  <td className="py-2 px-3 text-right">$13,741.13</td>
                  <td className="py-2 px-3 text-right">$19,705.24</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-slate-900">12.50%</td>
                  <td className="py-2 px-3 text-right">$1,672.68</td>
                  <td className="py-2 px-3 text-right">$10,216.53</td>
                  <td className="py-2 px-3 text-right">$1,124.90</td>
                  <td className="py-2 px-3 text-right">$17,493.81</td>
                  <td className="py-2 px-3 text-right">$25,227.51</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Bank Loan Mistakes &amp; Strategies to Minimize Interest
          </h2>
          <p>
            Before signing a loan agreement or comparing bank offers, watch out for these costly financing traps:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Comparing Interest Rate Instead of APR:</strong> A loan offering a 7.0% nominal interest rate with a 4% origination fee deducted upfront costs significantly more in effective APR than a zero-fee loan at 7.5%. Always compare true APR alongside origination or processing fees.
            </li>
            <li>
              <strong>Falling for Flat-Rate vs. Reducing-Balance Confusion:</strong> Some auto and consumer lenders quote a &ldquo;flat&rdquo; 7% interest rate calculated on the original principal across every year. A 7% flat rate over 5 years actually equals roughly 12.8% reducing-balance APR—nearly double the stated percentage.
            </li>
            <li>
              <strong>Selecting the Longest Tenure by Default:</strong> Extending a $50,000 loan at 10% from 3 years to 7 years trims the monthly EMI, yet raises cumulative interest from $8,080.93 to $19,705.24—more than 2.4× the interest expense. Choose the shortest tenure your monthly budget comfortably handles.
            </li>
            <li>
              <strong>Failing to Confirm Prepayment Application Rules:</strong> When submitting extra monthly payments, instruct your bank in writing to apply surplus funds strictly toward principal reduction rather than advancing future payment due dates. Otherwise, the lender may simply hold your extra cash in suspense for next month&apos;s scheduled installment instead of lowering principal immediately.
            </li>
            <li>
              <strong>Watch Your Debt-to-Income (DTI) Ratio Before Applying:</strong> Most retail banks evaluate total monthly debt obligations—including your projected new EMI—against gross monthly income, favoring a back-end DTI below 36% to 43%. Modeling shorter tenures or slightly smaller loan amounts in the calculator before applying helps you lock in tier-one credit pricing and lower APR offers.
            </li>
            <li>
              <strong>Simulating Biweekly Payments via Monthly Extras:</strong> If your bank does not support automated biweekly drafts, divide your scheduled monthly EMI by 12 and enter that amount into the Extra Monthly Payment field. Paying one-twelfth extra every month mirrors the 13th annual payment effect of biweekly schedules, shaving years off long-term mortgages.
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Bank Loan Interest Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How does a bank loan interest calculator determine my monthly EMI?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              The calculator divides your annual interest rate by 12 to find the monthly rate, converts your loan tenure into total months, and solves the reducing-balance amortization formula EMI = P × r × (1 + r)^n / [(1 + r)^n − 1]. This produces the exact level monthly payment required to retire principal and interest cleanly to zero.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. What is the difference between reducing-balance and flat interest rates?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              A reducing-balance rate calculates monthly interest only on the remaining unpaid loan balance, so interest charges shrink every month as you repay principal. A flat interest rate charges interest on the full original principal throughout the entire tenure, making the effective cost nearly twice as expensive for the same stated percentage.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. How much interest can extra monthly payments save on a bank loan?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Extra monthly payments reduce principal ahead of schedule, eliminating compound interest on every dollar prepaid. Even adding $100 per month on a $32,000 five-year loan at 6.9% saves roughly $945 in interest and pays off the loan nine months earlier. Larger loans over 15–30 years can save tens of thousands of dollars.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Does a longer loan tenure lower total interest or raise it?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              A longer loan tenure lowers your required monthly EMI, which improves short-term monthly cash flow, but it significantly increases total interest payable because the bank charges interest on your outstanding principal for many more months.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Are bank origination fees included in this loan interest calculation?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              This calculator models contractual principal and interest amortization based on the loan amount and annual interest rate you enter. If your bank adds an upfront processing or origination fee onto the financed balance, add that fee to your Loan Principal input to see the true financed payment.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. What happens to my EMI if I have a variable-rate bank loan?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              If your loan carries a floating or variable interest rate tied to a central bank benchmark, your monthly EMI or remaining tenure adjusts whenever the benchmark rate resets. You can test rate-hike stress scenarios in seconds by raising the Annual Interest Rate input by 1% to 2%.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Is it better to make one lump-sum prepayment or steady extra monthly payments?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Applying a lump-sum payment earlier in the loan lifecycle saves slightly more interest than spreading the same dollar amount across future months because the principal drops sooner. However, automated extra monthly payments work better for most households because they build steady payoff momentum without waiting for a windfall.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
