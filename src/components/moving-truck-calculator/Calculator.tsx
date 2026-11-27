import React, { useMemo } from 'react';
import {
  Copy,
  RotateCcw,
  ArrowLeftRight,
  Fuel,
  Gauge,
  Route,
  Weight,
  Check,
} from 'lucide-react';
import {
  TRUCK_PRESETS,
  METRIC_CURRENCIES,
  MILES_TO_KM,
  GAL_TO_LITRES,
  MPG_L100_FACTOR,
  type TruckPreset,
} from '../../data/moving-trucks';

export type UnitSystem = 'imperial' | 'metric';

export interface CalculatorState {
  unitSystem: UnitSystem;
  metricCurrencyCode: string;
  presetId: string;
  distanceStr: string;
  isRoundTrip: boolean;
  efficiencyStr: string;
  fuelPriceStr: string;
  tankSizeStr: string;
  isHeavyLoad: boolean;
}

interface CalculatorProps {
  state: CalculatorState;
  onChange: React.Dispatch<React.SetStateAction<CalculatorState>>;
  onCopySummary: (summaryText: string) => void;
  copiedRecently: boolean;
  onReset: () => void;
  distanceInputRef: React.RefObject<HTMLInputElement | null>;
}

const parsePositive = (val: string): number => {
  const n = parseFloat(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const roundTo = (num: number, decimals: number): string => {
  if (!Number.isFinite(num) || num <= 0) return '0';
  const factor = Math.pow(10, decimals);
  return String(Math.round(num * factor) / factor);
};

export const Calculator: React.FC<CalculatorProps> = ({
  state,
  onChange,
  onCopySummary,
  copiedRecently,
  onReset,
  distanceInputRef,
}) => {
  const {
    unitSystem,
    metricCurrencyCode,
    presetId,
    distanceStr,
    isRoundTrip,
    efficiencyStr,
    fuelPriceStr,
    tankSizeStr,
    isHeavyLoad,
  } = state;

  const isImperial = unitSystem === 'imperial';

  const activeCurrency = useMemo(() => {
    if (isImperial) {
      return { code: 'USD', symbol: '$', label: 'USD ($)' };
    }
    return (
      METRIC_CURRENCIES.find((c) => c.code === metricCurrencyCode) ||
      METRIC_CURRENCIES[0]
    );
  }, [isImperial, metricCurrencyCode]);

  const activePreset: TruckPreset = useMemo(
    () => TRUCK_PRESETS.find((t) => t.id === presetId) || TRUCK_PRESETS[0],
    [presetId]
  );

  const quickPresets = useMemo(
    () => TRUCK_PRESETS.filter((t) => t.quickPill),
    []
  );

  const presetMatchesCurrentSpecs = useMemo(() => {
    if (activePreset.id === 'custom') return true;
    const eff = parsePositive(efficiencyStr);
    const tank = parsePositive(tankSizeStr);
    const expectedEff = isImperial ? activePreset.mpg : activePreset.lPer100km;
    const expectedTank = isImperial
      ? activePreset.tankGallons
      : Math.round(activePreset.tankGallons * GAL_TO_LITRES * 10) / 10;
    return (
      Math.abs(eff - expectedEff) < 0.15 &&
      Math.abs(tank - expectedTank) < 1.5
    );
  }, [activePreset, efficiencyStr, tankSizeStr, isImperial]);

  const handleUnitSwitch = (nextUnit: UnitSystem) => {
    if (nextUnit === unitSystem) return;

    const curDist = parsePositive(distanceStr);
    const curEff = parsePositive(efficiencyStr);
    const curPrice = parsePositive(fuelPriceStr);
    const curTank = parsePositive(tankSizeStr);

    let nextDist = '';
    let nextEff = '';
    let nextPrice = '';
    let nextTank = '';

    if (nextUnit === 'metric') {
      nextDist = curDist > 0 ? roundTo(curDist * MILES_TO_KM, 0) : '';
      if (activePreset.id !== 'custom' && presetMatchesCurrentSpecs) {
        nextEff = String(activePreset.lPer100km);
        nextTank = roundTo(activePreset.tankGallons * GAL_TO_LITRES, 0);
      } else {
        nextEff = curEff > 0 ? roundTo(MPG_L100_FACTOR / curEff, 1) : '';
        nextTank = curTank > 0 ? roundTo(curTank * GAL_TO_LITRES, 1) : '';
      }
      nextPrice = curPrice > 0 ? roundTo(curPrice / GAL_TO_LITRES, 2) : '';
    } else {
      nextDist = curDist > 0 ? roundTo(curDist / MILES_TO_KM, 0) : '';
      if (activePreset.id !== 'custom' && presetMatchesCurrentSpecs) {
        nextEff = String(activePreset.mpg);
        nextTank = String(activePreset.tankGallons);
      } else {
        nextEff = curEff > 0 ? roundTo(MPG_L100_FACTOR / curEff, 1) : '';
        nextTank = curTank > 0 ? roundTo(curTank / GAL_TO_LITRES, 1) : '';
      }
      nextPrice = curPrice > 0 ? roundTo(curPrice * GAL_TO_LITRES, 2) : '';
    }

    onChange((prev) => ({
      ...prev,
      unitSystem: nextUnit,
      distanceStr: nextDist,
      efficiencyStr: nextEff,
      fuelPriceStr: nextPrice,
      tankSizeStr: nextTank,
    }));
  };

  const handleSelectPreset = (nextId: string) => {
    const preset = TRUCK_PRESETS.find((t) => t.id === nextId);
    if (!preset) return;

    if (preset.id === 'custom') {
      onChange((prev) => ({
        ...prev,
        presetId: 'custom',
      }));
      return;
    }

    onChange((prev) => ({
      ...prev,
      presetId: preset.id,
      efficiencyStr:
        prev.unitSystem === 'imperial'
          ? String(preset.mpg)
          : String(preset.lPer100km),
      tankSizeStr:
        prev.unitSystem === 'imperial'
          ? String(preset.tankGallons)
          : roundTo(preset.tankGallons * GAL_TO_LITRES, 0),
    }));
  };

  const results = useMemo(() => {
    const baseDist = parsePositive(distanceStr);
    const totalDist = baseDist * (isRoundTrip ? 2 : 1);
    const baseEff = parsePositive(efficiencyStr);
    const fuelPrice = parsePositive(fuelPriceStr);
    const tankSize = parsePositive(tankSizeStr);

    let effectiveEfficiency = baseEff;
    let gallonsNeeded = 0;
    let litresNeeded = 0;
    let totalCost = 0;
    let costPerDist = 0;
    let fullTankCost = tankSize * fuelPrice;
    let tankRange = 0;
    let tanksRequired = 0;

    if (isImperial) {
      effectiveEfficiency = baseEff * (isHeavyLoad ? 0.88 : 1);
      gallonsNeeded =
        effectiveEfficiency > 0 ? totalDist / effectiveEfficiency : 0;
      litresNeeded = gallonsNeeded * GAL_TO_LITRES;
      totalCost = gallonsNeeded * fuelPrice;
      costPerDist = totalDist > 0 ? totalCost / totalDist : 0;
      tankRange = tankSize * effectiveEfficiency;
      tanksRequired = tankSize > 0 ? gallonsNeeded / tankSize : 0;
    } else {
      effectiveEfficiency =
        baseEff > 0 ? baseEff / (isHeavyLoad ? 0.88 : 1) : 0;
      litresNeeded = (totalDist / 100) * effectiveEfficiency;
      gallonsNeeded = litresNeeded / GAL_TO_LITRES;
      totalCost = litresNeeded * fuelPrice;
      costPerDist = totalDist > 0 ? totalCost / totalDist : 0;
      tankRange =
        effectiveEfficiency > 0 ? (tankSize / effectiveEfficiency) * 100 : 0;
      tanksRequired = tankSize > 0 ? litresNeeded / tankSize : 0;
    }

    const totalFillUps =
      tanksRequired > 0 ? Math.max(1, Math.ceil(tanksRequired)) : 0;
    const enRouteStops = totalFillUps > 1 ? totalFillUps - 1 : 0;

    return {
      totalDist,
      effectiveEfficiency,
      gallonsNeeded,
      litresNeeded,
      totalCost,
      costPerDist,
      fullTankCost,
      tankRange,
      tanksRequired,
      totalFillUps,
      enRouteStops,
    };
  }, [
    distanceStr,
    isRoundTrip,
    efficiencyStr,
    fuelPriceStr,
    tankSizeStr,
    isHeavyLoad,
    isImperial,
  ]);

  const formatMoney = (value: number) => {
    const formatted = value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${activeCurrency.symbol}${formatted}`;
  };

  const handleCopy = () => {
    const sym = activeCurrency.symbol;
    const distUnit = isImperial ? 'miles' : 'km';
    const effUnit = isImperial ? 'MPG' : 'L/100km';
    const volUnit = isImperial ? 'gal' : 'L';
    const loadLabel = isHeavyLoad
      ? 'Heavy / Full Household Load (-12% MPG)'
      : 'Empty / Light Load';
    const routeLabel = isRoundTrip ? 'Round Trip (x2)' : 'One-Way';

    const summary = [
      `Moving Truck Fuel Estimate (${activePreset.name})`,
      `Route: ${results.totalDist.toLocaleString()} ${distUnit} (${routeLabel})`,
      `Load Weight: ${loadLabel}`,
      `Effective Fuel Economy: ${results.effectiveEfficiency.toFixed(1)} ${effUnit}`,
      `Fuel Price: ${sym}${parsePositive(fuelPriceStr).toFixed(2)} / ${volUnit}`,
      `--------------------------------`,
      `Estimated Trip Fuel Cost: ${formatMoney(results.totalCost)}`,
      `Total Fuel Needed: ${results.gallonsNeeded.toFixed(1)} gal (${results.litresNeeded.toFixed(1)} L)`,
      `Cost Per ${isImperial ? 'Mile' : 'Km'}: ${formatMoney(results.costPerDist)}`,
      `Full Tank Fill-Up Cost: ${formatMoney(results.fullTankCost)}`,
      `Estimated Refuel Stops: ${results.tanksRequired.toFixed(2)} tanks (${results.totalFillUps} total fill-up${results.totalFillUps === 1 ? '' : 's'})`,
    ].join('\n');

    onCopySummary(summary);
  };

  const quickDistances = isImperial
    ? [100, 250, 500, 1000]
    : [150, 400, 800, 1600];

  const groupedBrands: Array<{ brand: 'U-Haul' | 'Penske' | 'Budget'; label: string }> = [
    { brand: 'U-Haul', label: 'U-Haul Rental Fleet' },
    { brand: 'Penske', label: 'Penske Rental Fleet' },
    { brand: 'Budget', label: 'Budget Truck Rental Fleet' },
  ];

  const singleTankCoveragePct =
    results.totalDist > 0 && results.tankRange > 0
      ? Math.min(100, Math.round((results.tankRange / results.totalDist) * 100))
      : 100;

  return (
    <section
      id="calculator"
      aria-label="Moving Truck Fuel Cost Calculator"
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
    >
      {/* Workspace Toolbar: Unit Toggle & Currency Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 sm:px-7 bg-slate-50/80 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 mr-1">
            Measurement System
          </span>
          <div
            role="group"
            aria-label="Unit system toggle"
            className="inline-flex p-1 bg-slate-200/80 rounded-lg"
          >
            <button
              type="button"
              onClick={() => handleUnitSwitch('imperial')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${
                isImperial
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              US / Imperial (mi · MPG · gal)
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch('metric')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${
                !isImperial
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Metric (km · L/100km · L)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="currency-select"
            className="text-xs font-semibold text-slate-600 whitespace-nowrap"
          >
            Currency
          </label>
          {isImperial ? (
            <span className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg whitespace-nowrap">
              USD ($)
            </span>
          ) : (
            <select
              id="currency-select"
              value={metricCurrencyCode}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  metricCurrencyCode: e.target.value,
                }))
              }
              className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600 cursor-pointer"
            >
              {METRIC_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Inputs (Left) + Live Output Dashboard (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Column: Fleet & Trip Inputs */}
        <div className="lg:col-span-7 p-5 sm:p-7 space-y-6">
          {/* Fleet Preset Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="truck-preset-select"
                className="text-sm font-semibold text-slate-900"
              >
                Select Moving Truck Model
              </label>
              <span className="text-xs text-slate-500">
                Auto-fills MPG &amp; tank size
              </span>
            </div>
            <select
              id="truck-preset-select"
              value={presetId}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="w-full h-11 px-3.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600 transition-colors cursor-pointer"
            >
              <option value="custom">Custom Moving Truck (Manual entry)</option>
              {groupedBrands.map((group) => (
                <optgroup key={group.brand} label={group.label}>
                  {TRUCK_PRESETS.filter((t) => t.brand === group.brand).map(
                    (truck) => (
                      <option key={truck.id} value={truck.id}>
                        {truck.name} ({truck.mpg} MPG · {truck.tankGallons} gal)
                      </option>
                    )
                  )}
                </optgroup>
              ))}
            </select>

            {/* Quick-Select Preset Buttons */}
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Popular truck presets">
              {quickPresets.map((preset) => {
                const isSelected = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-orange-700 ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Trip Distance + Round Trip Toggle */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label
                htmlFor="trip-distance-input"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900"
              >
                <Route className="w-4 h-4 text-slate-500" aria-hidden="true" />
                Trip Distance ({isImperial ? 'Miles' : 'Kilometers'})
              </label>

              {/* Round Trip Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isRoundTrip}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    isRoundTrip: !prev.isRoundTrip,
                  }))
                }
                className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 rounded-md py-1"
              >
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    isRoundTrip ? 'bg-orange-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      isRoundTrip ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </span>
                <span className="whitespace-nowrap">
                  Round Trip (×2)
                </span>
              </button>
            </div>

            <div className="relative">
              <input
                ref={distanceInputRef}
                id="trip-distance-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={distanceStr}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    distanceStr: e.target.value,
                  }))
                }
                placeholder={isImperial ? 'e.g. 500' : 'e.g. 800'}
                className="w-full h-11 pl-3.5 pr-20 font-mono tabular-nums text-base font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                {isImperial ? 'miles' : 'km'}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500 mr-1">Quick distance:</span>
              {quickDistances.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, distanceStr: String(d) }))
                  }
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    Number(distanceStr) === d
                      ? 'bg-orange-50 text-orange-800 border-orange-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {d.toLocaleString()} {isImperial ? 'mi' : 'km'}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Numeric Grid: Efficiency, Gas Price, Tank Size */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Fuel Efficiency */}
            <div>
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label
                  htmlFor="efficiency-input"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900"
                >
                  <Gauge className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  {isImperial ? 'Fuel Economy' : 'Consumption'}
                </label>
                {activePreset.id !== 'custom' && !presetMatchesCurrentSpecs && (
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(activePreset.id)}
                    className="text-xs font-medium text-orange-700 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Restore
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="efficiency-input"
                  type="number"
                  inputMode="decimal"
                  min="0.1"
                  step="0.1"
                  value={efficiencyStr}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      efficiencyStr: e.target.value,
                    }))
                  }
                  className="w-full h-11 pl-3.5 pr-16 font-mono tabular-nums text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                  {isImperial ? 'MPG' : 'L/100km'}
                </span>
              </div>
            </div>

            {/* Fuel Price */}
            <div>
              <label
                htmlFor="fuel-price-input"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-1.5"
              >
                <Fuel className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                Gas Price
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-semibold text-slate-500 pointer-events-none">
                  {activeCurrency.symbol}
                </span>
                <input
                  id="fuel-price-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={fuelPriceStr}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      fuelPriceStr: e.target.value,
                    }))
                  }
                  className="w-full h-11 pl-9 pr-12 font-mono tabular-nums text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                  /{isImperial ? 'gal' : 'L'}
                </span>
              </div>
            </div>

            {/* Tank Size */}
            <div>
              <label
                htmlFor="tank-size-input"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Fuel Tank Size
              </label>
              <div className="relative">
                <input
                  id="tank-size-input"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="1"
                  value={tankSizeStr}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      tankSizeStr: e.target.value,
                    }))
                  }
                  className="w-full h-11 pl-3.5 pr-14 font-mono tabular-nums text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                  {isImperial ? 'gal' : 'litres'}
                </span>
              </div>
            </div>
          </div>

          {/* Load Weight Adjustment Toggle */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <Weight className="w-4 h-4 text-slate-500" aria-hidden="true" />
                Cargo Load Weight Adjustment
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Effective:{' '}
                {results.effectiveEfficiency > 0
                  ? `${results.effectiveEfficiency.toFixed(1)} ${
                      isImperial ? 'MPG' : 'L/100km'
                    }`
                  : '—'}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Cargo load weight adjustment"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isHeavyLoad}
                onClick={() =>
                  onChange((prev) => ({ ...prev, isHeavyLoad: false }))
                }
                className={`text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${
                  !isHeavyLoad
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold">
                  Empty / Light Load (Default)
                </div>
                <div
                  className={`text-xs mt-0.5 ${
                    !isHeavyLoad ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Standard highway MPG rating
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={isHeavyLoad}
                onClick={() =>
                  onChange((prev) => ({ ...prev, isHeavyLoad: true }))
                }
                className={`text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 ${
                  isHeavyLoad
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold">
                  Heavy / Full Household Load
                </div>
                <div
                  className={`text-xs mt-0.5 ${
                    isHeavyLoad ? 'text-orange-300' : 'text-slate-500'
                  }`}
                >
                  Applies -12% MPG fuel penalty
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Output Dashboard */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-6 sm:p-7 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-800">
          <div>
            {/* Hero Result */}
            <div className="pb-5 border-b border-slate-800">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span className="font-medium text-slate-300">
                  Estimated Total Trip Fuel Cost
                </span>
                <span className="font-mono tabular-nums">
                  {results.totalDist.toLocaleString()} {isImperial ? 'mi' : 'km'}
                  {isRoundTrip ? ' round trip' : ''}
                </span>
              </div>

              <div
                aria-live="polite"
                className="font-mono tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-white"
              >
                {formatMoney(results.totalCost)}
              </div>

              <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                <span>{activePreset.shortLabel}</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {results.effectiveEfficiency.toFixed(1)}{' '}
                  {isImperial ? 'MPG' : 'L/100km'}
                </span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>{isHeavyLoad ? 'Heavy load (-12%)' : 'Light load'}</span>
              </p>
            </div>

            {/* 4-Metric Hairline Grid */}
            <dl className="grid grid-cols-2 divide-x divide-y divide-slate-800 border-b border-slate-800">
              <div className="py-4 pr-4">
                <dt className="text-xs font-medium text-slate-400">
                  Total Gas Needed
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-lg font-semibold text-white">
                  {isImperial
                    ? `${results.gallonsNeeded.toFixed(1)} gal`
                    : `${results.litresNeeded.toFixed(1)} L`}
                </dd>
                <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-400">
                  {isImperial
                    ? `${results.litresNeeded.toFixed(1)} L equiv.`
                    : `${results.gallonsNeeded.toFixed(1)} gal equiv.`}
                </dd>
              </div>

              <div className="py-4 pl-4">
                <dt className="text-xs font-medium text-slate-400">
                  Fuel Cost Per {isImperial ? 'Mile' : 'Km'}
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-lg font-semibold text-white">
                  {formatMoney(results.costPerDist)}
                  <span className="text-xs font-normal text-slate-400">
                    /{isImperial ? 'mi' : 'km'}
                  </span>
                </dd>
                <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-400">
                  {activeCurrency.symbol}
                  {parsePositive(fuelPriceStr).toFixed(2)}/{isImperial ? 'gal' : 'L'}
                </dd>
              </div>

              <div className="py-4 pr-4">
                <dt className="text-xs font-medium text-slate-400">
                  Full Tank Fill-Up Cost
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-lg font-semibold text-orange-400">
                  {formatMoney(results.fullTankCost)}
                </dd>
                <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-400">
                  {parsePositive(tankSizeStr).toFixed(0)}{' '}
                  {isImperial ? 'gal' : 'L'} capacity
                </dd>
              </div>

              <div className="py-4 pl-4">
                <dt className="text-xs font-medium text-slate-400">
                  Refuel Stops Required
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-lg font-semibold text-white">
                  {results.tanksRequired === 0
                    ? '0 stops'
                    : results.enRouteStops === 0
                    ? '0 en-route'
                    : `${results.enRouteStops} en-route stop${
                        results.enRouteStops === 1 ? '' : 's'
                      }`}
                </dd>
                <dd className="mt-0.5 font-mono tabular-nums text-xs text-slate-400">
                  {results.tanksRequired.toFixed(2)} tanks ({results.totalFillUps}{' '}
                  fill-up{results.totalFillUps === 1 ? '' : 's'})
                </dd>
              </div>
            </dl>

            {/* Range vs Trip Visual Gauge */}
            <div className="py-5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-300 font-medium">
                  Estimated Range Per Full Tank
                </span>
                <span className="font-mono tabular-nums text-white font-semibold">
                  {Math.round(results.tankRange).toLocaleString()}{' '}
                  {isImperial ? 'mi' : 'km'}
                </span>
              </div>
              <div
                className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-orange-500 rounded-full transition-all duration-200"
                  style={{ width: `${singleTankCoveragePct}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                {results.totalDist === 0
                  ? 'Enter a trip distance to calculate tank coverage.'
                  : results.tankRange >= results.totalDist
                  ? 'A single full tank covers this entire trip.'
                  : `One full tank covers ${singleTankCoveragePct}% of your ${results.totalDist.toLocaleString()} ${
                      isImperial ? 'mile' : 'km'
                    } route.`}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-700 hover:bg-orange-600 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
            >
              {copiedRecently ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Copied Estimate
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  Copy Trip Estimate
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Conversion Reference Strip */}
      <div className="px-5 py-3 sm:px-7 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          Instant Imperial &amp; Metric conversion · All math runs locally in your browser
        </span>
        <span className="font-mono tabular-nums text-slate-500">
          1 gal = 3.785 L · 1 mi = 1.609 km
        </span>
      </div>
    </section>
  );
};
