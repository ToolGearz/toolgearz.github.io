import React, { useMemo, useState } from 'react';

type MarketCorridorId =
  | 'USD_GBP'
  | 'USD_EUR'
  | 'USD_AED'
  | 'USD_CAD'
  | 'USD_AUD'
  | 'CUSTOM';

type RoundingMode = 'exact' | 'dot99' | 'dot95';

type TierStatus = 'SAFE' | 'THIN MARGIN' | 'LOSS';

interface BundleTierInput {
  id: string;
  label: string;
  qty: number;
  discountPct: number;
}

interface CalculatorInputs {
  corridorId: MarketCorridorId;
  baseCurrency: string;
  targetCurrency: string;
  baseSymbol: string;
  targetSymbol: string;
  unitCogs: number;
  baseSellingPrice: number;
  exchangeRate: number;
  roundingMode: RoundingMode;
  fxBufferPct: number;
  gatewayPct: number;
  gatewayFixed: number;
  dutyVatPct: number;
  fulfillmentCost: number;
  tiers: BundleTierInput[];
}

interface ScenarioPreset {
  id: string;
  title: string;
  subtitle: string;
  defaultSelectedTierIndex: number;
  inputs: CalculatorInputs;
}

interface TierCalculationResult {
  id: string;
  label: string;
  qty: number;
  discountPct: number;
  localizedUnitPriceTarget: number;
  unroundedBundleTarget: number;
  grossBundleTarget: number;
  grossBundleBase: number;
  roundingLeakBase: number;
  discountAmountTarget: number;
  discountAmountBase: number;
  netPriceTarget: number;
  netPriceBase: number;
  fxFeeBase: number;
  gatewayFeeBase: number;
  dutyVatBase: number;
  totalFeesBase: number;
  totalCogsBase: number;
  fulfillmentBase: number;
  totalCostBase: number;
  netProfitBase: number;
  netProfitTarget: number;
  netMarginPct: number;
  maxSafeDiscountPct: number;
  minProfitableQty: number | null;
  status: TierStatus;
}

interface CorridorConfig {
  id: MarketCorridorId;
  label: string;
  baseCurrency: string;
  targetCurrency: string;
  baseSymbol: string;
  targetSymbol: string;
  defaultRate: number;
}

const CORRIDORS: CorridorConfig[] = [
  {
    id: 'USD_GBP',
    label: 'USD → GBP (United Kingdom)',
    baseCurrency: 'USD',
    targetCurrency: 'GBP',
    baseSymbol: '$',
    targetSymbol: '£',
    defaultRate: 0.79,
  },
  {
    id: 'USD_EUR',
    label: 'USD → EUR (Eurozone)',
    baseCurrency: 'USD',
    targetCurrency: 'EUR',
    baseSymbol: '$',
    targetSymbol: '€',
    defaultRate: 0.92,
  },
  {
    id: 'USD_AED',
    label: 'USD → AED (United Arab Emirates)',
    baseCurrency: 'USD',
    targetCurrency: 'AED',
    baseSymbol: '$',
    targetSymbol: 'AED ',
    defaultRate: 3.6725,
  },
  {
    id: 'USD_CAD',
    label: 'USD → CAD (Canada)',
    baseCurrency: 'USD',
    targetCurrency: 'CAD',
    baseSymbol: '$',
    targetSymbol: 'CA$',
    defaultRate: 1.38,
  },
  {
    id: 'USD_AUD',
    label: 'USD → AUD (Australia)',
    baseCurrency: 'USD',
    targetCurrency: 'AUD',
    baseSymbol: '$',
    targetSymbol: 'A$',
    defaultRate: 1.54,
  },
  {
    id: 'CUSTOM',
    label: 'Custom Currency Pair',
    baseCurrency: 'USD',
    targetCurrency: 'JPY',
    baseSymbol: '$',
    targetSymbol: '¥',
    defaultRate: 152.0,
  },
];

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'uk-ddp-bundle',
    title: 'US → UK (GBP) Duty-Inclusive Tiered Bundle',
    subtitle: '20% UK VAT/DDP absorbed inside localized pricing',
    defaultSelectedTierIndex: 3,
    inputs: {
      corridorId: 'USD_GBP',
      baseCurrency: 'USD',
      targetCurrency: 'GBP',
      baseSymbol: '$',
      targetSymbol: '£',
      unitCogs: 22.0,
      baseSellingPrice: 40.0,
      exchangeRate: 0.79,
      roundingMode: 'exact',
      fxBufferPct: 2.0,
      gatewayPct: 4.0,
      gatewayFixed: 0.3,
      dutyVatPct: 17.0,
      fulfillmentCost: 5.5,
      tiers: [
        { id: 't1', label: 'Tier 1 (Single)', qty: 1, discountPct: 0 },
        { id: 't2', label: 'Tier 2 (Buy 2)', qty: 2, discountPct: 15 },
        { id: 't3', label: 'Tier 3 (Buy 3)', qty: 3, discountPct: 20 },
        { id: 't4', label: 'Tier 4 (Buy 4)', qty: 4, discountPct: 25 },
      ],
    },
  },
  {
    id: 'uae-high-discount',
    title: 'US → UAE (AED) High-Discount 3-Pack',
    subtitle: '30% off bundle under MENA cross-border & clearance fees',
    defaultSelectedTierIndex: 2,
    inputs: {
      corridorId: 'USD_AED',
      baseCurrency: 'USD',
      targetCurrency: 'AED',
      baseSymbol: '$',
      targetSymbol: 'AED ',
      unitCogs: 17.5,
      baseSellingPrice: 35.0,
      exchangeRate: 3.6725,
      roundingMode: 'exact',
      fxBufferPct: 2.0,
      gatewayPct: 4.5,
      gatewayFixed: 0.3,
      dutyVatPct: 10.0,
      fulfillmentCost: 9.0,
      tiers: [
        { id: 't1', label: 'Tier 1 (Single)', qty: 1, discountPct: 0 },
        { id: 't2', label: 'Tier 2 (Buy 2)', qty: 2, discountPct: 15 },
        { id: 't3', label: 'Tier 3 (Buy 3)', qty: 3, discountPct: 30 },
        { id: 't4', label: 'Tier 4 (Buy 4)', qty: 4, discountPct: 35 },
      ],
    },
  },
  {
    id: 'eu-dot99-leak',
    title: 'EU (EUR) Psychological .99 Rounding Leak',
    subtitle: '€24.38 rounded to €23.99 compounding with IOSS VAT',
    defaultSelectedTierIndex: 3,
    inputs: {
      corridorId: 'USD_EUR',
      baseCurrency: 'USD',
      targetCurrency: 'EUR',
      baseSymbol: '$',
      targetSymbol: '€',
      unitCogs: 14.0,
      baseSellingPrice: 26.5,
      exchangeRate: 0.92,
      roundingMode: 'dot99',
      fxBufferPct: 2.0,
      gatewayPct: 3.9,
      gatewayFixed: 0.3,
      dutyVatPct: 16.0,
      fulfillmentCost: 5.5,
      tiers: [
        { id: 't1', label: 'Tier 1 (Single)', qty: 1, discountPct: 0 },
        { id: 't2', label: 'Tier 2 (Buy 2)', qty: 2, discountPct: 15 },
        { id: 't3', label: 'Tier 3 (Buy 3)', qty: 3, discountPct: 20 },
        { id: 't4', label: 'Tier 4 (Buy 4)', qty: 4, discountPct: 25 },
      ],
    },
  },
  {
    id: 'high-aov-apparel',
    title: 'High-AOV Apparel Multi-Currency Profit Guard',
    subtitle: '70% gross margin SKU with capped 10%–20% bundle tiers',
    defaultSelectedTierIndex: 2,
    inputs: {
      corridorId: 'USD_CAD',
      baseCurrency: 'USD',
      targetCurrency: 'CAD',
      baseSymbol: '$',
      targetSymbol: 'CA$',
      unitCogs: 33.0,
      baseSellingPrice: 110.0,
      exchangeRate: 1.38,
      roundingMode: 'exact',
      fxBufferPct: 1.5,
      gatewayPct: 3.9,
      gatewayFixed: 0.3,
      dutyVatPct: 8.0,
      fulfillmentCost: 14.0,
      tiers: [
        { id: 't1', label: 'Tier 1 (Single)', qty: 1, discountPct: 0 },
        { id: 't2', label: 'Tier 2 (Buy 2)', qty: 2, discountPct: 10 },
        { id: 't3', label: 'Tier 3 (Buy 3)', qty: 3, discountPct: 15 },
        { id: 't4', label: 'Tier 4 (Buy 4)', qty: 4, discountPct: 20 },
      ],
    },
  },
];

