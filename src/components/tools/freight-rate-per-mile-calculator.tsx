import { useMemo, useState } from 'react';

type CurrencyCode = 'USD' | 'GBP' | 'EUR';
type DistanceUnit = 'miles' | 'km';
type FuelUnit = 'mpg_gal' | 'l100km_litre';

interface CostBreakdown {
  maintenanceTires: number;
  insurancePermits: number;
  driverPay: number;
  tollsMisc: number;
}

interface FreightPreset {
  id: string;
  label: string;
  shortDesc: string;
  currency: CurrencyCode;
  distanceUnit: DistanceUnit;
  fuelUnit: FuelUnit;
  grossRate: number;
  loadedDistance: number;
  deadheadDistance: number;
  fuelPrice: number;
  fuelEfficiency: number;
  operatingCostOverride: number;
  costBreakdown: CostBreakdown;
  extraPay: number;
  includeExtraPay: boolean;
}

interface CalculatorState {
  activePresetId: string;
  currency: CurrencyCode;
  distanceUnit: DistanceUnit;
  fuelUnit: FuelUnit;
  grossRate: number;
  loadedDistance: number;
  deadheadDistance: number;
  fuelPrice: number;
  fuelEfficiency: number;
  useItemizedCosts: boolean;
  operatingCostOverride: number;
  costBreakdown: CostBreakdown;
  extraPay: number;
  includeExtraPay: boolean;
}

const MILES_TO_KM = 1.60934;
const US_GALLON_TO_LITRES = 3.78541;
const MPG_L100KM_CONSTANT = 235.214583;

const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; code: CurrencyCode; label: string }
> = {
  USD: { symbol: '$', code: 'USD', label: 'USD ($)' },
  GBP: { symbol: '£', code: 'GBP', label: 'GBP (£)' },
  EUR: { symbol: '€', code: 'EUR', label: 'EUR (€)' },
};

const FREIGHT_PRESETS: FreightPreset[] = [
  {
    id: 'dry-van',
    label: 'Long-Haul Dry Van',
    shortDesc: '53-ft van · Interstate lane',
    currency: 'USD',
    distanceUnit: 'miles',
    fuelUnit: 'mpg_gal',
    grossRate: 3150,
    loadedDistance: 1250,
    deadheadDistance: 85,
    fuelPrice: 3.85,
    fuelEfficiency: 6.8,
    operatingCostOverride: 1.08,
    costBreakdown: {
      maintenanceTires: 0.24,
      insurancePermits: 0.18,
      driverPay: 0.58,
      tollsMisc: 0.08,
    },
    extraPay: 0,
    includeExtraPay: true,
  },
  {
    id: 'flatbed',
    label: 'Regional Flatbed',
    shortDesc: 'Open-deck · Tarp & securement',
    currency: 'USD',
    distanceUnit: 'miles',
    fuelUnit: 'mpg_gal',
    grossRate: 1620,
    loadedDistance: 460,
    deadheadDistance: 60,
    fuelPrice: 3.9,
    fuelEfficiency: 6.1,
    operatingCostOverride: 1.22,
    costBreakdown: {
      maintenanceTires: 0.28,
      insurancePermits: 0.22,
      driverPay: 0.62,
      tollsMisc: 0.1,
    },
    extraPay: 100,
    includeExtraPay: true,
  },
  {
    id: 'reefer',
    label: 'Refrigerated / Reefer',
    shortDesc: 'Temp-controlled · High utilization',
    currency: 'USD',
    distanceUnit: 'miles',
    fuelUnit: 'mpg_gal',
    grossRate: 2950,
    loadedDistance: 940,
    deadheadDistance: 75,
    fuelPrice: 3.95,
    fuelEfficiency: 5.9,
    operatingCostOverride: 1.28,
    costBreakdown: {
      maintenanceTires: 0.32,
      insurancePermits: 0.22,
      driverPay: 0.64,
      tollsMisc: 0.1,
    },
    extraPay: 150,
    includeExtraPay: true,
  },
  {
    id: 'hotshot',
    label: 'Hotshot / Sprinter',
    shortDesc: 'Expedited · Class 3–5 or van',
    currency: 'USD',
    distanceUnit: 'miles',
    fuelUnit: 'mpg_gal',
    grossRate: 940,
    loadedDistance: 360,
    deadheadDistance: 45,
    fuelPrice: 3.8,
    fuelEfficiency: 13.5,
    operatingCostOverride: 0.68,
    costBreakdown: {
      maintenanceTires: 0.14,
      insurancePermits: 0.12,
      driverPay: 0.36,
      tollsMisc: 0.06,
    },
    extraPay: 0,
    includeExtraPay: true,
  },
  {
    id: 'uk-hgv',
    label: 'UK HGV Lane',
    shortDesc: '44-tonne artic · UK miles & litres',
    currency: 'GBP',
    distanceUnit: 'miles',
    fuelUnit: 'l100km_litre',
    grossRate: 920,
    loadedDistance: 280,
    deadheadDistance: 30,
    fuelPrice: 1.48,
    fuelEfficiency: 31.5,
    operatingCostOverride: 0.84,
    costBreakdown: {
      maintenanceTires: 0.18,
      insurancePermits: 0.14,
      driverPay: 0.44,
      tollsMisc: 0.08,
    },
    extraPay: 0,
    includeExtraPay: true,
  },
];

