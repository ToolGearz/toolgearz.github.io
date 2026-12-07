import React, { useState, useMemo } from 'react';

interface StudentPreset {
  id: string;
  label: string;
  summary: string;
  loanBalance: number;
  annualIncome: number;
  repaymentThreshold: number;
  repaymentRatePercent: number;
  interestRatePercent: number;
  writeOffYears: number;
  extraMonthlyPayment: number;
  salaryGrowthPercent: number;
  currencySymbol: string;
}

interface YearSnapshot {
  year: number;
  income: number;
  annualPayment: number;
  interestCharged: number;
  endingBalance: number;
}

const PRESETS: StudentPreset[] = [
  {
    id: 'plan-2-grad',
    label: 'Plan 2 Graduate (£45k)',
    summary: '£27,295 threshold, 9% above threshold, 30-year write-off',
    loanBalance: 45000,
    annualIncome: 38000,
    repaymentThreshold: 27295,
    repaymentRatePercent: 9,
    interestRatePercent: 6.5,
    writeOffYears: 30,
    extraMonthlyPayment: 0,
    salaryGrowthPercent: 3.0,
    currencySymbol: '£',
  },
  {
    id: 'plan-5-40yr',
    label: 'Plan 5 (40-Year Term)',
    summary: '£25,000 threshold, lower RPI-linked rate, 40-year write-off',
    loanBalance: 42000,
    annualIncome: 35000,
    repaymentThreshold: 25000,
    repaymentRatePercent: 9,
    interestRatePercent: 4.3,
    writeOffYears: 40,
    extraMonthlyPayment: 0,
    salaryGrowthPercent: 3.0,
    currencySymbol: '£',
  },
  {
    id: 'high-earner',
    label: 'High Earner (£75k/yr)',
    summary: 'Clears loan before write-off; testing extra payment impact',
    loanBalance: 45000,
    annualIncome: 75000,
    repaymentThreshold: 27295,
    repaymentRatePercent: 9,
    interestRatePercent: 6.5,
    writeOffYears: 30,
    extraMonthlyPayment: 200,
    salaryGrowthPercent: 3.5,
    currencySymbol: '£',
  },
  {
    id: 'us-idr',
    label: 'IDR Style ($40k / 10%)',
    summary: '$22,000 threshold, 10% discretionary income, 20-year term',
    loanBalance: 40000,
    annualIncome: 58000,
    repaymentThreshold: 22000,
    repaymentRatePercent: 10,
    interestRatePercent: 5.5,
    writeOffYears: 20,
    extraMonthlyPayment: 50,
    salaryGrowthPercent: 3.0,
    currencySymbol: '$',
  },
];

