import React, { useState, useMemo } from 'react';

type BondMode = 'amortizing' | 'coupon';
type PaymentFrequency = 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual';

interface BondPreset {
  id: string;
  label: string;
  summary: string;
  mode: BondMode;
  principal: number;
  annualRatePercent: number;
  frequency: PaymentFrequency;
  termYears: number;
  extraPrincipalPerPeriod: number;
  currencySymbol: string;
}

interface AmortizationRow {
  year: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  endingBalance: number;
}

const PRESETS: BondPreset[] = [
  {
    id: 'home-bond-monthly',
    label: 'Home Bond ($350k / 20yr)',
    summary: 'Standard 20-year monthly amortizing bond at 7.25% interest',
    mode: 'amortizing',
    principal: 350000,
    annualRatePercent: 7.25,
    frequency: 'Monthly',
    termYears: 20,
    extraPrincipalPerPeriod: 0,
    currencySymbol: '$',
  },
  {
    id: 'accelerated-bond',
    label: 'Extra Principal (+$300/mo)',
    summary: 'Shows interest & years saved with extra principal payments',
    mode: 'amortizing',
    principal: 350000,
    annualRatePercent: 7.25,
    frequency: 'Monthly',
    termYears: 20,
    extraPrincipalPerPeriod: 300,
    currencySymbol: '$',
  },
  {
    id: 'sa-rand-bond',
    label: 'R1.8M Property Bond (11.25%)',
    summary: 'Typical South African home bond with R1,500/mo extra',
    mode: 'amortizing',
    principal: 1800000,
    annualRatePercent: 11.25,
    frequency: 'Monthly',
    termYears: 20,
    extraPrincipalPerPeriod: 1500,
    currencySymbol: 'R',
  },
  {
    id: 'semi-annual-coupon',
    label: '10-Yr Coupon Bond (5.5%)',
    summary: 'Semi-annual fixed-income bond paying coupons + face at maturity',
    mode: 'coupon',
    principal: 100000,
    annualRatePercent: 5.5,
    frequency: 'Semi-Annual',
    termYears: 10,
    extraPrincipalPerPeriod: 0,
    currencySymbol: '$',
  },
];

function periodsPerYear(freq: PaymentFrequency): number {
  if (freq === 'Monthly') return 12;
  if (freq === 'Quarterly') return 4;
  if (freq === 'Semi-Annual') return 2;
  return 1;
}

