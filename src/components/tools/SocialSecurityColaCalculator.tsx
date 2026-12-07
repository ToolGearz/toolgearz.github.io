import React, { useState, useMemo } from 'react';

interface ColaPreset {
  id: string;
  label: string;
  summary: string;
  currentMonthlyBenefit: number;
  colaPercent: number;
  medicarePartBPremium: number;
  taxWithholdingPercent: number;
}

const PRESETS: ColaPreset[] = [
  {
    id: 'cola-2023-avg',
    label: '2023 COLA (8.7%) Avg',
    summary: '2023 historic 8.7% COLA on $1,681 average retired benefit',
    currentMonthlyBenefit: 1681,
    colaPercent: 8.7,
    medicarePartBPremium: 164.9,
    taxWithholdingPercent: 0,
  },
  {
    id: 'cola-2023-max',
    label: '2023 COLA Full-Career',
    summary: '8.7% boost applied to $3,345 monthly benefit with Part B',
    currentMonthlyBenefit: 3345,
    colaPercent: 8.7,
    medicarePartBPremium: 164.9,
    taxWithholdingPercent: 10,
  },
  {
    id: 'cola-2024',
    label: '2024 COLA (3.2%)',
    summary: '2024 Social Security 3.2% adjustment comparison',
    currentMonthlyBenefit: 1848,
    colaPercent: 3.2,
    medicarePartBPremium: 174.7,
    taxWithholdingPercent: 0,
  },
  {
    id: 'cola-2025',
    label: '2025 COLA (2.5%)',
    summary: '2025 Social Security 2.5% adjustment comparison',
    currentMonthlyBenefit: 1927,
    colaPercent: 2.5,
    medicarePartBPremium: 185.0,
    taxWithholdingPercent: 0,
  },
];

const HISTORICAL_COLAS = [
  { year: '2023', rate: '8.7%', avgBefore: '$1,681', avgAfter: '$1,827', note: 'Highest since 1981 (8.7%)' },
  { year: '2024', rate: '3.2%', avgBefore: '$1,848', avgAfter: '$1,907', note: 'Moderation after peak inflation' },
  { year: '2025', rate: '2.5%', avgBefore: '$1,927', avgAfter: '$1,976', note: 'Stabilized CPI-W trajectory' },
  { year: '2022', rate: '5.9%', avgBefore: '$1,565', avgAfter: '$1,657', note: 'Post-pandemic inflation surge' },
  { year: '2021', rate: '1.3%', avgBefore: '$1,523', avgAfter: '$1,543', note: 'Low pre-inflation adjustment' },
];

