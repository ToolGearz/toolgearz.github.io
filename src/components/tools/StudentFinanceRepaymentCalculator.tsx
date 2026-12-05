import { useState, useMemo } from 'react';

type CurrencySymbol = '$' | '£' | '€';

interface CalculatorInputs {
  loanBalance: number;
  annualSalary: number;
  repaymentThreshold: number;
  repaymentRate: number;
  interestRate: number;
  loanTermYears: number;
  extraMonthlyPayment: number;
}

interface ScenarioPreset {
  id: string;
  label: string;
  summary: string;
  inputs: CalculatorInputs;
}

interface SimulationResult {
  incomeAboveThreshold: number;
  annualMandatoryRepayment: number;
  monthlyMandatoryRepayment: number;
  totalMonthlyPayment: number;
  annualTotalRepayment: number;
  monthOneInterest: number;
  totalRepaid: number;
  totalInterestAccrued: number;
  principalPaid: number;
  interestPaid: number;
  writtenOffBalance: number;
  paidOffEarly: boolean;
  monthsToPayoff: number;
  totalObligation: number;
  principalSharePct: number;
  interestSharePct: number;
  writtenOffSharePct: number;
}

interface BenchmarkRow {
  salary: number;
  assessableIncome: number;
  monthlyPayment: number;
  annualPayment: number;
  totalRepaid: number;
  writtenOff: number;
  paidOffMonths: number;
  paidOffEarly: boolean;
}

const DEFAULT_INPUTS: CalculatorInputs = {
  loanBalance: 42000,
  annualSalary: 58000,
  repaymentThreshold: 27295,
  repaymentRate: 9,
  interestRate: 5.5,
  loanTermYears: 30,
  extraMonthlyPayment: 0,
};

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'entry-graduate',
    label: 'Entry Graduate Salary',
    summary: 'Lower starting income where interest outpaces repayments',
    inputs: {
      loanBalance: 42000,
      annualSalary: 34000,
      repaymentThreshold: 27295,
      repaymentRate: 9,
      interestRate: 5.5,
      loanTermYears: 30,
      extraMonthlyPayment: 0,
    },
  },
  {
    id: 'mid-career',
    label: 'Mid-Career Income',
    summary: 'Steady earnings paying down most of the balance over 30 years',
    inputs: {
      loanBalance: 42000,
      annualSalary: 58000,
      repaymentThreshold: 27295,
      repaymentRate: 9,
      interestRate: 5.5,
      loanTermYears: 30,
      extraMonthlyPayment: 0,
    },
  },
  {
    id: 'high-threshold',
    label: 'High-Threshold Plan',
    summary: 'Higher threshold with a 40-year write-off horizon',
    inputs: {
      loanBalance: 48000,
      annualSalary: 68000,
      repaymentThreshold: 35000,
      repaymentRate: 9,
      interestRate: 4.5,
      loanTermYears: 40,
      extraMonthlyPayment: 0,
    },
  },
  {
    id: 'extra-overpayment',
    label: 'Extra Overpayment Test',
    summary: 'Adding 150 monthly to clear the loan years ahead of write-off',
    inputs: {
      loanBalance: 42000,
      annualSalary: 58000,
      repaymentThreshold: 27295,
      repaymentRate: 9,
      interestRate: 5.5,
      loanTermYears: 30,
      extraMonthlyPayment: 150,
    },
  },
];

const BENCHMARK_SALARIES = [25000, 35000, 50000, 65000, 85000, 110000];