const AI_BUILDER_PROMPT = `Build a complete, self-contained React + TypeScript component named ShopifyMarketsBundleProfitCalculator.tsx using Tailwind CSS with zero external local imports (only React useState and useMemo).

Requirements:
1. Interactive Calculator (2-column workspace: inputs on left, live profit/loss dashboard on right):
   - One-click scenario presets:
     (a) US -> UK (GBP) Duty-Inclusive Tiered Bundle
     (b) US -> UAE (AED) High-Discount 3-Pack
     (c) EU (EUR) Psychological .99 Rounding Leak
     (d) High-AOV Apparel Multi-Currency Profit Guard
   - Inputs: Base/Target currency corridor selector (USD->GBP, USD->EUR, USD->AED, USD->CAD, USD->AUD, Custom), unit COGS, base selling price, target exchange rate, localized price rounding rule (Exact, .99, .95), FX conversion & rounding buffer (%), international payment gateway fee (%) + fixed per-order fee, DDP duty/VAT inclusive buffer (%), per-order fulfillment/shipping cost, and 4 editable bundle discount tiers (quantity & discount %).
   - Outputs with tabular-nums:
     - Primary Alert Hero Card flagging Profitable vs. Thin Margin vs. Loss-Making Bundle Alert, showing Net Landed Profit in both target and base currencies, Net Margin %, Minimum Profitable Bundle Quantity, and Maximum Safe Discount %.
     - Clickable Tier-by-Tier Profit & Loss Matrix Table showing Gross Bundle Price (after rounding), Discounted Price, Gateway + FX + Duty Fees, Total COGS + Shipping, Net Landed Profit, Margin %, and explicit SAFE / THIN MARGIN / LOSS badges.
     - Stacked horizontal visual breakdown bar comparing Product COGS & Shipping, Cross-Border Fees, Discount & Rounding Give-Away, and Net Retained Profit, plus Copy Summary and Reset controls.
2. In-Page Editorial Guide below the calculator (using h2/h3 headings, no h1):
   - Direct answer & net landed profit formula, breakdown of the 4 cross-border margin leaks, 3 worked numerical examples matching the presets, benchmark table of international fee layers and safe discount ceilings, actionable pricing guardrails, 7 detailed merchant FAQs, and a bottom copyable prompt box.`;

function applyPriceRounding(rawTargetPrice: number, mode: RoundingMode): number {
  if (rawTargetPrice <= 0) return 0;
  if (mode === 'dot99') {
    const rounded = Math.round(rawTargetPrice) - 0.01;
    return Math.max(0.99, rounded);
  }
  if (mode === 'dot95') {
    const rounded = Math.round(rawTargetPrice) - 0.05;
    return Math.max(0.95, rounded);
  }
  return rawTargetPrice;
}

