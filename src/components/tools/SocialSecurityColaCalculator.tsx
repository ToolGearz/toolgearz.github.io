import React, { useMemo, useState } from 'react';

interface ColaPreset {
  id: string;
  year: string;
  rate: number;
  partB: number;
  label: string;
}

const COLA_PRESETS: ColaPreset[] = [
  { id: '2023', year: '2023', rate: 8.7, partB: 164.9, label: '2023 Official (8.7%)' },
  { id: '2022', year: '2022', rate: 5.9, partB: 170.1, label: '2022 Official (5.9%)' },
  { id: '2024', year: '2024', rate: 3.2, partB: 174.7, label: '2024 Official (3.2%)' },
  { id: '2025', year: '2025', rate: 2.5, partB: 185.0, label: '2025 Official (2.5%)' },
];

const BENEFIT_QUICK_PICKS = [
  { label: '$1,200', value: 1200 },
  { label: '$1,688 (2022 Avg)', value: 1688 },
  { label: '$2,400', value: 2400 },
  { label: '$3,345 (FRA Max)', value: 3345 },
];

const HISTORICAL_COLA_ROWS = [
  { year: '2025', cola: '2.5%', sample1800: '$1,845.00 (+$45.00)', partBStandard: '$185.00', basis: 'CPI-W Q3 2024' },
  { year: '2024', cola: '3.2%', sample1800: '$1,857.60 (+$57.60)', partBStandard: '$174.70', basis: 'CPI-W Q3 2023' },
  { year: '2023', cola: '8.7%', sample1800: '$1,956.60 (+$156.60)', partBStandard: '$164.90', basis: 'CPI-W Q3 2022' },
  { year: '2022', cola: '5.9%', sample1800: '$1,906.20 (+$106.20)', partBStandard: '$170.10', basis: 'CPI-W Q3 2021' },
  { year: '2021', cola: '1.3%', sample1800: '$1,823.40 (+$23.40)', partBStandard: '$148.50', basis: 'CPI-W Q3 2020' },
  { year: '2020', cola: '1.6%', sample1800: '$1,828.80 (+$28.80)', partBStandard: '$144.60', basis: 'CPI-W Q3 2019' },
];