function fmtMoney(val: number, symbol: string): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function StudentFinanceRepaymentCalculator() {
  const [activePreset, setActivePreset] = useState<string>('plan-2-grad');
  const [loanBalance, setLoanBalance] = useState<number>(45000);
  const [annualIncome, setAnnualIncome] = useState<number>(38000);
  const [repaymentThreshold, setRepaymentThreshold] = useState<number>(27295);
  const [repaymentRatePercent, setRepaymentRatePercent] = useState<number>(9);
  const [interestRatePercent, setInterestRatePercent] = useState<number>(6.5);
  const [writeOffYears, setWriteOffYears] = useState<number>(30);
  const [extraMonthlyPayment, setExtraMonthlyPayment] = useState<number>(0);
  const [salaryGrowthPercent, setSalaryGrowthPercent] = useState<number>(3.0);
  const [currencySymbol, setCurrencySymbol] = useState<string>('£');

  const applyPreset = (preset: StudentPreset) => {
    setActivePreset(preset.id);
    setLoanBalance(preset.loanBalance);
    setAnnualIncome(preset.annualIncome);
    setRepaymentThreshold(preset.repaymentThreshold);
    setRepaymentRatePercent(preset.repaymentRatePercent);
    setInterestRatePercent(preset.interestRatePercent);
    setWriteOffYears(preset.writeOffYears);
    setExtraMonthlyPayment(preset.extraMonthlyPayment);
    setSalaryGrowthPercent(preset.salaryGrowthPercent);
    setCurrencySymbol(preset.currencySymbol);
  };

  const result = useMemo(() => {
    const startBalance = Math.max(0, loanBalance);
    const baseIncome = Math.max(0, annualIncome);
    const threshold = Math.max(0, repaymentThreshold);
    const repRate = Math.max(0, Math.min(50, repaymentRatePercent)) / 100;
    const annualRate = Math.max(0, Math.min(30, interestRatePercent)) / 100;
    const monthlyRate = annualRate / 12;
    const termYears = Math.max(1, Math.min(50, Math.round(writeOffYears)));
    const extraMo = Math.max(0, extraMonthlyPayment);
    const growthRate = Math.max(0, Math.min(15, salaryGrowthPercent)) / 100;

    // Year-1 statutory income-based repayment
    const year1Excess = Math.max(0, baseIncome - threshold);
    const year1MandatoryAnnual = year1Excess * repRate;
    const year1MandatoryMonthly = year1MandatoryAnnual / 12;
    const year1TotalMonthly = startBalance > 0 ? year1MandatoryMonthly + extraMo : 0;

    let balance = startBalance;
    let totalRepaid = 0;
    let totalInterestAccrued = 0;
    let payoffMonth: number | null = startBalance === 0 ? 0 : null;
    const snapshots: YearSnapshot[] = [];

    for (let yr = 1; yr <= termYears; yr++) {
      const currentIncome = baseIncome * Math.pow(1 + growthRate, yr - 1);
      const mandatoryMonthly = Math.max(0, currentIncome - threshold) * repRate / 12;
      let yrPayment = 0;
      let yrInterest = 0;

      for (let m = 1; m <= 12; m++) {
        if (balance <= 0.005) break;
        const interestThisMonth = balance * monthlyRate;
        balance += interestThisMonth;
        totalInterestAccrued += interestThisMonth;
        yrInterest += interestThisMonth;

        const scheduled = mandatoryMonthly + extraMo;
        const actualPayment = Math.min(balance, scheduled);
        balance -= actualPayment;
        totalRepaid += actualPayment;
        yrPayment += actualPayment;

        if (balance <= 0.005 && payoffMonth === null) {
          balance = 0;
          payoffMonth = (yr - 1) * 12 + m;
        }
      }

      if (yr === 1 || yr === 5 || yr === 10 || yr === 20 || yr === termYears) {
        snapshots.push({
          year: yr,
          income: currentIncome,
          annualPayment: yrPayment,
          interestCharged: yrInterest,
          endingBalance: balance,
        });
      }

      if (balance <= 0.005) {
        if (yr !== 1 && yr !== 5 && yr !== 10 && yr !== 20 && yr !== termYears) {
          snapshots.push({
            year: yr,
            income: currentIncome,
            annualPayment: yrPayment,
            interestCharged: yrInterest,
            endingBalance: 0,
          });
        }
        break;
      }
    }

    const writtenOffBalance = Math.max(0, balance);
    const principalCleared = Math.max(0, startBalance - writtenOffBalance);

    return {
      startBalance,
      year1MandatoryMonthly,
      year1MandatoryAnnual,
      year1TotalMonthly,
      totalRepaid,
      totalInterestAccrued,
      writtenOffBalance,
      principalCleared,
      payoffMonth,
      termYears,
      snapshots,
    };
  }, [
    loanBalance,
    annualIncome,
    repaymentThreshold,
    repaymentRatePercent,
    interestRatePercent,
    writeOffYears,
    extraMonthlyPayment,
    salaryGrowthPercent,
  ]);

  const totalScale = Math.max(1, result.totalRepaid + result.writtenOffBalance);
  const repaidShare = (result.totalRepaid / totalScale) * 100;
  const writtenOffShare = (result.writtenOffBalance / totalScale) * 100;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Student Finance Repayment, Interest & Write-Off Simulator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Model income-contingent monthly repayments above threshold, interest compounding, voluntary overpayments, and end-of-term write-off.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(PRESETS[0])}
            className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset Preset
          </button>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Student Loan Presets</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((preset) => {
              const isSelected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">{preset.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] line-clamp-1 ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.summary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-balance" className="block text-xs font-medium text-slate-700">
                  Starting Loan Balance
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900">
                  <select
                    aria-label="Currency symbol"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-sm font-medium text-slate-700 rounded-l-lg"
                  >
                    <option value="£">£</option>
                    <option value="$">$</option>
                    <option value="€">€</option>
                    <option value="A$">A$</option>
                  </select>
                  <input
                    id="sf-balance"
                    type="number"
                    min={0}
                    step={1000}
                    value={loanBalance}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setLoanBalance(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none rounded-r-lg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sf-income" className="block text-xs font-medium text-slate-700">
                  Annual Gross Income ({currencySymbol})
                </label>
                <input
                  id="sf-income"
                  type="number"
                  min={0}
                  step={1000}
                  value={annualIncome}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setAnnualIncome(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-threshold" className="block text-xs font-medium text-slate-700">
                  Repayment Threshold ({currencySymbol}/yr)
                </label>
                <input
                  id="sf-threshold"
                  type="number"
                  min={0}
                  step={250}
                  value={repaymentThreshold}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setRepaymentThreshold(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sf-rep-pct" className="block text-xs font-medium text-slate-700">
                  Repayment % Above Threshold
                </label>
                <input
                  id="sf-rep-pct"
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={repaymentRatePercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setRepaymentRatePercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-interest" className="block text-xs font-medium text-slate-700">
                  Annual Interest Rate (%)
                </label>
                <input
                  id="sf-interest"
                  type="number"
                  min={0}
                  max={25}
                  step={0.1}
                  value={interestRatePercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setInterestRatePercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sf-term" className="block text-xs font-medium text-slate-700">
                  Write-Off Term (Years)
                </label>
                <input
                  id="sf-term"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  value={writeOffYears}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setWriteOffYears(Math.max(1, Number(e.target.value) || 30));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-extra" className="block text-xs font-medium text-slate-700">
                  Extra Voluntary Payment ({currencySymbol}/mo)
                </label>
                <input
                  id="sf-extra"
                  type="number"
                  min={0}
                  step={25}
                  value={extraMonthlyPayment}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setExtraMonthlyPayment(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sf-growth" className="block text-xs font-medium text-slate-700">
                  Annual Salary Growth (%)
                </label>
                <input
                  id="sf-growth"
                  type="number"
                  min={0}
                  max={15}
                  step={0.5}
                  value={salaryGrowthPercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setSalaryGrowthPercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Year 1 Monthly Repayment ({extraMonthlyPayment > 0 ? 'Incl. Extra' : 'Statutory'})
                  </div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {fmtMoney(result.year1TotalMonthly, currencySymbol)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Year 1 Annual Repayment</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-sky-700">
                    {fmtMoney(result.year1MandatoryAnnual + extraMonthlyPayment * 12, currencySymbol)}/yr
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Lifetime Total Repaid</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {fmtMoney(result.totalRepaid, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Interest Accrued</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-amber-700">
                    {fmtMoney(result.totalInterestAccrued, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">
                    {result.payoffMonth !== null ? 'Cleared In' : `Written Off (Yr ${result.termYears})`}
                  </div>
                  <div
                    className={`mt-1 text-base font-semibold font-mono tabular-nums ${
                      result.payoffMonth !== null ? 'text-emerald-700' : 'text-sky-700'
                    }`}
                  >
                    {result.payoffMonth !== null
                      ? `${(result.payoffMonth / 12).toFixed(1)} yrs`
                      : fmtMoney(result.writtenOffBalance, currencySymbol)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Repaid vs. Written-Off Outcome Over {result.termYears} Years
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {repaidShare.toFixed(1)}% paid
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${repaidShare}%` }}
                    className="bg-slate-900 transition-all duration-200"
                    title={`Total Repaid: ${fmtMoney(result.totalRepaid, currencySymbol)}`}
                  />
                  <div
                    style={{ width: `${writtenOffShare}%` }}
                    className="bg-emerald-500 transition-all duration-200"
                    title={`Written-Off Balance: ${fmtMoney(result.writtenOffBalance, currencySymbol)}`}
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-900" />
                    <span>Total Repaid ({fmtMoney(result.totalRepaid, currencySymbol)})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    <span>Written Off ({fmtMoney(result.writtenOffBalance, currencySymbol)})</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Year</th>
                      <th className="px-3 py-2 text-right">Est. Salary</th>
                      <th className="px-3 py-2 text-right">Paid / Yr</th>
                      <th className="px-3 py-2 text-right">Interest / Yr</th>
                      <th className="px-3 py-2 text-right">End Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {result.snapshots.map((row) => (
                      <tr key={row.year}>
                        <td className="px-3 py-2 font-semibold text-slate-900">Yr {row.year}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(row.income, currencySymbol)}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(row.annualPayment, currencySymbol)}</td>
                        <td className="px-3 py-2 text-right text-amber-700">
                          {fmtMoney(row.interestCharged, currencySymbol)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">
                          {fmtMoney(row.endingBalance, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Does a Student Finance Calculator Estimate Repayments and Write-Offs?
          </h2>
          <p className="text-base text-slate-700">
            An income-contingent student finance calculator determines your monthly repayment from
            the portion of annual gross salary above your plan's repayment threshold, multiplied by
            the statutory repayment percentage (typically 9% or 10%) and divided by 12. It then
            simulates monthly interest accrual and salary growth over your write-off term to show
            whether you clear the balance early or have the remainder forgiven.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            Monthly Repayment = max(0, (Annual Gross Income − Repayment Threshold) × Repayment % /
            12) + Extra Payment
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Student Finance Repayments & Interest Work Step by Step
          </h2>
          <p>
            Unlike traditional personal loans or mortgages, income-contingent student loans tie your
            required monthly payment to earnings rather than loan size. Using a{' '}
            <strong>student finance calculator</strong> helps graduates decide whether extra
            voluntary overpayments save real money or simply reduce a balance that would have been
            written off anyway.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Compute Discretionary Income Above the Threshold
          </h3>
          <p>
            You only pay toward an income-contingent student loan when gross income exceeds the
            statutory threshold (such as £27,295 for UK Plan 2 or £25,000 for UK Plan 5). If you
            earn £38,000 against a £27,295 threshold, only the £10,705 excess counts toward
            repayment. Earning below the threshold sets mandatory repayments to zero, though
            interest continues compounding on the principal.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Multiply Excess Income by the Statutory Repayment Rate
          </h3>
          <p>
            Multiply excess earnings by your plan's repayment rate (9% for UK undergraduate plans,
            6% for UK postgraduate loans, or 10% for many US income-driven repayment frameworks) and
            divide by 12. That deduction comes automatically through payroll, meaning a £45,000
            balance and a £90,000 balance produce the exact same monthly payroll deduction at any
            given salary.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Compound Monthly Interest Against Annual Salary Growth
          </h3>
          <p>
            Each month, one-twelfth of the annual interest rate accrues on the outstanding balance,
            while your payroll payment reduces it. If annual interest exceeds annual repayments—a
            common occurrence for early-career graduates—the balance grows during your twenties. As
            wages rise with career progression and inflation, repayments eventually outpace interest
            or hit the 20-, 30-, or 40-year write-off date.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Student Finance Scenarios with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Mid-Income UK Plan 2 Graduate (£45,000 Balance, £38,000 Starting Salary)
          </h3>
          <p>
            With a £27,295 threshold and 9% repayment rate, Year 1 excess income is £38,000 −
            £27,295 = £10,705. Nine percent of £10,705 equals £963.45 per year, or £80.29 per
            month. Meanwhile, 6.5% interest on £45,000 adds roughly £2,925 in Year 1—more than triple
            the annual payment. Even with 3% annual salary growth over 30 years, the borrower repays
            £72,499 total and still sees a remaining balance written off at Year 30, making voluntary
            overpayments mathematically counterproductive.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: High-Earning Professional (£45,000 Balance, £75,000 Starting Salary + £200 Extra)
          </h3>
          <p>
            At £75,000 starting income above a £27,295 threshold, mandatory repayments jump to 9% of
            £47,705 = £4,293.45 per year (£357.79/month). Adding £200/month in voluntary payments
            raises Year 1 outflow to £557.79/month (£6,693.45/year), clearing the £45,000 balance
            plus interest completely in roughly 8.3 years and saving thousands in compounded
            interest before write-off.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: US Income-Driven Style Plan ($40,000 Balance, $58,000 Income, 10% Rate)
          </h3>
          <p>
            Against a $22,000 poverty-indexed threshold, discretionary income equals $36,000. At a
            10% repayment factor, Year 1 mandatory payments equal $3,600/year ($300.00/month). Adding
            $50/month voluntary extra ($350/month total) at 5.5% interest and 3% wage growth clears
            the entire $40,000 balance in roughly 10.6 years—well ahead of the 20-year forgiveness
            mark.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Student Loan Plan Threshold & Write-Off Comparison Table
          </h2>
          <p>
            Compare standard parameters across major income-contingent student finance frameworks to
            configure the calculator inputs accurately for your cohort.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Student Loan Plan</th>
                  <th className="px-4 py-3 text-right">Threshold</th>
                  <th className="px-4 py-3 text-right">Repayment %</th>
                  <th className="px-4 py-3 text-right">Write-Off Term</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">UK Plan 2 (2012–2022)</td>
                  <td className="px-4 py-3 text-right">£27,295/yr</td>
                  <td className="px-4 py-3 text-right">9.0%</td>
                  <td className="px-4 py-3 text-right">30 Years</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">UK Plan 5 (2023+ Eng)</td>
                  <td className="px-4 py-3 text-right">£25,000/yr</td>
                  <td className="px-4 py-3 text-right">9.0%</td>
                  <td className="px-4 py-3 text-right">40 Years</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">UK Plan 1 (Pre-2012)</td>
                  <td className="px-4 py-3 text-right">£24,990/yr</td>
                  <td className="px-4 py-3 text-right">9.0%</td>
                  <td className="px-4 py-3 text-right">25 Years / Age 65</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">UK Postgraduate Master/PhD</td>
                  <td className="px-4 py-3 text-right">£21,000/yr</td>
                  <td className="px-4 py-3 text-right">6.0%</td>
                  <td className="px-4 py-3 text-right">30 Years</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">US IDR / SAVE Benchmark</td>
                  <td className="px-4 py-3 text-right">150%–225% FPL</td>
                  <td className="px-4 py-3 text-right">5.0% – 10.0%</td>
                  <td className="px-4 py-3 text-right">20 – 25 Years</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Student Finance Mistakes & Overpayment Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Do Not Overpay If You Will Never Clear the Balance Before Write-Off
          </h3>
          <p>
            This is the single most expensive misconception among graduates using a student finance
            calculator. If your career earnings trajectory leaves an unpaid balance at Year 30 or
            Year 40, every voluntary £1,000 overpayment reduces your written-off balance rather than
            reducing your mandatory monthly payroll deductions—meaning you effectively gave away
            £1,000 that would have been forgiven. Only make extra payments if projections clearly
            show you will repay the entire loan early.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Understand That Borrowing More Does Not Raise Monthly Payments
          </h3>
          <p>
            For borrowers who do not pay off their balance in full before the write-off date, a
            higher tuition or maintenance loan does not increase monthly payroll deductions—because
            payments depend exclusively on income above threshold. Only high earners who clear 100%
            of principal and interest feel the marginal cost of extra borrowing.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Verify Threshold Indexing vs. Nominal Salary Growth
          </h3>
          <p>
            When governments freeze repayment thresholds in nominal terms while wages rise with
            inflation, "fiscal drag" pulls a larger share of graduate income above the threshold
            each year. Testing 2% to 4% salary growth against a static threshold shows the upper
            bound of lifetime repayments.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Account for Combined Postgraduate Stacking and Bonus Payroll Months
          </h3>
          <p>
            If you hold both an undergraduate loan (9% above threshold) and a UK postgraduate loan
            (6% above £21,000), payroll deducts both concurrently—resulting in a combined 15%
            marginal deduction above the higher threshold on top of income tax and social
            insurance. Likewise, because PAYE student loan deductions are assessed per pay period
            rather than cumulatively across the year, receiving an annual commission or signing
            bonus in a single month can trigger an oversized deduction that month; borrowers whose
            total annual income finishes below the yearly threshold can reclaim over-deducted
            amounts after tax year-end.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Student Finance Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How much are student loan repayments per month on a £35,000 or £40,000 salary?
            </h3>
            <p className="mt-1 text-sm">
              Under UK Plan 2 (£27,295 threshold, 9% rate), earning £35,000 results in 9% of £7,705
              = £693.45 per year (£57.79 per month). Earning £40,000 results in 9% of £12,705 =
              £1,143.45 per year (£95.29 per month). Under Plan 5 (£25,000 threshold), £40,000 pays
              £112.50 per month.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. Should I pay off my student loan early with savings?
            </h3>
            <p className="mt-1 text-sm">
              You should only pay off an income-contingent student loan early if your projected
              earnings guarantee you will repay 100% of the loan plus interest before the 30- or
              40-year write-off—and the loan's interest rate exceeds what you can earn after tax in
              savings or index funds. Otherwise, voluntary payments are money lost to reduced
              write-off.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Does student finance affect my credit score or mortgage borrowing?
            </h3>
            <p className="mt-1 text-sm">
              In the UK, student loans do not appear on standard credit reference files and do not
              damage your credit score. However, mortgage lenders factor monthly PAYE student loan
              deductions into affordability stress tests, slightly reducing maximum mortgage size in
              proportion to the monthly deduction.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. What happens to my repayments if my salary drops or I take a career break?
            </h3>
            <p className="mt-1 text-sm">
              Because repayments are collected proportionally on earnings above the threshold, your
              monthly payments automatically drop—or fall to £0—if your income decreases below the
              threshold during parental leave, part-time work, or unemployment. Interest still
              accrues during pauses, and the write-off clock continues ticking.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. How is student loan interest calculated if it changes with RPI inflation?
            </h3>
            <p className="mt-1 text-sm">
              On UK Plan 2, interest runs at RPI + 3% while studying and scales between RPI and RPI
              + 3% depending on post-graduation income, whereas Plan 5 tracks RPI + 0%. Entering your
              expected average nominal rate (for instance 4.3% to 6.5%) lets you test realistic
              compounding scenarios over the full repayment horizon.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. What is the difference between Plan 2 (30 years) and Plan 5 (40 years)?
            </h3>
            <p className="mt-1 text-sm">
              Plan 5 lowered the repayment threshold from £27,295 to £25,000, removed the real
              RPI + 3% interest surcharge (charging RPI only), and extended the write-off period from
              30 years to 40 years. Lower- and middle-earning graduates generally pay more in total
              under Plan 5, while high earners save due to lower interest.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Are written-off student loan balances taxed at the end of the term?
            </h3>
            <p className="mt-1 text-sm">
              In the UK Student Loans Company system, any balance remaining after the 25-, 30-, or
              40-year write-off period is cancelled completely tax-free. In the United States,
              taxability of forgiven income-driven repayment balances depends on active federal tax
              legislation at the time of forgiveness—so consult a tax advisor for US IDR plans.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
