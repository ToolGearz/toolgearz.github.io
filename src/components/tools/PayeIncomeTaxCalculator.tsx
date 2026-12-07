import React, { useState, useMemo } from 'react';

type PayFrequency = 'Annual' | 'Monthly' | 'Weekly';

interface TaxBand {
  id: string;
  label: string;
  upTo: number | null;
  rate: number;
}

interface PayePreset {
  id: string;
  label: string;
  summary: string;
  grossPay: number;
  frequency: PayFrequency;
  taxFreeAllowance: number;
  taxCode: string;
  employeeContributionRate: number;
  employeeContributionThreshold: number;
  pensionPercent: number;
  currencySymbol: string;
  bands: TaxBand[];
}

interface BandBreakdown {
  label: string;
  taxableSlice: number;
  rate: number;
  taxAmount: number;
}

const PRESETS: PayePreset[] = [
  {
    id: 'uk-2022',
    label: '2022 Standard (1257L)',
    summary: '2022/23 UK benchmark: £12,570 allowance, 20% / 40% / 45% bands',
    grossPay: 42000,
    frequency: 'Annual',
    taxFreeAllowance: 12570,
    taxCode: '1257L',
    employeeContributionRate: 13.25,
    employeeContributionThreshold: 12570,
    pensionPercent: 5,
    currencySymbol: '£',
    bands: [
      { id: 'basic', label: 'Basic Rate Band', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate Band', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate Band', upTo: null, rate: 45 },
    ],
  },
  {
    id: 'uk-2022-monthly',
    label: 'Monthly Salaried (£4,500/mo)',
    summary: 'Mid-career monthly earner with 5% workplace pension deduction',
    grossPay: 4500,
    frequency: 'Monthly',
    taxFreeAllowance: 12570,
    taxCode: '1257L',
    employeeContributionRate: 12,
    employeeContributionThreshold: 12570,
    pensionPercent: 5,
    currencySymbol: '£',
    bands: [
      { id: 'basic', label: 'Basic Rate Band', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate Band', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate Band', upTo: null, rate: 45 },
    ],
  },
  {
    id: 'higher-earner',
    label: 'High Earner (£110k)',
    summary: 'Tapered personal allowance scenario with higher-rate exposure',
    grossPay: 110000,
    frequency: 'Annual',
    taxFreeAllowance: 7570,
    taxCode: '757L',
    employeeContributionRate: 12,
    employeeContributionThreshold: 12570,
    pensionPercent: 6,
    currencySymbol: '£',
    bands: [
      { id: 'basic', label: 'Basic Rate Band', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate Band', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate Band', upTo: null, rate: 45 },
    ],
  },
  {
    id: 'weekly-contractor',
    label: 'Weekly Payroll (£720/wk)',
    summary: 'Weekly wage calculation with zero pension and standard code',
    grossPay: 720,
    frequency: 'Weekly',
    taxFreeAllowance: 12570,
    taxCode: '1257L',
    employeeContributionRate: 12,
    employeeContributionThreshold: 12570,
    pensionPercent: 0,
    currencySymbol: '£',
    bands: [
      { id: 'basic', label: 'Basic Rate Band', upTo: 37700, rate: 20 },
      { id: 'higher', label: 'Higher Rate Band', upTo: 137430, rate: 40 },
      { id: 'additional', label: 'Additional Rate Band', upTo: null, rate: 45 },
    ],
  },
];

function frequencyMultiplier(freq: PayFrequency): number {
  if (freq === 'Monthly') return 12;
  if (freq === 'Weekly') return 52;
  return 1;
}

function parseTaxCodeToAllowance(code: string): number | null {
  const clean = code.trim().toUpperCase();
  const match = clean.match(/^(\d+)[LMNTY]?$/);
  if (!match) return null;
  return Number(match[1]) * 10;
}