export default function SocialSecurityColaCalculator() {
  const [currentMonthly, setCurrentMonthly] = useState<number>(1688);
  const [colaPct, setColaPct] = useState<number>(8.7);
  const [medicarePartB, setMedicarePartB] = useState<number>(164.9);
  const [deductMedicare, setDeductMedicare] = useState<boolean>(true);
  const [roundToTenth, setRoundToTenth] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const result = useMemo(() => {
    const safeCurrent = Math.max(0, Number.isFinite(currentMonthly) ? currentMonthly : 0);
    const safeCola = Math.max(-50, Math.min(100, Number.isFinite(colaPct) ? colaPct : 0));
    const safeMedicare = deductMedicare
      ? Math.max(0, Number.isFinite(medicarePartB) ? medicarePartB : 0)
      : 0;

    const rawNewMonthly = safeCurrent * (1 + safeCola / 100);
    const newMonthlyGross = roundToTenth ? Math.floor(rawNewMonthly * 10 + 1e-9) / 10 : rawNewMonthly;

    const monthlyIncrease = newMonthlyGross - safeCurrent;
    const annualCurrent = safeCurrent * 12;
    const annualNew = newMonthlyGross * 12;
    const annualIncrease = monthlyIncrease * 12;
    const netMonthlyAfterMedicare = Math.max(0, newMonthlyGross - safeMedicare);

    const baseSharePct =
      newMonthlyGross > 0 ? Math.min(100, (safeCurrent / newMonthlyGross) * 100) : 100;
    const gainSharePct = Math.max(0, 100 - baseSharePct);

    const projections = Array.from({ length: 5 }, (_, idx) => {
      const yearNum = idx + 1;
      const projectedMonthly = safeCurrent * Math.pow(1 + safeCola / 100, yearNum);
      const roundedMonthly = roundToTenth
        ? Math.floor(projectedMonthly * 10 + 1e-9) / 10
        : projectedMonthly;
      return {
        yearOffset: yearNum,
        monthlyGross: roundedMonthly,
        annualGross: roundedMonthly * 12,
      };
    });

    return {
      safeCurrent,
      safeCola,
      rawNewMonthly,
      newMonthlyGross,
      monthlyIncrease,
      annualCurrent,
      annualNew,
      annualIncrease,
      netMonthlyAfterMedicare,
      safeMedicare,
      baseSharePct,
      gainSharePct,
      projections,
    };
  }, [currentMonthly, colaPct, medicarePartB, deductMedicare, roundToTenth]);

  const handleSelectPreset = (preset: ColaPreset) => {
    setColaPct(preset.rate);
    setMedicarePartB(preset.partB);
  };

  const handleReset = () => {
    setCurrentMonthly(1688);
    setColaPct(8.7);
    setMedicarePartB(164.9);
    setDeductMedicare(true);
    setRoundToTenth(true);
    setCopied(false);
  };

  const fmt = (val: number) =>
    `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleCopySummary = async () => {
    const summary = [
      `Social Security COLA Benefit Summary (${result.safeCola.toFixed(1)}% COLA)`,
      `Previous Monthly Benefit: ${fmt(result.safeCurrent)}`,
      `New Gross Monthly Benefit: ${fmt(result.newMonthlyGross)}`,
      `Monthly COLA Increase: +${fmt(result.monthlyIncrease)}`,
      `Annual COLA Increase: +${fmt(result.annualIncrease)}`,
      `New Annual Gross Benefit: ${fmt(result.annualNew)}`,
      deductMedicare
        ? `Estimated Net After Medicare Part B (${fmt(result.safeMedicare)}): ${fmt(result.netMonthlyAfterMedicare)}/mo`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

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
            Social Security Benefit Estimator · 2023 8.7% &amp; Custom COLA
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Social Security COLA 2023 Calculator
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
          One-Click COLA Year Scenario Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {COLA_PRESETS.map((preset) => {
            const isSelected = Math.abs(colaPct - preset.rate) < 0.001;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="block truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div>
            <label htmlFor="cola-current-benefit" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Current Gross Monthly Social Security Benefit
            </label>
            <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
              <span className="pl-3.5 pr-2 text-sm font-mono font-semibold text-slate-500 select-none">$</span>
              <input
                id="cola-current-benefit"
                type="number"
                min={0}
                step={10}
                value={currentMonthly}
                onChange={(e) => setCurrentMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full py-2.5 pr-3.5 text-base font-mono tabular-nums bg-transparent focus:outline-none"
              />
              <span className="pr-3 text-xs font-mono text-slate-400 select-none">/ mo</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Use your gross Primary Insurance Amount before Medicare Part B deductions.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BENEFIT_QUICK_PICKS.map((pick) => (
                <button
                  key={pick.label}
                  type="button"
                  onClick={() => setCurrentMonthly(pick.value)}
                  className="px-2.5 py-1 text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {pick.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cola-rate" className="block text-xs font-semibold text-slate-700 mb-1">
                COLA Percentage
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                <input
                  id="cola-rate"
                  type="number"
                  min={-10}
                  max={100}
                  step={0.1}
                  value={colaPct}
                  onChange={(e) => setColaPct(Number(e.target.value))}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-3 text-xs font-mono text-slate-500">%</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">2023 official COLA = 8.7%</p>
            </div>

            <div>
              <label htmlFor="cola-medicare" className="block text-xs font-semibold text-slate-700 mb-1">
                Medicare Part B Premium
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">$</span>
                <input
                  id="cola-medicare"
                  type="number"
                  min={0}
                  step={0.1}
                  value={medicarePartB}
                  disabled={!deductMedicare}
                  onChange={(e) => setMedicarePartB(Math.max(0, Number(e.target.value)))}
                  className="w-full py-2 pr-3 text-sm font-mono tabular-nums bg-transparent disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Standard 2023 Part B = $164.90</p>
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-200">
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 cursor-pointer">
              <span>Show Net Deposit After Medicare Part B</span>
              <input
                type="checkbox"
                checked={deductMedicare}
                onChange={(e) => setDeductMedicare(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 cursor-pointer">
              <span>Apply SSA Rounding (Down to Next $0.10)</span>
              <input
                type="checkbox"
                checked={roundToTenth}
                onChange={(e) => setRoundToTenth(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
            </label>
          </div>

          {/* 5-year projection */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              5-Year Projection at {result.safeCola.toFixed(1)}% Annual COLA
            </div>
            <table className="w-full text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-3 text-left font-medium">Year</th>
                  <th className="py-2 px-3 text-right font-medium">Monthly Gross</th>
                  <th className="py-2 px-3 text-right font-medium">Annual Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {result.projections.map((row) => (
                  <tr key={row.yearOffset}>
                    <td className="py-2 px-3 font-sans text-slate-700">Year +{row.yearOffset}</td>
                    <td className="py-2 px-3 text-right text-slate-900">{fmt(row.monthlyGross)}</td>
                    <td className="py-2 px-3 text-right text-slate-600">{fmt(row.annualGross)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Results */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <p className="text-xs font-medium text-slate-300">
              New Monthly Gross Benefit · {result.safeCola.toFixed(1)}% COLA Applied
            </p>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {fmt(result.newMonthlyGross)}
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              +{fmt(result.monthlyIncrease)} / month increase · +{fmt(result.annualIncrease)} / year
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Monthly Gain</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-emerald-700">
                +{fmt(result.monthlyIncrease)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Annual Gain</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-emerald-700">
                +{fmt(result.annualIncrease)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">New Annual</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmt(result.annualNew)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">
                {deductMedicare ? 'Net After Part B' : 'Prior Annual'}
              </span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {deductMedicare ? fmt(result.netMonthlyAfterMedicare) : fmt(result.annualCurrent)}
              </span>
            </div>
          </div>

          {/* Visual Breakdown Bar */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>Benefit Composition: Base vs. COLA Gain</span>
              <span className="font-mono tabular-nums text-slate-500">
                Total: {fmt(result.newMonthlyGross)}/mo
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div
                style={{ width: `${result.baseSharePct}%` }}
                className="bg-slate-700 h-full transition-all duration-200"
              />
              <div
                style={{ width: `${result.gainSharePct}%` }}
                className="bg-emerald-600 h-full transition-all duration-200"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-700 inline-block" />
                  Prior Base Benefit
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {result.baseSharePct.toFixed(1)}% ({fmt(result.safeCurrent)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  COLA Dollar Gain
                </span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {result.gainSharePct.toFixed(1)}% (+{fmt(result.monthlyIncrease)})
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Step-by-Step Calculation Trace
            </span>
            <ol className="space-y-1.5 text-xs font-mono tabular-nums text-slate-700">
              <li>
                1. Raw Adjusted = {fmt(result.safeCurrent)} × (1 + {result.safeCola.toFixed(1)}%) ={' '}
                {fmt(result.rawNewMonthly)}
              </li>
              <li>
                2. SSA $0.10 Rounding ={' '}
                <span className="font-semibold text-slate-900">{fmt(result.newMonthlyGross)}</span> / month
              </li>
              <li>
                3. Monthly Increase = {fmt(result.newMonthlyGross)} − {fmt(result.safeCurrent)} ={' '}
                <span className="font-semibold text-emerald-700">+{fmt(result.monthlyIncrease)}</span>
              </li>
              {deductMedicare && (
                <li>
                  4. Net Deposit = {fmt(result.newMonthlyGross)} − {fmt(result.safeMedicare)} Part B ={' '}
                  <span className="font-semibold text-slate-900">{fmt(result.netMonthlyAfterMedicare)}</span>
                </li>
              )}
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
        {/* AEO Highlighted Quick Answer & Formula Summary */}
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Quick Answer &amp; Formula: Social Security COLA 2023 Calculation
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            To compute your Social Security COLA 2023 increase, multiply your prior gross monthly benefit by 1.087
            (reflecting the 8.7% adjustment), round down to the next lower dime, and subtract your Medicare Part B
            premium. A $1,688 monthly benefit increases by $146.80 to $1,834.80 gross per month, adding $1,761.60
            annually.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: New Monthly Benefit = floor(Current Benefit × (1 + COLA% / 100) × 10) / 10
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Official Social Security COLA &amp; Medicare Part B History (2020–2025)
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Effective Year</th>
                  <th className="py-3 px-4 font-semibold">Official COLA %</th>
                  <th className="py-3 px-4 font-semibold">Impact on $1,800 Benefit</th>
                  <th className="py-3 px-4 font-semibold">Standard Part B Premium</th>
                  <th className="py-3 px-4 font-semibold">Index Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                {HISTORICAL_COLA_ROWS.map((row) => (
                  <tr key={row.year}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.year}</td>
                    <td className="py-2.5 px-4 font-mono">{row.cola}</td>
                    <td className="py-2.5 px-4 font-mono">{row.sample1800}</td>
                    <td className="py-2.5 px-4 font-mono">{row.partBStandard}</td>
                    <td className="py-2.5 px-4">{row.basis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AEO 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Social Security COLA Calculator FAQs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How much was the official 2023 Social Security COLA increase?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                The 2023 Social Security Cost-of-Living Adjustment (COLA) was 8.7%, the largest annual benefit increase
                since 1981. It raised retirement, SSDI disability, survivor, and SSI payments beginning with December
                2022 SSI checks and January 2023 Social Security direct deposits.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why does the SSA round COLA benefits down to the next $0.10?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Federal Social Security rules require multiplying your Primary Insurance Amount by the COLA factor and
                rounding the gross result down to the next lower dime ($0.10). Medicare Part B premiums are deducted
                afterward, and the final monthly check is rounded down to whole dollars.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Does the COLA apply before or after Medicare Part B is subtracted?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                COLA always multiplies your gross benefit before Medicare Part B premiums are subtracted. In 2023,
                beneficiaries received an extra boost because the standard Part B premium simultaneously fell by $5.20
                from $170.10 to $164.90 per month.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How is the annual Social Security COLA percentage determined?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                The Social Security Administration measures percentage growth in the Consumer Price Index for Urban Wage
                Earners and Clerical Workers (CPI-W) from the third quarter of the previous year to the third quarter of
                the current year. If inflation is flat or negative, COLA is 0%.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can I enter a custom COLA percentage for future retirement forecasts?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Yes. Type any percentage into the COLA Percentage box—such as 2.5%, 3.5%, or 8.7%—to inspect immediate
                monthly gains alongside a 5-year compounding schedule. This helps retirees test purchasing power under
                varying inflation assumptions.
              </p>
            </div>
          </div>
        </div>

        {/* Key Assumptions, Rules & Official Verification Note */}
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 text-xs text-slate-600 leading-relaxed space-y-1.5">
          <p className="font-semibold text-slate-800">
            Key Assumptions, Rules &amp; Official Verification Note
          </p>
          <p>
            Estimates apply your chosen COLA rate to gross Primary Insurance Amount (PIA) and subtract standard Medicare
            Part B premiums if enabled. Higher-income beneficiaries subject to IRMAA Part B/D surcharges, federal tax
            withholding, or early-claiming reductions should verify exact figures inside their official mySocialSecurity
            COLA notice.
          </p>
        </div>
      </div>
    </section>
  );
}
