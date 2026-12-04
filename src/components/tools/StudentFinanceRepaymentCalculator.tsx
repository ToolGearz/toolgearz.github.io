import React, { useMemo, useState } from 'react';

interface StudentPlanPreset {
  id: string;
  name: string;
  threshold: number;
  repaymentRate: number;
  interestRate: number;
  writeOffYears: number;
  note: string;
}

const PLAN_PRESETS: StudentPlanPreset[] = [
  {
    id: 'plan-2',
    name: 'Plan 2 (Eng/Wales 2012–23)',
    threshold: 27295,
    repaymentRate: 9,
    interestRate: 7.3,
    writeOffYears: 30,
    note: '9% above £27,295 threshold, written off after 30 years. Interest scales from RPI to RPI+3%.',
  },
  {
    id: 'plan-5',
    name: 'Plan 5 (England 2023+)',
    threshold: 25000,
    repaymentRate: 9,
    interestRate: 4.3,
    writeOffYears: 40,
    note: '9% above £25,000 threshold, written off after 40 years, with interest capped at RPI only.',
  },
  {
    id: 'plan-1',
    name: 'Plan 1 (Pre-2012 / NI)',
    threshold: 24990,
    repaymentRate: 9,
    interestRate: 6.25,
    writeOffYears: 25,
    note: '9% above £24,990 threshold, written off 25 years after first April repayment eligibility.',
  },
  {
    id: 'postgrad',
    name: 'Postgraduate Loan',
    threshold: 21000,
    repaymentRate: 6,
    interestRate: 7.3,
    writeOffYears: 30,
    note: '6% above £21,000 threshold for Master’s and Doctoral loans, written off after 30 years.',
  },
  {
    id: 'plan-4',
    name: 'Plan 4 (Scotland)',
    threshold: 31395,
    repaymentRate: 9,
    interestRate: 6.25,
    writeOffYears: 30,
    note: '9% above £31,395 threshold for Scottish-domiciled borrowers, written off after 30 years.',
  },
  {
    id: 'custom',
    name: 'Custom Plan',
    threshold: 27295,
    repaymentRate: 9,
    interestRate: 5.5,
    writeOffYears: 30,
    note: 'Customize currency, threshold, interest rate, repayment percentage, and loan write-off term.',
  },
];

const SALARY_PICKS = [26000, 35000, 48000, 65000, 85000];