function formatMoney(amount: number, symbol: string, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (amount < -0.004) {
    return `-${symbol}${formatted}`;
  }
  if (showSign && amount > 0.004) {
    return `+${symbol}${formatted}`;
  }
  return `${symbol}${formatted}`;
}

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function calculateTierResult(
  tier: BundleTierInput,
  inputs: CalculatorInputs
): TierCalculationResult {
  const qty = Math.max(1, Math.round(clampNonNegative(tier.qty) || 1));
  const discountPct = Math.min(95, clampNonNegative(tier.discountPct));
  const rate = inputs.exchangeRate > 0 ? inputs.exchangeRate : 1;

  const rawUnitTarget = clampNonNegative(inputs.baseSellingPrice) * rate;
  const localizedUnitPriceTarget = applyPriceRounding(
    rawUnitTarget,
    inputs.roundingMode
  );

  const unroundedBundleTarget = rawUnitTarget * qty;
  const grossBundleTarget = localizedUnitPriceTarget * qty;
  const grossBundleBase = grossBundleTarget / rate;
  const unroundedBundleBase = unroundedBundleTarget / rate;
  const roundingLeakBase = unroundedBundleBase - grossBundleBase;

  const discountAmountTarget = grossBundleTarget * (discountPct / 100);
  const discountAmountBase = discountAmountTarget / rate;
  const netPriceTarget = grossBundleTarget - discountAmountTarget;
  const netPriceBase = netPriceTarget / rate;

  const fxBufferRate = clampNonNegative(inputs.fxBufferPct) / 100;
  const gatewayRate = clampNonNegative(inputs.gatewayPct) / 100;
  const dutyVatRate = clampNonNegative(inputs.dutyVatPct) / 100;
  const gatewayFixed = clampNonNegative(inputs.gatewayFixed);

  const fxFeeBase = netPriceBase * fxBufferRate;
  const gatewayFeeBase = netPriceBase * gatewayRate + gatewayFixed;
  const dutyVatBase = netPriceBase * dutyVatRate;
  const totalFeesBase = fxFeeBase + gatewayFeeBase + dutyVatBase;

  const totalCogsBase = clampNonNegative(inputs.unitCogs) * qty;
  const fulfillmentBase = clampNonNegative(inputs.fulfillmentCost);
  const totalCostBase = totalCogsBase + fulfillmentBase;

  const netProfitBase = netPriceBase - totalFeesBase - totalCostBase;
  const netProfitTarget = netProfitBase * rate;
  const netMarginPct =
    netPriceBase > 0 ? (netProfitBase / netPriceBase) * 100 : -100;

  const variableFeeRate = fxBufferRate + gatewayRate + dutyVatRate;
  let maxSafeDiscountPct = -100;
  if (grossBundleBase > 0 && variableFeeRate < 0.99) {
    const requiredNetRevenueBase =
      (totalCostBase + gatewayFixed) / (1 - variableFeeRate);
    maxSafeDiscountPct = (1 - requiredNetRevenueBase / grossBundleBase) * 100;
  }

  let minProfitableQty: number | null = null;
  if (variableFeeRate < 0.99) {
    const unitEffectivePriceBase =
      (localizedUnitPriceTarget / rate) * (1 - discountPct / 100);
    const unitNetAfterVarFees = unitEffectivePriceBase * (1 - variableFeeRate);
    const unitContribution = unitNetAfterVarFees - clampNonNegative(inputs.unitCogs);
    if (unitContribution > 0.0001) {
      const fixedOrderCosts = fulfillmentBase + gatewayFixed;
      minProfitableQty =
        fixedOrderCosts <= 0
          ? 1
          : Math.max(1, Math.ceil(fixedOrderCosts / unitContribution));
    }
  }

  let status: TierStatus = 'SAFE';
  if (netProfitBase < -0.005) {
    status = 'LOSS';
  } else if (netMarginPct < 10) {
    status = 'THIN MARGIN';
  }

  return {
    id: tier.id,
    label: tier.label,
    qty,
    discountPct,
    localizedUnitPriceTarget,
    unroundedBundleTarget,
    grossBundleTarget,
    grossBundleBase,
    roundingLeakBase,
    discountAmountTarget,
    discountAmountBase,
    netPriceTarget,
    netPriceBase,
    fxFeeBase,
    gatewayFeeBase,
    dutyVatBase,
    totalFeesBase,
    totalCogsBase,
    fulfillmentBase,
    totalCostBase,
    netProfitBase,
    netProfitTarget,
    netMarginPct,
    maxSafeDiscountPct,
    minProfitableQty,
    status,
  };
}

