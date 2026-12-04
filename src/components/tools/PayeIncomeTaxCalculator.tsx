import React, { useMemo, useState } from 'react';

interface TaxBand {
  id: string;
  label: string;
  upTo: number | null;
  rate: number;
}

interface PayePreset {
  id: string;
  name: string;
  taxYearLabel: string;
  currencySymbol: string;
  personalAllowance: number;
  taperThreshold: number | null;
  niPrimaryThreshold: number;
  niUpperLimit: number;
  niMainRate: number;
  niUpperRate: number;
  bands: TaxBand[];
  note: string;
}

const PAYE_PRESETS: PayePreset[] = [
  {
    id: 'uk-2021-22',
    name: '2021/22 Tax Year (UK)',
    taxYearLabel: '2021/22 PAYE & Class 1 NI',
    currencySymbol: '£',
    personalAllowance: 12570,
    taperThreshold: 100000,
    niPrimaryThreshold: 9568,
    niUpperLimit: 50270,
    niMainRate: 12,
    niUpperRate: 2,
    bands: [
      { id: 'basic', label: 'Basic Rate', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate', upTo: null, rate: 45 },
    ],
    note: '2021/22 England/Wales/NI PAYE thresholds: £12,570 allowance, 20% basic rate up to £50,270 gross, 40% higher rate up to £150,000, 45% above, plus 12%/2% Class 1 NI.',
  },
  {
    id: 'uk-2022-23',
    name: '2022/23 PAYE Calculator',
    taxYearLabel: '2022/23 PAYE & Class 1 NI',
    currencySymbol: '£',
    personalAllowance: 12570,
    taperThreshold: 100000,
    niPrimaryThreshold: 12570,
    niUpperLimit: 50270,
    niMainRate: 12.73,
    niUpperRate: 2.73,
    bands: [
      { id: 'basic', label: 'Basic Rate', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate', upTo: null, rate: 45 },
    ],
    note: '2022/23 PAYE rules: £12,570 Personal Allowance, £50,270/£150,000 income tax thresholds, and blended annualized NI rate reflecting the 2022 levy & July threshold rise.',
  },
  {
    id: 'uk-2024-25',
    name: 'Standard UK PAYE (2024/25)',
    taxYearLabel: '2024/25 PAYE & Class 1 NI',
    currencySymbol: '£',
    personalAllowance: 12570,
    taperThreshold: 100000,
    niPrimaryThreshold: 12570,
    niUpperLimit: 50270,
    niMainRate: 8,
    niUpperRate: 2,
    bands: [
      { id: 'basic', label: 'Basic Rate', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate', upTo: 112570, rate: 40 },
      { id: 'additional', label: 'Additional Rate', upTo: null, rate: 45 },
    ],
    note: 'Current reference UK PAYE bands with £12,570 Personal Allowance, £125,140 additional-rate threshold, and 8% main Class 1 National Insurance.',
  },
  {
    id: 'custom',
    name: 'Custom Tax Bands',
    taxYearLabel: 'Custom PAYE Rules',
    currencySymbol: '£',
    personalAllowance: 12570,
    taperThreshold: 100000,
    niPrimaryThreshold: 12570,
    niUpperLimit: 50270,
    niMainRate: 12,
    niUpperRate: 2,
    bands: [
      { id: 'basic', label: 'Band 1 (Standard)', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Band 2 (Higher)', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Band 3 (Top)', upTo: null, rate: 45 },
    ],
    note: 'Edit personal allowance, marginal taxable slice widths, tax rates, and currency symbol to model any region or tax year.',
  },
];

const SALARY_QUICK_PICKS = [28000, 40000, 55000, 85000, 125000];

export default function PayeIncomeTaxCalculator() {
  const [presetId, setPresetId] = useState<string>('uk-2022-23');
  const [grossInput, setGrossInput] = useState<number>(45000);
  const [inputPeriod, setInputPeriod] = useState<'annual' | 'monthly' | 'weekly'>('annual');
  const [pensionPct, setPensionPct] = useState<number>(5);
  const [otherDeductions, setOtherDeductions] = useState<number>(0);
  const [includeNi, setIncludeNi] = useState<boolean>(true);
  const [applyTaper, setApplyTaper] = useState<boolean>(true);

  const [currencySymbol, setCurrencySymbol] = useState<string>('£');
  const [personalAllowance, setPersonalAllowance] = useState<number>(12570);
  const [taperThreshold, setTaperThreshold] = useState<number>(100000);
  const [niPrimaryThreshold, setNiPrimaryThreshold] = useState<number>(12570);
  const [niUpperLimit, setNiUpperLimit] = useState<number>(50270);
  const [niMainRate, setNiMainRate] = useState<number>(12.73);
  const [niUpperRate, setNiUpperRate] = useState<number>(2.73);
  const [bands, setBands] = useState<TaxBand[]>(PAYE_PRESETS[1].bands);
  const [copied, setCopied] = useState<boolean>(false);

  const activePreset = useMemo(
    () => PAYE_PRESETS.find((p) => p.id === presetId) ?? PAYE_PRESETS[0],
    [presetId]
  );

  const handleSelectPreset = (id: string) => {
    const found = PAYE_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(found.id);
    setCurrencySymbol(found.currencySymbol);
    setPersonalAllowance(found.personalAllowance);
    setTaperThreshold(found.taperThreshold ?? 100000);
    setApplyTaper(found.taperThreshold !== null);
    setNiPrimaryThreshold(found.niPrimaryThreshold);
    setNiUpperLimit(found.niUpperLimit);
    setNiMainRate(found.niMainRate);
    setNiUpperRate(found.niUpperRate);
    setBands(found.bands.map((b) => ({ ...b })));
  };

  const handleReset = () => {
    setGrossInput(45000);
    setInputPeriod('annual');
    setPensionPct(5);
    setOtherDeductions(0);
    setIncludeNi(true);
    handleSelectPreset('uk-2022-23');
    setCopied(false);
  };

  const updateBand = (index: number, field: 'label' | 'upTo' | 'rate', rawValue: string) => {
    setPresetId('custom');
    setBands((prev) =>
      prev.map((b, idx) => {
        if (idx !== index) return b;
        if (field === 'label') return { ...b, label: rawValue };
        if (field === 'upTo') {
          if (b.upTo === null) return b;
          const num = Math.max(0, Number(rawValue) || 0);
          return { ...b, upTo: num };
        }
        const rateNum = Math.min(100, Math.max(0, Number(rawValue) || 0));
        return { ...b, rate: rateNum };
      })
    );
  };

  const calculation = useMemo(() => {
    const safeGrossInput = Math.max(0, Number.isFinite(grossInput) ? grossInput : 0);
    const annualGross =
      inputPeriod === 'annual'
        ? safeGrossInput
        : inputPeriod === 'monthly'
        ? safeGrossInput * 12
        : safeGrossInput * 52;

    const safePensionPct = Math.min(100, Math.max(0, Number.isFinite(pensionPct) ? pensionPct : 0));
    const annualPension = annualGross * (safePensionPct / 100);
    const annualOther = Math.max(0, Number.isFinite(otherDeductions) ? otherDeductions : 0);
    const adjustedNetIncome = Math.max(0, annualGross - annualPension - annualOther);

    let effectiveAllowance = Math.max(0, personalAllowance);
    if (applyTaper && adjustedNetIncome > taperThreshold) {
      const reduction = (adjustedNetIncome - taperThreshold) / 2;
      effectiveAllowance = Math.max(0, effectiveAllowance - reduction);
    }

    const taxableIncome = Math.max(0, adjustedNetIncome - effectiveAllowance);

    let remainingTaxable = taxableIncome;
    let totalIncomeTax = 0;
    let marginalTaxRate = 0;

    const bandBreakdown = bands.map((band) => {
      if (remainingTaxable <= 0) {
        return {
          id: band.id,
          label: band.label,
          rate: band.rate,
          taxableInBand: 0,
          taxDue: 0,
        };
      }
      const sliceAmount =
        band.upTo === null ? remainingTaxable : Math.min(remainingTaxable, Math.max(0, band.upTo));
      const taxDue = sliceAmount * (band.rate / 100);
      remainingTaxable -= sliceAmount;
      totalIncomeTax += taxDue;
      if (sliceAmount > 0) {
        marginalTaxRate = band.rate;
      }
      return {
        id: band.id,
        label: band.label,
        rate: band.rate,
        taxableInBand: sliceAmount,
        taxDue,
      };
    });

    let annualNi = 0;
    if (includeNi && annualGross > niPrimaryThreshold) {
      const mainSlice = Math.max(0, Math.min(annualGross, niUpperLimit) - niPrimaryThreshold);
      const upperSlice = Math.max(0, annualGross - niUpperLimit);
      annualNi = mainSlice * (niMainRate / 100) + upperSlice * (niUpperRate / 100);
    }

    const totalTaxAndNi = totalIncomeTax + annualNi;
    const preTaxTotal = annualPension + annualOther;
    const totalDeductions = totalTaxAndNi + preTaxTotal;
    const annualTakeHome = Math.max(0, annualGross - totalDeductions);
    const effectiveDeductionRate = annualGross > 0 ? (totalDeductions / annualGross) * 100 : 0;
    const effectiveTaxRate = annualGross > 0 ? (totalTaxAndNi / annualGross) * 100 : 0;

    const netSharePct = annualGross > 0 ? (annualTakeHome / annualGross) * 100 : 100;
    const taxSharePct = annualGross > 0 ? (totalIncomeTax / annualGross) * 100 : 0;
    const niSharePct = annualGross > 0 ? (annualNi / annualGross) * 100 : 0;
    const preTaxSharePct = annualGross > 0 ? (preTaxTotal / annualGross) * 100 : 0;

    return {
      annualGross,
      annualPension,
      annualOther,
      preTaxTotal,
      adjustedNetIncome,
      effectiveAllowance,
      taxableIncome,
      totalIncomeTax,
      annualNi,
      totalTaxAndNi,
      totalDeductions,
      annualTakeHome,
      effectiveDeductionRate,
      effectiveTaxRate,
      marginalTaxRate,
      bandBreakdown,
      netSharePct,
      taxSharePct,
      niSharePct,
      preTaxSharePct,
    };
  }, [
    grossInput,
    inputPeriod,
    pensionPct,
    otherDeductions,
    personalAllowance,
    applyTaper,
    taperThreshold,
    bands,
    includeNi,
    niPrimaryThreshold,
    niUpperLimit,
    niMainRate,
    niUpperRate,
  ]);

  const fmt = (val: number) =>
    `${currencySymbol}${val.toLocaleString('en-GB', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const fmtWhole = (val: number) => `${currencySymbol}${Math.round(val).toLocaleString('en-GB')}`;

  const handleCopySummary = async () => {
    const summary = [
      `PAYE Income Tax & Take-Home Pay Summary (${activePreset.taxYearLabel})`,
      `Gross Annual Salary: ${fmt(calculation.annualGross)}`,
      `Effective Personal Allowance: ${fmt(calculation.effectiveAllowance)}`,
      `Taxable Income: ${fmt(calculation.taxableIncome)}`,
      `PAYE Income Tax: -${fmt(calculation.totalIncomeTax)}`,
      `National Insurance: -${fmt(calculation.annualNi)}`,
      `Pension & Pre-Tax: -${fmt(calculation.preTaxTotal)}`,
      `Annual Take-Home Pay: ${fmt(calculation.annualTakeHome)}`,
      `Monthly Take-Home Pay: ${fmt(calculation.annualTakeHome / 12)}`,
      `Weekly Take-Home Pay: ${fmt(calculation.annualTakeHome / 52)}`,
      `Effective Tax + NI Rate: ${calculation.effectiveTaxRate.toFixed(1)}%`,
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
      {/* Header without h1 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            PAYE Tax &amp; Take-Home Pay · 2021/22, 2022/23 &amp; Custom Bands
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            PAYE Income Tax &amp; Take-Home Pay Calculator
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
          One-Click Tax Year Scenario Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PAYE_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-2.5 text-left rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="block truncate">{preset.name}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">{activePreset.note}</p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Inputs */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="paye-gross" className="text-sm font-semibold text-slate-800">
                Gross Salary
              </label>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                {(['annual', 'monthly', 'weekly'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setInputPeriod(period)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                      inputPeriod === period
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600 focus-within:border-blue-600 overflow-hidden">
              <span className="pl-3.5 pr-2 text-sm font-mono font-semibold text-slate-500 select-none">
                {currencySymbol}
              </span>
              <input
                id="paye-gross"
                type="number"
                min={0}
                step={500}
                value={grossInput}
                onChange={(e) => setGrossInput(Math.max(0, Number(e.target.value)))}
                className="w-full py-2.5 pr-3.5 text-base font-mono tabular-nums bg-transparent focus:outline-none"
              />
              <span className="pr-3 text-xs font-mono text-slate-400 whitespace-nowrap select-none">
                / {inputPeriod === 'annual' ? 'yr' : inputPeriod === 'monthly' ? 'mo' : 'wk'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Enter your pre-tax pay before PAYE income tax, NI, or pension deductions.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SALARY_QUICK_PICKS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setInputPeriod('annual');
                    setGrossInput(val);
                  }}
                  className="px-2.5 py-1 text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {fmtWhole(val)}/yr
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="paye-allowance" className="block text-xs font-semibold text-slate-700 mb-1">
                Personal Allowance
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">{currencySymbol}</span>
                <input
                  id="paye-allowance"
                  type="number"
                  min={0}
                  step={10}
                  value={personalAllowance}
                  onChange={(e) => {
                    setPresetId('custom');
                    setPersonalAllowance(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full py-2 pr-3 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Tax-free earnings (1257L = £12,570)</p>
            </div>

            <div>
              <label htmlFor="paye-pension" className="block text-xs font-semibold text-slate-700 mb-1">
                Pension Contribution
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                <input
                  id="paye-pension"
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={pensionPct}
                  onChange={(e) => setPensionPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
                <span className="pr-3 text-xs font-mono text-slate-500">%</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Deducted before income tax applies</p>
            </div>

            <div>
              <label htmlFor="paye-other" className="block text-xs font-semibold text-slate-700 mb-1">
                Other Pre-Tax Deductions
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">{currencySymbol}</span>
                <input
                  id="paye-other"
                  type="number"
                  min={0}
                  step={100}
                  value={otherDeductions}
                  onChange={(e) => setOtherDeductions(Math.max(0, Number(e.target.value)))}
                  className="w-full py-2 pr-3 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="paye-currency" className="block text-xs font-semibold text-slate-700 mb-1">
                Currency Symbol
              </label>
              <select
                id="paye-currency"
                value={currencySymbol}
                onChange={(e) => {
                  setPresetId('custom');
                  setCurrencySymbol(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="£">GBP (£)</option>
                <option value="$">USD / NZD / AUD ($)</option>
                <option value="€">EUR (€)</option>
                <option value="R">ZAR (R)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-200">
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 cursor-pointer">
              <span>Include National Insurance / Payroll Deduction</span>
              <input
                type="checkbox"
                checked={includeNi}
                onChange={(e) => setIncludeNi(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 cursor-pointer">
              <span>Apply Personal Allowance Taper (&gt; {fmtWhole(taperThreshold)})</span>
              <input
                type="checkbox"
                checked={applyTaper}
                onChange={(e) => setApplyTaper(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
            </label>
          </div>

          {/* Editable Tax Bands */}
          <div className="pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">
                Taxable Income Bands (Slice Width &amp; Rate)
              </span>
              <span className="text-xs text-slate-500">Editable</span>
            </div>
            <div className="space-y-2">
              {bands.map((band, idx) => (
                <div key={band.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    aria-label={`Band ${idx + 1} name`}
                    value={band.label}
                    onChange={(e) => updateBand(idx, 'label', e.target.value)}
                    className="col-span-5 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                  <div className="col-span-4">
                    {band.upTo === null ? (
                      <span className="block px-2.5 py-1.5 text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-md">
                        Remaining
                      </span>
                    ) : (
                      <input
                        type="number"
                        aria-label={`Band ${idx + 1} slice width`}
                        min={0}
                        step={500}
                        value={band.upTo}
                        onChange={(e) => updateBand(idx, 'upTo', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    )}
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    <input
                      type="number"
                      aria-label={`Band ${idx + 1} tax rate`}
                      min={0}
                      max={100}
                      step={0.5}
                      value={band.rate}
                      onChange={(e) => updateBand(idx, 'rate', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                    <span className="text-xs text-slate-500">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Results Card, Mini-Cards, Visual Breakdown Bar & Calculation Trace */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Result Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <p className="text-xs font-medium text-slate-300">
              Annual Net Take-Home Pay · {activePreset.taxYearLabel}
            </p>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {fmt(calculation.annualTakeHome)}
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              {fmt(calculation.annualTakeHome / 12)} per month · Keeping{' '}
              {calculation.netSharePct.toFixed(1)}% of gross pay
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Monthly Net</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmt(calculation.annualTakeHome / 12)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Weekly Net</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmt(calculation.annualTakeHome / 52)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Total Tax + NI</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-rose-700">
                {fmtWhole(calculation.totalTaxAndNi)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Effective Tax+NI</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {calculation.effectiveTaxRate.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Visual Breakdown Bar */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>Where Every Pound / Dollar Goes</span>
              <span className="font-mono tabular-nums text-slate-500">
                Gross: {fmtWhole(calculation.annualGross)}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div
                style={{ width: `${calculation.netSharePct}%` }}
                className="bg-emerald-600 h-full transition-all duration-200"
                title={`Take-Home Pay: ${calculation.netSharePct.toFixed(1)}%`}
              />
              <div
                style={{ width: `${calculation.taxSharePct}%` }}
                className="bg-rose-600 h-full transition-all duration-200"
                title={`Income Tax: ${calculation.taxSharePct.toFixed(1)}%`}
              />
              {includeNi && (
                <div
                  style={{ width: `${calculation.niSharePct}%` }}
                  className="bg-amber-500 h-full transition-all duration-200"
                  title={`National Insurance: ${calculation.niSharePct.toFixed(1)}%`}
                />
              )}
              {calculation.preTaxTotal > 0 && (
                <div
                  style={{ width: `${calculation.preTaxSharePct}%` }}
                  className="bg-slate-500 h-full transition-all duration-200"
                  title={`Pension & Pre-Tax: ${calculation.preTaxSharePct.toFixed(1)}%`}
                />
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  Take-Home
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {calculation.netSharePct.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" />
                  PAYE Tax
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {calculation.taxSharePct.toFixed(1)}%
                </span>
              </div>
              {includeNi && (
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                    National Insurance
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {calculation.niSharePct.toFixed(1)}%
                  </span>
                </div>
              )}
              {calculation.preTaxTotal > 0 && (
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-500 inline-block" />
                    Pension / Pre-Tax
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {calculation.preTaxSharePct.toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Step-by-Step Formula & Calculation Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-800">
                Step-by-Step Calculation Trace
              </span>
              <span className="text-xs font-mono text-slate-500">
                Marginal Rate: {calculation.marginalTaxRate}%
              </span>
            </div>
            <ol className="space-y-1.5 text-xs font-mono tabular-nums text-slate-700">
              <li>
                1. Adjusted Net = {fmtWhole(calculation.annualGross)} − {fmtWhole(calculation.preTaxTotal)} ={' '}
                <span className="font-semibold text-slate-900">{fmt(calculation.adjustedNetIncome)}</span>
              </li>
              <li>
                2. Taxable Income = {fmtWhole(calculation.adjustedNetIncome)} −{' '}
                {fmtWhole(calculation.effectiveAllowance)} allowance ={' '}
                <span className="font-semibold text-slate-900">{fmt(calculation.taxableIncome)}</span>
              </li>
              <li>
                3. PAYE Income Tax ={' '}
                {calculation.bandBreakdown
                  .filter((b) => b.taxableInBand > 0)
                  .map((b) => `${fmtWhole(b.taxableInBand)}×${b.rate}%`)
                  .join(' + ') || `${currencySymbol}0`}{' '}
                = <span className="font-semibold text-rose-700">{fmt(calculation.totalIncomeTax)}</span>
              </li>
              <li>
                4. Net Take-Home = {fmtWhole(calculation.annualGross)} − {fmtWhole(calculation.totalDeductions)}{' '}
                total deductions ={' '}
                <span className="font-semibold text-emerald-700">{fmt(calculation.annualTakeHome)}</span>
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

      {/* AEO, GEO & AIO Content Section */}
      <div className="mt-10 pt-8 border-t border-slate-200 space-y-8">
        {/* AEO Highlighted Quick Answer & Formula Summary */}
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Quick Answer &amp; Formula: How to Work Out Take-Home Pay Under PAYE
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            To work out take-home pay using a PAYE tax calculator, subtract pension and pre-tax deductions from gross
            salary, remove your £12,570 Personal Allowance, tax remaining income across marginal bands (20%, 40%, 45%),
            and deduct National Insurance. Switching between the 2021/22 and 2022/23 presets updates NI rates and
            thresholds automatically.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: Net Take-Home Pay = Gross Salary − Pension − ∑(Taxable Slice × Band Rate) − Class 1 NI
          </div>
        </div>

        {/* GEO & AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            PAYE Income Tax Reference &amp; Scenario Comparison (2021/22 vs. 2022/23 vs. 2024/25)
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Tax Rule / Benchmark</th>
                  <th className="py-3 px-4 font-semibold">2021/22 Tax Year</th>
                  <th className="py-3 px-4 font-semibold">2022/23 Tax Year</th>
                  <th className="py-3 px-4 font-semibold">2024/25 Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Personal Allowance (1257L)</td>
                  <td className="py-2.5 px-4 font-mono">£12,570</td>
                  <td className="py-2.5 px-4 font-mono">£12,570</td>
                  <td className="py-2.5 px-4 font-mono">£12,570</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Basic Rate (20%) Ceiling</td>
                  <td className="py-2.5 px-4 font-mono">£50,270 gross</td>
                  <td className="py-2.5 px-4 font-mono">£50,270 gross</td>
                  <td className="py-2.5 px-4 font-mono">£50,270 gross</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Additional Rate (45%) Starts</td>
                  <td className="py-2.5 px-4 font-mono">£150,000</td>
                  <td className="py-2.5 px-4 font-mono">£150,000</td>
                  <td className="py-2.5 px-4 font-mono">£125,140</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Class 1 NI Main / Upper Rate</td>
                  <td className="py-2.5 px-4 font-mono">12% / 2%</td>
                  <td className="py-2.5 px-4 font-mono">13.25% → 12% / 2%</td>
                  <td className="py-2.5 px-4 font-mono">8% / 2%</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Net Pay on £35,000 (0% pension)</td>
                  <td className="py-2.5 px-4 font-mono">£27,462 / yr</td>
                  <td className="py-2.5 px-4 font-mono">£27,658 / yr</td>
                  <td className="py-2.5 px-4 font-mono">£28,720 / yr</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Net Pay on £60,000 (0% pension)</td>
                  <td className="py-2.5 px-4 font-mono">£43,532 / yr</td>
                  <td className="py-2.5 px-4 font-mono">£43,569 / yr</td>
                  <td className="py-2.5 px-4 font-mono">£45,358 / yr</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* AEO 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            PAYE Tax &amp; Take-Home Pay Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What changed between the 2021 and 2022 PAYE tax calculators?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Income tax bands stayed frozen at a £12,570 Personal Allowance and £50,270 basic-rate limit in both
                2021/22 and 2022/23. However, 2022 saw two Class 1 National Insurance shifts: a temporary 1.25% levy
                from April to November 2022 and a July threshold jump to £12,570.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do I work out take-home pay from an annual gross salary?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Deduct pension contributions first to find adjusted net income, subtract your Personal Allowance,
                apply 20% basic rate tax on the next £37,700 and 40% above that, then subtract National Insurance.
                Dividing the annual net remainder by 12 gives your monthly take-home pay.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why does the Personal Allowance shrink above £100,000?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Under UK PAYE rules, every £2 earned above £100,000 reduces the £12,570 Personal Allowance by £1. By
                £125,140, the allowance reaches zero, creating an effective 60% marginal tax rate on earnings between
                £100,000 and £125,140 unless reduced via pension contributions.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Does a pension contribution reduce both PAYE tax and National Insurance?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Standard relief-at-source and net-pay pension contributions reduce taxable income for PAYE income tax,
                saving 20% or 40% depending on your band. Salary sacrifice arrangements reduce gross contractual pay,
                additionally saving Class 1 National Insurance on the sacrificed amount.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can I customize brackets for Scottish PAYE or older tax years?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Yes. Select the Custom Tax Bands preset to edit band names, slice widths, marginal percentages, and
                currency symbols. You can model Scottish Starter, Intermediate, and Advanced bands or historical
                pre-2021 thresholds directly in the band editor.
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
            Calculations assume standard UK tax code 1257L (England, Wales, and Northern Ireland bands), Category A
            Class 1 National Insurance, and 260 working days per year for daily estimates. Verify historical 2021/22,
            2022/23, and current statutory NI tables, Scottish rates, and student loan deductions with HMRC before
            finalizing payroll filings.
          </p>
        </div>
      </div>
    </section>
  );
}