const FAQ_ITEMS = [
  {
    question: 'How does a student finance calculator determine my monthly payment?',
    answer:
      "A student finance calculator subtracts your annual repayment threshold from your gross salary and multiplies the remaining income by your plan's repayment rate. Dividing that figure by 12 gives your monthly deduction. Because payments track income rather than loan size, two graduates with different balances pay identical monthly amounts on the same salary.",
  },
  {
    question: 'What happens if my salary falls below the repayment threshold?',
    answer:
      'If your gross income drops below the repayment threshold due to part-time work, a career break, or unemployment, mandatory deductions pause automatically at zero. Interest still accrues on the unpaid balance during that period, which increases the total balance until your earnings rise above the threshold again or the loan reaches write-off.',
  },
  {
    question: 'Does a higher student loan interest rate increase my monthly deductions?',
    answer:
      'No, a higher interest rate never changes your monthly payroll deduction under an income-contingent plan. Your monthly payment depends strictly on earnings above the threshold. Instead, higher interest increases the balance faster, meaning high earners take longer to clear the debt while lower earners simply have a larger sum written off.',
  },
  {
    question: 'When should I make voluntary extra student finance overpayments?',
    answer:
      'Voluntary extra payments only save money if your projected income is high enough to repay the full balance plus interest before the write-off date. If the calculator shows a remaining balance written off at term end, extra overpayments typically reduce the forgiven amount rather than lowering your lifetime out-of-pocket repayment cost.',
  },
  {
    question: 'How does student loan write-off work at the end of the term?',
    answer:
      'Any principal and accrued interest remaining when your loan term expires—commonly after 25, 30, or 40 years depending on your plan—is automatically cancelled with zero tax penalty in most income-contingent systems. Enter your specific write-off duration into the calculator to see whether you will pay off early or receive forgiveness.',
  },
];

function sanitizeNonNegative(value: number, max: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(value, max);
}

function runRepaymentSimulation(inputs: CalculatorInputs): SimulationResult {
  const loanBalance = sanitizeNonNegative(inputs.loanBalance, 10_000_000);
  const annualSalary = sanitizeNonNegative(inputs.annualSalary, 10_000_000);
  const repaymentThreshold = sanitizeNonNegative(inputs.repaymentThreshold, 10_000_000);
  const repaymentRate = Math.min(100, sanitizeNonNegative(inputs.repaymentRate, 100));
  const interestRate = Math.min(50, sanitizeNonNegative(inputs.interestRate, 50));
  const loanTermYears = Math.max(1, Math.min(60, Math.round(inputs.loanTermYears) || 1));
  const extraMonthlyPayment = sanitizeNonNegative(inputs.extraMonthlyPayment, 1_000_000);

  const incomeAboveThreshold = Math.max(0, annualSalary - repaymentThreshold);
  const annualMandatoryRepayment = incomeAboveThreshold * (repaymentRate / 100);
  const monthlyMandatoryRepayment = annualMandatoryRepayment / 12;
  const totalMonthlyPayment =
    loanBalance > 0 ? monthlyMandatoryRepayment + extraMonthlyPayment : 0;
  const annualTotalRepayment = totalMonthlyPayment * 12;

  const monthlyRate = interestRate / 100 / 12;
  const monthOneInterest = loanBalance * monthlyRate;
  const totalMonths = loanTermYears * 12;

  let balance = loanBalance;
  let totalInterestAccrued = 0;
  let totalRepaid = 0;
  let monthsToPayoff = totalMonths;
  let paidOffEarly = false;

  if (loanBalance <= 0) {
    monthsToPayoff = 0;
    paidOffEarly = true;
  } else {
    for (let month = 1; month <= totalMonths; month++) {
      const interestThisMonth = balance * monthlyRate;
      totalInterestAccrued += interestThisMonth;
      const balanceWithInterest = balance + interestThisMonth;

      const paymentThisMonth = Math.min(balanceWithInterest, totalMonthlyPayment);
      totalRepaid += paymentThisMonth;
      balance = Math.max(0, balanceWithInterest - paymentThisMonth);

      if (balance <= 0.005) {
        balance = 0;
        monthsToPayoff = month;
        paidOffEarly = true;
        break;
      }
    }
  }

  const writtenOffBalance = balance;
  const interestPaid = Math.min(totalRepaid, totalInterestAccrued);
  const principalPaid = Math.max(0, totalRepaid - interestPaid);
  const totalObligation = loanBalance + totalInterestAccrued;

  const principalSharePct =
    totalObligation > 0 ? (principalPaid / totalObligation) * 100 : 0;
  const interestSharePct =
    totalObligation > 0 ? (interestPaid / totalObligation) * 100 : 0;
  const writtenOffSharePct =
    totalObligation > 0 ? (writtenOffBalance / totalObligation) * 100 : 0;

  return {
    incomeAboveThreshold,
    annualMandatoryRepayment,
    monthlyMandatoryRepayment,
    totalMonthlyPayment,
    annualTotalRepayment,
    monthOneInterest,
    totalRepaid,
    totalInterestAccrued,
    principalPaid,
    interestPaid,
    writtenOffBalance,
    paidOffEarly,
    monthsToPayoff,
    totalObligation,
    principalSharePct,
    interestSharePct,
    writtenOffSharePct,
  };
}