export function ShopifyMarketsBundleProfitCalculator() {
  const initialPreset = SCENARIO_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id);
  const [inputs, setInputs] = useState<CalculatorInputs>(initialPreset.inputs);
  const [selectedTierIndex, setSelectedTierIndex] = useState<number>(
    initialPreset.defaultSelectedTierIndex
  );
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const tierResults = useMemo(
    () => inputs.tiers.map((tier) => calculateTierResult(tier, inputs)),
    [inputs]
  );

  const inspectedTier =
    tierResults[selectedTierIndex] ?? tierResults[tierResults.length - 1];

  const lossTiersCount = useMemo(
    () => tierResults.filter((t) => t.status === 'LOSS').length,
    [tierResults]
  );

  const thinTiersCount = useMemo(
    () => tierResults.filter((t) => t.status === 'THIN MARGIN').length,
    [tierResults]
  );

  const handleLoadPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    setInputs({
      ...preset.inputs,
      tiers: preset.inputs.tiers.map((t) => ({ ...t })),
    });
    setSelectedTierIndex(preset.defaultSelectedTierIndex);
  };

  const handleReset = () => {
    const preset =
      SCENARIO_PRESETS.find((p) => p.id === activePresetId) ?? SCENARIO_PRESETS[0];
    handleLoadPreset(preset);
  };

  const handleCorridorChange = (corridorId: MarketCorridorId) => {
    const found = CORRIDORS.find((c) => c.id === corridorId);
    if (!found) return;
    setActivePresetId('custom');
    setInputs((prev) => ({
      ...prev,
      corridorId: found.id,
      baseCurrency: found.baseCurrency,
      targetCurrency: found.targetCurrency,
      baseSymbol: found.baseSymbol,
      targetSymbol: found.targetSymbol,
      exchangeRate: found.defaultRate,
    }));
  };

  const updateNumberField = (
    field: keyof Omit<
      CalculatorInputs,
      | 'corridorId'
      | 'baseCurrency'
      | 'targetCurrency'
      | 'baseSymbol'
      | 'targetSymbol'
      | 'roundingMode'
      | 'tiers'
    >,
    rawValue: string
  ) => {
    const parsed = parseFloat(rawValue);
    setActivePresetId('custom');
    setInputs((prev) => ({
      ...prev,
      [field]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
    }));
  };

  const updateTierField = (
    index: number,
    field: 'qty' | 'discountPct',
    rawValue: string
  ) => {
    const parsed = parseFloat(rawValue);
    setActivePresetId('custom');
    setInputs((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t, i) => {
        if (i !== index) return t;
        if (field === 'qty') {
          const nextQty = Number.isFinite(parsed)
            ? Math.max(1, Math.round(parsed))
            : 1;
          return {
            ...t,
            qty: nextQty,
            label: nextQty === 1 ? 'Tier 1 (Single)' : `Tier ${index + 1} (Buy ${nextQty})`,
          };
        }
        return {
          ...t,
          discountPct: Number.isFinite(parsed)
            ? Math.min(95, Math.max(0, parsed))
            : 0,
        };
      }),
    }));
  };

  const handleCopySummary = async () => {
    const lines = [
      `Shopify Markets Bundle Margin Audit (${inputs.baseCurrency} -> ${inputs.targetCurrency} @ ${inputs.exchangeRate})`,
      `Unit Price: ${formatMoney(inputs.baseSellingPrice, inputs.baseSymbol)} (${formatMoney(inspectedTier.localizedUnitPriceTarget, inputs.targetSymbol)} localized) | Unit COGS: ${formatMoney(inputs.unitCogs, inputs.baseSymbol)}`,
      `Fees: FX ${inputs.fxBufferPct}% + Gateway ${inputs.gatewayPct}% (+${formatMoney(inputs.gatewayFixed, inputs.baseSymbol)}) + Duty/VAT ${inputs.dutyVatPct}% | Fulfillment: ${formatMoney(inputs.fulfillmentCost, inputs.baseSymbol)}`,
      '',
      ...tierResults.map(
        (t) =>
          `${t.label} [${t.qty}x @ ${t.discountPct}% off]: Net ${formatMoney(t.netPriceTarget, inputs.targetSymbol)} (${formatMoney(t.netPriceBase, inputs.baseSymbol)}) | Profit ${formatMoney(t.netProfitBase, inputs.baseSymbol, true)} (${t.netMarginPct.toFixed(1)}%) -> ${t.status}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_BUILDER_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  // Visual stacked breakdown bar math for the inspected tier
  const breakdownShares = useMemo(() => {
    const grossBaselineBase = Math.max(
      0.01,
      inputs.baseSellingPrice * inspectedTier.qty
    );
    const giveAwayBase = Math.max(
      0,
      inspectedTier.discountAmountBase + Math.max(0, inspectedTier.roundingLeakBase)
    );
    const costBase = inspectedTier.totalCostBase;
    const feesBase = inspectedTier.totalFeesBase;
    const profitBase = Math.max(0, inspectedTier.netProfitBase);

    const totalStack = Math.max(
      grossBaselineBase,
      costBase + feesBase + giveAwayBase + profitBase
    );

    return {
      totalStack,
      costPct: (costBase / totalStack) * 100,
      feesPct: (feesBase / totalStack) * 100,
      giveAwayPct: (giveAwayBase / totalStack) * 100,
      profitPct: (profitBase / totalStack) * 100,
      giveAwayBase,
      costBase,
      feesBase,
      profitBase: inspectedTier.netProfitBase,
    };
  }, [inputs.baseSellingPrice, inspectedTier]);

  const statusStyles = (status: TierStatus) => {
    if (status === 'LOSS') {
      return {
        badge: 'bg-rose-50 text-rose-700 border border-rose-200',
        heroBg: 'bg-rose-50/70 border-rose-200',
        heroAccentText: 'text-rose-700',
        heroTitle: 'Loss-Making Bundle Alert',
      };
    }
    if (status === 'THIN MARGIN') {
      return {
        badge: 'bg-amber-50 text-amber-800 border border-amber-200',
        heroBg: 'bg-amber-50/70 border-amber-200',
        heroAccentText: 'text-amber-800',
        heroTitle: 'Thin Margin Warning (<10%)',
      };
    }
    return {
      badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      heroBg: 'bg-emerald-50/60 border-emerald-200',
      heroAccentText: 'text-emerald-700',
      heroTitle: 'Profitable Bundle Tier',
    };
  };

  const heroTone = statusStyles(inspectedTier.status);

  return (
    <div className="w-full max-w-6xl mx-auto text-slate-900">
      {/* PART A — SXO INTERACTIVE CALCULATOR */}
      <section aria-label="Shopify Markets Bundle Profit Calculator Workspace">
        {/* Scenario Presets Toolbar */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              Cross-Border Scenario Presets
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <svg
                  className="w-3.5 h-3.5 text-slate-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                {copiedSummary ? 'Copied Summary' : 'Copy Summary'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <svg
                  className="w-3.5 h-3.5 text-slate-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {SCENARIO_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold leading-snug mb-1">
                    {preset.title}
                  </div>
                  <div
                    className={`text-xs leading-snug ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: INPUTS */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Market, Cost &amp; Fee Inputs
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure localized currency settings, landed costs, and cross-border fee layers.
              </p>
            </div>

            {/* Market Corridor & FX */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div>
                <label
                  htmlFor="market-corridor"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Base &amp; Target Market Currency
                </label>
                <select
                  id="market-corridor"
                  value={inputs.corridorId}
                  onChange={(e) =>
                    handleCorridorChange(e.target.value as MarketCorridorId)
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
                >
                  {CORRIDORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {inputs.corridorId === 'CUSTOM' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="custom-base-code"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Base Code
                    </label>
                    <input
                      id="custom-base-code"
                      type="text"
                      maxLength={4}
                      value={inputs.baseCurrency}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setInputs((prev) => ({
                          ...prev,
                          baseCurrency: val,
                          baseSymbol: val ? `${val} ` : '$',
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-target-code"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Target Code
                    </label>
                    <input
                      id="custom-target-code"
                      type="text"
                      maxLength={4}
                      value={inputs.targetCurrency}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setInputs((prev) => ({
                          ...prev,
                          targetCurrency: val,
                          targetSymbol: val ? `${val} ` : '',
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono uppercase"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="unit-cogs"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Unit COGS ({inputs.baseCurrency})
                  </label>
                  <input
                    id="unit-cogs"
                    type="number"
                    min="0"
                    step="0.1"
                    value={inputs.unitCogs}
                    onChange={(e) => updateNumberField('unitCogs', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="base-price"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Base Unit Price ({inputs.baseCurrency})
                  </label>
                  <input
                    id="base-price"
                    type="number"
                    min="0"
                    step="0.1"
                    value={inputs.baseSellingPrice}
                    onChange={(e) =>
                      updateNumberField('baseSellingPrice', e.target.value)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="exchange-rate"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    FX Rate (1 {inputs.baseCurrency} → {inputs.targetCurrency})
                  </label>
                  <input
                    id="exchange-rate"
                    type="number"
                    min="0.0001"
                    step="0.005"
                    value={inputs.exchangeRate}
                    onChange={(e) =>
                      updateNumberField('exchangeRate', e.target.value)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rounding-mode"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Price Rounding Rule
                  </label>
                  <select
                    id="rounding-mode"
                    value={inputs.roundingMode}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setInputs((prev) => ({
                        ...prev,
                        roundingMode: e.target.value as RoundingMode,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  >
                    <option value="exact">Exact Conversion</option>
                    <option value="dot99">Psychological .99</option>
                    <option value="dot95">Psychological .95</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Cross-Border Fee Stack */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-800">
                Cross-Border Fees &amp; Fulfillment
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="fx-buffer"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    FX &amp; Rounding Buffer (%)
                  </label>
                  <input
                    id="fx-buffer"
                    type="number"
                    min="0"
                    step="0.1"
                    value={inputs.fxBufferPct}
                    onChange={(e) =>
                      updateNumberField('fxBufferPct', e.target.value)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="duty-vat"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Duty / VAT / DDP Buffer (%)
                  </label>
                  <input
                    id="duty-vat"
                    type="number"
                    min="0"
                    step="0.5"
                    value={inputs.dutyVatPct}
                    onChange={(e) => updateNumberField('dutyVatPct', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="gateway-pct"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Intl. Gateway Fee (%)
                  </label>
                  <input
                    id="gateway-pct"
                    type="number"
                    min="0"
                    step="0.1"
                    value={inputs.gatewayPct}
                    onChange={(e) => updateNumberField('gatewayPct', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gateway-fixed"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Fixed Order Fee ({inputs.baseCurrency})
                  </label>
                  <input
                    id="gateway-fixed"
                    type="number"
                    min="0"
                    step="0.05"
                    value={inputs.gatewayFixed}
                    onChange={(e) =>
                      updateNumberField('gatewayFixed', e.target.value)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="fulfillment-cost"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Per-Order Cross-Border Shipping / Fulfillment ({inputs.baseCurrency})
                </label>
                <input
                  id="fulfillment-cost"
                  type="number"
                  min="0"
                  step="0.5"
                  value={inputs.fulfillmentCost}
                  onChange={(e) =>
                    updateNumberField('fulfillmentCost', e.target.value)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            {/* Editable Bundle Discount Tiers */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Editable Bundle Discount Tiers
                </span>
                <span className="text-xs text-slate-500">Qty &amp; % Off</span>
              </div>
              <div className="space-y-2">
                {inputs.tiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="grid grid-cols-12 items-center gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTierIndex(idx)}
                      className={`col-span-5 text-left px-2.5 py-2 rounded-lg border font-medium transition-colors cursor-pointer truncate ${
                        selectedTierIndex === idx
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tier.label}
                    </button>
                    <div className="col-span-3">
                      <label className="sr-only" htmlFor={`tier-qty-${idx}`}>
                        Tier {idx + 1} Quantity
                      </label>
                      <input
                        id={`tier-qty-${idx}`}
                        type="number"
                        min="1"
                        step="1"
                        value={tier.qty}
                        onChange={(e) =>
                          updateTierField(idx, 'qty', e.target.value)
                        }
                        aria-label={`${tier.label} quantity`}
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg font-mono tabular-nums text-right"
                      />
                    </div>
                    <div className="col-span-4 relative">
                      <label className="sr-only" htmlFor={`tier-disc-${idx}`}>
                        Tier {idx + 1} Discount Percent
                      </label>
                      <input
                        id={`tier-disc-${idx}`}
                        type="number"
                        min="0"
                        max="95"
                        step="1"
                        value={tier.discountPct}
                        onChange={(e) =>
                          updateTierField(idx, 'discountPct', e.target.value)
                        }
                        aria-label={`${tier.label} discount percentage`}
                        className="w-full pl-2.5 pr-6 py-1.5 text-sm border border-slate-200 rounded-lg font-mono tabular-nums text-right"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
                        %
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE PROFIT/LOSS DASHBOARD */}
          <div className="lg:col-span-7 space-y-5">
            {/* Primary Alert Hero Card */}
            <div
              className={`rounded-xl border p-5 transition-colors ${heroTone.heroBg}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md ${heroTone.badge}`}
                    >
                      {inspectedTier.status === 'LOSS' ? (
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          aria-hidden="true"
                        >
                          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      )}
                      {heroTone.heroTitle}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {inspectedTier.label} · {inspectedTier.qty}× at{' '}
                      {inspectedTier.discountPct}% off
                    </span>
                  </div>
                </div>

                {lossTiersCount > 0 ? (
                  <span className="text-xs font-medium text-rose-700">
                    {lossTiersCount} of {tierResults.length} tiers losing money
                  </span>
                ) : thinTiersCount > 0 ? (
                  <span className="text-xs font-medium text-amber-800">
                    {thinTiersCount} thin-margin tier{thinTiersCount > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-emerald-700">
                    All 4 tiers healthy
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-slate-600 mb-0.5">
                    Net Profit ({inputs.targetCurrency})
                  </div>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${heroTone.heroAccentText}`}
                  >
                    {formatMoney(
                      inspectedTier.netProfitTarget,
                      inputs.targetSymbol,
                      true
                    )}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                    {formatMoney(
                      inspectedTier.netProfitBase,
                      inputs.baseSymbol,
                      true
                    )}{' '}
                    {inputs.baseCurrency}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-600 mb-0.5">Net Margin</div>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${heroTone.heroAccentText}`}
                  >
                    {inspectedTier.netMarginPct.toFixed(1)}%
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                    on {formatMoney(inspectedTier.netPriceBase, inputs.baseSymbol)} net
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-600 mb-0.5">
                    Max Safe Discount
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {inspectedTier.maxSafeDiscountPct < 0
                      ? '0.0%'
                      : `${inspectedTier.maxSafeDiscountPct.toFixed(1)}%`}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    for {inspectedTier.qty}-unit bundle
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-600 mb-0.5">
                    Min Profitable Qty
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {inspectedTier.minProfitableQty === null
                      ? 'None'
                      : `${inspectedTier.minProfitableQty} units`}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    at {inspectedTier.discountPct}% discount
                  </div>
                </div>
              </div>

              {inspectedTier.roundingLeakBase > 0.005 && (
                <div className="mt-4 pt-3 border-t border-slate-200/70 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Localized unit price rounded from{' '}
                    <span className="font-mono tabular-nums">
                      {formatMoney(
                        inputs.baseSellingPrice * inputs.exchangeRate,
                        inputs.targetSymbol
                      )}
                    </span>{' '}
                    to{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {formatMoney(
                        inspectedTier.localizedUnitPriceTarget,
                        inputs.targetSymbol
                      )}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums font-medium text-rose-700">
                    Rounding leak:{' '}
                    {formatMoney(
                      -inspectedTier.roundingLeakBase,
                      inputs.baseSymbol
                    )}{' '}
                    ({inputs.baseCurrency})
                  </span>
                </div>
              )}
            </div>

            {/* Tier-by-Tier Profit & Loss Matrix Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Tier-by-Tier Cross-Border Profit &amp; Loss Matrix
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any row to inspect its unit economics and breakdown bar.
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500">
                  1 {inputs.baseCurrency} = {inputs.exchangeRate}{' '}
                  {inputs.targetCurrency}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Tier</th>
                      <th className="py-2.5 px-3 text-right">
                        Gross ({inputs.targetCurrency})
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        Net Paid ({inputs.targetCurrency})
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        FX+GW+Duty ({inputs.baseCurrency})
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        COGS+Ship ({inputs.baseCurrency})
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        Net Profit ({inputs.baseCurrency})
                      </th>
                      <th className="py-2.5 px-3 text-right">Margin</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {tierResults.map((row, idx) => {
                      const isSelected = idx === selectedTierIndex;
                      const style = statusStyles(row.status);
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedTierIndex(idx)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-slate-900/[0.04]'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                            <div>
                              {row.qty}× ({row.discountPct}% off)
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatMoney(row.grossBundleTarget, inputs.targetSymbol)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                            {formatMoney(row.netPriceTarget, inputs.targetSymbol)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatMoney(row.totalFeesBase, inputs.baseSymbol)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatMoney(row.totalCostBase, inputs.baseSymbol)}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                              row.netProfitBase < -0.005
                                ? 'text-rose-700'
                                : row.netMarginPct < 10
                                ? 'text-amber-800'
                                : 'text-emerald-700'
                            }`}
                          >
                            <div>
                              {formatMoney(
                                row.netProfitBase,
                                inputs.baseSymbol,
                                true
                              )}
                            </div>
                            <div className="text-[11px] font-normal text-slate-500">
                              {formatMoney(
                                row.netProfitTarget,
                                inputs.targetSymbol,
                                true
                              )}
                            </div>
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                              row.netProfitBase < -0.005
                                ? 'text-rose-700'
                                : row.netMarginPct < 10
                                ? 'text-amber-800'
                                : 'text-emerald-700'
                            }`}
                          >
                            {row.netMarginPct.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md ${style.badge}`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Visual Cost vs. Margin Breakdown Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Cost vs. Margin Breakdown ({inspectedTier.label})
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Baseline Gross Value:{' '}
                  {formatMoney(
                    inputs.baseSellingPrice * inspectedTier.qty,
                    inputs.baseSymbol
                  )}
                </span>
              </div>

              <div className="w-full h-7 bg-slate-100 rounded-lg overflow-hidden flex border border-slate-200">
                <div
                  style={{ width: `${Math.min(100, breakdownShares.costPct)}%` }}
                  className="bg-slate-800 h-full transition-all duration-200"
                  title={`COGS & Shipping: ${formatMoney(breakdownShares.costBase, inputs.baseSymbol)}`}
                />
                <div
                  style={{ width: `${Math.min(100, breakdownShares.feesPct)}%` }}
                  className="bg-amber-500 h-full transition-all duration-200"
                  title={`Cross-Border Fees: ${formatMoney(breakdownShares.feesBase, inputs.baseSymbol)}`}
                />
                <div
                  style={{
                    width: `${Math.min(100, breakdownShares.giveAwayPct)}%`,
                  }}
                  className="bg-indigo-500 h-full transition-all duration-200"
                  title={`Discount & Rounding: ${formatMoney(breakdownShares.giveAwayBase, inputs.baseSymbol)}`}
                />
                {breakdownShares.profitPct > 0 && (
                  <div
                    style={{
                      width: `${Math.min(100, breakdownShares.profitPct)}%`,
                    }}
                    className="bg-emerald-600 h-full transition-all duration-200"
                    title={`Net Retained Profit: ${formatMoney(breakdownShares.profitBase, inputs.baseSymbol)}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-1.5 text-slate-600 mb-1">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-slate-800 shrink-0"
                      aria-hidden="true"
                    />
                    <span>COGS &amp; Shipping</span>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatMoney(breakdownShares.costBase, inputs.baseSymbol)}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-1.5 text-slate-600 mb-1">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0"
                      aria-hidden="true"
                    />
                    <span>FX + GW + Duty</span>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatMoney(breakdownShares.feesBase, inputs.baseSymbol)}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-1.5 text-slate-600 mb-1">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-indigo-500 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Discount &amp; Round</span>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatMoney(breakdownShares.giveAwayBase, inputs.baseSymbol)}
                  </div>
                </div>

                <div
                  className={`p-2.5 rounded-lg border ${
                    breakdownShares.profitBase < -0.005
                      ? 'bg-rose-50 border-rose-200'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-slate-600 mb-1">
                    <span
                      className={`w-2.5 h-2.5 rounded-xs shrink-0 ${
                        breakdownShares.profitBase < -0.005
                          ? 'bg-rose-600'
                          : 'bg-emerald-600'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {breakdownShares.profitBase < -0.005
                        ? 'Net Bundle Loss'
                        : 'Net Profit'}
                    </span>
                  </div>
                  <div
                    className={`font-mono tabular-nums font-semibold ${
                      breakdownShares.profitBase < -0.005
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatMoney(
                      breakdownShares.profitBase,
                      inputs.baseSymbol,
                      true
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART B — COMPREHENSIVE IN-PAGE GUIDE + FAQS + END PROMPT */}
      <article className="mt-14 pt-10 border-t border-slate-200 space-y-12 text-slate-700 leading-relaxed">
        {/* 1. AEO Direct Answer & Core Margin Formula */}
        <section className="max-w-4xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-3">
            Why Cross-Border Shopify Markets Bundles Silently Lose Margin
          </h2>
          <p className="text-base text-slate-700 mb-5">
            International bundles turn unprofitable when percentage volume discounts
            stack onto localized currency rounding losses, Shopify Markets FX
            conversion spreads, international card surcharges, and VAT or duty-inclusive
            price absorption. Because cross-border fees deduct directly from discounted
            checkout revenue while landed COGS remain fixed, a bundle that yields a
            healthy domestic profit can flip into negative net margin abroad.
          </p>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Net Landed Bundle Profit Formula
            </h3>
            <p className="font-mono text-xs sm:text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3.5 overflow-x-auto">
              Net Landed Profit = (Localized Bundle Revenue × (1 − Discount%)) × (1 − FX%
              − Gateway% − DutyVAT%) − Fixed Order Fee − (Unit COGS × Qty) −
              Fulfillment Cost
            </p>
            <p className="text-xs text-slate-500 mt-2.5">
              Note: Localized Bundle Revenue equals{' '}
              <span className="font-mono">Rounded Target Unit Price ÷ FX Rate × Qty</span>
              . When Delivered Duty Paid (DDP) or VAT is included in the sticker price,
              the tax share reduces retained revenue before product costs are covered.
            </p>
          </div>
        </section>

        {/* 2. Why Multi-Currency Bundle Discounts Turn Negative */}
        <section className="max-w-4xl space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
              The 4 Hidden Margin Leaks in Multi-Currency Bundle Pricing
            </h2>
            <p className="text-base text-slate-700">
              Most merchants validate bundle tiers using domestic unit economics—taking
              retail price minus COGS and shipping, then applying a 15% to 25% tier
              discount. Using a dedicated{' '}
              <strong>multi currency discount margin estimator</strong> exposes four
              compounding leaks that appear only on cross-border orders.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                01. FX Conversion Buffers &amp; Psychological Rounding
              </h3>
              <p className="text-sm text-slate-700">
                Shopify Payments typically applies a 1.5% to 2.0% currency conversion
                fee alongside live mid-market FX spreads. When automatic price rounding
                rules (such as <span className="font-mono">.99</span> or{' '}
                <span className="font-mono">.95</span> endings) round a converted price
                downward—for example converting €24.38 into €23.99—you surrender 1.6%
                to 3.5% of gross revenue per unit before a single bundle discount code
                is applied.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                02. International Card &amp; Cross-Border Surcharges
              </h3>
              <p className="text-sm text-slate-700">
                Cross-border transactions incur higher processing rates than domestic
                checkouts. Between standard card fees (2.9%), international card
                assessments (+1.0% to +1.5%), and alternative local wallet fees, total
                gateway deductions frequently reach 3.9% to 4.8% plus a fixed per-order
                fee—silently erasing thin bundle margins on high-volume tiers.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                03. Duty-Inclusive (DDP) &amp; VAT Price Compression
              </h3>
              <p className="text-sm text-slate-700">
                Selling tax-inclusive into the UK (20% VAT), EU (19%–23% IOSS VAT), or
                GCC states (5% VAT plus customs clearance) compresses your true net
                selling price. If you absorb a 16.67% inclusive VAT share without
                raising localized market prices by a corresponding price adjustment,
                every 20% bundle discount effectively acts like a 37% reduction against
                your pre-tax baseline.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                04. Percentage Discounts vs. Fixed Landed Costs
              </h3>
              <p className="text-sm text-slate-700">
                Percentage discounts scale proportionally with basket size, whereas
                product COGS scale linearly per unit and cross-border parcel shipping
                starts with a heavy base weight cost. Once the discounted, post-fee
                revenue per incremental unit drops below unit COGS, adding units to a
                bundle accelerates losses instead of amortizing shipping.
              </p>
            </div>
          </div>
        </section>

        {/* 3. 3 Worked Cross-Border Bundle Examples */}
        <section className="max-w-4xl space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
              3 Worked Cross-Border Bundle Margin Examples
            </h2>
            <p className="text-base text-slate-700">
              Each numerical walkthrough below mirrors one of the interactive presets
              above so you can verify exactly where tiered bundles break down.
            </p>
          </div>

          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Example 1: US → UK (GBP) Duty-Inclusive 4-Pack (45% Domestic Margin SKU)
              </h3>
              <p className="text-sm text-slate-700 mb-3">
                A merchant sells a $40.00 skincare bottle ($22.00 landed COGS, $5.50
                international fulfillment) in the UK at 0.79 GBP/USD (£31.60 per unit),
                absorbing 17.0% DDP/VAT buffer, 2.0% FX conversion, and 4.0% + $0.30
                gateway fees (23.0% total variable fees):
              </p>
              <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700 font-mono tabular-nums">
                <li>
                  Qty 1 (0% Off): £31.60 ($40.00) − $9.50 fees − $27.50 costs = +$3.00
                  (+7.5% THIN MARGIN)
                </li>
                <li>
                  Buy 2 (15% Off): £53.72 ($68.00) − $15.94 fees − $49.50 costs = +$2.56
                  (+3.8% THIN MARGIN)
                </li>
                <li>
                  Buy 3 (20% Off): £75.84 ($96.00) − $22.38 fees − $71.50 costs = +$2.12
                  (+2.2% THIN MARGIN)
                </li>
                <li className="text-rose-700 font-semibold">
                  Buy 4 (25% Off): £94.80 ($120.00) − $27.90 fees − $93.50 costs =
                  −$1.40 (−£1.11 / −1.2% LOSS)
                </li>
              </ul>
              <p className="text-xs text-slate-500 mt-2.5">
                Result: At 25% off, each unit collects $23.10 after variable fees while
                costing $22.00 in COGS—leaving only $1.10/unit contribution, which fails
                to cover $5.50 shipping + $0.30 order fee.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Example 2: US → UAE (AED) High-Discount 3-Pack (50% Domestic Margin SKU)
              </h3>
              <p className="text-sm text-slate-700 mb-3">
                A supplement brand prices a $35.00 SKU ($17.50 COGS, $9.00 UAE air
                parcel shipping) at 3.6725 AED/USD (AED 128.54), with 2.0% FX buffer,
                4.5% + $0.30 cross-border gateway fee, and 10.0% VAT/customs clearance
                (16.5% variable fees):
              </p>
              <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700 font-mono tabular-nums">
                <li>
                  Buy 2 (15% Off): AED 218.51 ($59.50) − $10.12 fees − $44.00 costs =
                  +$5.38 (+9.0% THIN MARGIN)
                </li>
                <li className="text-rose-700 font-semibold">
                  Buy 3 (30% Off): AED 269.93 ($73.50) − $12.43 fees − $61.50 costs =
                  −$0.43 (−AED 1.58 / −0.6% LOSS)
                </li>
                <li className="text-rose-700 font-semibold">
                  Buy 4 (35% Off): AED 334.18 ($91.00) − $15.32 fees − $79.00 costs =
                  −$3.32 (−AED 12.19 / −3.6% LOSS)
                </li>
              </ul>
              <p className="text-xs text-slate-500 mt-2.5">
                Result: Even on a 50% domestic margin item, pushing a 30% off 3-pack in a
                high-fee MENA corridor drops net unit proceeds to $20.46—not enough to
                absorb $9.00 shipping across three units.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Example 3: US → EU (EUR) Psychological .99 Rounding Leak
              </h3>
              <p className="text-sm text-slate-700 mb-3">
                A $26.50 accessory ($14.00 COGS, $5.50 shipping) converts at 0.92
                EUR/USD to €24.38, but Shopify Markets <span className="font-mono">.99</span>{' '}
                rounding pulls the catalog price down to €23.99 ($26.08 equivalent)—a
                hidden −$0.42 (−1.6%) leak per unit before discounts, combined with 21.9%
                variable fees (2.0% FX + 3.9% gateway + 16.0% IOSS VAT):
              </p>
              <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700 font-mono tabular-nums">
                <li>
                  Buy 3 (20% Off): €57.58 ($62.58) − $14.01 fees − $47.50 costs = +$1.08
                  (+1.7% THIN MARGIN)
                </li>
                <li className="text-rose-700 font-semibold">
                  Buy 4 (25% Off, .99 Rounded): €71.97 ($78.23) − $17.42 fees − $61.50
                  costs = −$0.70 (−€0.64 / −1.1% LOSS)
                </li>
                <li className="text-emerald-700">
                  Buy 4 (25% Off, Exact €24.38): €73.14 ($79.50) − $17.71 fees − $61.50
                  costs = +$0.29 (+0.4% Break-Even)
                </li>
              </ul>
              <p className="text-xs text-slate-500 mt-2.5">
                Result: Switch the Rounding Rule dropdown between Exact Conversion and
                Psychological .99 in Preset 3 to see how a single €0.39 rounding drop flips
                the 4-pack negative.
              </p>
            </div>
          </div>
        </section>

        {/* 4. GEO & AIO Citation-Ready Benchmark Table */}
        <section className="max-w-5xl space-y-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
              Cross-Border Fee Layers &amp; Safe Bundle Discount Ceilings (Benchmark Table)
            </h2>
            <p className="text-base text-slate-700">
              Use these baseline cross-border fee ranges and maximum recommended bundle
              discount ceilings when configuring a{' '}
              <strong>cross border ecommerce bundle pricing tool</strong> or setting
              automated Shopify Markets market adjustments.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    <th className="py-3 px-4">Target Market Corridor</th>
                    <th className="py-3 px-4 text-right">FX &amp; Rounding Spread</th>
                    <th className="py-3 px-4 text-right">Intl. Gateway Fee</th>
                    <th className="py-3 px-4 text-right">Typical DDP / VAT Buffer</th>
                    <th className="py-3 px-4 text-right">Safe Cap (40% Margin SKU)</th>
                    <th className="py-3 px-4 text-right">Safe Cap (55% Margin SKU)</th>
                    <th className="py-3 px-4 text-right">Safe Cap (70% Margin SKU)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      US → United Kingdom (GBP)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">1.5% – 2.5%</td>
                    <td className="py-3 px-4 text-right font-mono">3.9% + $0.30</td>
                    <td className="py-3 px-4 text-right font-mono">16.7% (20% VAT incl.)</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                      8% – 10%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-amber-800">
                      18% – 20%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      30% – 35%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      US → Eurozone (EUR)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">1.5% – 3.0%</td>
                    <td className="py-3 px-4 text-right font-mono">3.9% + $0.30</td>
                    <td className="py-3 px-4 text-right font-mono">16.0% – 18.7% (IOSS)</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                      6% – 9%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-amber-800">
                      16% – 19%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      28% – 32%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      US → UAE (AED)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">2.0% – 2.5%</td>
                    <td className="py-3 px-4 text-right font-mono">4.4% + $0.30</td>
                    <td className="py-3 px-4 text-right font-mono">8.0% – 12.0%</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                      12% – 15%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-amber-800">
                      22% – 25%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      35% – 38%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      US → Canada (CAD)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">1.5% – 2.0%</td>
                    <td className="py-3 px-4 text-right font-mono">3.9% + $0.30</td>
                    <td className="py-3 px-4 text-right font-mono">5.0% – 11.5%</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                      14% – 17%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-amber-800">
                      24% – 28%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      36% – 40%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      US → Australia (AUD)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">1.5% – 2.5%</td>
                    <td className="py-3 px-4 text-right font-mono">3.9% + $0.30</td>
                    <td className="py-3 px-4 text-right font-mono">9.1% (10% GST incl.)</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                      13% – 16%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-amber-800">
                      23% – 26%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      35% – 38%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 5. Actionable Pricing Guardrails & Store Optimization Tips */}
        <section className="max-w-4xl space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Actionable Shopify Markets Bundle Pricing Guardrails
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                1. Add Market-Level Price Adjustments Before Enabling Bundles
              </h3>
              <p className="text-sm text-slate-700">
                When operating tax-inclusive markets like the UK or EU, apply a +10% to
                +18% Shopify Markets price adjustment (or market-specific catalog
                overrides) so your baseline pre-tax margin matches your domestic store
                before any Buy 2 / Buy 3 tier discount runs.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                2. Cap Bundle Tiers by Gross Margin Bracket, Not Competitor Anchors
              </h3>
              <p className="text-sm text-slate-700">
                Reserve 25%–30% off top-tier bundles strictly for products with 65%+
                domestic gross margins. For 40%–50% margin SKUs, cap cross-border tiers
                at 10%–15% off or reward higher quantities with free express shipping
                rather than uncapped percentage markdowns.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                3. Audit Psychological Rounding Thresholds Quarterly
              </h3>
              <p className="text-sm text-slate-700">
                Exchange rate shifts of 3%–5% frequently push localized prices across
                <span className="font-mono">.99</span> rounding boundaries. Whenever a
                pair moves unfavorably, verify that automatic rounding has not shaved an
                extra 2%–4% off low-AOV SKUs that serve as bundle building blocks.
              </p>
            </div>
          </div>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="max-w-4xl space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h2>

          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How does a Shopify Markets bundle profit calculator prevent cross-border losses?
              </h3>
              <p className="text-sm text-slate-700">
                A dedicated shopify markets bundle profit calculator models the full
                deduction stack—localized price rounding, FX conversion buffers,
                international gateway surcharges, and DDP duty or VAT absorption—before
                subtracting landed COGS and parcel shipping. By computing exact net
                margin across every tier, merchants catch loss-making Buy 3 or Buy 4
                discounts prior to launching global promotions.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why do Shopify Markets bundle discounts lose more money than domestic bundles?
              </h3>
              <p className="text-sm text-slate-700">
                Domestic bundles only absorb standard card processing and local parcel
                shipping. International bundles add a 1.5%–2.5% FX conversion spread,
                higher cross-border card fees, psychological rounding compression, and
                often 10%–20% tax-inclusive VAT buffers. Because those percentage fees
                compound alongside tier discounts, unit contribution falls below COGS
                much earlier abroad.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What is psychological rounding leak in multi-currency pricing?
              </h3>
              <p className="text-sm text-slate-700">
                Psychological rounding leak occurs when automated currency rules convert
                a base price into an odd foreign decimal—such as €24.38—and snap it
                downward to €23.99 to keep storefront pricing clean. While €0.39 looks
                minor on a single item, multiplying that hidden drop across a 3-pack or
                4-pack frequently pushes thin-margin bundles into negative profit.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How should I factor DDP duties and VAT into a multi currency discount margin estimator?
              </h3>
              <p className="text-sm text-slate-700">
                When your storefront displays tax-inclusive or Delivered Duty Paid
                prices, enter the percentage of the customer checkout price remitted to
                tax authorities—for example 16.7% for UK 20% inclusive VAT. A multi
                currency discount margin estimator deducts that share from discounted
                revenue first so you never mistake collected VAT for gross profit.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What is the maximum safe bundle discount for 45% to 55% margin products?
              </h3>
              <p className="text-sm text-slate-700">
                For 45% to 55% domestic gross margin SKUs sold cross-border with
                inclusive VAT and international shipping, maximum safe bundle discounts
                typically sit between 12% and 20% off depending on parcel weight.
                Offering 25% to 35% off requires either 65%+ base margins or a market
                price uplift to offset cross-border fee compression.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Should I use percentage discounts or fixed savings on international bundles?
              </h3>
              <p className="text-sm text-slate-700">
                Percentage discounts scale linearly with order value and can quickly
                erode profit when combined with free international shipping thresholds.
                Using a cross border ecommerce bundle pricing tool often reveals that
                tiered fixed-dollar savings or unlocking free DDP shipping at 3+ units
                preserves higher contribution margin than flat 20% to 30% sitewide
                bundle discounts.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What does minimum profitable bundle quantity mean when single units lose money?
              </h3>
              <p className="text-sm text-slate-700">
                In high-shipping corridors, a single-unit cross-border order can lose
                money because international parcel postage exceeds unit contribution.
                Minimum profitable bundle quantity calculates the exact unit count
                needed so cumulative contribution margin covers fixed shipping and
                gateway order fees, provided the bundle discount leaves unit proceeds
                above landed COGS.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Prompt to Build This Tool (English AI Builder Prompt Box) */}
        <section className="max-w-4xl pt-6 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Prompt to Build This Tool
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Copy this English specification prompt to recreate or customize this
                calculator in React and TypeScript.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>

          <pre className="bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed p-5 rounded-xl border border-slate-800 overflow-x-auto whitespace-pre-wrap">
            {AI_BUILDER_PROMPT}
          </pre>
        </section>
      </article>
    </div>
  );
}

export default ShopifyMarketsBundleProfitCalculator;