function fmtMoney(val: number, symbol: string): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function BondRepaymentCalculator() {
  const [activePreset, setActivePreset] = useState<string>('home-bond-monthly');
  const [mode, setMode] = useState<BondMode>('amortizing');
  const [principal, setPrincipal] = useState<number>(350000);
  const [annualRatePercent, setAnnualRatePercent] = useState<number>(7.25);
  const [frequency, setFrequency] = useState<PaymentFrequency>('Monthly');
  const [termYears, setTermYears] = useState<number>(20);
  const [extraPrincipalPerPeriod, setExtraPrincipalPerPeriod] = useState<number>(0);
  const [currencySymbol, setCurrencySymbol] = useState<string>('$');

  const applyPreset = (preset: BondPreset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setPrincipal(preset.principal);
    setAnnualRatePercent(preset.annualRatePercent);
    setFrequency(preset.frequency);
    setTermYears(preset.termYears);
    setExtraPrincipalPerPeriod(preset.extraPrincipalPerPeriod);
    setCurrencySymbol(preset.currencySymbol);
  };

  const result = useMemo(() => {
    const P = Math.max(0, principal);
    const annualRate = Math.max(0, Math.min(40, annualRatePercent)) / 100;
    const ppy = periodsPerYear(frequency);
    const years = Math.max(1, Math.min(50, Math.round(termYears)));
    const totalScheduledPeriods = years * ppy;
    const periodicRate = annualRate / ppy;
    const extra = mode === 'amortizing' ? Math.max(0, extraPrincipalPerPeriod) : 0;

    if (mode === 'coupon') {
      const periodicCoupon = P * periodicRate;
      const totalInterest = periodicCoupon * totalScheduledPeriods;
      const totalRepaid = P + totalInterest;
      const schedule: AmortizationRow[] = [];

      for (let yr = 1; yr <= years; yr++) {
        const isFinal = yr === years;
        const yrInterest = periodicCoupon * ppy;
        const yrPrincipal = isFinal ? P : 0;
        if (yr <= 3 || yr === Math.ceil(years / 2) || isFinal) {
          schedule.push({
            year: yr,
            payment: yrInterest + yrPrincipal,
            principalPaid: yrPrincipal,
            interestPaid: yrInterest,
            endingBalance: isFinal ? 0 : P,
          });
        }
      }

      return {
        basePeriodicPayment: periodicCoupon,
        effectivePeriodicPayment: periodicCoupon,
        totalInterest,
        totalRepaid,
        actualPeriods: totalScheduledPeriods,
        baselineTotalInterest: totalInterest,
        interestSaved: 0,
        periodsSaved: 0,
        ppy,
        schedule,
      };
    }

    // Standard amortizing bond formula
    let basePeriodicPayment = 0;
    if (P > 0) {
      if (periodicRate === 0) {
        basePeriodicPayment = P / totalScheduledPeriods;
      } else {
        const factor = Math.pow(1 + periodicRate, totalScheduledPeriods);
        basePeriodicPayment = (P * (periodicRate * factor)) / (factor - 1);
      }
    }

    const baselineTotalInterest = Math.max(0, basePeriodicPayment * totalScheduledPeriods - P);

    let balance = P;
    let totalInterest = 0;
    let totalRepaid = 0;
    let actualPeriods = 0;
    const schedule: AmortizationRow[] = [];

    for (let yr = 1; yr <= years; yr++) {
      let yrPay = 0;
      let yrPrin = 0;
      let yrInt = 0;

      for (let p = 1; p <= ppy; p++) {
        if (balance <= 0.005) break;
        actualPeriods++;
        const interestForPeriod = balance * periodicRate;
        const desiredTotal = basePeriodicPayment + extra;
        const maxNeeded = balance + interestForPeriod;
        const actualPayment = Math.min(maxNeeded, desiredTotal);
        const principalForPeriod = actualPayment - interestForPeriod;

        balance = Math.max(0, balance - principalForPeriod);
        totalInterest += interestForPeriod;
        totalRepaid += actualPayment;

        yrPay += actualPayment;
        yrPrin += principalForPeriod;
        yrInt += interestForPeriod;
      }

      if (yr === 1 || yr === 2 || yr === 5 || yr === 10 || yr === 15 || yr === years || balance <= 0.005) {
        schedule.push({
          year: yr,
          payment: yrPay,
          principalPaid: yrPrin,
          interestPaid: yrInt,
          endingBalance: balance,
        });
      }

      if (balance <= 0.005) break;
    }

    // Deduplicate final year if already added
    const dedupSchedule: AmortizationRow[] = [];
    const seenYears = new Set<number>();
    for (const row of schedule) {
      if (!seenYears.has(row.year)) {
        seenYears.add(row.year);
        dedupSchedule.push(row);
      }
    }

    return {
      basePeriodicPayment,
      effectivePeriodicPayment: basePeriodicPayment + extra,
      totalInterest,
      totalRepaid,
      actualPeriods,
      baselineTotalInterest,
      interestSaved: Math.max(0, baselineTotalInterest - totalInterest),
      periodsSaved: Math.max(0, totalScheduledPeriods - actualPeriods),
      ppy,
      schedule: dedupSchedule,
    };
  }, [mode, principal, annualRatePercent, frequency, termYears, extraPrincipalPerPeriod]);

  const principalShare =
    result.totalRepaid > 0 ? (Math.max(0, principal) / result.totalRepaid) * 100 : 100;
  const interestShare =
    result.totalRepaid > 0 ? (result.totalInterest / result.totalRepaid) * 100 : 0;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Bond Repayment & Amortization Schedule Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Calculate periodic repayments for amortizing property/loan bonds or fixed-income coupon schedules with extra principal simulation.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1 self-start rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setActivePreset('custom');
                setMode('amortizing');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'amortizing'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Amortizing Bond
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePreset('custom');
                setMode('coupon');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'coupon'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Coupon Bond
            </button>
          </div>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Bond Scenarios</div>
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
          <div className="space-y-5 lg:col-span-5">
            <div>
              <label htmlFor="bond-principal" className="block text-xs font-medium text-slate-700">
                {mode === 'coupon' ? 'Bond Face / Par Value' : 'Bond Principal Amount'}
              </label>
              <div className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900">
                <select
                  aria-label="Currency symbol"
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  className="border-r border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-700 rounded-l-lg"
                >
                  <option value="$">$</option>
                  <option value="R">R</option>
                  <option value="£">£</option>
                  <option value="€">€</option>
                </select>
                <input
                  id="bond-principal"
                  type="number"
                  min={0}
                  step={5000}
                  value={principal}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setPrincipal(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none rounded-r-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bond-rate" className="block text-xs font-medium text-slate-700">
                  {mode === 'coupon' ? 'Annual Coupon Rate (%)' : 'Annual Interest Rate (%)'}
                </label>
                <input
                  id="bond-rate"
                  type="number"
                  min={0}
                  max={40}
                  step={0.125}
                  value={annualRatePercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setAnnualRatePercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="bond-term" className="block text-xs font-medium text-slate-700">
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
                    setActivePreset('custom');
                    setTermYears(Math.max(1, Number(e.target.value) || 1));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">Payment Frequency</span>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:grid-cols-4">
                {(['Monthly', 'Quarterly', 'Semi-Annual', 'Annual'] as PaymentFrequency[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setActivePreset('custom');
                      setFrequency(f);
                    }}
                    className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      frequency === f
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'amortizing' && (
              <div>
                <label htmlFor="bond-extra" className="block text-xs font-medium text-slate-700">
                  Optional Extra Principal Payment ({currencySymbol} / {frequency})
                </label>
                <input
                  id="bond-extra"
                  type="number"
                  min={0}
                  step={50}
                  value={extraPrincipalPerPeriod}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setExtraPrincipalPerPeriod(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    {mode === 'coupon'
                      ? `${frequency} Coupon Payment`
                      : `Scheduled ${frequency} Repayment`}
                  </div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {fmtMoney(result.basePeriodicPayment, currencySymbol)}
                  </div>
                </div>
                {mode === 'amortizing' && extraPrincipalPerPeriod > 0 ? (
                  <div className="text-right">
                    <div className="text-xs text-slate-500">With Extra Principal</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
                      {fmtMoney(result.effectivePeriodicPayment, currencySymbol)}
                    </div>
                  </div>
                ) : (
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Payoff Duration</div>
                    <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
                      {(result.actualPeriods / result.ppy).toFixed(1)} yrs
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Total Interest Paid</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-amber-700">
                    {fmtMoney(result.totalInterest, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Repaid</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {fmtMoney(result.totalRepaid, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">
                    {mode === 'amortizing' ? 'Interest Saved' : 'Maturity Redemption'}
                  </div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-emerald-700">
                    {mode === 'amortizing'
                      ? fmtMoney(result.interestSaved, currencySymbol)
                      : fmtMoney(principal, currencySymbol)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Principal vs. Total Interest Split</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {principalShare.toFixed(1)}% principal · {interestShare.toFixed(1)}% interest
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${principalShare}%` }}
                    className="bg-slate-900 transition-all duration-200"
                    title={`Principal: ${principalShare.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${interestShare}%` }}
                    className="bg-amber-500 transition-all duration-200"
                    title={`Interest: ${interestShare.toFixed(1)}%`}
                  />
                </div>
                {mode === 'amortizing' && result.periodsSaved > 0 && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Extra principal cuts {(result.periodsSaved / result.ppy).toFixed(1)} years (
                    {result.periodsSaved} payments) off the bond term.
                  </p>
                )}
              </div>

              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Year</th>
                      <th className="px-3 py-2 text-right">Total Paid</th>
                      <th className="px-3 py-2 text-right">Principal</th>
                      <th className="px-3 py-2 text-right">Interest</th>
                      <th className="px-3 py-2 text-right">End Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {result.schedule.map((row) => (
                      <tr key={row.year}>
                        <td className="px-3 py-2 font-semibold text-slate-900">Yr {row.year}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(row.payment, currencySymbol)}</td>
                        <td className="px-3 py-2 text-right text-emerald-700">
                          {fmtMoney(row.principalPaid, currencySymbol)}
                        </td>
                        <td className="px-3 py-2 text-right text-amber-700">
                          {fmtMoney(row.interestPaid, currencySymbol)}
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
            How Does a Bond Repayment Calculator Compute Payments and Total Interest?
          </h2>
          <p className="text-base text-slate-700">
            A bond repayment calculator computes fixed periodic payments for an amortizing loan or
            property bond using the standard annuity formula, multiplying principal by the periodic
            interest rate and dividing by one minus the discounted term factor. It also supports
            coupon bond schedules—where periodic payments cover interest only and principal is
            repaid in full at maturity—and quantifies interest saved from extra principal.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            Amortizing Payment = P × [r(1 + r)ⁿ] / [(1 + r)ⁿ − 1] | Coupon Payment = Face Value × (Annual
            Rate / Payments per Year)
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Bond Amortization & Coupon Schedules Work Step by Step
          </h2>
          <p>
            Depending on region and financial context, the term "bond" refers either to an
            amortizing home/property bond (common in South Africa, Europe, and commercial real
            estate lending) or a fixed-income bullet/coupon bond issued by corporations and
            treasuries. Our <strong>bond repayment calculator</strong> handles both structures
            transparently.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Convert Annual Interest Rate & Term into Periodic Units
          </h3>
          <p>
            Payment frequency dictates the compounding divisor: Monthly divides the annual rate by
            12 and multiplies years by 12; Quarterly uses 4 periods per year; Semi-Annual uses 2;
            and Annual uses 1. For example, a 7.25% annual interest rate on a 20-year monthly bond
            has a periodic rate of 0.60417% across 240 total installments.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Split Each Installment Between Interest and Principal Reduction
          </h3>
          <p>
            In an amortizing bond, each installment stays constant while its internal composition
            shifts every period. In Month 1, interest is charged on 100% of the initial principal,
            so interest consumes most of the payment and only a small portion reduces principal. As
            balance declines, interest shrinks and principal amortization accelerates. In a coupon
            bond, by contrast, each periodic payout equals Face Value × Periodic Rate, and principal
            remains untouched until maturity.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Apply Extra Principal to Shorten Term and Cut Compounding Interest
          </h3>
          <p>
            Every dollar or rand added as voluntary extra principal lowers the remaining balance
            immediately, stripping out all future interest that dollar would have generated over the
            rest of the bond term. Even a modest 10% addition to your monthly installment frequently
            shaves three to five years off a 20-year bond.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Bond Repayment Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Standard 20-Year Monthly Bond ($350,000 at 7.25%)
          </h3>
          <p>
            With P = $350,000, r = 0.0725 / 12 = 0.00604167, and n = 240 months, the annuity formula
            yields a required monthly payment of $2,766.32. Over 20 years, total payments equal
            $2,766.32 × 240 = $663,915.79, meaning total interest costs $313,915.79—nearly 90% of
            the original borrowed principal. In Year 1 alone, roughly $25,088 goes toward interest
            and only $8,108 pays down principal.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Accelerated Bond with $300/Month Extra Principal ($350,000 at 7.25%)
          </h3>
          <p>
            Keeping the exact same $350,000 loan at 7.25% but paying $3,066.32/month ($2,766.32
            scheduled + $300 extra) accelerates principal payoff dramatically. The bond clears
            completely in 15.8 years (189 months) instead of 20 years—saving 4.2 years of payments
            and eliminating $75,180.57 in lifetime interest expense.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Semi-Annual Fixed-Income Coupon Bond ($100,000 Face, 5.5%, 10 Years)
          </h3>
          <p>
            In Coupon Bond mode, a $100,000 par bond paying 5.5% semi-annually distributes 2.75% of
            face value every six months—$2,750.00 per period ($5,500.00 per year). Across 20
            semi-annual periods over 10 years, cumulative coupon payments total $55,000.00, plus
            the $100,000.00 principal redemption at Year 10, for $155,000.00 total cash flow.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Bond Payment Frequency & Extra Principal Sensitivity Table
          </h2>
          <p>
            The reference table below benchmarks a $350,000 amortizing bond at 7.25% across a 20-year
            term, illustrating how extra monthly principal payments compress total interest and
            payoff duration.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Scenario ($350k @ 7.25%, 20 Yr)</th>
                  <th className="px-4 py-3 text-right">Monthly Outflow</th>
                  <th className="px-4 py-3 text-right">Payoff Time</th>
                  <th className="px-4 py-3 text-right">Total Interest</th>
                  <th className="px-4 py-3 text-right">Interest Saved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Standard Schedule</td>
                  <td className="px-4 py-3 text-right">$2,766.32</td>
                  <td className="px-4 py-3 text-right">20.0 yrs</td>
                  <td className="px-4 py-3 text-right">$313,915.79</td>
                  <td className="px-4 py-3 text-right">$0.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">+$150/mo Extra Principal</td>
                  <td className="px-4 py-3 text-right">$2,916.32</td>
                  <td className="px-4 py-3 text-right">17.6 yrs</td>
                  <td className="px-4 py-3 text-right">$271,593.12</td>
                  <td className="px-4 py-3 text-right text-emerald-700">$42,322.67</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">+$300/mo Extra Principal</td>
                  <td className="px-4 py-3 text-right">$3,066.32</td>
                  <td className="px-4 py-3 text-right">15.8 yrs</td>
                  <td className="px-4 py-3 text-right">$238,735.22</td>
                  <td className="px-4 py-3 text-right text-emerald-700">$75,180.57</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">+$600/mo Extra Principal</td>
                  <td className="px-4 py-3 text-right">$3,366.32</td>
                  <td className="px-4 py-3 text-right">13.1 yrs</td>
                  <td className="px-4 py-3 text-right">$190,694.45</td>
                  <td className="px-4 py-3 text-right text-emerald-700">$123,221.34</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Bond Calculation Mistakes & Prepayment Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Confirm Extra Payments Apply Directly to Principal
          </h3>
          <p>
            When paying extra into an amortizing property bond, verify with your lender that surplus
            funds reduce principal immediately rather than sitting in a suspense account awaiting the
            next scheduled due date. In access-bond or offset structures, daily interest drops the
            very day your extra cash lands.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Check Early Settlement Notice Clauses & Penalties
          </h3>
          <p>
            Some property bonds—particularly in South Africa (the 90-day notice rule) or fixed-rate
            commercial bonds—charge an early termination fee if you close the bond entirely before
            maturity without giving prior written notice. Making regular extra monthly payments up to
            your lender's annual allowance usually avoids prepayment penalties while still capturing
            compound interest savings.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Account for Initiation, Admin, and Insurance Fees Separately
          </h3>
          <p>
            This bond repayment calculator models pure principal and interest amortization. Real
            monthly bank debit orders often bundle monthly service administration fees, homeowner's
            building insurance, or bond life cover—typically adding $25–$120 (or R70–R1,200) on top
            of the core bond installment.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Run a Rate-Shock Stress Test and Refinancing Break-Even Check
          </h3>
          <p>
            For variable-rate or prime-linked property bonds, always test your household budget
            against a +1.50% to +2.00% interest rate increase before signing loan papers. If
            central bank policy rates later decline and a competing lender offers a 0.75% lower
            concession rate, compare the monthly repayment savings calculated here against bond
            cancellation, valuation, and re-registration legal fees. Dividing total switching costs
            by monthly payment savings tells you the exact break-even month; refinancing makes
            financial sense only when you plan to hold the property well past that break-even point.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Bond Repayment Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How much income do I need to qualify for a property bond?
            </h3>
            <p className="mt-1 text-sm">
              Most banks limit your monthly bond repayment to no more than 28%–30% of gross monthly
              household income, provided total monthly debt obligations stay under 36%–40%. For a
              monthly repayment of $2,766, lenders typically look for gross household income around
              $9,200 to $9,900 per month alongside clean credit history.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. How much difference does paying an extra 10% every month make on a 20-year bond?
            </h3>
            <p className="mt-1 text-sm">
              Adding 10% extra principal each month on a 20-year bond at 7%–11% interest typically
              shortens the repayment period by 3.5 to 4.5 years and cuts total lifetime interest by
              20%–26%. Because extra principal attacks the balance when compounding power is highest,
              early overpayments yield the largest savings.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. What is the difference between an amortizing bond and a coupon bond?
            </h3>
            <p className="mt-1 text-sm">
              An amortizing bond (such as a home mortgage bond) requires equal periodic payments that
              gradually pay off both interest and principal so the balance reaches zero at maturity.
              A coupon bond (such as a corporate or government bond) pays fixed interest coupons
              each period and returns 100% of the face principal in a lump sum at maturity.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Does changing payment frequency from monthly to quarterly save interest?
            </h3>
            <p className="mt-1 text-sm">
              Paying less frequently (quarterly or annually) slightly increases total interest because
              the principal balance remains higher for longer between payments. Conversely, paying
              more frequently—or splitting a monthly payment into true bi-weekly half-payments (26
              half-payments, equal to 13 full monthly payments per year)—accelerates principal
              reduction and trims years off the term.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Should I choose a 20-year or 30-year bond term?
            </h3>
            <p className="mt-1 text-sm">
              A 30-year term lowers your mandatory monthly repayment by roughly 14%–18%, improving
              cash-flow flexibility and affordability ratios, but increases lifetime interest paid by
              50%–65% if you never pay extra. Many disciplined borrowers take a 30-year bond for the
              lower contractual obligation while voluntarily paying at the 20-year pace.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. How does an interest rate hike of 1% affect my monthly bond repayment?
            </h3>
            <p className="mt-1 text-sm">
              On a $350,000, 20-year bond, raising the interest rate by 1.00 percentage point (for
              example from 7.25% to 8.25%) increases the monthly repayment from $2,766.32 to
              $2,982.23—an extra $215.91 per month or $51,818 in cumulative interest over the full
              term. Testing rate shocks helps build a safe budget buffer.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Can I use this bond repayment calculator for South African, UK, or US loans?
            </h3>
            <p className="mt-1 text-sm">
              Yes. You can switch between $, R, £, and € symbols and adjust term, rate, frequency,
              and extra payments to model South African home bonds, US fixed-rate mortgages, UK
              repayment loans, or semi-annual corporate and Treasury coupon schedules with identical
              mathematical precision.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
