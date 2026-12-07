import React, { useState, useMemo } from 'react';

type TaxModelMode = 'tiered' | 'flat';

interface TaxTier {
  id: string;
  label: string;
  upTo: number | null;
  rate: number;
}

interface TransferPreset {
  id: string;
  label: string;
  summary: string;
  purchasePrice: number;
  isFirstTimeBuyer: boolean;
  maxRebate: number;
  mode: TaxModelMode;
  flatRate: number;
  downPaymentPercent: number;
  currencySymbol: string;
  tiers: TaxTier[];
}

interface TierSlice {
  label: string;
  sliceAmount: number;
  rate: number;
  taxAmount: number;
}

const PRESETS: TransferPreset[] = [
  {
    id: 'ontario-std',
    label: 'Ontario Standard ($750k)',
    summary: 'Marginal brackets 0.5% to 2.0%, standard buyer',
    purchasePrice: 750000,
    isFirstTimeBuyer: false,
    maxRebate: 4000,
    mode: 'tiered',
    flatRate: 1.5,
    downPaymentPercent: 20,
    currencySymbol: '$',
    tiers: [
      { id: 't1', label: 'First $55,000', upTo: 55000, rate: 0.5 },
      { id: 't2', label: '$55,001 – $250,000', upTo: 250000, rate: 1.0 },
      { id: 't3', label: '$250,001 – $400,000', upTo: 400000, rate: 1.5 },
      { id: 't4', label: '$400,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't5', label: 'Over $2,000,000', upTo: null, rate: 2.5 },
    ],
  },
  {
    id: 'ontario-ftb',
    label: 'First-Time Buyer ($520k)',
    summary: 'Ontario brackets with $4,000 first-time buyer rebate applied',
    purchasePrice: 520000,
    isFirstTimeBuyer: true,
    maxRebate: 4000,
    mode: 'tiered',
    flatRate: 1.5,
    downPaymentPercent: 10,
    currencySymbol: '$',
    tiers: [
      { id: 't1', label: 'First $55,000', upTo: 55000, rate: 0.5 },
      { id: 't2', label: '$55,001 – $250,000', upTo: 250000, rate: 1.0 },
      { id: 't3', label: '$250,001 – $400,000', upTo: 400000, rate: 1.5 },
      { id: 't4', label: '$400,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't5', label: 'Over $2,000,000', upTo: null, rate: 2.5 },
    ],
  },
  {
    id: 'bc-ptt',
    label: 'BC Property Transfer ($900k)',
    summary: 'British Columbia tiered PTT (1%, 2%, 3%)',
    purchasePrice: 900000,
    isFirstTimeBuyer: false,
    maxRebate: 8000,
    mode: 'tiered',
    flatRate: 2.0,
    downPaymentPercent: 20,
    currencySymbol: '$',
    tiers: [
      { id: 't1', label: 'First $200,000', upTo: 200000, rate: 1.0 },
      { id: 't2', label: '$200,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
      { id: 't3', label: '$2,000,001 – $3,000,000', upTo: 3000000, rate: 3.0 },
      { id: 't4', label: 'Over $3,000,000', upTo: null, rate: 5.0 },
    ],
  },
  {
    id: 'flat-rate',
    label: 'Flat 1.5% Transfer Tax',
    summary: 'Single flat transfer tax rate on $600k purchase',
    purchasePrice: 600000,
    isFirstTimeBuyer: false,
    maxRebate: 2500,
    mode: 'flat',
    flatRate: 1.5,
    downPaymentPercent: 15,
    currencySymbol: '$',
    tiers: PRESETS_BASE_TIERS(),
  },
];

function PRESETS_BASE_TIERS(): TaxTier[] {
  return [
    { id: 't1', label: 'First $55,000', upTo: 55000, rate: 0.5 },
    { id: 't2', label: '$55,001 – $250,000', upTo: 250000, rate: 1.0 },
    { id: 't3', label: '$250,001 – $400,000', upTo: 400000, rate: 1.5 },
    { id: 't4', label: '$400,001 – $2,000,000', upTo: 2000000, rate: 2.0 },
    { id: 't5', label: 'Over $2,000,000', upTo: null, rate: 2.5 },
  ];
}

function fmtMoney(val: number, symbol: string): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function LandTransferTaxCalculator() {
  const [activePreset, setActivePreset] = useState<string>('ontario-std');
  const [purchasePrice, setPurchasePrice] = useState<number>(750000);
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState<boolean>(false);
  const [maxRebate, setMaxRebate] = useState<number>(4000);
  const [mode, setMode] = useState<TaxModelMode>('tiered');
  const [flatRate, setFlatRate] = useState<number>(1.5);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
  const [legalAndClosingFees, setLegalAndClosingFees] = useState<number>(2500);
  const [currencySymbol, setCurrencySymbol] = useState<string>('$');
  const [tiers, setTiers] = useState<TaxTier[]>(PRESETS[0].tiers);

  const applyPreset = (preset: TransferPreset) => {
    setActivePreset(preset.id);
    setPurchasePrice(preset.purchasePrice);
    setIsFirstTimeBuyer(preset.isFirstTimeBuyer);
    setMaxRebate(preset.maxRebate);
    setMode(preset.mode);
    setFlatRate(preset.flatRate);
    setDownPaymentPercent(preset.downPaymentPercent);
    setCurrencySymbol(preset.currencySymbol);
    setTiers(preset.tiers.map((t) => ({ ...t })));
  };

  const handleTierChange = (idx: number, field: 'upTo' | 'rate', raw: string) => {
    setActivePreset('custom');
    setTiers((prev) =>
      prev.map((t, i) => {
        if (i !== idx) return t;
        if (field === 'rate') {
          return { ...t, rate: Math.max(0, Math.min(25, Number(raw) || 0)) };
        }
        return { ...t, upTo: raw.trim() === '' ? null : Math.max(0, Number(raw) || 0) };
      })
    );
  };

  const result = useMemo(() => {
    const price = Math.max(0, purchasePrice);
    const tierSlices: TierSlice[] = [];
    let grossTax = 0;

    if (mode === 'flat') {
      const rate = Math.max(0, flatRate);
      grossTax = price * (rate / 100);
      tierSlices.push({
        label: 'Flat Transfer Rate',
        sliceAmount: price,
        rate,
        taxAmount: grossTax,
      });
    } else {
      let prevCap = 0;
      for (const tier of tiers) {
        const cap = tier.upTo === null ? Infinity : Math.max(prevCap, tier.upTo);
        const sliceAmount = Math.max(0, Math.min(price, cap) - prevCap);
        const taxAmount = sliceAmount * (tier.rate / 100);
        grossTax += taxAmount;
        tierSlices.push({
          label: tier.label,
          sliceAmount,
          rate: tier.rate,
          taxAmount,
        });
        if (tier.upTo !== null) {
          prevCap = cap;
        }
      }
    }

    const rebateApplied = isFirstTimeBuyer ? Math.min(grossTax, Math.max(0, maxRebate)) : 0;
    const netTransferTax = Math.max(0, grossTax - rebateApplied);
    const effectiveRate = price > 0 ? (netTransferTax / price) * 100 : 0;

    const downPaymentAmount = price * (Math.max(0, Math.min(100, downPaymentPercent)) / 100);
    const totalUpfrontCash = downPaymentAmount + netTransferTax + Math.max(0, legalAndClosingFees);

    return {
      price,
      grossTax,
      rebateApplied,
      netTransferTax,
      effectiveRate,
      downPaymentAmount,
      totalUpfrontCash,
      tierSlices,
    };
  }, [
    purchasePrice,
    isFirstTimeBuyer,
    maxRebate,
    mode,
    flatRate,
    downPaymentPercent,
    legalAndClosingFees,
    tiers,
  ]);

  const netPctOfGross = result.grossTax > 0 ? (result.netTransferTax / result.grossTax) * 100 : 100;
  const rebatePctOfGross = result.grossTax > 0 ? (result.rebateApplied / result.grossTax) * 100 : 0;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Land Transfer Tax & Closing Cash Estimator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Compute marginal property transfer tax brackets, toggle first-time buyer rebates, and calculate total upfront closing cash.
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
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Jurisdiction & Buyer Presets</div>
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
                <label htmlFor="ltt-price" className="block text-xs font-medium text-slate-700">
                  Property Purchase Price
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900">
                  <select
                    aria-label="Currency symbol"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="border-r border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-700 rounded-l-lg"
                  >
                    <option value="$">$</option>
                    <option value="£">£</option>
                    <option value="€">€</option>
                    <option value="A$">A$</option>
                    <option value="C$">C$</option>
                  </select>
                  <input
                    id="ltt-price"
                    type="number"
                    min={0}
                    step={5000}
                    value={purchasePrice}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setPurchasePrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none rounded-r-lg"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">Tax Rate Structure</span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePreset('custom');
                      setMode('tiered');
                    }}
                    className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'tiered'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tiered Marginal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePreset('custom');
                      setMode('flat');
                    }}
                    className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'flat'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Flat Rate (%)
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="ltt-ftb" className="text-xs font-semibold text-slate-800">
                    First-Time Buyer Rebate
                  </label>
                  <button
                    id="ltt-ftb"
                    type="button"
                    role="switch"
                    aria-checked={isFirstTimeBuyer}
                    onClick={() => {
                      setActivePreset('custom');
                      setIsFirstTimeBuyer((prev) => !prev);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      isFirstTimeBuyer
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {isFirstTimeBuyer ? 'Eligible (On)' : 'Standard (Off)'}
                  </button>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Max Rebate Cap ({currencySymbol})</span>
                  <input
                    type="number"
                    min={0}
                    step={250}
                    value={maxRebate}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setMaxRebate(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-mono tabular-nums text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                <div>
                  <label htmlFor="ltt-dp" className="block text-[11px] font-medium text-slate-600">
                    Down Payment (%)
                  </label>
                  <input
                    id="ltt-dp"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={downPaymentPercent}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setDownPaymentPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
                    }}
                    className="mt-1.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="ltt-fees" className="block text-[11px] font-medium text-slate-600">
                    Legal / Closing ({currencySymbol})
                  </label>
                  <input
                    id="ltt-fees"
                    type="number"
                    min={0}
                    step={100}
                    value={legalAndClosingFees}
                    onChange={(e) => {
                      setActivePreset('custom');
                      setLegalAndClosingFees(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="mt-1.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                  />
                </div>
              </div>
            </div>

            {mode === 'flat' ? (
              <div>
                <label htmlFor="ltt-flat" className="block text-xs font-medium text-slate-700">
                  Flat Land Transfer Tax Rate (%)
                </label>
                <input
                  id="ltt-flat"
                  type="number"
                  min={0}
                  max={25}
                  step={0.1}
                  value={flatRate}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setFlatRate(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            ) : (
              <div className="border-t border-slate-200 pt-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Editable Marginal Tax Tiers</span>
                  <span className="text-slate-500">Upper Price Cap & Rate (%)</span>
                </div>
                <div className="space-y-2">
                  {tiers.map((tier, idx) => (
                    <div key={tier.id} className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-5 text-xs text-slate-600 truncate">{tier.label}</span>
                      <div className="col-span-4">
                        <input
                          type="number"
                          aria-label={`${tier.label} upper limit`}
                          placeholder="No cap"
                          value={tier.upTo === null ? '' : tier.upTo}
                          disabled={idx === tiers.length - 1}
                          onChange={(e) => handleTierChange(idx, 'upTo', e.target.value)}
                          className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
                        />
                      </div>
                      <div className="col-span-3 flex items-center gap-1">
                        <input
                          type="number"
                          aria-label={`${tier.label} rate`}
                          min={0}
                          max={25}
                          step={0.1}
                          value={tier.rate}
                          onChange={(e) => handleTierChange(idx, 'rate', e.target.value)}
                          className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                        />
                        <span className="text-xs text-slate-500">%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">Net Land Transfer Tax Payable</div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {fmtMoney(result.netTransferTax, currencySymbol)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Effective Tax Rate</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-sky-700">
                    {result.effectiveRate.toFixed(2)}%
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Gross Tax Before Rebate</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {fmtMoney(result.grossTax, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Rebate Savings</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-emerald-700">
                    −{fmtMoney(result.rebateApplied, currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Cash Needed</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {fmtMoney(result.totalUpfrontCash, currencySymbol)}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Gross Tax vs. Rebate Relief</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {rebatePctOfGross > 0
                      ? `${rebatePctOfGross.toFixed(1)}% offset by rebate`
                      : 'No rebate applied'}
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${netPctOfGross}%` }}
                    className="bg-slate-900 transition-all duration-200"
                    title={`Net Transfer Tax: ${netPctOfGross.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${rebatePctOfGross}%` }}
                    className="bg-emerald-500 transition-all duration-200"
                    title={`First-Time Buyer Savings: ${rebatePctOfGross.toFixed(1)}%`}
                  />
                </div>
              </div>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <div className="mb-2 text-xs font-semibold text-slate-800">
                  Tier-by-Tier Marginal Calculation
                </div>
                <div className="space-y-1.5 text-xs">
                  {result.tierSlices.map((slice) => (
                    <div
                      key={slice.label}
                      className="flex items-center justify-between text-slate-600"
                    >
                      <span>
                        {slice.label} ({slice.rate.toFixed(2)}%)
                      </span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {fmtMoney(slice.taxAmount, currencySymbol)} on{' '}
                        {fmtMoney(slice.sliceAmount, currencySymbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Down Payment ({downPaymentPercent}%)</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {fmtMoney(result.downPaymentAmount, currencySymbol)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Transfer Tax</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {fmtMoney(result.netTransferTax, currencySymbol)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Legal / Closing</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {fmtMoney(legalAndClosingFees, currencySymbol)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is Land Transfer Tax and How Is It Calculated?
          </h2>
          <p className="text-base text-slate-700">
            Land transfer tax (also called property transfer tax or stamp duty) is a one-time
            closing levy paid by the buyer when property ownership transfers on closing day. It is
            calculated by splitting the purchase price across progressive marginal tax brackets—much
            like income tax—summing the tax from each price tier, and subtracting any eligible
            first-time homebuyer rebate.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            Gross Transfer Tax = Σ (Price Slice in Bracketᵢ × Bracket Rateᵢ) | Net Tax = max(0,
            Gross Tax − First-Time Buyer Rebate)
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Marginal Land Transfer Tax Works Step by Step
          </h2>
          <p>
            Unlike a mortgage, land transfer tax cannot usually be rolled into your loan balance—it
            must be paid in cash through your real estate lawyer on closing day. Using a{' '}
            <strong>land transfer tax calculator</strong> early in your house hunt ensures your
            liquid cash reserve covers both the down payment and closing taxes.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Slice Purchase Price Across Marginal Brackets
          </h3>
          <p>
            Most major North American and Commonwealth jurisdictions use graduated marginal brackets.
            For example, under Ontario's provincial schedule, the first $55,000 of a home's price is
            taxed at 0.5%, the portion from $55,001 to $250,000 at 1.0%, $250,001 to $400,000 at
            1.5%, $400,001 to $2,000,000 at 2.0%, and anything above $2,000,000 at 2.5%. Moving
            into a higher bracket never increases the tax rate on lower price slices.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Apply First-Time Homebuyer Rebates or Exemptions
          </h3>
          <p>
            Many regions offset closing costs for first-time buyers. Ontario offers up to a $4,000
            provincial rebate (completely eliminating provincial tax on homes up to $368,333), while
            British Columbia provides full or partial exemptions up to higher price ceilings. If
            buying with a spouse or partner who previously owned a home anywhere in the world, your
            rebate may be prorated by ownership share—so verify eligibility carefully.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Combine Net Tax with Down Payment and Closing Fees
          </h3>
          <p>
            Your true closing-day cash requirement equals your down payment plus net land transfer
            tax plus legal fees, title insurance, and property tax adjustments. Measuring effective
            tax rate (Net Tax ÷ Purchase Price) lets buyers compare closing friction across cities
            or flat-rate counties.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Land Transfer Tax Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: First-Time Buyer Purchasing a $520,000 Condo (Ontario Schedule)
          </h3>
          <p>
            Under standard Ontario tiers, the gross tax breaks down into: $55,000 × 0.5% = $275.00;
            $195,000 × 1.0% = $1,950.00; $150,000 × 1.5% = $2,250.00; and the final $120,000 × 2.0%
            = $2,400.00. Gross transfer tax totals $6,875.00. Applying the $4,000.00 first-time
            buyer rebate lowers net tax payable to $2,875.00—an effective tax rate of just 0.55%.
            With a 10% down payment ($52,000) and $2,500 legal fees, total upfront cash needed is
            $57,375.00.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Move-Up Standard Buyer at $750,000 (Ontario Schedule)
          </h3>
          <p>
            A repeat buyer purchasing a $750,000 home pays the exact same first three brackets
            ($4,475.00 on the first $400,000) plus 2.0% on the remaining $350,000 ($7,000.00), for
            a gross and net land transfer tax of $11,475.00 (1.53% effective rate). Combined with a
            20% down payment ($150,000.00) and $2,500 closing fees, upfront cash totals $163,975.00.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: British Columbia Buyer at $900,000 (BC PTT Brackets)
          </h3>
          <p>
            Under British Columbia's Property Transfer Tax schedule, the first $200,000 is taxed at
            1.0% ($2,000.00) and the remaining $700,000 up to $2,000,000 is taxed at 2.0%
            ($14,000.00), yielding $16,000.00 in total transfer tax (1.78% effective rate).
            Switching to a flat-rate 1.5% jurisdiction on a $600,000 home produces a flat $9,000.00
            closing levy.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Regional Land Transfer Tax Bracket Comparison Table
          </h2>
          <p>
            The table below compares marginal transfer tax structures across major benchmark models so
            you can evaluate effective closing costs at common property price points.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Jurisdiction / Model</th>
                  <th className="px-4 py-3">Marginal Brackets</th>
                  <th className="px-4 py-3 text-right">Tax on $500k (Std)</th>
                  <th className="px-4 py-3 text-right">Tax on $750k (Std)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Ontario Provincial</td>
                  <td className="px-4 py-3 font-sans text-slate-600">0.5% / 1.0% / 1.5% / 2.0% / 2.5%</td>
                  <td className="px-4 py-3 text-right">$6,475.00</td>
                  <td className="px-4 py-3 text-right">$11,475.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Toronto Combined (Prov + Muni)</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Double Ontario schedule</td>
                  <td className="px-4 py-3 text-right">$12,950.00</td>
                  <td className="px-4 py-3 text-right">$22,950.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">British Columbia (PTT)</td>
                  <td className="px-4 py-3 font-sans text-slate-600">1.0% to $200k · 2.0% to $2M · 3%+</td>
                  <td className="px-4 py-3 text-right">$8,000.00</td>
                  <td className="px-4 py-3 text-right">$13,000.00</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">Flat 1.5% Transfer Tax</td>
                  <td className="px-4 py-3 font-sans text-slate-600">1.5% uniform rate on total price</td>
                  <td className="px-4 py-3 text-right">$7,500.00</td>
                  <td className="px-4 py-3 text-right">$11,250.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Transfer Tax Mistakes & Closing Verification Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Watch Out for Double Municipal Land Transfer Taxes
          </h3>
          <p>
            Certain cities—most notably Toronto—impose a municipal land transfer tax on top of the
            provincial or state levy, effectively doubling closing taxes. If you are shopping inside
            a city with a municipal surcharge, double the tier rates or add the municipal tax to
            your closing fee field so you are not blindsided before firming up an offer.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Check Spousal Eligibility Before Counting on a Full Rebate
          </h3>
          <p>
            In many jurisdictions, if your spouse owned a home prior to your marriage or common-law
            period—even if they sell it before your joint purchase—your household's first-time buyer
            rebate may be reduced to 50% or 0%. Confirm exact statutory rules with your conveyancing
            attorney prior to waiving financing conditions.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Remember Non-Resident or Luxury Surcharges
          </h3>
          <p>
            Foreign buyer speculation taxes, mansion taxes above $2M–$3M, and newly built home GST/HST
            rules operate separately from standard land transfer tax. Always verify whether your
            property triggers supplemental surcharges beyond the base marginal bracket table.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Budget a Closing Cash Buffer and Verify Statutory Rate Effective Dates
          </h3>
          <p>
            Beyond transfer tax and your down payment, real estate closing statements often include
            prepaid municipal property taxes reimbursed to the seller, title insurance policies,
            land registry registration charges, and utility meter adjustments. Keeping an extra
            1.5% to 2.0% of the purchase price in liquid savings ensures smooth settlement without
            last-minute line-of-credit borrowing. Additionally, when governments revise land transfer
            tax brackets or first-time buyer thresholds, eligibility is typically governed by the
            deed registration date or binding agreement date—confirm the transition rule with your
            closing lawyer.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Land Transfer Tax Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. Can I include land transfer tax inside my mortgage loan?
            </h3>
            <p className="mt-1 text-sm">
              No. Mortgage lenders fund a percentage of the property's appraised purchase price, not
              government closing taxes. You must hold enough liquid cash—separate from your down
              payment—to pay land transfer tax, legal disbursements, and title insurance on closing
              day.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. Why is my effective land transfer tax rate lower than the top bracket rate?
            </h3>
            <p className="mt-1 text-sm">
              Land transfer tax uses marginal tiers rather than a flat cliff rate. Only the portion
              of your purchase price sitting inside the highest bracket is taxed at that top
              percentage, while lower slices are taxed at 0.5%, 1.0%, or 1.5%. As a result, the
              blended effective rate is always below the top marginal rate.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Who qualifies for the first-time homebuyer land transfer tax rebate?
            </h3>
            <p className="mt-1 text-sm">
              Typically, applicants must be at least 18 years old, citizens or permanent residents,
              intend to occupy the home as their principal residence within nine months, and must
              never have owned an eligible residential property anywhere in the world. Joint buyers
              where only one person qualifies usually receive a proportional 50% rebate.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. When is land transfer tax actually paid?
            </h3>
            <p className="mt-1 text-sm">
              The tax is collected electronically when your real estate lawyer registers the transfer
              deed on the closing date. You deliver certified funds or a bank draft covering your
              down payment balance, transfer tax, and legal fees to your lawyer's trust account a
              few days prior to closing.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. How do I customize this land transfer tax calculator for my state or country?
            </h3>
            <p className="mt-1 text-sm">
              You can select your local currency symbol, toggle between Tiered Marginal and Flat
              Rate modes, and edit every bracket ceiling and percentage rate directly. For flat
              county or state deed stamps, switch to Flat Rate and enter your jurisdiction's single
              percentage.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Does land transfer tax apply when refinancing a mortgage?
            </h3>
            <p className="mt-1 text-sm">
              Generally no. Refinancing an existing mortgage or renewing with a new lender does not
              change the registered title owner on the deed, so no land transfer tax is triggered.
              However, adding or removing a non-spousal co-owner for monetary consideration may
              trigger tax on the transferred share.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. Are pre-construction homes subject to land transfer tax too?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Buyers of pre-construction condos and newly built houses pay land transfer tax at
              final title closing based on the total purchase price (including upgrades). First-time
              buyer rebates still apply if you meet the occupancy and ownership history rules at the
              time title transfers.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