function formatMoney(amount: number, currency: CurrencySymbol, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency}${safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatDuration(months: number): string {
  if (months <= 0) return '0 months';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths} mo`;
  if (remMonths === 0) return `${years} yr${years === 1 ? '' : 's'}`;
  return `${years} yr${years === 1 ? '' : 's'} ${remMonths} mo`;
}

export function StudentFinanceRepaymentCalculator() {
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [currency, setCurrency] = useState<CurrencySymbol>('$');
  const [activePresetId, setActivePresetId] = useState<string>('mid-career');
  const [copied, setCopied] = useState<boolean>(false);

  const result = useMemo(() => runRepaymentSimulation(inputs), [inputs]);

  const benchmarkRows = useMemo<BenchmarkRow[]>(() => {
    return BENCHMARK_SALARIES.map((salary) => {
      const sim = runRepaymentSimulation({
        ...inputs,
        annualSalary: salary,
      });
      return {
        salary,
        assessableIncome: sim.incomeAboveThreshold,
        monthlyPayment: sim.totalMonthlyPayment,
        annualPayment: sim.annualTotalRepayment,
        totalRepaid: sim.totalRepaid,
        writtenOff: sim.writtenOffBalance,
        paidOffMonths: sim.monthsToPayoff,
        paidOffEarly: sim.paidOffEarly,
      };
    });
  }, [inputs]);

  const handleFieldChange = (field: keyof CalculatorInputs, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : parseFloat(rawValue);
    const nextValue = Number.isNaN(parsed) ? 0 : parsed;
    setActivePresetId('custom');
    setInputs((prev) => ({
      ...prev,
      [field]: nextValue,
    }));
  };

  const applyPreset = (preset: ScenarioPreset) => {
    setInputs(preset.inputs);
    setActivePresetId(preset.id);
  };

  const handleReset = () => {
    setInputs(DEFAULT_INPUTS);
    setActivePresetId('mid-career');
  };

  const handleCopySummary = async () => {
    const outcomeText = result.paidOffEarly
      ? `Paid off in ${formatDuration(result.monthsToPayoff)} (${formatMoney(0, currency)} written off)`
      : `${formatMoney(result.writtenOffBalance, currency)} written off after ${inputs.loanTermYears} years`;

    const summaryLines = [
      'Student Finance Calculator Summary',
      '----------------------------------',
      `Loan Balance: ${formatMoney(inputs.loanBalance, currency)}`,
      `Annual Gross Salary: ${formatMoney(inputs.annualSalary, currency)}`,
      `Repayment Threshold: ${formatMoney(inputs.repaymentThreshold, currency)}`,
      `Repayment Rate: ${inputs.repaymentRate}% above threshold`,
      `Interest Rate: ${inputs.interestRate}% APR`,
      `Loan Term / Write-Off: ${inputs.loanTermYears} years`,
      `Extra Monthly Payment: ${formatMoney(inputs.extraMonthlyPayment, currency)}`,
      '',
      `Monthly Repayment: ${formatMoney(result.totalMonthlyPayment, currency, 2)}`,
      `Annual Repayment: ${formatMoney(result.annualTotalRepayment, currency, 0)}`,
      `Total Repaid: ${formatMoney(result.totalRepaid, currency, 0)}`,
      `Total Interest Accrued: ${formatMoney(result.totalInterestAccrued, currency, 0)}`,
      `Projected Outcome: ${outcomeText}`,
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryLines);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summaryLines;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const activePreset = SCENARIO_PRESETS.find((p) => p.id === activePresetId);
  const netMonthOnePrincipalDelta = result.totalMonthlyPayment - result.monthOneInterest;

  return (
    <section
      aria-label="Student Finance Calculator"
      className="mx-auto w-full max-w-6xl space-y-10 text-slate-900"
    >
      {/* Scenario Presets & Currency Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Scenario Presets
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {activePreset
                ? activePreset.summary
                : 'Custom parameters active — adjust any input below or pick a benchmark scenario.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1 sm:self-auto"
          >
            {(['$', '£', '€'] as CurrencySymbol[]).map((sym) => {
              const isSelected = currency === sym;
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setCurrency(sym)}
                  className={`min-h-[36px] min-w-[40px] whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`min-h-[44px] whitespace-nowrap rounded-lg border px-4 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isActive
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                <span className="block truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Interactive Calculator */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Column: Inputs */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Loan &amp; Income Inputs
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Reset
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {/* Total Loan Balance */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="sf-loan-balance"
                  className="text-sm font-medium text-slate-800"
                >
                  Total Loan Balance
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {formatMoney(inputs.loanBalance, currency)}
                </span>
              </div>
              <div className="relative mt-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-slate-500"
                >
                  {currency}
                </span>
                <input
                  id="sf-loan-balance"
                  type="number"
                  min={0}
                  max={500000}
                  step={500}
                  value={inputs.loanBalance || ''}
                  onChange={(e) => handleFieldChange('loanBalance', e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            {/* Annual Gross Salary */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="sf-annual-salary"
                  className="text-sm font-medium text-slate-800"
                >
                  Annual Gross Salary
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {formatMoney(inputs.annualSalary, currency)}/yr
                </span>
              </div>
              <div className="relative mt-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-slate-500"
                >
                  {currency}
                </span>
                <input
                  id="sf-annual-salary"
                  type="number"
                  min={0}
                  max={1000000}
                  step={500}
                  value={inputs.annualSalary || ''}
                  onChange={(e) => handleFieldChange('annualSalary', e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            {/* Repayment Threshold */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="sf-threshold"
                  className="text-sm font-medium text-slate-800"
                >
                  Repayment Threshold
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {formatMoney(inputs.repaymentThreshold, currency)}/yr
                </span>
              </div>
              <div className="relative mt-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-slate-500"
                >
                  {currency}
                </span>
                <input
                  id="sf-threshold"
                  type="number"
                  min={0}
                  max={500000}
                  step={250}
                  value={inputs.repaymentThreshold || ''}
                  onChange={(e) =>
                    handleFieldChange('repaymentThreshold', e.target.value)
                  }
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            {/* Repayment Rate & Interest Rate side-by-side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sf-repayment-rate"
                  className="block text-sm font-medium text-slate-800"
                >
                  Repayment Rate (% above)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="sf-repayment-rate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={inputs.repaymentRate || ''}
                    onChange={(e) => handleFieldChange('repaymentRate', e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-8 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-mono text-sm text-slate-500"
                  >
                    %
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="sf-interest-rate"
                  className="block text-sm font-medium text-slate-800"
                >
                  Annual Interest Rate (%)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="sf-interest-rate"
                    type="number"
                    min={0}
                    max={50}
                    step={0.1}
                    value={inputs.interestRate || ''}
                    onChange={(e) => handleFieldChange('interestRate', e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-8 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-mono text-sm text-slate-500"
                  >
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* Loan Term / Write-Off Years & Optional Extra Payment */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sf-term-years"
                  className="block text-sm font-medium text-slate-800"
                >
                  Write-Off Term (Years)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="sf-term-years"
                    type="number"
                    min={1}
                    max={60}
                    step={1}
                    value={inputs.loanTermYears || ''}
                    onChange={(e) => handleFieldChange('loanTermYears', e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-12 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-slate-500"
                  >
                    yrs
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="sf-extra-payment"
                  className="block text-sm font-medium text-slate-800"
                >
                  Extra Monthly Payment
                </label>
                <div className="relative mt-1.5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-slate-500"
                  >
                    {currency}
                  </span>
                  <input
                    id="sf-extra-payment"
                    type="number"
                    min={0}
                    max={50000}
                    step={25}
                    value={inputs.extraMonthlyPayment || ''}
                    onChange={(e) =>
                      handleFieldChange('extraMonthlyPayment', e.target.value)
                    }
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Outputs & Analysis */}
        <div className="space-y-6 lg:col-span-7">
          {/* Primary Hero Card */}
          <div className="rounded-xl border border-slate-900 bg-slate-900 p-6 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-300">
                  Projected Monthly Repayment
                </p>
                <p className="mt-2 font-mono text-4xl font-semibold tracking-tight tabular-nums text-white sm:text-5xl">
                  {formatMoney(result.totalMonthlyPayment, currency, 2)}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {result.incomeAboveThreshold <= 0 && inputs.extraMonthlyPayment <= 0
                    ? 'Salary is at or below threshold — mandatory deduction is zero.'
                    : inputs.extraMonthlyPayment > 0
                      ? `${formatMoney(result.monthlyMandatoryRepayment, currency, 2)} mandatory + ${formatMoney(inputs.extraMonthlyPayment, currency, 2)} extra`
                      : `Based on ${formatMoney(result.incomeAboveThreshold, currency)}/yr above threshold`}
                </p>
              </div>

              <div className="border-t border-slate-700 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <p className="text-sm font-medium text-slate-300">
                  Annual Repayment
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
                  {formatMoney(result.annualTotalRepayment, currency, 0)}
                </p>
                <p className="mt-1 text-xs text-slate-400 tabular-nums">
                  {result.paidOffEarly
                    ? `Clears balance in ${formatDuration(result.monthsToPayoff)}`
                    : `Runs full ${inputs.loanTermYears}-year term`}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {copied ? (
                    <polyline points="20 6 9 17 4 12" />
                  ) : (
                    <>
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </>
                  )}
                </svg>
                <span>{copied ? 'Summary Copied' : 'Copy Summary'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                Reset Defaults
              </button>
            </div>
          </div>

          {/* Secondary Mini-Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Repaid</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {formatMoney(result.totalRepaid, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Over {formatDuration(result.monthsToPayoff)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Total Interest Accrued
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {formatMoney(result.totalInterestAccrued, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {formatMoney(result.monthOneInterest, currency, 2)} in month 1
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                {result.paidOffEarly ? 'Paid Off Balance' : 'Written-Off at End'}
              </p>
              <p
                className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                  result.paidOffEarly ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {formatMoney(result.writtenOffBalance, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {result.paidOffEarly
                  ? `Cleared at ${formatDuration(result.monthsToPayoff)}`
                  : `Cancelled after ${inputs.loanTermYears} years`}
              </p>
            </div>
          </div>

          {/* Stacked Horizontal Visual Breakdown Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Lifetime Balance Breakdown
              </h3>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                Principal + Interest = {formatMoney(result.totalObligation, currency)}
              </span>
            </div>

            <div
              role="img"
              aria-label={`Lifetime breakdown: ${result.principalSharePct.toFixed(1)}% principal paid, ${result.interestSharePct.toFixed(1)}% interest paid, ${result.writtenOffSharePct.toFixed(1)}% written off`}
              className="mt-4 flex h-5 w-full overflow-hidden rounded-md bg-slate-100"
            >
              {result.principalSharePct > 0 && (
                <div
                  style={{ width: `${result.principalSharePct}%` }}
                  className="bg-emerald-600 transition-all duration-200"
                  title={`Principal Repaid: ${formatMoney(result.principalPaid, currency)}`}
                />
              )}
              {result.interestSharePct > 0 && (
                <div
                  style={{ width: `${result.interestSharePct}%` }}
                  className="bg-amber-500 transition-all duration-200"
                  title={`Interest Paid: ${formatMoney(result.interestPaid, currency)}`}
                />
              )}
              {result.writtenOffSharePct > 0 && (
                <div
                  style={{ width: `${result.writtenOffSharePct}%` }}
                  className="bg-slate-400 transition-all duration-200"
                  title={`Written Off: ${formatMoney(result.writtenOffBalance, currency)}`}
                />
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
              <div className="flex items-center justify-between gap-2 sm:block">
                <div className="flex items-center gap-2 text-slate-600">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs bg-emerald-600"
                  />
                  <span>Principal Paid</span>
                </div>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                  {formatMoney(result.principalPaid, currency)} (
                  {result.principalSharePct.toFixed(1)}%)
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 sm:block">
                <div className="flex items-center gap-2 text-slate-600">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs bg-amber-500"
                  />
                  <span>Interest Paid</span>
                </div>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                  {formatMoney(result.interestPaid, currency)} (
                  {result.interestSharePct.toFixed(1)}%)
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 sm:block">
                <div className="flex items-center gap-2 text-slate-600">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs bg-slate-400"
                  />
                  <span>Written Off</span>
                </div>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                  {formatMoney(result.writtenOffBalance, currency)} (
                  {result.writtenOffSharePct.toFixed(1)}%)
                </p>
              </div>
            </div>
          </div>

          {/* Step-by-Step Formula Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Step-by-Step Calculation Trace
            </h3>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">
                  1. Assessable income above threshold (
                  {formatMoney(inputs.annualSalary, currency)} −{' '}
                  {formatMoney(inputs.repaymentThreshold, currency)})
                </dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums text-slate-900">
                  {formatMoney(result.incomeAboveThreshold, currency)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">
                  2. Annual mandatory deduction ({inputs.repaymentRate}% of{' '}
                  {formatMoney(result.incomeAboveThreshold, currency)})
                </dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums text-slate-900">
                  {formatMoney(result.annualMandatoryRepayment, currency, 2)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">
                  3. Monthly mandatory + extra payment (÷ 12 +{' '}
                  {formatMoney(inputs.extraMonthlyPayment, currency)})
                </dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums text-slate-900">
                  {formatMoney(result.totalMonthlyPayment, currency, 2)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">
                  4. Month 1 interest charge ({inputs.interestRate}% ÷ 12 on{' '}
                  {formatMoney(inputs.loanBalance, currency)})
                </dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums text-slate-900">
                  {formatMoney(result.monthOneInterest, currency, 2)}{' '}
                  <span className="text-xs text-slate-500">
                    ({netMonthOnePrincipalDelta >= 0 ? 'reduces principal' : 'balance grows'})
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">
                  5. Outcome at {inputs.loanTermYears}-year mark
                </dt>
                <dd className="shrink-0 font-mono font-semibold tabular-nums text-emerald-700">
                  {result.paidOffEarly
                    ? `Paid in ${formatDuration(result.monthsToPayoff)}`
                    : `${formatMoney(result.writtenOffBalance, currency)} written off`}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Quick Answer & Formula Box (AEO — 45–60 words) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Quick Answer: How Student Finance Repayments Work
        </h2>
        <p className="mt-2.5 max-w-4xl text-base leading-relaxed text-slate-700">
          A student finance calculator estimates income-contingent loan deductions by
          applying your repayment rate only to earnings above the annual threshold,
          then projecting monthly interest and write-offs over the loan term.
          Formula: Monthly Repayment = ((Annual Gross Salary − Repayment Threshold)
          × Repayment Rate) ÷ 12. Earn below the threshold and your required
          payment is zero.
        </p>
      </div>

      {/* Reference Comparison Table (GEO/AIO) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Salary Tier Repayment Benchmark
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Modeled for {formatMoney(inputs.loanBalance, currency)} balance ·{' '}
            {formatMoney(inputs.repaymentThreshold, currency)} threshold ·{' '}
            {inputs.repaymentRate}% rate · {inputs.interestRate}% APR ·{' '}
            {inputs.loanTermYears} yrs
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 pr-4">Annual Gross Salary</th>
                <th className="px-4 py-3 text-right">Income Over Threshold</th>
                <th className="px-4 py-3 text-right">Monthly Payment</th>
                <th className="px-4 py-3 text-right">Annual Payment</th>
                <th className="px-4 py-3 text-right">Total Repaid</th>
                <th className="py-3 pl-4 text-right">Term Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {benchmarkRows.map((row) => (
                <tr key={row.salary} className="hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-mono font-medium tabular-nums text-slate-900">
                    {formatMoney(row.salary, currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {formatMoney(row.assessableIncome, currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                    {formatMoney(row.monthlyPayment, currency, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {formatMoney(row.annualPayment, currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {formatMoney(row.totalRepaid, currency)}
                  </td>
                  <td className="py-3 pl-4 text-right font-mono tabular-nums">
                    {row.paidOffEarly ? (
                      <span className="font-medium text-emerald-700">
                        Paid in {formatDuration(row.paidOffMonths)}
                      </span>
                    ) : (
                      <span className="text-slate-600">
                        {formatMoney(row.writtenOff, currency)} written off
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Disclaimer & 5 Question-Based FAQs */}
      <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          <strong className="font-semibold text-slate-800">
            Projection Disclaimer:
          </strong>{' '}
          This student finance calculator models monthly compounding interest and
          constant salary, threshold, and rate assumptions across your chosen term.
          Actual payroll deductions and write-off balances vary when thresholds adjust
          for inflation, interest rates fluctuate, or your income changes over time.
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 divide-y divide-slate-200">
            {FAQ_ITEMS.map((faq) => (
              <div key={faq.question} className="py-4 first:pt-2 last:pb-0">
                <h3 className="text-base font-semibold text-slate-900">
                  {faq.question}
                </h3>
                <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default StudentFinanceRepaymentCalculator;