export default function StudentFinanceRepaymentCalculator() {
  const [planId, setPlanId] = useState<string>('plan-2');
  const [currency, setCurrency] = useState<string>('£');
  const [loanBalance, setLoanBalance] = useState<number>(45000);
  const [annualSalary, setAnnualSalary] = useState<number>(38000);
  const [salaryGrowthPct, setSalaryGrowthPct] = useState<number>(2.5);
  const [threshold, setThreshold] = useState<number>(27295);
  const [repaymentRatePct, setRepaymentRatePct] = useState<number>(9);
  const [interestRatePct, setInterestRatePct] = useState<number>(7.3);
  const [writeOffYears, setWriteOffYears] = useState<number>(30);
  const [copied, setCopied] = useState<boolean>(false);

  const activePreset = useMemo(
    () => PLAN_PRESETS.find((p) => p.id === planId) ?? PLAN_PRESETS[0],
    [planId]
  );

  const selectPlan = (id: string) => {
    const found = PLAN_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPlanId(found.id);
    setThreshold(found.threshold);
    setRepaymentRatePct(found.repaymentRate);
    setInterestRatePct(found.interestRate);
    setWriteOffYears(found.writeOffYears);
  };

  const handleReset = () => {
    setCurrency('£');
    setLoanBalance(45000);
    setAnnualSalary(38000);
    setSalaryGrowthPct(2.5);
    selectPlan('plan-2');
    setCopied(false);
  };

  const projection = useMemo(() => {
    const safeBalance = Math.max(0, Number.isFinite(loanBalance) ? loanBalance : 0);
    const safeSalary = Math.max(0, Number.isFinite(annualSalary) ? annualSalary : 0);
    const safeGrowth = Math.max(-10, Math.min(25, Number.isFinite(salaryGrowthPct) ? salaryGrowthPct : 0));
    const safeThreshold = Math.max(0, Number.isFinite(threshold) ? threshold : 0);
    const safeRepayRate = Math.max(0, Math.min(100, Number.isFinite(repaymentRatePct) ? repaymentRatePct : 0));
    const safeInterestRate = Math.max(0, Math.min(30, Number.isFinite(interestRatePct) ? interestRatePct : 0));
    const safeYears = Math.max(1, Math.min(50, Math.round(Number.isFinite(writeOffYears) ? writeOffYears : 30)));

    const excessIncome = Math.max(0, safeSalary - safeThreshold);
    const year1AnnualRepayment = excessIncome * (safeRepayRate / 100);
    const year1MonthlyRepayment = year1AnnualRepayment / 12;

    let balance = safeBalance;
    let salary = safeSalary;
    let totalRepaid = 0;
    let totalInterest = 0;
    let paidOffYear: number | null = null;

    const schedule: {
      year: number;
      salary: number;
      annualRepayment: number;
      interestAdded: number;
      endingBalance: number;
    }[] = [];

    for (let yr = 1; yr <= safeYears; yr++) {
      if (balance <= 0.01) break;

      const interestThisYear = balance * (safeInterestRate / 100);
      const scheduledRepayment = Math.max(0, salary - safeThreshold) * (safeRepayRate / 100);
      const actualRepayment = Math.min(balance + interestThisYear, scheduledRepayment);

      balance = Math.max(0, balance + interestThisYear - actualRepayment);
      totalInterest += interestThisYear;
      totalRepaid += actualRepayment;

      schedule.push({
        year: yr,
        salary,
        annualRepayment: actualRepayment,
        interestAdded: interestThisYear,
        endingBalance: balance,
      });

      if (balance <= 0.01 && paidOffYear === null) {
        paidOffYear = yr;
      }

      salary = salary * (1 + safeGrowth / 100);
    }

    const writtenOffAmount = balance;
    const totalLifetimeObligation = totalRepaid + writtenOffAmount;
    const repaidSharePct =
      totalLifetimeObligation > 0 ? (totalRepaid / totalLifetimeObligation) * 100 : 100;
    const writtenOffSharePct = Math.max(0, 100 - repaidSharePct);

    return {
      safeBalance,
      safeSalary,
      safeThreshold,
      safeRepayRate,
      safeInterestRate,
      excessIncome,
      year1AnnualRepayment,
      year1MonthlyRepayment,
      totalRepaid,
      totalInterest,
      writtenOffAmount,
      paidOffYear,
      schedule,
      safeYears,
      repaidSharePct,
      writtenOffSharePct,
    };
  }, [
    loanBalance,
    annualSalary,
    salaryGrowthPct,
    threshold,
    repaymentRatePct,
    interestRatePct,
    writeOffYears,
  ]);

  const fmt = (v: number) =>
    `${currency}${v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const fmtWhole = (v: number) => `${currency}${Math.round(v).toLocaleString('en-GB')}`;

  const handleCopySummary = async () => {
    const summary = [
      `Student Finance Repayment Summary (${activePreset.name})`,
      `Starting Balance: ${fmtWhole(projection.safeBalance)} | Annual Salary: ${fmtWhole(projection.safeSalary)}`,
      `Threshold: ${fmtWhole(projection.safeThreshold)} | Rate: ${projection.safeRepayRate}% | Interest: ${projection.safeInterestRate}%`,
      `Year 1 Monthly Repayment: ${fmt(projection.year1MonthlyRepayment)} (${fmtWhole(projection.year1AnnualRepayment)}/yr)`,
      `Total Repaid Over Term: ${fmtWhole(projection.totalRepaid)}`,
      `Total Interest Accrued: ${fmtWhole(projection.totalInterest)}`,
      projection.paidOffYear
        ? `Outcome: Paid off in full in Year ${projection.paidOffYear}`
        : `Outcome: ${fmtWhole(projection.writtenOffAmount)} written off after ${projection.safeYears} years`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="w-full max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Student Loan Repayment &amp; Write-Off Projection · Plans 1, 2, 4, 5 &amp; Postgrad
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Student Finance Repayment Calculator
          </h2>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="self-start sm:self-auto px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reset Inputs
        </button>
      </div>

      {/* SXO: One-Click Scenario Presets Bar */}
      <div className="mt-6">
        <span className="block text-xs font-semibold text-slate-700 mb-2">
          One-Click Student Loan Plan Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {PLAN_PRESETS.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => selectPlan(plan.id)}
              className={`px-3 py-2 text-left rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                planId === plan.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{plan.name}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">{activePreset.note}</p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <label htmlFor="sf-salary" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Annual Gross Salary
            </label>
            <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
              <span className="pl-3.5 pr-2 text-sm font-mono font-semibold text-slate-500 select-none">
                {currency}
              </span>
              <input
                id="sf-salary"
                type="number"
                min={0}
                step={1000}
                value={annualSalary}
                onChange={(e) => setAnnualSalary(Math.max(0, Number(e.target.value)))}
                className="w-full py-2.5 pr-3.5 text-base font-mono tabular-nums bg-transparent focus:outline-none"
              />
              <span className="pr-3 text-xs font-mono text-slate-400 select-none">/ yr</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Repayments apply only to earnings above {fmtWhole(projection.safeThreshold)}.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SALARY_PICKS.map((sal) => (
                <button
                  key={sal}
                  type="button"
                  onClick={() => setAnnualSalary(sal)}
                  className="px-2.5 py-1 text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {fmtWhole(sal)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="sf-balance" className="block text-xs font-semibold text-slate-700 mb-1">
                Loan Balance
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">{currency}</span>
                <input
                  id="sf-balance"
                  type="number"
                  min={0}
                  step={1000}
                  value={loanBalance}
                  onChange={(e) => setLoanBalance(Math.max(0, Number(e.target.value)))}
                  className="w-full py-2 pr-2.5 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sf-growth" className="block text-xs font-semibold text-slate-700 mb-1">
                Salary Growth / Yr
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <input
                  id="sf-growth"
                  type="number"
                  min={-5}
                  max={20}
                  step={0.5}
                  value={salaryGrowthPct}
                  onChange={(e) => setSalaryGrowthPct(Number(e.target.value))}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-2.5 text-xs font-mono text-slate-500">%</span>
              </div>
            </div>

            <div>
              <label htmlFor="sf-threshold" className="block text-xs font-semibold text-slate-700 mb-1">
                Income Threshold
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">{currency}</span>
                <input
                  id="sf-threshold"
                  type="number"
                  min={0}
                  step={100}
                  value={threshold}
                  onChange={(e) => {
                    setPlanId('custom');
                    setThreshold(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full py-2 pr-2.5 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sf-rate" className="block text-xs font-semibold text-slate-700 mb-1">
                Repayment Rate
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <input
                  id="sf-rate"
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={repaymentRatePct}
                  onChange={(e) => {
                    setPlanId('custom');
                    setRepaymentRatePct(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-2.5 text-xs font-mono text-slate-500">%</span>
              </div>
            </div>

            <div>
              <label htmlFor="sf-interest" className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Interest
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <input
                  id="sf-interest"
                  type="number"
                  min={0}
                  max={25}
                  step={0.1}
                  value={interestRatePct}
                  onChange={(e) => {
                    setPlanId('custom');
                    setInterestRatePct(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-2.5 text-xs font-mono text-slate-500">%</span>
              </div>
            </div>

            <div>
              <label htmlFor="sf-writeoff" className="block text-xs font-semibold text-slate-700 mb-1">
                Write-Off Term
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <input
                  id="sf-writeoff"
                  type="number"
                  min={1}
                  max={50}
                  value={writeOffYears}
                  onChange={(e) => {
                    setPlanId('custom');
                    setWriteOffYears(Math.max(1, Math.min(50, Number(e.target.value))));
                  }}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-2.5 text-xs font-mono text-slate-500">yrs</span>
              </div>
            </div>
          </div>

          {/* Year-by-year projection table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Amortization Schedule ({projection.schedule.length} Yrs)</span>
              <span className="font-normal text-slate-500">{salaryGrowthPct}% pay growth</span>
            </div>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-white sticky top-0 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-3 text-left font-medium">Yr</th>
                    <th className="py-2 px-2.5 text-right font-medium">Salary</th>
                    <th className="py-2 px-2.5 text-right font-medium">Repaid</th>
                    <th className="py-2 px-3 text-right font-medium">End Bal.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {projection.schedule.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50">
                      <td className="py-1.5 px-3 font-sans text-slate-700">{row.year}</td>
                      <td className="py-1.5 px-2.5 text-right text-slate-700">{fmtWhole(row.salary)}</td>
                      <td className="py-1.5 px-2.5 text-right text-emerald-700">{fmtWhole(row.annualRepayment)}</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900">
                        {fmtWhole(row.endingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Hero Card, Mini-Cards, Visual Split, Trace, Actions */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Year 1 Monthly Repayment</span>
              <span className={projection.paidOffYear ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                {projection.paidOffYear
                  ? `Repaid in Full (Year ${projection.paidOffYear})`
                  : `Written Off After ${projection.safeYears} Years`}
              </span>
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {fmt(projection.year1MonthlyRepayment)}
              <span className="text-base font-normal text-slate-400"> / month</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              {fmtWhole(projection.year1AnnualRepayment)} / year · {projection.safeRepayRate}% of{' '}
              {fmtWhole(projection.excessIncome)} above threshold
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Year 1 Annual</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmtWhole(projection.year1AnnualRepayment)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Total Repaid</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmtWhole(projection.totalRepaid)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Interest Accrued</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-rose-700">
                {fmtWhole(projection.totalInterest)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Written Off</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-emerald-700">
                {fmtWhole(projection.writtenOffAmount)}
              </span>
            </div>
          </div>

          {/* Visual Breakdown Bar */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>Lifetime Loan Outcome: Total Repaid vs. Written Off</span>
              <span className="font-mono tabular-nums text-slate-500">
                {projection.safeYears}-Yr Term
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div
                style={{ width: `${projection.repaidSharePct}%` }}
                className="bg-slate-800 h-full transition-all duration-200"
              />
              <div
                style={{ width: `${projection.writtenOffSharePct}%` }}
                className="bg-emerald-600 h-full transition-all duration-200"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-800 inline-block" />
                  Total Repaid
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {projection.repaidSharePct.toFixed(1)}% ({fmtWhole(projection.totalRepaid)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  Balance Written Off
                </span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {projection.writtenOffSharePct.toFixed(1)}% ({fmtWhole(projection.writtenOffAmount)})
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Step-by-Step Repayment Trace (Year 1 &amp; Full Term)
            </span>
            <ol className="space-y-1.5 text-xs font-mono tabular-nums text-slate-700">
              <li>
                1. Income Above Threshold = max(0, {fmtWhole(projection.safeSalary)} −{' '}
                {fmtWhole(projection.safeThreshold)}) ={' '}
                <span className="font-semibold text-slate-900">{fmtWhole(projection.excessIncome)}</span>
              </li>
              <li>
                2. Annual Repayment = {fmtWhole(projection.excessIncome)} × {projection.safeRepayRate}% ={' '}
                <span className="font-semibold text-slate-900">{fmt(projection.year1AnnualRepayment)}</span>
              </li>
              <li>
                3. Monthly Payslip Deduction = {fmt(projection.year1AnnualRepayment)} / 12 ={' '}
                <span className="font-semibold text-slate-900">{fmt(projection.year1MonthlyRepayment)}</span>
              </li>
              <li>
                4. End-of-Term Result = Starting {fmtWhole(projection.safeBalance)} + Interest{' '}
                {fmtWhole(projection.totalInterest)} − Repaid {fmtWhole(projection.totalRepaid)} ={' '}
                <span className="font-semibold text-emerald-700">
                  {projection.paidOffYear
                    ? `Cleared Year ${projection.paidOffYear}`
                    : `${fmtWhole(projection.writtenOffAmount)} Written Off`}
                </span>
              </li>
            </ol>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 min-w-[160px] px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? 'Copied Summary!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset Inputs
            </button>
          </div>
        </div>
      </div>

      {/* AEO, GEO & AIO Content */}
      <div className="mt-10 pt-8 border-t border-slate-200 space-y-8">
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Quick Answer &amp; Formula: How Student Finance Repayments Work
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            Student finance repayments are based strictly on your income above the plan threshold, not on how much you
            borrowed. Under UK Plans 1, 2, 4, and 5, you repay 9% of earnings above the threshold (6% for Postgraduate
            loans), and any remaining unpaid balance cancels automatically after 25–40 years.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: Monthly Repayment = max(0, Gross Salary − Annual Threshold) × Repayment Rate / 12
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            UK Student Loan Repayment Plans Reference Table
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Loan Plan</th>
                  <th className="py-3 px-4 font-semibold">Annual Threshold</th>
                  <th className="py-3 px-4 font-semibold">Repayment Rate</th>
                  <th className="py-3 px-4 font-semibold">Write-Off Period</th>
                  <th className="py-3 px-4 font-semibold">Monthly on £38,000</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Plan 1 (Pre-2012 / NI)</td>
                  <td className="py-2.5 px-4 font-mono">£24,990</td>
                  <td className="py-2.5 px-4 font-mono">9%</td>
                  <td className="py-2.5 px-4 font-mono">25 years</td>
                  <td className="py-2.5 px-4 font-mono">£97.58 / mo</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Plan 2 (2012–2023)</td>
                  <td className="py-2.5 px-4 font-mono">£27,295</td>
                  <td className="py-2.5 px-4 font-mono">9%</td>
                  <td className="py-2.5 px-4 font-mono">30 years</td>
                  <td className="py-2.5 px-4 font-mono">£80.29 / mo</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Plan 4 (Scotland)</td>
                  <td className="py-2.5 px-4 font-mono">£31,395</td>
                  <td className="py-2.5 px-4 font-mono">9%</td>
                  <td className="py-2.5 px-4 font-mono">30 years</td>
                  <td className="py-2.5 px-4 font-mono">£49.54 / mo</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Plan 5 (England 2023+)</td>
                  <td className="py-2.5 px-4 font-mono">£25,000</td>
                  <td className="py-2.5 px-4 font-mono">9%</td>
                  <td className="py-2.5 px-4 font-mono">40 years</td>
                  <td className="py-2.5 px-4 font-mono">£97.50 / mo</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Postgraduate Loan</td>
                  <td className="py-2.5 px-4 font-mono">£21,000</td>
                  <td className="py-2.5 px-4 font-mono">6%</td>
                  <td className="py-2.5 px-4 font-mono">30 years</td>
                  <td className="py-2.5 px-4 font-mono">£85.00 / mo</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Student Finance Calculator FAQs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Does a larger student loan balance increase my monthly payslip deduction?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                No. Monthly repayments equal 9% (or 6% for Postgraduate loans) of your salary above the plan threshold.
                Whether your loan balance is £20,000 or £70,000, your monthly deduction stays identical; balance size
                only determines whether you clear the debt before write-off.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How much is repaid monthly on a £38,000 salary under Plan 2?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                At £38,000 gross salary with a £27,295 Plan 2 threshold, £10,705 sits above the threshold. Taking 9% of
                £10,705 yields £963.45 per year, or £80.29 per month deducted automatically through PAYE payroll.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What is the main difference between Plan 2 and Plan 5 student loans?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Plan 5 (for courses starting August 2023 onward in England) lowers the repayment threshold to £25,000
                and extends the write-off period from 30 to 40 years, while capping interest at RPI inflation instead of
                charging up to RPI + 3%.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What happens to unpaid student loan debt at the write-off date?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Any remaining principal and accrued interest left unpaid after 25, 30, or 40 years (depending on plan)
                is automatically cancelled and written off by the Student Loans Company with no tax charge or credit
                file penalty.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                When does making voluntary student loan overpayments make financial sense?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                If our projection shows your loan ending in a write-off, overpaying usually wastes money because it only
                shrinks the balance cancelled later. Voluntary overpayments mainly benefit high-income graduates clearly
                projected to repay their full principal plus interest ahead of write-off.
              </p>
            </div>
          </div>
        </div>

        {/* Key Assumptions & Verification Note */}
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 text-xs text-slate-600 leading-relaxed space-y-1.5">
          <p className="font-semibold text-slate-800">
            Key Assumptions, Rules &amp; Official Verification Note
          </p>
          <p>
            Projections hold the repayment threshold and interest rate constant across the loan term and apply annual
            compounding for scenario comparison. Official annual RPI-linked interest caps and statutory UK repayment
            thresholds are updated each April and September on GOV.UK and the Student Loans Company (SLC) portal.
          </p>
        </div>
      </div>
    </section>
  );
}