function formatUsd(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `$${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function SocialSecurityColaCalculator() {
  const [activePreset, setActivePreset] = useState<string>('cola-2023-avg');
  const [currentMonthlyBenefit, setCurrentMonthlyBenefit] = useState<number>(1681);
  const [colaPercent, setColaPercent] = useState<number>(8.7);
  const [medicarePartBPremium, setMedicarePartBPremium] = useState<number>(164.9);
  const [taxWithholdingPercent, setTaxWithholdingPercent] = useState<number>(0);

  const applyPreset = (preset: ColaPreset) => {
    setActivePreset(preset.id);
    setCurrentMonthlyBenefit(preset.currentMonthlyBenefit);
    setColaPercent(preset.colaPercent);
    setMedicarePartBPremium(preset.medicarePartBPremium);
    setTaxWithholdingPercent(preset.taxWithholdingPercent);
  };

  const result = useMemo(() => {
    const baseMonthly = Math.max(0, currentMonthlyBenefit);
    const rate = Math.max(0, colaPercent) / 100;
    const rawNewMonthly = baseMonthly * (1 + rate);
    // SSA rounds monthly benefits down to the nearest dime in final payment notices; we display exact and SSA-dime-rounded
    const ssaRoundedMonthly = Math.floor(rawNewMonthly * 10) / 10;
    const monthlyIncrease = rawNewMonthly - baseMonthly;

    const currentAnnual = baseMonthly * 12;
    const newAnnual = rawNewMonthly * 12;
    const annualIncrease = newAnnual - currentAnnual;

    const medicareDeduction = Math.max(0, medicarePartBPremium);
    const taxRate = Math.max(0, Math.min(50, taxWithholdingPercent)) / 100;
    const monthlyTaxWithheld = rawNewMonthly * taxRate;
    const netMonthlyDeposit = Math.max(0, rawNewMonthly - medicareDeduction - monthlyTaxWithheld);
    const netAnnualDeposit = netMonthlyDeposit * 12;

    const fiveYearCumulativeGain =
      annualIncrease * 5;

    return {
      baseMonthly,
      rawNewMonthly,
      ssaRoundedMonthly,
      monthlyIncrease,
      currentAnnual,
      newAnnual,
      annualIncrease,
      medicareDeduction,
      monthlyTaxWithheld,
      netMonthlyDeposit,
      netAnnualDeposit,
      fiveYearCumulativeGain,
    };
  }, [currentMonthlyBenefit, colaPercent, medicarePartBPremium, taxWithholdingPercent]);

  const baseShare =
    result.rawNewMonthly > 0 ? (result.baseMonthly / result.rawNewMonthly) * 100 : 100;
  const colaShare =
    result.rawNewMonthly > 0 ? (result.monthlyIncrease / result.rawNewMonthly) * 100 : 0;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Social Security COLA Benefit & Net Deposit Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Test the 2023 COLA 8.7% increase or enter any custom COLA percentage, Medicare Part B deduction, and tax withholding.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(PRESETS[0])}
            className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset to 2023 COLA (8.7%)
          </button>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick COLA Year Presets</div>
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
              <label htmlFor="cola-benefit" className="block text-xs font-medium text-slate-700">
                Current Gross Monthly Benefit ($)
              </label>
              <input
                id="cola-benefit"
                type="number"
                min={0}
                step={10}
                value={currentMonthlyBenefit}
                onChange={(e) => {
                  setActivePreset('custom');
                  setCurrentMonthlyBenefit(Math.max(0, Number(e.target.value) || 0));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="cola-rate" className="block text-xs font-medium text-slate-700">
                  COLA Adjustment Percentage (%)
                </label>
                <div className="flex gap-1.5">
                  {[8.7, 3.2, 2.5].map((quickRate) => (
                    <button
                      key={quickRate}
                      type="button"
                      onClick={() => {
                        setActivePreset('custom');
                        setColaPercent(quickRate);
                      }}
                      className={`rounded px-2 py-0.5 text-[11px] font-mono tabular-nums transition-colors ${
                        colaPercent === quickRate
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {quickRate}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="cola-rate"
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={colaPercent}
                onChange={(e) => {
                  setActivePreset('custom');
                  setColaPercent(Math.max(0, Number(e.target.value) || 0));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cola-medicare" className="block text-xs font-medium text-slate-700">
                  Medicare Part B ($/mo)
                </label>
                <input
                  id="cola-medicare"
                  type="number"
                  min={0}
                  step={0.1}
                  value={medicarePartBPremium}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setMedicarePartBPremium(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="cola-tax" className="block text-xs font-medium text-slate-700">
                  Federal Tax Withholding (%)
                </label>
                <input
                  id="cola-tax"
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={taxWithholdingPercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setTaxWithholdingPercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">SSA Dime-Rounding Rule</div>
              <p className="mt-1">
                Social Security notices round adjusted gross monthly benefits down to the nearest
                $0.10. Your SSA-rounded gross monthly payment is{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatUsd(result.ssaRoundedMonthly)}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    New Gross Monthly Benefit ({colaPercent.toFixed(1)}% COLA)
                  </div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {formatUsd(result.rawNewMonthly)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Monthly Dollar Increase</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
                    +{formatUsd(result.monthlyIncrease)}/mo
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Annual COLA Increase</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-emerald-700">
                    +{formatUsd(result.annualIncrease)}/yr
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">New Annual Gross</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {formatUsd(result.newAnnual)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Net Monthly Deposit</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-sky-700">
                    {formatUsd(result.netMonthlyDeposit)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Prior Benefit vs. COLA Gain Composition
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    +{colaShare.toFixed(1)}% share of new total
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${baseShare}%` }}
                    className="bg-slate-800 transition-all duration-200"
                    title={`Base Benefit: ${baseShare.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${colaShare}%` }}
                    className="bg-emerald-500 transition-all duration-200"
                    title={`COLA Increase: ${colaShare.toFixed(1)}%`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-800" />
                    <span>Prior Monthly ({formatUsd(result.baseMonthly)})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    <span>COLA Boost (+{formatUsd(result.monthlyIncrease)})</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Medicare Deduction</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  -{formatUsd(result.medicareDeduction)}/mo
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Net Annual Deposit</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {formatUsd(result.netAnnualDeposit)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">5-Yr Extra Value</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-emerald-700">
                  +{formatUsd(result.fiveYearCumulativeGain)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Does the Social Security COLA 2023 Calculator Work?
          </h2>
          <p className="text-base text-slate-700">
            A Social Security COLA calculator multiplies your current gross monthly benefit before
            Medicare deductions by one plus the annual Cost-of-Living Adjustment percentage, such as
            the historic 8.7% increase enacted for 2023. The Social Security Administration (SSA)
            computes COLA from third-quarter CPI-W inflation data, rounds gross monthly payments
            down to the nearest dime, and then deducts Medicare Part B premiums and voluntary tax
            withholding.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            New Monthly Gross = Current Gross Benefit × (1 + COLA% / 100) | Net Monthly Deposit =
            New Monthly Gross − Medicare Part B − Tax Withholding
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Step-by-Step Breakdown of Your COLA Adjustment
          </h2>
          <p>
            Whether you are auditing your 2023 benefit notice with a{' '}
            <strong>social security cola 2023 calculator</strong> or forecasting retirement cash flow
            under future inflation rates, understanding the exact sequence of deductions ensures your
            budget matches what actually arrives in your bank account.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Start with Gross Benefit Rather Than Net Deposit
          </h3>
          <p>
            A common mistake is applying the 8.7% COLA percentage to the net deposit printed on a
            bank statement. Social Security always applies COLA to your gross Primary Insurance
            Amount (PIA) or current gross benefit before Medicare Part B, Part D, or IRS voluntary
            withholding are subtracted. Check the "Monthly Benefit Before Deductions" line on your
            mySocialSecurity statement or Form SSA-1099 to obtain the accurate baseline.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Apply the CPI-W Cost-of-Living Percentage and Dime Rounding
          </h3>
          <p>
            Every October, the Bureau of Labor Statistics releases third-quarter Consumer Price
            Index for Urban Wage Earners and Clerical Workers (CPI-W) figures. The percentage
            increase from Q3 of the prior year to Q3 of the current year becomes the official COLA
            effective with December benefits (paid in January). In 2023, that figure reached 8.7%—the
            largest upward adjustment since 1981. After multiplying your gross benefit by 1.087, the
            SSA truncates fractions of ten cents downward (for example, $1,827.24 becomes $1,827.20).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Subtract Medicare Part B and Voluntary Federal Tax Withholding
          </h3>
          <p>
            In 2023, retirees received an unusual double tailwind: while benefits jumped 8.7%, the
            standard Medicare Part B premium actually fell from $170.10 in 2022 to $164.90 in 2023,
            meaning recipients kept more than 100% of their COLA dollar boost. If you elect federal
            income tax withholding via Form W-4V (at 7%, 10%, 12%, or 22%), that percentage is
            calculated against your new gross monthly benefit.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked COLA Benefit Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Supplemental or Modest Retirement Benefit ($1,150/mo, 2023 COLA 8.7%)
          </h3>
          <p>
            Suppose a retiree received $1,150.00 gross monthly in 2022 and paid the standard $164.90
            Medicare Part B premium in 2023 with 0% tax withholding. Multiplying $1,150.00 by 1.087
            yields a new gross monthly benefit of $1,250.05 (SSA-rounded to $1,250.00), representing
            a monthly raise of $100.05 or $1,200.60 per year. Subtracting $164.90 for Medicare Part B
            delivers a net monthly bank deposit of $1,085.15 ($13,021.80 annually).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: 2023 Average Retired Worker ($1,681/mo, 2023 COLA 8.7%)
          </h3>
          <p>
            According to SSA benchmarks, the average retired worker received approximately $1,681.00
            per month before the 2023 adjustment. Applying the 8.7% COLA raises gross monthly pay by
            $146.25 to $1,827.25 (SSA-rounded to $1,827.20), adding $1,754.96 over 12 months. After
            deducting the 2023 standard $164.90 Medicare Part B premium and 0% tax withholding, net
            monthly take-home benefit equals $1,662.35 ($19,948.16 annually).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Full-Career Delayed Claimer ($3,345/mo, 8.7% COLA + 10% W-4V Withholding)
          </h3>
          <p>
            A retiree who delayed claiming to build a $3,345.00 monthly benefit in 2022 sees an 8.7%
            increase add $291.02 per month, lifting gross pay to $3,636.02 ($43,632.18 per year).
            With $164.90 for Medicare Part B (assuming no IRMAA surcharge) and 10% voluntary IRS
            withholding ($363.60), total monthly deductions equal $528.50, resulting in a net
            monthly direct deposit of $3,107.52 ($37,290.18 annually).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Historical Social Security COLA Reference Table (2021–2025)
          </h2>
          <p>
            Comparing the 2023 8.7% adjustment against surrounding years highlights how sharply
            inflation-indexed benefits shifted purchasing power. All figures below reflect official
            SSA Cost-of-Living Adjustment announcements and average retired worker monthly impacts.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Effective Year</th>
                  <th className="px-4 py-3 text-right">Official COLA</th>
                  <th className="px-4 py-3 text-right">Avg Prior Benefit</th>
                  <th className="px-4 py-3 text-right">Avg New Benefit</th>
                  <th className="px-4 py-3">Economic Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                {HISTORICAL_COLAS.map((row) => (
                  <tr key={row.year}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.year}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">{row.rate}</td>
                    <td className="px-4 py-3 text-right">{row.avgBefore}</td>
                    <td className="px-4 py-3 text-right">{row.avgAfter}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common COLA Mistakes, Tax Thresholds & Verification Tips
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Watch Out for Unadjusted Provisional Income Tax Brackets
          </h3>
          <p>
            Unlike COLA benefits, the IRS thresholds that determine whether Social Security benefits
            are federally taxable ($25,000 single / $32,000 married filing jointly for provisional
            income) are not indexed for inflation. Consequently, a large adjustment such as the 2023
            8.7% COLA can push retirees over the threshold where up to 50% or 85% of benefits
            become taxable. Modeling a 7% or 10% withholding test helps avoid unexpected April tax
            balances.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Account for IRMAA Surcharges and Part D Deductions
          </h3>
          <p>
            Higher-income Medicare enrollees pay Income-Related Monthly Adjustment Amounts (IRMAA)
            on top of the standard Part B premium, based on modified adjusted gross income from two
            years prior. If your Medicare Part B deduction exceeds $164.90, enter your exact
            combined Part B and Part D deduction in the Medicare input field so your net deposit
            projection stays accurate.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            How Delayed Claimers Still Receive COLA Before Filing
          </h3>
          <p>
            Even if you have not yet claimed Social Security at age 62, annual COLA percentages
            from age 62 onward are automatically baked into your Primary Insurance Amount. You do not
            need to claim early just to capture a high adjustment like 8.7%—waiting until age 70
            compounds both delayed retirement credits (8% per year past full retirement age) and
            every intervening COLA.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Social Security COLA 2023 Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How much was the Social Security COLA for 2023?
            </h3>
            <p className="mt-1 text-sm">
              The official Social Security and SSI Cost-of-Living Adjustment for 2023 was 8.7%,
              effective with December 2022 benefits paid to retirees in January 2023 (and December
              30, 2022 for SSI recipients). It was the highest annual percentage boost in over four
              decades, adding an average of $146 per month to retired worker gross checks.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. Why does the SSA notice sometimes differ by a few cents from raw math?
            </h3>
            <p className="mt-1 text-sm">
              Federal law requires the Social Security Administration to round each monthly benefit
              down to the next lowest multiple of $0.10 after multiplying by the COLA factor, and
              then round down to the nearest whole dollar after subtracting Medicare premiums. This
              calculator displays both the exact decimal figure and the SSA dime-rounded figure.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Does the 8.7% COLA apply to SSI, SSDI, and survivor benefits too?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Every Social Security benefit category—including Retirement, Social Security
              Disability Insurance (SSDI), Spousal, Survivor, and Supplemental Security Income
              (SSI)—receives the identical annual COLA percentage. Simply enter your current
              pre-deduction monthly payment for any benefit type to see the adjusted annual and
              monthly totals.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Will Medicare Part B eat up my entire Social Security COLA raise?
            </h3>
            <p className="mt-1 text-sm">
              In 2023, standard Medicare Part B premiums actually dropped by $5.20 (from $170.10 to
              $164.90), allowing retirees to keep their entire 8.7% raise plus extra savings. In
              years when Part B rises faster than COLA, the federal "hold harmless" rule prevents net
              Social Security checks from shrinking for most enrollees whose premiums are deducted
              directly.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. How is the Social Security COLA percentage calculated each year?
            </h3>
            <p className="mt-1 text-sm">
              The SSA compares the average CPI-W index for July, August, and September of the current
              year against the third-quarter average from the last year a COLA was triggered. If the
              index increases, the percentage gain rounded to one decimal place becomes next year's
              COLA. If CPI-W declines, COLA is 0.0%—benefits never decrease.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Do I lose the 2023 8.7% COLA if I wait until age 70 to claim?
            </h3>
            <p className="mt-1 text-sm">
              No. Once you turn 62, your calculated Primary Insurance Amount automatically accrues
              every annual COLA whether you have started collecting benefits or not. Delaying until
              age 70 means your eventual starting benefit reflects both your delayed retirement
              credits and compounded COLAs from every year between 62 and 70.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Can a COLA increase trigger higher federal income taxes on my benefits?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Because IRS provisional income thresholds ($25,000 for individuals and $32,000 for
              joint filers) are fixed in statute and not indexed to inflation, higher monthly
              benefits can move more of your Social Security into the 50% or 85% taxable tier. You
              can adjust voluntary tax withholding using IRS Form W-4V at any time.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
