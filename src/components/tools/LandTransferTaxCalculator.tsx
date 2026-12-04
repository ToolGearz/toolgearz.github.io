import React, { useMemo, useState } from 'react';

interface TaxTier {
  id: string;
  label: string;
  upTo: number | null;
  rate: number;
}

interface RegionPreset {
  id: string;
  name: string;
  currency: string;
  mode: 'tiered' | 'flat';
  flatRate: number;
  defaultPrice: number;
  defaultFthb: boolean;
  fthbMaxRebate: number;
  tiers: TaxTier[];
  note: string;
}

const REGION_PRESETS: RegionPreset[] = [
  {
    id: 'ontario-fthb',
    name: 'First-Time Buyer (Ontario)',
    currency: '$',
    mode: 'tiered',
    flatRate: 1.5,
    defaultPrice: 650000,
    defaultFthb: true,
    fthbMaxRebate: 4000,
    tiers: [
      { id: 't1', label: 'First $55,000', upTo: 55000, rate: 0.5 },
      { id: 't2', label: '$55,001 – $250,000', upTo: 250000, rate: 1.0 },
      { id: 't3', label: '$250,001 – $400,000', upTo: 400000, rate: 1.5 },
      { id: 't4', label: '$400,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't5', label: 'Over $2,000,000', upTo: null, rate: 2.5 },
    ],
    note: 'Ontario provincial marginal land transfer tax tiers with up to a $4,000 First-Time Homebuyer rebate.',
  },
  {
    id: 'ontario-std',
    name: 'Standard Transfer (Ontario)',
    currency: '$',
    mode: 'tiered',
    flatRate: 1.5,
    defaultPrice: 650000,
    defaultFthb: false,
    fthbMaxRebate: 4000,
    tiers: [
      { id: 't1', label: 'First $55,000', upTo: 55000, rate: 0.5 },
      { id: 't2', label: '$55,001 – $250,000', upTo: 250000, rate: 1.0 },
      { id: 't3', label: '$250,001 – $400,000', upTo: 400000, rate: 1.5 },
      { id: 't4', label: '$400,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't5', label: 'Over $2,000,000', upTo: null, rate: 2.5 },
    ],
    note: 'Standard repeat-buyer Ontario provincial land transfer tax calculation with zero buyer rebate.',
  },
  {
    id: 'toronto',
    name: 'Toronto (Prov. + Municipal)',
    currency: '$',
    mode: 'tiered',
    flatRate: 3.0,
    defaultPrice: 850000,
    defaultFthb: false,
    fthbMaxRebate: 8475,
    tiers: [
      { id: 't1', label: 'First $55,000 (Combined)', upTo: 55000, rate: 1.0 },
      { id: 't2', label: '$55,001 – $250,000 (Combined)', upTo: 250000, rate: 2.0 },
      { id: 't3', label: '$250,001 – $400,000 (Combined)', upTo: 400000, rate: 3.0 },
      { id: 't4', label: '$400,001 – $2,000,000 (Combined)', upTo: 2000000, rate: 4.0 },
      { id: 't5', label: 'Over $2,000,000 (Combined)', upTo: null, rate: 5.0 },
    ],
    note: 'Combines Ontario provincial and Toronto municipal residential LTT brackets ($8,475 max FTHB rebate).',
  },
  {
    id: 'bc',
    name: 'BC Property Transfer Tax',
    currency: '$',
    mode: 'tiered',
    flatRate: 2.0,
    defaultPrice: 750000,
    defaultFthb: false,
    fthbMaxRebate: 8000,
    tiers: [
      { id: 't1', label: 'First $200,000', upTo: 200000, rate: 1.0 },
      { id: 't2', label: '$200,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't3', label: '$2,000,001 – $3,000,000', upTo: 3000000, rate: 3.0 },
      { id: 't4', label: 'Over $3,000,000', upTo: null, rate: 5.0 },
    ],
    note: 'British Columbia Property Transfer Tax brackets (1% / 2% / 3% / 5% above $3M) with customizable FTHB exemption.',
  },
];

const QUICK_PRICES = [350000, 550000, 750000, 1100000, 2250000];

export default function LandTransferTaxCalculator() {
  const [presetId, setPresetId] = useState<string>('ontario-fthb');
  const [purchasePrice, setPurchasePrice] = useState<number>(650000);
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState<boolean>(true);
  const [calcMode, setCalcMode] = useState<'tiered' | 'flat'>('tiered');
  const [flatRatePct, setFlatRatePct] = useState<number>(1.5);
  const [fthbMaxRebate, setFthbMaxRebate] = useState<number>(4000);
  const [currency, setCurrency] = useState<string>('$');
  const [tiers, setTiers] = useState<TaxTier[]>(REGION_PRESETS[0].tiers);
  const [copied, setCopied] = useState<boolean>(false);

  const activePreset = useMemo(
    () => REGION_PRESETS.find((p) => p.id === presetId) ?? REGION_PRESETS[0],
    [presetId]
  );

  const applyPreset = (id: string) => {
    const found = REGION_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(found.id);
    setCurrency(found.currency);
    setCalcMode(found.mode);
    setFlatRatePct(found.flatRate);
    setPurchasePrice(found.defaultPrice);
    setIsFirstTimeBuyer(found.defaultFthb);
    setFthbMaxRebate(found.fthbMaxRebate);
    setTiers(found.tiers.map((t) => ({ ...t })));
  };

  const handleReset = () => {
    applyPreset('ontario-fthb');
    setCopied(false);
  };

  const updateTier = (index: number, field: 'upTo' | 'rate', value: string) => {
    setPresetId('custom');
    setTiers((prev) =>
      prev.map((t, idx) => {
        if (idx !== index) return t;
        if (field === 'upTo') {
          if (t.upTo === null) return t;
          return { ...t, upTo: Math.max(0, Number(value) || 0) };
        }
        return { ...t, rate: Math.min(100, Math.max(0, Number(value) || 0)) };
      })
    );
  };

  const result = useMemo(() => {
    const safePrice = Math.max(0, Number.isFinite(purchasePrice) ? purchasePrice : 0);

    if (calcMode === 'flat') {
      const safeRate = Math.min(100, Math.max(0, Number.isFinite(flatRatePct) ? flatRatePct : 0));
      const grossTax = safePrice * (safeRate / 100);
      const rebate = isFirstTimeBuyer ? Math.min(grossTax, Math.max(0, fthbMaxRebate)) : 0;
      const netTax = Math.max(0, grossTax - rebate);
      const effectiveRate = safePrice > 0 ? (netTax / safePrice) * 100 : 0;
      const netSharePct = grossTax > 0 ? (netTax / grossTax) * 100 : 100;
      const rebateSharePct = grossTax > 0 ? (rebate / grossTax) * 100 : 0;

      return {
        safePrice,
        grossTax,
        rebate,
        netTax,
        effectiveRate,
        topMarginalRate: safeRate,
        netSharePct,
        rebateSharePct,
        breakdown: [
          {
            id: 'flat',
            label: `Flat Transfer Rate (${safeRate}%)`,
            taxablePortion: safePrice,
            rate: safeRate,
            taxAmount: grossTax,
          },
        ],
      };
    }

    let prevCeiling = 0;
    let grossTax = 0;
    let topMarginalRate = tiers[0]?.rate ?? 0;

    const breakdown = tiers.map((tier) => {
      const ceiling = tier.upTo === null ? Infinity : Math.max(prevCeiling, tier.upTo);
      const taxablePortion =
        safePrice > prevCeiling ? Math.min(safePrice, ceiling) - prevCeiling : 0;
      const taxAmount = taxablePortion * (tier.rate / 100);
      grossTax += taxAmount;
      if (taxablePortion > 0) topMarginalRate = tier.rate;
      prevCeiling = ceiling;
      return {
        id: tier.id,
        label: tier.label,
        taxablePortion,
        rate: tier.rate,
        taxAmount,
      };
    });

    const rebate = isFirstTimeBuyer ? Math.min(grossTax, Math.max(0, fthbMaxRebate)) : 0;
    const netTax = Math.max(0, grossTax - rebate);
    const effectiveRate = safePrice > 0 ? (netTax / safePrice) * 100 : 0;
    const netSharePct = grossTax > 0 ? (netTax / grossTax) * 100 : 100;
    const rebateSharePct = grossTax > 0 ? (rebate / grossTax) * 100 : 0;

    return {
      safePrice,
      grossTax,
      rebate,
      netTax,
      effectiveRate,
      topMarginalRate,
      netSharePct,
      rebateSharePct,
      breakdown,
    };
  }, [purchasePrice, calcMode, flatRatePct, tiers, isFirstTimeBuyer, fthbMaxRebate]);

  const fmt = (v: number) =>
    `${currency}${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const fmtWhole = (v: number) => `${currency}${Math.round(v).toLocaleString('en-US')}`;

  const handleCopySummary = async () => {
    const summary = [
      `Land Transfer Tax Summary (${presetId === 'custom' ? 'Custom Brackets' : activePreset.name})`,
      `Purchase Price: ${fmtWhole(result.safePrice)}`,
      `Gross Land Transfer Tax: ${fmt(result.grossTax)}`,
      `First-Time Buyer Rebate: -${fmt(result.rebate)}`,
      `Net Land Transfer Tax Payable: ${fmt(result.netTax)}`,
      `Effective Transfer Tax Rate: ${result.effectiveRate.toFixed(2)}%`,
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
            Property Closing Cost Estimator · Marginal Brackets &amp; Buyer Rebates
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Land Transfer Tax Calculator
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setCalcMode('tiered')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                calcMode === 'tiered' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Marginal Tiers
            </button>
            <button
              type="button"
              onClick={() => setCalcMode('flat')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                calcMode === 'flat' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flat % Rate
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SXO: One-Click Scenario Presets Bar */}
      <div className="mt-6">
        <span className="block text-xs font-semibold text-slate-700 mb-2">
          One-Click Property Transfer Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`px-3 py-2.5 text-left rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                presetId === preset.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{preset.name}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">
          {presetId === 'custom'
            ? 'Using customized marginal bracket thresholds and rates.'
            : activePreset.note}
        </p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <label htmlFor="ltt-price" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Property Purchase Price
            </label>
            <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
              <span className="pl-3.5 pr-2 text-sm font-mono font-semibold text-slate-500 select-none">
                {currency}
              </span>
              <input
                id="ltt-price"
                type="number"
                min={0}
                step={5000}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value)))}
                className="w-full py-2.5 pr-3.5 text-base font-mono tabular-nums bg-transparent focus:outline-none"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Enter total agreed purchase price on your property contract.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_PRICES.map((price) => (
                <button
                  key={price}
                  type="button"
                  onClick={() => setPurchasePrice(price)}
                  className="px-2.5 py-1 text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {fmtWhole(price)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Buyer Eligibility</label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setIsFirstTimeBuyer(false)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    !isFirstTimeBuyer ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setIsFirstTimeBuyer(true)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    isFirstTimeBuyer ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  First-Time Buyer
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="ltt-rebate" className="block text-xs font-semibold text-slate-700 mb-1">
                Max First-Time Rebate
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500">{currency}</span>
                <input
                  id="ltt-rebate"
                  type="number"
                  min={0}
                  step={100}
                  disabled={!isFirstTimeBuyer}
                  value={fthbMaxRebate}
                  onChange={(e) => setFthbMaxRebate(Math.max(0, Number(e.target.value)))}
                  className="w-full py-2 pr-3 text-sm font-mono tabular-nums bg-transparent disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {calcMode === 'flat' ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="ltt-flat" className="block text-xs font-semibold text-slate-700 mb-1">
                  Flat Transfer Tax Rate
                </label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    id="ltt-flat"
                    type="number"
                    min={0}
                    max={50}
                    step={0.1}
                    value={flatRatePct}
                    onChange={(e) => setFlatRatePct(Math.max(0, Number(e.target.value)))}
                    className="w-full py-2 pl-3 pr-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-3 text-xs font-mono text-slate-500">%</span>
                </div>
              </div>
              <div>
                <label htmlFor="ltt-currency" className="block text-xs font-semibold text-slate-700 mb-1">
                  Currency
                </label>
                <select
                  id="ltt-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="$">CAD / USD ($)</option>
                  <option value="£">GBP (£)</option>
                  <option value="€">EUR (€)</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Marginal Bracket Ceilings &amp; Rates
                </span>
                <span className="text-xs text-slate-500">Editable</span>
              </div>
              <div className="space-y-2">
                {tiers.map((tier, idx) => (
                  <div key={tier.id} className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-5 text-xs text-slate-700 truncate">{tier.label}</span>
                    <div className="col-span-4">
                      {tier.upTo === null ? (
                        <span className="block px-2.5 py-1.5 text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-md">
                          No upper cap
                        </span>
                      ) : (
                        <input
                          type="number"
                          aria-label={`Tier ${idx + 1} upper ceiling`}
                          min={0}
                          step={10000}
                          value={tier.upTo}
                          onChange={(e) => updateTier(idx, 'upTo', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                        />
                      )}
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        aria-label={`Tier ${idx + 1} percentage`}
                        min={0}
                        max={50}
                        step={0.1}
                        value={tier.rate}
                        onChange={(e) => updateTier(idx, 'rate', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Hero Card, Mini-Cards, Visual Split, Step Trace, Actions */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <p className="text-xs font-medium text-slate-300">
              Net Land Transfer Tax Payable at Closing
            </p>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {fmt(result.netTax)}
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              Effective Rate: {result.effectiveRate.toFixed(2)}% of {fmtWhole(result.safePrice)} purchase price
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Gross Tax</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {fmt(result.grossTax)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Buyer Rebate</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-emerald-700">
                -{fmt(result.rebate)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Effective Rate</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {result.effectiveRate.toFixed(2)}%
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Top Tier Hit</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {result.topMarginalRate.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Visual Breakdown Bar */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>Gross Tax Allocation: Net Payable vs. Rebate Saved</span>
              <span className="font-mono tabular-nums text-slate-500">Gross: {fmt(result.grossTax)}</span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div
                style={{ width: `${result.netSharePct}%` }}
                className="bg-slate-800 h-full transition-all duration-200"
              />
              <div
                style={{ width: `${result.rebateSharePct}%` }}
                className="bg-emerald-600 h-full transition-all duration-200"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-800 inline-block" />
                  Net Tax Due
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {result.netSharePct.toFixed(1)}% ({fmt(result.netTax)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  Rebate Saved
                </span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {result.rebateSharePct.toFixed(1)}% ({fmt(result.rebate)})
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Step-by-Step Marginal Bracket Trace
            </span>
            <ol className="space-y-1 text-xs font-mono tabular-nums text-slate-700">
              {result.breakdown
                .filter((b) => b.taxablePortion > 0)
                .map((b, i) => (
                  <li key={b.id}>
                    {i + 1}. {b.label}: {fmtWhole(b.taxablePortion)} × {b.rate}% ={' '}
                    <span className="font-semibold text-slate-900">{fmt(b.taxAmount)}</span>
                  </li>
                ))}
              <li className="pt-1 border-t border-slate-200">
                Gross Tax = {fmt(result.grossTax)} − Rebate {fmt(result.rebate)} ={' '}
                <span className="font-semibold text-slate-900">{fmt(result.netTax)}</span>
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
            Quick Answer &amp; Formula: Land Transfer Tax Calculation
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            Land transfer tax is calculated progressively across marginal property value brackets rather than applying
            one flat rate to the full price. Multiply each price slice inside a bracket by its percentage rate, sum
            the bracket amounts into gross transfer tax, and subtract any eligible first-time homebuyer rebate.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: Net Land Transfer Tax = ∑(Price Sliceᵢ × Bracket Rateᵢ) − min(Gross Tax, Max FTHB Rebate)
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Land Transfer Tax Brackets &amp; Rebate Comparison Table
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Jurisdiction / Preset</th>
                  <th className="py-3 px-4 font-semibold">Marginal Rate Tiers</th>
                  <th className="py-3 px-4 font-semibold">Max First-Time Rebate</th>
                  <th className="py-3 px-4 font-semibold">Tax on $650,000 (Standard)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Ontario Provincial LTT</td>
                  <td className="py-2.5 px-4 font-mono">0.5% – 2.5%</td>
                  <td className="py-2.5 px-4 font-mono">$4,000</td>
                  <td className="py-2.5 px-4 font-mono">$9,475.00</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Toronto Combined LTT</td>
                  <td className="py-2.5 px-4 font-mono">1.0% – 5.0%</td>
                  <td className="py-2.5 px-4 font-mono">$8,475</td>
                  <td className="py-2.5 px-4 font-mono">$18,950.00</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">British Columbia PTT</td>
                  <td className="py-2.5 px-4 font-mono">1.0% – 5.0%</td>
                  <td className="py-2.5 px-4 font-mono">Up to $8,000</td>
                  <td className="py-2.5 px-4 font-mono">$11,000.00</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Custom Flat 1.5% Rate</td>
                  <td className="py-2.5 px-4 font-mono">1.5% flat</td>
                  <td className="py-2.5 px-4 font-mono">Custom</td>
                  <td className="py-2.5 px-4 font-mono">$9,750.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Land Transfer Tax Calculator FAQs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Are land transfer tax rates applied marginally or to the whole price?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Most regional systems—including Ontario, Toronto, and British Columbia—apply marginal tax tiers like
                income tax brackets. Only the slice of the purchase price within each bracket is multiplied by that
                tier&apos;s rate, avoiding sudden tax jumps at threshold boundaries.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Who qualifies for the first-time homebuyer land transfer tax rebate?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Buyers generally must be 18 or older, occupy the property as their principal residence within nine
                months of closing, and never have owned an eligible residential property anywhere in the world.
                Co-buying with a non-first-time spouse typically prorates the rebate.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why do Toronto homebuyers pay double the Ontario land transfer tax?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Homes purchased within Toronto city limits incur both the Ontario provincial land transfer tax and a
                separate Toronto municipal land transfer tax. Together they double standard closing tax, though eligible
                first-time buyers receive combined rebates up to $8,475.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Can land transfer tax be added to my mortgage principal?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                No. Land transfer tax is a mandatory closing disbursement paid in cash on title transfer day and cannot
                be rolled into a standard residential mortgage. Budgeting 1.5% to 4% of the purchase price for closing
                costs protects your cash reserves.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How can I use this calculator for US states or UK stamp duty?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Switch to Flat % Rate mode for jurisdictions charging a single transfer percentage, or edit the marginal
                tier ceilings, rates, and currency symbol (£ or €) to mirror local stamp duty or deed recording tax
                schedules.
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
            Calculations cover standard residential owner-occupied transfers and do not include non-resident
            speculation surtaxes (NRST), Toronto luxury residential rates above $3M, or legal/title insurance fees.
            Verify final closing adjustments with your real estate lawyer or provincial revenue portal.
          </p>
        </div>
      </div>
    </section>
  );
}