function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function parseNumericInput(raw: string): number {
  if (raw.trim() === '') return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

function formatMoney(value: number, currency: CurrencyCode, decimals = 2): string {
  const symbol = CURRENCY_META[currency].symbol;
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

function formatRate(value: number, currency: CurrencyCode, distUnit: DistanceUnit): string {
  const unitSuffix = distUnit === 'miles' ? 'mi' : 'km';
  return `${formatMoney(value, currency, 2)}/${unitSuffix}`;
}

function stateFromPreset(preset: FreightPreset): CalculatorState {
  return {
    activePresetId: preset.id,
    currency: preset.currency,
    distanceUnit: preset.distanceUnit,
    fuelUnit: preset.fuelUnit,
    grossRate: preset.grossRate,
    loadedDistance: preset.loadedDistance,
    deadheadDistance: preset.deadheadDistance,
    fuelPrice: preset.fuelPrice,
    fuelEfficiency: preset.fuelEfficiency,
    useItemizedCosts: false,
    operatingCostOverride: preset.operatingCostOverride,
    costBreakdown: { ...preset.costBreakdown },
    extraPay: preset.extraPay,
    includeExtraPay: preset.includeExtraPay,
  };
}

export default function FreightProfitCalculator() {
  const [state, setState] = useState<CalculatorState>(() =>
    stateFromPreset(FREIGHT_PRESETS[0]),
  );
  const [copied, setCopied] = useState(false);

  const distShort = state.distanceUnit === 'miles' ? 'mi' : 'km';
  const distLong = state.distanceUnit === 'miles' ? 'mile' : 'km';
  const currencySymbol = CURRENCY_META[state.currency].symbol;

  const applyPreset = (preset: FreightPreset) => {
    setState(stateFromPreset(preset));
    setCopied(false);
  };

  const handleReset = () => {
    const matchedPreset =
      FREIGHT_PRESETS.find((p) => p.id === state.activePresetId) ?? FREIGHT_PRESETS[0];
    setState(stateFromPreset(matchedPreset));
    setCopied(false);
  };

  const handleDistanceUnitChange = (nextUnit: DistanceUnit) => {
    if (nextUnit === state.distanceUnit) return;
    const distFactor = nextUnit === 'km' ? MILES_TO_KM : 1 / MILES_TO_KM;
    const perUnitFactor = 1 / distFactor;

    setState((prev) => ({
      ...prev,
      distanceUnit: nextUnit,
      loadedDistance: roundTo(prev.loadedDistance * distFactor, 0),
      deadheadDistance: roundTo(prev.deadheadDistance * distFactor, 0),
      operatingCostOverride: roundTo(prev.operatingCostOverride * perUnitFactor, 2),
      costBreakdown: {
        maintenanceTires: roundTo(prev.costBreakdown.maintenanceTires * perUnitFactor, 2),
        insurancePermits: roundTo(prev.costBreakdown.insurancePermits * perUnitFactor, 2),
        driverPay: roundTo(prev.costBreakdown.driverPay * perUnitFactor, 2),
        tollsMisc: roundTo(prev.costBreakdown.tollsMisc * perUnitFactor, 2),
      },
    }));
  };

  const handleFuelUnitChange = (nextFuelUnit: FuelUnit) => {
    if (nextFuelUnit === state.fuelUnit) return;

    setState((prev) => {
      const convertedPrice =
        nextFuelUnit === 'l100km_litre'
          ? roundTo(prev.fuelPrice / US_GALLON_TO_LITRES, 2)
          : roundTo(prev.fuelPrice * US_GALLON_TO_LITRES, 2);

      const convertedEff =
        prev.fuelEfficiency > 0
          ? roundTo(MPG_L100KM_CONSTANT / prev.fuelEfficiency, 1)
          : nextFuelUnit === 'l100km_litre'
            ? 34.0
            : 6.8;

      return {
        ...prev,
        fuelUnit: nextFuelUnit,
        fuelPrice: convertedPrice,
        fuelEfficiency: convertedEff,
      };
    });
  };

  const handleToggleItemized = (useItemized: boolean) => {
    setState((prev) => {
      if (useItemized === prev.useItemizedCosts) return prev;
      if (!useItemized) {
        const sum =
          prev.costBreakdown.maintenanceTires +
          prev.costBreakdown.insurancePermits +
          prev.costBreakdown.driverPay +
          prev.costBreakdown.tollsMisc;
        return {
          ...prev,
          useItemizedCosts: false,
          operatingCostOverride: roundTo(sum, 2),
        };
      }
      return {
        ...prev,
        useItemizedCosts: true,
      };
    });
  };

  const metrics = useMemo(() => {
    const loadedDist = Math.max(0, state.loadedDistance);
    const deadheadDist = Math.max(0, state.deadheadDistance);
    const totalDist = loadedDist + deadheadDist;
    const deadheadSharePct = totalDist > 0 ? (deadheadDist / totalDist) * 100 : 0;

    const baseGross = Math.max(0, state.grossRate);
    const extraPay = Math.max(0, state.extraPay);
    const effectiveGrossRevenue = baseGross + (state.includeExtraPay ? extraPay : 0);

    const totalMiles =
      state.distanceUnit === 'miles' ? totalDist : totalDist / MILES_TO_KM;
    const totalKm =
      state.distanceUnit === 'km' ? totalDist : totalDist * MILES_TO_KM;

    let fuelVolume = 0;
    if (state.fuelUnit === 'mpg_gal') {
      fuelVolume = state.fuelEfficiency > 0 ? totalMiles / state.fuelEfficiency : 0;
    } else {
      fuelVolume = (totalKm / 100) * Math.max(0, state.fuelEfficiency);
    }

    const totalFuelCost = fuelVolume * Math.max(0, state.fuelPrice);
    const fuelCostPerDist = totalDist > 0 ? totalFuelCost / totalDist : 0;

    const itemizedPerDist =
      Math.max(0, state.costBreakdown.maintenanceTires) +
      Math.max(0, state.costBreakdown.insurancePermits) +
      Math.max(0, state.costBreakdown.driverPay) +
      Math.max(0, state.costBreakdown.tollsMisc);

    const nonFuelCostPerDist = state.useItemizedCosts
      ? itemizedPerDist
      : Math.max(0, state.operatingCostOverride);

    const totalNonFuelCost = totalDist * nonFuelCostPerDist;
    const totalOperatingCost = totalFuelCost + totalNonFuelCost;
    const totalCostPerDist = totalDist > 0 ? totalOperatingCost / totalDist : 0;

    const allInRatePerDist = totalDist > 0 ? effectiveGrossRevenue / totalDist : 0;
    const loadedRatePerDist = loadedDist > 0 ? effectiveGrossRevenue / loadedDist : 0;
    const breakevenRatePerDist = totalCostPerDist;
    const rateSpreadPerDist = allInRatePerDist - breakevenRatePerDist;

    const netProfit = effectiveGrossRevenue - totalOperatingCost;
    const netMarginPct =
      effectiveGrossRevenue > 0 ? (netProfit / effectiveGrossRevenue) * 100 : 0;

    const fuelShareOfRev =
      effectiveGrossRevenue > 0
        ? Math.min(100, (totalFuelCost / effectiveGrossRevenue) * 100)
        : 0;
    const nonFuelShareOfRev =
      effectiveGrossRevenue > 0
        ? Math.min(100 - fuelShareOfRev, (totalNonFuelCost / effectiveGrossRevenue) * 100)
        : 0;
    const profitShareOfRev =
      effectiveGrossRevenue > 0 && netProfit > 0
        ? Math.max(0, 100 - fuelShareOfRev - nonFuelShareOfRev)
        : 0;

    let statusTone: 'strong' | 'solid' | 'thin' | 'loss' | 'empty' = 'solid';
    let statusLabel = 'Profitable Load';
    let statusHint = 'Revenue covers all trip expenses with healthy margin.';

    if (totalDist <= 0 || effectiveGrossRevenue <= 0) {
      statusTone = 'empty';
      statusLabel = 'Awaiting Trip Data';
      statusHint = 'Enter gross rate and trip distance to calculate load profit.';
    } else if (netProfit < 0) {
      statusTone = 'loss';
      statusLabel = 'Operating at Loss';
      statusHint = `Rate is ${formatRate(Math.abs(rateSpreadPerDist), state.currency, state.distanceUnit)} below breakeven.`;
    } else if (netMarginPct < 10) {
      statusTone = 'thin';
      statusLabel = 'Thin Margin (< 10%)';
      statusHint = 'Low buffer for delays, detention, or unexpected fuel spikes.';
    } else if (netMarginPct < 22) {
      statusTone = 'solid';
      statusLabel = 'Profitable Load';
      statusHint = 'Covers fuel and operating overhead with solid net return.';
    } else {
      statusTone = 'strong';
      statusLabel = 'Strong Margin (22%+)';
      statusHint = 'High-yield lane comfortably above breakeven rate.';
    }

    return {
      loadedDist,
      deadheadDist,
      totalDist,
      deadheadSharePct,
      effectiveGrossRevenue,
      fuelVolume,
      totalFuelCost,
      fuelCostPerDist,
      nonFuelCostPerDist,
      totalNonFuelCost,
      totalOperatingCost,
      totalCostPerDist,
      allInRatePerDist,
      loadedRatePerDist,
      breakevenRatePerDist,
      rateSpreadPerDist,
      netProfit,
      netMarginPct,
      fuelShareOfRev,
      nonFuelShareOfRev,
      profitShareOfRev,
      statusTone,
      statusLabel,
      statusHint,
    };
  }, [state]);

  const handleCopySummary = async () => {
    const presetName =
      FREIGHT_PRESETS.find((p) => p.id === state.activePresetId)?.label ?? 'Custom Load';
    const fuelVolLabel = state.fuelUnit === 'mpg_gal' ? 'gal' : 'L';
    const summary = [
      `FREIGHT LOAD PROFIT SUMMARY (${presetName})`,
      `Status: ${metrics.statusLabel}`,
      `Distance: ${metrics.loadedDist.toLocaleString()} ${distShort} loaded + ${metrics.deadheadDist.toLocaleString()} ${distShort} deadhead = ${metrics.totalDist.toLocaleString()} ${distShort} total (${metrics.deadheadSharePct.toFixed(1)}% deadhead)`,
      `Effective Gross Revenue: ${formatMoney(metrics.effectiveGrossRevenue, state.currency)}`,
      `All-In Rate Per ${distLong}: ${formatRate(metrics.allInRatePerDist, state.currency, state.distanceUnit)} (Loaded only: ${formatRate(metrics.loadedRatePerDist, state.currency, state.distanceUnit)})`,
      `Fuel Cost: ${formatMoney(metrics.totalFuelCost, state.currency)} (${formatRate(metrics.fuelCostPerDist, state.currency, state.distanceUnit)} · ${metrics.fuelVolume.toFixed(1)} ${fuelVolLabel})`,
      `Non-Fuel Operating Cost: ${formatMoney(metrics.totalNonFuelCost, state.currency)} (${formatRate(metrics.nonFuelCostPerDist, state.currency, state.distanceUnit)})`,
      `Total Operating Cost: ${formatMoney(metrics.totalOperatingCost, state.currency)} (${formatRate(metrics.totalCostPerDist, state.currency, state.distanceUnit)})`,
      `Breakeven Rate Per ${distLong}: ${formatRate(metrics.breakevenRatePerDist, state.currency, state.distanceUnit)}`,
      `Net Load Profit: ${formatMoney(metrics.netProfit, state.currency)} (${metrics.netMarginPct.toFixed(1)}% margin)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summary;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const statusStyles = {
    strong: {
      container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      badge: 'bg-emerald-600 text-white',
      profitText: 'text-emerald-700',
    },
    solid: {
      container: 'bg-emerald-50/70 border-emerald-200 text-emerald-900',
      badge: 'bg-emerald-600 text-white',
      profitText: 'text-emerald-700',
    },
    thin: {
      container: 'bg-amber-50 border-amber-200 text-amber-950',
      badge: 'bg-amber-600 text-white',
      profitText: 'text-amber-700',
    },
    loss: {
      container: 'bg-rose-50 border-rose-200 text-rose-950',
      badge: 'bg-rose-600 text-white',
      profitText: 'text-rose-700',
    },
    empty: {
      container: 'bg-slate-100 border-slate-200 text-slate-800',
      badge: 'bg-slate-600 text-white',
      profitText: 'text-slate-700',
    },
  }[metrics.statusTone];

  return (
    <div className="w-full text-slate-900 antialiased">
      {/* Main Interactive Calculator Shell */}
      <section
        aria-label="Freight Rate Per Mile and Net Profit Calculator"
        className="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        {/* Calculator Header & Unit Controls */}
        <div className="border-b border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Load Rate, Cost &amp; Net Profit Calculator
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Evaluate true all-in rate per {distLong} including deadhead, fuel burn, and operating overhead.
              </p>
            </div>

            {/* Unit & Currency Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Currency Selector */}
              <div
                role="group"
                aria-label="Currency"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
              >
                {(['USD', 'GBP', 'EUR'] as CurrencyCode[]).map((code) => {
                  const active = state.currency === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, currency: code }))}
                      className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {CURRENCY_META[code].label}
                    </button>
                  );
                })}
              </div>

              {/* Distance Unit Selector */}
              <div
                role="group"
                aria-label="Distance unit"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
              >
                <button
                  type="button"
                  onClick={() => handleDistanceUnitChange('miles')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    state.distanceUnit === 'miles'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Miles
                </button>
                <button
                  type="button"
                  onClick={() => handleDistanceUnitChange('km')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    state.distanceUnit === 'km'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kilometers
                </button>
              </div>

              {/* Fuel Efficiency Unit Selector */}
              <div
                role="group"
                aria-label="Fuel efficiency unit"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
              >
                <button
                  type="button"
                  onClick={() => handleFuelUnitChange('mpg_gal')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    state.fuelUnit === 'mpg_gal'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  MPG / Gal
                </button>
                <button
                  type="button"
                  onClick={() => handleFuelUnitChange('l100km_litre')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    state.fuelUnit === 'l100km_litre'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  L/100km / L
                </button>
              </div>
            </div>
          </div>

          {/* Freight & Equipment Presets */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Quick Equipment &amp; Lane Presets
              </span>
              <span className="text-xs text-slate-500">
                Loads realistic defaults · editable below
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {FREIGHT_PRESETS.map((preset) => {
                const isSelected = state.activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-xs font-semibold leading-snug">
                      {preset.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] leading-snug ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {preset.shortDesc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Two-Column Calculator Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Inputs */}
          <div className="space-y-8 border-b border-slate-200 p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r">
            {/* 1. Revenue & Distance */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                1. Load Revenue &amp; Trip Distance
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="gross-rate"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Total Gross Rate ({currencySymbol})
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-slate-500">
                      {currencySymbol}
                    </span>
                    <input
                      id="gross-rate"
                      type="number"
                      min={0}
                      step="10"
                      value={state.grossRate || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          grossRate: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="loaded-distance"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Loaded Distance ({distShort})
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="loaded-distance"
                      type="number"
                      min={0}
                      step="1"
                      value={state.loadedDistance || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          loadedDistance: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-10 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-slate-500">
                      {distShort}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="deadhead-distance"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Deadhead / Empty ({distShort})
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="deadhead-distance"
                      type="number"
                      min={0}
                      step="1"
                      value={state.deadheadDistance || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          deadheadDistance: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-10 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-slate-500">
                      {distShort}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>
                  Total Trip:{' '}
                  <strong className="font-mono font-semibold tabular-nums text-slate-900">
                    {metrics.totalDist.toLocaleString()} {distShort}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  Deadhead Share:{' '}
                  <strong
                    className={`font-mono font-semibold tabular-nums ${
                      metrics.deadheadSharePct > 15 ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {metrics.deadheadSharePct.toFixed(1)}%
                  </strong>
                </span>
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* 2. Fuel Cost & Efficiency */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Diesel Price &amp; Fuel Efficiency
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fuel-price"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Diesel Price ({currencySymbol} per{' '}
                    {state.fuelUnit === 'mpg_gal' ? 'Gallon' : 'Litre'})
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-slate-500">
                      {currencySymbol}
                    </span>
                    <input
                      id="fuel-price"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.fuelPrice || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          fuelPrice: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-12 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-slate-500">
                      /{state.fuelUnit === 'mpg_gal' ? 'gal' : 'L'}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="fuel-efficiency"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Truck Fuel Economy (
                    {state.fuelUnit === 'mpg_gal' ? 'MPG' : 'L/100km'})
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="fuel-efficiency"
                      type="number"
                      min={0}
                      step="0.1"
                      value={state.fuelEfficiency || ''}
                      placeholder="0.0"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          fuelEfficiency: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-16 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-slate-500">
                      {state.fuelUnit === 'mpg_gal' ? 'MPG' : 'L/100km'}
                    </span>
                  </div>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                Estimated fuel required:{' '}
                <span className="font-mono font-medium tabular-nums text-slate-700">
                  {metrics.fuelVolume.toFixed(1)}{' '}
                  {state.fuelUnit === 'mpg_gal' ? 'gallons' : 'litres'}
                </span>{' '}
                across {metrics.totalDist.toLocaleString()} {distShort}.
              </p>
            </div>

            <hr className="border-slate-200" />

            {/* 3. Non-Fuel Fixed & Variable Operating Cost */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    3. Operating Cost Per {distLong} (Excl. Fuel)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Maintenance, tires, insurance, driver pay, and tolls/permits.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Operating cost input mode"
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleItemized(false)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      !state.useItemizedCosts
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Quick Rate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleItemized(true)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      state.useItemizedCosts
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Itemize Breakdown
                  </button>
                </div>
              </div>

              {!state.useItemizedCosts ? (
                <div className="mt-4 max-w-xs">
                  <label
                    htmlFor="operating-cost-per-dist"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Operating Cost ({currencySymbol} per {distLong})
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-slate-500">
                      {currencySymbol}
                    </span>
                    <input
                      id="operating-cost-per-dist"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.operatingCostOverride || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          operatingCostOverride: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-12 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-slate-500">
                      /{distShort}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cost-maint"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Maintenance &amp; Tires ({currencySymbol}/{distShort})
                    </label>
                    <input
                      id="cost-maint"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.costBreakdown.maintenanceTires || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          costBreakdown: {
                            ...prev.costBreakdown,
                            maintenanceTires: parseNumericInput(e.target.value),
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cost-insurance"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Insurance, Permits &amp; Truck Fixed ({currencySymbol}/{distShort})
                    </label>
                    <input
                      id="cost-insurance"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.costBreakdown.insurancePermits || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          costBreakdown: {
                            ...prev.costBreakdown,
                            insurancePermits: parseNumericInput(e.target.value),
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cost-driver"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Driver Pay / Owner Draw ({currencySymbol}/{distShort})
                    </label>
                    <input
                      id="cost-driver"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.costBreakdown.driverPay || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          costBreakdown: {
                            ...prev.costBreakdown,
                            driverPay: parseNumericInput(e.target.value),
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cost-tolls"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Tolls, Scales &amp; Misc ({currencySymbol}/{distShort})
                    </label>
                    <input
                      id="cost-tolls"
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.costBreakdown.tollsMisc || ''}
                      placeholder="0.00"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          costBreakdown: {
                            ...prev.costBreakdown,
                            tollsMisc: parseNumericInput(e.target.value),
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-medium tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div className="sm:col-span-2 text-xs text-slate-600">
                    Combined non-fuel operating cost:{' '}
                    <strong className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatRate(metrics.nonFuelCostPerDist, state.currency, state.distanceUnit)}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <hr className="border-slate-200" />

            {/* 4. Optional Accessorials / Extra Pay */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    4. Accessorials &amp; Extra Pay (Optional)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Detention, lumper reimbursement, tarp pay, or fuel surcharge.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Include accessorials in revenue"
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, includeExtraPay: true }))
                    }
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      state.includeExtraPay
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Include in Gross
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, includeExtraPay: false }))
                    }
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      !state.includeExtraPay
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Exclude
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-full max-w-xs">
                  <label
                    htmlFor="extra-pay"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Extra Pay / Surcharge ({currencySymbol})
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-slate-500">
                      {currencySymbol}
                    </span>
                    <input
                      id="extra-pay"
                      type="number"
                      min={0}
                      step="10"
                      value={state.extraPay || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          extraPay: parseNumericInput(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 font-mono text-sm font-medium tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-500 sm:pt-5">
                  {state.includeExtraPay
                    ? `Added to base rate · Effective revenue: ${formatMoney(metrics.effectiveGrossRevenue, state.currency, 0)}`
                    : 'Excluded from load profit (pass-through or unconfirmed).'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Live Calculated Outputs */}
          <div className="bg-slate-50/70 p-6 sm:p-8 lg:col-span-5">
            <div className="lg:sticky lg:top-6">
              {/* Status Banner */}
              <div
                className={`rounded-lg border px-4 py-3 ${statusStyles.container}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${statusStyles.badge}`}
                  >
                    {metrics.statusLabel}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    Margin: {metrics.netMarginPct.toFixed(1)}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed">{metrics.statusHint}</p>
              </div>

              {/* Net Profit Hero Readout */}
              <div className="mt-6 border-b border-slate-200 pb-6">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-slate-600">
                    Estimated Net Profit
                  </span>
                  <span className="text-xs text-slate-500">
                    Gross {formatMoney(metrics.effectiveGrossRevenue, state.currency, 0)}
                  </span>
                </div>
                <div
                  className={`mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums ${statusStyles.profitText}`}
                >
                  {formatMoney(metrics.netProfit, state.currency)}
                </div>

                {/* Revenue Allocation Bar */}
                {metrics.effectiveGrossRevenue > 0 && (
                  <div className="mt-4">
                    <div
                      aria-hidden="true"
                      className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
                    >
                      <div
                        style={{ width: `${metrics.fuelShareOfRev}%` }}
                        className="bg-amber-500 transition-all duration-150"
                      />
                      <div
                        style={{ width: `${metrics.nonFuelShareOfRev}%` }}
                        className="bg-slate-600 transition-all duration-150"
                      />
                      {metrics.profitShareOfRev > 0 && (
                        <div
                          style={{ width: `${metrics.profitShareOfRev}%` }}
                          className="bg-emerald-600 transition-all duration-150"
                        />
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-amber-500" />
                        Fuel {metrics.fuelShareOfRev.toFixed(0)}%
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-slate-600" />
                        Operating {metrics.nonFuelShareOfRev.toFixed(0)}%
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-sm ${
                            metrics.netProfit >= 0 ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        {metrics.netProfit >= 0
                          ? `Net ${metrics.netMarginPct.toFixed(0)}%`
                          : 'Loss'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Key Rate & Cost Metrics Table */}
              <dl className="divide-y divide-slate-200 text-sm">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt>
                    <span className="block font-medium text-slate-800">
                      All-In Rate Per {distLong}
                    </span>
                    <span className="block text-xs text-slate-500">
                      Loaded only:{' '}
                      <span className="font-mono tabular-nums">
                        {formatRate(metrics.loadedRatePerDist, state.currency, state.distanceUnit)}
                      </span>
                    </span>
                  </dt>
                  <dd className="font-mono text-lg font-bold tabular-nums text-slate-900">
                    {formatRate(metrics.allInRatePerDist, state.currency, state.distanceUnit)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt>
                    <span className="block font-medium text-slate-800">
                      Breakeven Rate Per {distLong}
                    </span>
                    <span className="block text-xs text-slate-500">
                      Spread:{' '}
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          metrics.rateSpreadPerDist >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {metrics.rateSpreadPerDist >= 0 ? '+' : ''}
                        {formatRate(metrics.rateSpreadPerDist, state.currency, state.distanceUnit)}
                      </span>
                    </span>
                  </dt>
                  <dd className="font-mono text-base font-semibold tabular-nums text-slate-900">
                    {formatRate(metrics.breakevenRatePerDist, state.currency, state.distanceUnit)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt>
                    <span className="block font-medium text-slate-800">
                      Fuel Cost Per {distLong}
                    </span>
                    <span className="block text-xs text-slate-500">
                      Trip fuel total
                    </span>
                  </dt>
                  <dd className="text-right">
                    <span className="block font-mono font-semibold tabular-nums text-slate-900">
                      {formatRate(metrics.fuelCostPerDist, state.currency, state.distanceUnit)}
                    </span>
                    <span className="block font-mono text-xs tabular-nums text-slate-500">
                      {formatMoney(metrics.totalFuelCost, state.currency)}
                    </span>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt>
                    <span className="block font-medium text-slate-800">
                      Non-Fuel Operating Cost
                    </span>
                    <span className="block text-xs text-slate-500">
                      {formatRate(metrics.nonFuelCostPerDist, state.currency, state.distanceUnit)}{' '}
                      × {metrics.totalDist.toLocaleString()} {distShort}
                    </span>
                  </dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatMoney(metrics.totalNonFuelCost, state.currency)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt>
                    <span className="block font-semibold text-slate-900">
                      Total Operating Cost
                    </span>
                    <span className="block text-xs text-slate-500">
                      Fuel + fixed &amp; variable costs
                    </span>
                  </dt>
                  <dd className="text-right">
                    <span className="block font-mono text-base font-bold tabular-nums text-slate-900">
                      {formatMoney(metrics.totalOperatingCost, state.currency)}
                    </span>
                    <span className="block font-mono text-xs tabular-nums text-slate-500">
                      {formatRate(metrics.totalCostPerDist, state.currency, state.distanceUnit)}
                    </span>
                  </dd>
                </div>
              </dl>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  {copied ? (
                    <>
                      <svg
                        aria-hidden="true"
                        className="h-4 w-4 text-emerald-400"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Copied Trip Summary
                    </>
                  ) : (
                    <>
                      <svg
                        aria-hidden="true"
                        className="h-4 w-4 text-slate-300"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                        <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
                      </svg>
                      Copy Trip Summary
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 text-slate-500"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0v2.43l-.31-.31A7 7 0 003.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0113.89 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEO Guide, Benchmarks Table & FAQs */}
      <article className="mt-14 space-y-12 border-t border-slate-200 pt-12 text-slate-700">
        {/* Formulas & Deadhead Guide */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How to Calculate Freight Rate Per Mile &amp; True Load Profit
          </h2>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            Looking only at the loaded rate on a broker rate confirmation is one of the fastest ways to misjudge a load&apos;s real profitability. Owner-operators and dispatchers rely on two core metrics—<strong>All-In Rate Per Mile</strong> and <strong>Breakeven Rate Per Mile</strong>—to verify that a load actually puts money in the bank after fuel, deadhead, and truck overhead.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900">
                All-In Rate Per Mile vs. Loaded Rate Per Mile
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                <strong>Loaded Rate Per Mile</strong> divides gross pay strictly by paid loaded miles, which artificially inflates the number whenever you have a long empty reposition. <strong>All-In Rate Per Mile</strong> divides total revenue by every mile your wheels turn:
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
                All-In RPM = Gross Load Revenue ÷ (Loaded Miles + Deadhead Miles)
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Example: A $2,500 load running 800 loaded miles pays $3.13/mi loaded, but with 200 deadhead miles to pick it up, your true All-In RPM drops to $2.50/mi.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900">
                How Breakeven Rate Per Mile Is Calculated
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Your <strong>Breakeven Rate Per Mile</strong> is the exact minimum all-in rate required to cover fuel and all fixed and variable operating expenses ($0 net profit) across the entire trip:
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
                Breakeven RPM = (Total Fuel Cost + Non-Fuel Operating Cost) ÷ Total Miles
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Any rate above your breakeven RPM contributes directly to net profit. Most small fleets aim for at least a 15%–25% cushion above breakeven to absorb weather delays, detention, and maintenance reserves.
              </p>
            </div>
          </div>
        </section>

        {/* Freight & Truck Type Comparison Table */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Freight Cost Per Mile &amp; Rate Benchmarks by Equipment Type
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
            Typical operating benchmarks vary significantly by trailer class, gross vehicle weight, and regional diesel prices. Use these baseline figures to sanity-check your carrier cost per mile assumptions.
          </p>

          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3.5">Equipment Type</th>
                  <th className="px-4 py-3.5 text-right">Typical Fuel Economy</th>
                  <th className="px-4 py-3.5 text-right">Non-Fuel Cost / Mi</th>
                  <th className="px-4 py-3.5 text-right">Target All-In Rate</th>
                  <th className="px-4 py-3.5">Key Cost &amp; Margin Drivers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">Dry Van (53-ft)</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">6.5 – 7.5 MPG</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$0.98 – $1.20</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$2.10 – $2.85</td>
                  <td className="px-4 py-3 text-slate-600">High spot-market competition; minimizing deadhead is critical</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">Flatbed / Step Deck</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">5.8 – 6.6 MPG</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$1.15 – $1.40</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$2.65 – $3.50</td>
                  <td className="px-4 py-3 text-slate-600">Securement gear, tarp fees, heavier tare weight &amp; aero drag</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">Reefer (Refrigerated)</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">5.5 – 6.4 MPG</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$1.20 – $1.45</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$2.55 – $3.45</td>
                  <td className="px-4 py-3 text-slate-600">Reefer fuel burn, unit maintenance, detention &amp; lumper waits</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">Box Truck (26-ft)</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">8.0 – 10.5 MPG</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$0.75 – $1.05</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">$1.85 – $2.60</td>
                  <td className="px-4 py-3 text-slate-600">Shorter regional runs, higher urban idle time &amp; liftgate fees</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">UK HGV (44t Artic)</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">29 – 34 L/100km</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">£0.75 – £1.00</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">£1.80 – £2.65</td>
                  <td className="px-4 py-3 text-slate-600">High UK diesel duty, VED/levies, driver hours &amp; backhaul match</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Practical Margin Tips & Internal Tool Links */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Practical Ways to Improve Net Profit Per Mile
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                1. Cap Deadhead Miles Below 10%
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Every empty mile burns fuel and accelerates tire and engine wear with zero revenue offset. When booking backhauls, compare the combined round-trip all-in rate rather than accepting a cheap reload blindly.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                2. Model Fuel Burn Before Accepting Long Lanes
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Mountain grades, winter blend diesel, and 70+ mph cruising speeds can cut MPG by 12%–18%. Estimate exact trip fuel spend ahead of dispatch using our{' '}
                <a
                  href="/tools/semi-truck-fuel-cost-calculator/"
                  className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
                >
                  Semi Truck Fuel Cost Calculator
                </a>
                .
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                3. Track True Cost Per Mile Monthly
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Include escrow reserves for tires, PMs, and irregular repairs inside your non-fuel operating cost per mile—not just immediate cash outlays.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                4. Audit Accessorials &amp; Light-Truck Moves
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Always verify detention, layover, and tarp pay on the rate confirmation. For smaller box truck or personal haul estimates, check our{' '}
                <a
                  href="/tools/moving-truck-fuel-cost-calculator/"
                  className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
                >
                  Moving Truck Fuel Cost Calculator
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Freight Rate &amp; Trucking Cost Per Mile FAQs
          </h2>
          <div className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-6">
            <div className="py-5">
              <h3 className="text-base font-bold text-slate-900">
                How does a freight rate per mile calculator work?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                A freight rate per mile calculator divides your total load revenue (gross rate plus included accessorials) by total trip miles—combining both loaded miles and empty deadhead miles—then subtracts fuel cost and fixed/variable operating costs to reveal your true net load profit and breakeven rate.
              </p>
            </div>
            <div className="py-5">
              <h3 className="text-base font-bold text-slate-900">
                What is the cost per mile trucking formula?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                The cost per mile trucking formula is <span className="font-mono text-xs text-slate-800">(Total Fuel Cost + Fixed &amp; Variable Operating Expenses) ÷ Total Miles Driven</span>. Fixed and variable expenses typically include truck payment/depreciation, insurance, permits, maintenance/tires, driver pay, and tolls.
              </p>
            </div>
            <div className="py-5">
              <h3 className="text-base font-bold text-slate-900">
                How do deadhead miles affect load profit?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Deadhead miles reduce your effective rate per mile while adding full fuel, tire, and maintenance costs. A high-paying short haul can quickly turn unprofitable if you have to drive 150 empty miles just to reach the shipper.
              </p>
            </div>
            <div className="py-5">
              <h3 className="text-base font-bold text-slate-900">
                What is a good profit margin per load for an owner-operator?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                After paying fuel, maintenance reserves, insurance, and a realistic driver wage to yourself, a healthy net operating margin is generally 15% to 25% of gross revenue. Margins under 10% leave little room for detention or unexpected repairs.
              </p>
            </div>
            <div className="py-5">
              <h3 className="text-base font-bold text-slate-900">
                Should I include fuel surcharge (FSC) and detention in gross revenue?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Yes—if the broker or shipper pays fuel surcharge, detention, or tarp fees directly to you as revenue, keep &ldquo;Include in Gross&rdquo; selected. If an accessorial is strictly a dollar-for-dollar pass-through reimbursement (like an exact lumper receipt you pay out of pocket), toggle it to &ldquo;Exclude&rdquo; so your profit isn&apos;t overstated.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