function formatMoney(value: number, symbol: string): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PayeIncomeTaxCalculator() {
  const [activePreset, setActivePreset] = useState<string>('uk-2022');
  const [grossPay, setGrossPay] = useState<number>(42000);
  const [frequency, setFrequency] = useState<PayFrequency>('Annual');
  const [taxCode, setTaxCode] = useState<string>('1257L');
  const [taxFreeAllowance, setTaxFreeAllowance] = useState<number>(12570);
  const [employeeContributionRate, setEmployeeContributionRate] = useState<number>(13.25);
  const [employeeContributionThreshold, setEmployeeContributionThreshold] = useState<number>(12570);
  const [pensionPercent, setPensionPercent] = useState<number>(5);
  const [currencySymbol, setCurrencySymbol] = useState<string>('£');
  const [bands, setBands] = useState<TaxBand[]>(PRESETS[0].bands);

  const applyPreset = (preset: PayePreset) => {
    setActivePreset(preset.id);
    setGrossPay(preset.grossPay);
    setFrequency(preset.frequency);
    setTaxFreeAllowance(preset.taxFreeAllowance);
    setTaxCode(preset.taxCode);
    setEmployeeContributionRate(preset.employeeContributionRate);
    setEmployeeContributionThreshold(preset.employeeContributionThreshold);
    setPensionPercent(preset.pensionPercent);
    setCurrencySymbol(preset.currencySymbol);
    setBands(preset.bands.map((b) => ({ ...b })));
  };

  const handleTaxCodeChange = (nextCode: string) => {
    setTaxCode(nextCode);
    setActivePreset('custom');
    const derived = parseTaxCodeToAllowance(nextCode);
    if (derived !== null) {
      setTaxFreeAllowance(derived);
    }
  };

  const handleBandChange = (index: number, field: 'rate' | 'upTo', raw: string) => {
    setActivePreset('custom');
    setBands((prev) =>
      prev.map((band, idx) => {
        if (idx !== index) return band;
        if (field === 'rate') {
          const val = Math.max(0, Math.min(90, Number(raw) || 0));
          return { ...band, rate: val };
        }
        const parsed = raw.trim() === '' ? null : Math.max(0, Number(raw) || 0);
        return { ...band, upTo: parsed };
      })
    );
  };

  const result = useMemo(() => {
    const mult = frequencyMultiplier(frequency);
    const annualGross = Math.max(0, grossPay) * mult;
    const annualPension = annualGross * (Math.max(0, Math.min(80, pensionPercent)) / 100);
    const grossAfterPension = Math.max(0, annualGross - annualPension);
    const allowance = Math.max(0, taxFreeAllowance);
    const taxablePayAnnual = Math.max(0, grossAfterPension - allowance);

    let remainingTaxable = taxablePayAnnual;
    let previousCeiling = 0;
    const bandBreakdowns: BandBreakdown[] = [];
    let annualPayeTax = 0;

    for (const band of bands) {
      if (remainingTaxable <= 0) {
        bandBreakdowns.push({
          label: band.label,
          taxableSlice: 0,
          rate: band.rate,
          taxAmount: 0,
        });
        continue;
      }

      let slice = remainingTaxable;
      if (band.upTo !== null) {
        const width = Math.max(0, band.upTo - previousCeiling);
        slice = Math.min(remainingTaxable, width);
        previousCeiling = Math.max(previousCeiling, band.upTo);
      }

      const taxAmount = slice * (band.rate / 100);
      annualPayeTax += taxAmount;
      remainingTaxable -= slice;

      bandBreakdowns.push({
        label: band.label,
        taxableSlice: slice,
        rate: band.rate,
        taxAmount,
      });
    }

    const contribBase = Math.max(0, annualGross - Math.max(0, employeeContributionThreshold));
    const annualEmployeeContribution = contribBase * (Math.max(0, employeeContributionRate) / 100);

    const totalAnnualDeductions = annualPayeTax + annualEmployeeContribution + annualPension;
    const annualNetPay = Math.max(0, annualGross - totalAnnualDeductions);

    const effectiveTaxRate = annualGross > 0 ? (annualPayeTax / annualGross) * 100 : 0;
    const totalDeductionRate = annualGross > 0 ? (totalAnnualDeductions / annualGross) * 100 : 0;

    return {
      mult,
      annualGross,
      annualPension,
      taxablePayAnnual,
      annualPayeTax,
      annualEmployeeContribution,
      totalAnnualDeductions,
      annualNetPay,
      periodGross: annualGross / mult,
      periodTaxable: taxablePayAnnual / mult,
      periodPayeTax: annualPayeTax / mult,
      periodEmployeeContribution: annualEmployeeContribution / mult,
      periodPension: annualPension / mult,
      periodDeductions: totalAnnualDeductions / mult,
      periodNetPay: annualNetPay / mult,
      monthlyNetPay: annualNetPay / 12,
      weeklyNetPay: annualNetPay / 52,
      effectiveTaxRate,
      totalDeductionRate,
      bandBreakdowns,
    };
  }, [
    grossPay,
    frequency,
    taxFreeAllowance,
    employeeContributionRate,
    employeeContributionThreshold,
    pensionPercent,
    bands,
  ]);

  const netPct = result.annualGross > 0 ? (result.annualNetPay / result.annualGross) * 100 : 100;
  const payePct = result.annualGross > 0 ? (result.annualPayeTax / result.annualGross) * 100 : 0;
  const contribPct =
    result.annualGross > 0 ? (result.annualEmployeeContribution / result.annualGross) * 100 : 0;
  const pensionPctBar =
    result.annualGross > 0 ? (result.annualPension / result.annualGross) * 100 : 0;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              PAYE Tax & Take-Home Pay Configuration
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a 2022 benchmark preset or customize tax code, employee contributions, and band thresholds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(PRESETS[0])}
            className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset to 2022 Default
          </button>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Scenario Presets</div>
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
          <div className="space-y-5 lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="paye-gross" className="block text-xs font-medium text-slate-700">
                  Gross Pay ({frequency})
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900">
                  <select
                    aria-label="Currency symbol"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="border-r border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-700 rounded-l-lg focus:outline-none"
                  >
                    <option value="£">£</option>
                    <option value="$">$</option>
                    <option value="€">€</option>
                    <option value="R">R</option>
                    <option value="NZ$">NZ$</option>
                  </select>
                  <input
                    id="paye-gross"
                    type="number"
                    min={0}
                    step={100}
                    value={grossPay}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setGrossPay(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none rounded-r-lg"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">Pay Frequency</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['Annual', 'Monthly', 'Weekly'] as PayFrequency[]).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => {
                        setActivePreset('custom');
                        setFrequency(freq);
                      }}
                      className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        frequency === freq
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="paye-code" className="block text-xs font-medium text-slate-700">
                  Tax Code (Auto-updates Allowance)
                </label>
                <input
                  id="paye-code"
                  type="text"
                  value={taxCode}
                  onChange={(e) => handleTaxCodeChange(e.target.value)}
                  placeholder="e.g. 1257L"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="paye-allowance" className="block text-xs font-medium text-slate-700">
                  Annual Tax-Free Allowance ({currencySymbol})
                </label>
                <input
                  id="paye-allowance"
                  type="number"
                  min={0}
                  step={10}
                  value={taxFreeAllowance}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setTaxFreeAllowance(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="paye-contrib-rate" className="block text-xs font-medium text-slate-700">
                  NI / Contrib Rate (%)
                </label>
                <input
                  id="paye-contrib-rate"
                  type="number"
                  min={0}
                  max={50}
                  step={0.25}
                  value={employeeContributionRate}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setEmployeeContributionRate(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="paye-contrib-threshold" className="block text-xs font-medium text-slate-700">
                  Contrib Threshold ({currencySymbol})
                </label>
                <input
                  id="paye-contrib-threshold"
                  type="number"
                  min={0}
                  step={100}
                  value={employeeContributionThreshold}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setEmployeeContributionThreshold(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="paye-pension" className="block text-xs font-medium text-slate-700">
                  Pre-Tax Pension (%)
                </label>
                <input
                  id="paye-pension"
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={pensionPercent}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setPensionPercent(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Editable Marginal Tax Bands (Applied to Taxable Income)
                </span>
                <span className="text-xs text-slate-500">Annual ceilings</span>
              </div>
              <div className="space-y-2">
                {bands.map((band, idx) => (
                  <div key={band.id} className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-xs text-slate-600 truncate">{band.label}</span>
                    <div className="col-span-4">
                      <input
                        type="number"
                        aria-label={`${band.label} ceiling`}
                        placeholder="No cap"
                        value={band.upTo === null ? '' : band.upTo}
                        disabled={idx === bands.length - 1}
                        onChange={(e) => handleBandChange(idx, 'upTo', e.target.value)}
                        className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        aria-label={`${band.label} rate percent`}
                        min={0}
                        max={90}
                        step={0.5}
                        value={band.rate}
                        onChange={(e) => handleBandChange(idx, 'rate', e.target.value)}
                        className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-6">
            <div>
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Net Take-Home Pay ({frequency})
                  </div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {formatMoney(result.periodNetPay, currencySymbol)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Effective PAYE Rate</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-emerald-700">
                    {result.effectiveTaxRate.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Taxable Pay ({frequency})</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {formatMoney(result.periodTaxable, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">PAYE Tax ({frequency})</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-amber-700">
                    {formatMoney(result.periodPayeTax, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Deductions</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-rose-700">
                    {formatMoney(result.periodDeductions, currencySymbol)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Gross Pay Allocation</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {netPct.toFixed(1)}% retained
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${Math.max(0, netPct)}%` }}
                    className="bg-emerald-600 transition-all duration-200"
                    title={`Net Take-Home: ${netPct.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${Math.max(0, payePct)}%` }}
                    className="bg-amber-500 transition-all duration-200"
                    title={`PAYE Income Tax: ${payePct.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${Math.max(0, contribPct)}%` }}
                    className="bg-sky-600 transition-all duration-200"
                    title={`Employee Contributions: ${contribPct.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${Math.max(0, pensionPctBar)}%` }}
                    className="bg-slate-500 transition-all duration-200"
                    title={`Pension: ${pensionPctBar.toFixed(1)}%`}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs text-slate-600 sm:grid-cols-4">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                    <span>Net ({netPct.toFixed(1)}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />
                    <span>PAYE ({payePct.toFixed(1)}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-600" />
                    <span>NI/Contrib ({contribPct.toFixed(1)}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-500" />
                    <span>Pension ({pensionPctBar.toFixed(1)}%)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4">
                <div className="mb-2 text-xs font-semibold text-slate-700">
                  Annual Marginal Band Breakdown
                </div>
                <div className="space-y-1.5 text-xs">
                  {result.bandBreakdowns.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between text-slate-600"
                    >
                      <span>
                        {item.label} ({item.rate}%)
                      </span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatMoney(item.taxAmount, currencySymbol)} on{' '}
                        {formatMoney(item.taxableSlice, currencySymbol)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 font-medium text-slate-800">
                    <span>Employee NI / Payroll Contribution</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(result.annualEmployeeContribution, currencySymbol)}/yr
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Annual Net</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {formatMoney(result.annualNetPay, currencySymbol)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Monthly Net</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {formatMoney(result.monthlyNetPay, currencySymbol)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Weekly Net</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {formatMoney(result.weeklyNetPay, currencySymbol)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is a PAYE Calculator and How Is PAYE Tax Calculated?
          </h2>
          <p className="text-base text-slate-700">
            A Pay-As-You-Earn (PAYE) calculator determines your net take-home pay by subtracting
            pre-tax pension deductions, your annual tax-free allowance, marginal income tax bands,
            and employee payroll contributions from gross salary. Using the 2022 standard benchmark,
            taxable income equals gross pay minus pension contributions and the personal allowance,
            and each slice of taxable pay is taxed progressively across basic, higher, and
            additional rate brackets.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            Taxable Pay = max(0, Annual Gross − Pre-Tax Pension − Tax-Free Allowance) | Net Pay =
            Annual Gross − PAYE Income Tax − Employee Contributions − Pre-Tax Pension
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How the PAYE Calculation Works Step by Step
          </h2>
          <p>
            Payroll withholding under a PAYE system spreads your annual tax liability evenly across
            your paydays so you do not face a large lump-sum bill at the end of the tax year. Whether
            you are verifying an older payslip with a <strong>paye calculator 2022</strong> setup
            or modeling a salary offer under custom marginal brackets, the calculation follows five
            deterministic steps.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Annualize Gross Pay and Deduct Pre-Tax Pension
          </h3>
          <p>
            When you enter a monthly or weekly salary, the calculator converts that figure into an
            annualized equivalent by multiplying monthly pay by 12 or weekly pay by 52. Next, any
            salary-sacrifice or net-pay workplace pension percentage is deducted from gross
            earnings. Because qualifying pension contributions reduce your taxable income before tax
            brackets are applied, contributing to a pension lowers your marginal PAYE tax bill
            immediately rather than waiting for a year-end rebate.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Apply Your Tax Code and Tax-Free Personal Allowance
          </h3>
          <p>
            In UK-style PAYE systems, a tax code such as <span className="font-mono">1257L</span>{' '}
            encodes your annual tax-free personal allowance by dropping the trailing letter and
            multiplying the digits by ten—yielding £12,570 for 2022/23. Under-payments, taxable
            benefits in kind, or personal allowance tapering above £100,000 change this number.
            Entering a valid code updates your allowance automatically, or you can override the
            allowance directly for non-UK jurisdictions such as Ireland, New Zealand, or South
            Africa.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Slice Taxable Pay Through Marginal Tax Bands
          </h3>
          <p>
            Income tax is progressive, meaning a higher rate never applies to your entire income.
            The first slice of taxable pay up to the basic rate ceiling (such as £37,700 in 2022)
            is taxed at the basic rate (20%). Only taxable income above £37,700 up to the higher
            ceiling is taxed at 40%, and only income beyond that ceiling faces the 45% additional
            rate.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 4: Compute Employee Payroll Contributions and Net Take-Home Pay
          </h3>
          <p>
            Separate from income tax, most PAYE systems collect employee social insurance—such as UK
            National Insurance (which stood at 13.25% above £12,570 during the mid-2022 Health and
            Social Care Levy period before reverting to 12% in November 2022). Subtracting income
            tax, employee contributions, and pension from annualized gross pay reveals your true
            annual, monthly, and weekly take-home pay.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Real-World PAYE Examples
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Early-Career Salaried Employee (£28,000 Annual, 0% Pension)
          </h3>
          <p>
            Consider an employee earning £28,000 per year on tax code{' '}
            <span className="font-mono">1257L</span> with no pension deduction and a 12% employee
            contribution rate above £12,570. Subtracting the £12,570 allowance leaves £15,430 of
            taxable pay. Because £15,430 sits entirely within the £37,700 basic rate band, PAYE
            income tax is 20% of £15,430, or £3,086.00 per year. Employee contributions equal 12% of
            (£28,000 − £12,570), which is £1,851.60. Total deductions equal £4,937.60, delivering an
            annual net pay of £23,062.40 (£1,921.87 per month).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Mid-Career Professional (£42,000 Annual, 5% Pension, 2022 Benchmark)
          </h3>
          <p>
            At £42,000 annual gross pay with a 5% pre-tax pension (£2,100), adjusted gross income
            drops to £39,900. Subtracting the £12,570 personal allowance gives £27,330 of taxable
            income—still within the basic band—producing £5,466.00 in annual PAYE income tax. Under
            the 2022 13.25% National Insurance rate above £12,570, employee contributions on the
            full £29,430 excess equal £3,899.48. Combining £5,466.00 tax, £3,899.48 contributions,
            and £2,100.00 pension yields £11,465.48 in total deductions and £30,534.52 in annual
            take-home pay (£2,544.54 monthly).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Higher-Rate Earner (£110,000 Annual, Tapered Allowance, 6% Pension)
          </h3>
          <p>
            In standard UK rules, every £2 earned above £100,000 reduces the £12,570 personal
            allowance by £1. An individual with a £7,570 tapered allowance (tax code{' '}
            <span className="font-mono">757L</span>) earning £110,000 with a 6% pension (£6,600) has
            £95,830 of taxable pay (£110,000 − £6,600 − £7,570). The first £37,700 is taxed at 20%
            (£7,540.00), and the remaining £58,130 is taxed at 40% (£23,252.00), totaling £30,792.00
            in PAYE tax. Adding 12% employee contributions on earnings above £12,570 (£11,691.60)
            and £6,600 pension brings net take-home pay to £60,916.40 per year.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            2022/23 PAYE Tax Band & Payroll Reference Table
          </h2>
          <p>
            The reference table below summarizes standard 2022/23 UK-style PAYE thresholds and
            statutory deduction rules alongside how marginal rates affect common annual salary
            tiers. Use these exact figures to cross-check historical 2022 payslips or configure the
            editable bands above.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Tax Band / Deduction Rule</th>
                  <th className="px-4 py-3">2022 Taxable Slice</th>
                  <th className="px-4 py-3 text-right">Marginal Rate</th>
                  <th className="px-4 py-3 text-right">Max Tax in Band</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Personal Allowance (1257L)</td>
                  <td className="px-4 py-3">£0 to £12,570 gross</td>
                  <td className="px-4 py-3 text-right">0.0%</td>
                  <td className="px-4 py-3 text-right">£0.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Basic Rate Band</td>
                  <td className="px-4 py-3">£1 to £37,700 taxable</td>
                  <td className="px-4 py-3 text-right">20.0%</td>
                  <td className="px-4 py-3 text-right">£7,540.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Higher Rate Band</td>
                  <td className="px-4 py-3">£37,701 to £137,430 taxable</td>
                  <td className="px-4 py-3 text-right">40.0%</td>
                  <td className="px-4 py-3 text-right">£39,892.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Additional Rate Band</td>
                  <td className="px-4 py-3">Over £137,430 taxable</td>
                  <td className="px-4 py-3 text-right">45.0%</td>
                  <td className="px-4 py-3 text-right">Uncapped</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">2022 NI Levy (Apr–Oct 2022)</td>
                  <td className="px-4 py-3">Above £12,570 (from Jul 2022)</td>
                  <td className="px-4 py-3 text-right">13.25%</td>
                  <td className="px-4 py-3 text-right">Upper cap 3.25%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common PAYE Mistakes, Optimization Tips & Verification Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Confusing Marginal Rates with Effective Tax Rates
          </h3>
          <p>
            A frequent mistake when reading a paye calculator 2022 breakdown is assuming that
            crossing into the 40% higher rate bracket causes all income to be taxed at 40%. In
            reality, only the pounds earned above the threshold face the higher rate. Someone earning
            £55,000 pays an effective income tax rate near 17.2%, even though their marginal tax rate
            is 40%. Always inspect both figures before evaluating overtime or a bonus.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Ignoring Emergency Tax Codes (BR, 0T, or W1/M1)
          </h3>
          <p>
            If you start a new job without a P45, payroll software may assign an emergency code such
            as <span className="font-mono">0T</span> (zero tax-free allowance) or{' '}
            <span className="font-mono">BR</span> (flat 20% basic rate on every pound). If your
            payslip shows unusually high PAYE deductions, test <span className="font-mono">0</span>{' '}
            in the allowance input above to verify whether an emergency code was applied, then
            contact your tax authority to issue a cumulative code update.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Verifying Official 2022 Mid-Year Threshold Shifts
          </h3>
          <p>
            The 2022/23 tax year was unique because the National Insurance primary threshold moved
            from £9,880 to £12,570 in July 2022, and the 1.25% Health and Social Care Levy applied
            from April through early November 2022 before reversing. When reconciling full-year
            2022/23 P60 totals, use blended rates or adjust the contribution rate and threshold
            inputs directly to match the exact month of your payslip.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the PAYE Calculator 2022
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How do I read a 1257L tax code in a PAYE calculator 2022?
            </h3>
            <p className="mt-1 text-sm">
              Drop the trailing letter from 1257L and multiply the remaining digits by 10 to obtain
              your £12,570 annual tax-free personal allowance. The letter L indicates eligibility for
              the standard tax-free allowance. Payroll divides £12,570 by 12 (£1,047.50 per month)
              or by 52 (£241.73 per week) so your tax-free buffer applies evenly to each paycheck.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. Why did 2022 PAYE deductions change mid-year in July and November?
            </h3>
            <p className="mt-1 text-sm">
              In April 2022, employee National Insurance increased by 1.25 percentage points to
              13.25%. In July 2022, the starting threshold rose from £9,880 to £12,570 to align with
              the personal allowance. Then in November 2022, the 1.25% levy was repealed, lowering
              the main contribution rate back to 12%. Adjusting those two inputs lets you match any
              specific 2022 pay period.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Do pension contributions reduce both PAYE income tax and National Insurance?
            </h3>
            <p className="mt-1 text-sm">
              Under a net-pay or relief-at-source pension arrangement, pension contributions reduce
              income tax liability, while salary sacrifice arrangements reduce both income tax and
              employee National Insurance contributions because your contractual gross pay is lowered
              before statutory deductions are calculated. Always confirm which pension method your
              employer payroll uses before comparing payslips.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Can I use this PAYE calculator for Ireland, New Zealand, or South Africa?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Because the currency symbol, tax-free allowance, employee contribution rate, and
              marginal tax bands are fully editable, you can enter Irish PAYE/USC rates, New Zealand
              PAYE brackets, or South African SARS marginal brackets. Simply set the allowance to
              zero if your jurisdiction uses post-tax credits instead of an upfront tax-free
              allowance.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. What happens to my personal allowance if I earn over £100,000?
            </h3>
            <p className="mt-1 text-sm">
              In the UK PAYE system, your £12,570 personal allowance decreases by £1 for every £2 of
              adjusted net income above £100,000, dropping to zero at £125,140. This creates an
              effective 60% marginal tax zone between £100,000 and £125,140. Entering your reduced
              tax code—such as 757L at £110,000—models that taper accurately.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Why is my actual payslip slightly different from an annualized estimate?
            </h3>
            <p className="mt-1 text-sm">
              Real-world payslips may include student loan repayments, taxable benefits like health
              insurance, charitable payroll giving, or cumulative year-to-date adjustments after a
              mid-year raise or bonus. Additionally, National Insurance is calculated per pay period
              rather than cumulatively for standard employees, whereas PAYE income tax adjusts
              cumulatively across the tax year.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. How do I convert an annual net salary estimate to weekly or monthly pay?
            </h3>
            <p className="mt-1 text-sm">
              Divide annual net pay by 12 for calendar-month payroll, or by 52 for weekly payroll
              (52.14 in leap-adjusted payroll software). Four-weekly payroll divides annual totals
              by 13 rather than 12. The summary bar at the bottom of the calculator automatically
              shows annual, monthly, and weekly net equivalents side by side.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
