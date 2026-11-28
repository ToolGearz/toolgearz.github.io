import React from 'react';
import {
  Copy,
  RotateCcw,
  Truck,
  Calculator,
  Gauge,
  Clock,
  ArrowLeftRight,
} from 'lucide-react';
import {
  CURRENCIES,
  EU_CURRENCY_OPTIONS,
  IDLE_PRESETS,
  TRUCK_PRESETS,
} from '../data/presets';
import {
  CalculatorTab,
  CurrencyCode,
  IdleFrequency,
  LoadAdjustment,
  RegionMode,
  TruckPresetId,
} from '../types/calculator';
import {
  formatCurrency,
  formatNumber,
  getDistanceUnitLabel,
  getEconomyUnitLabel,
  getVolumeUnitLabel,
} from '../utils/conversions';
import { useCalculatorState } from '../hooks/useCalculatorState';

type CalculatorStateReturn = ReturnType<typeof useCalculatorState>;

interface CalculatorWorkbenchProps {
  calc: CalculatorStateReturn;
}

export const CalculatorWorkbench: React.FC<CalculatorWorkbenchProps> = ({ calc }) => {
  const {
    region,
    economyUnit,
    currency,
    activeTab,
    selectedPreset,
    tripDistanceStr,
    isRoundTrip,
    fuelEconomyStr,
    dieselPriceStr,
    tankCapacityStr,
    loadAdjustment,
    basePegPriceStr,
    fscCurrentPriceStr,
    fscRefEconomyStr,
    fscDistanceStr,
    baseLinehaulStr,
    idleHoursStr,
    idleFrequency,
    idlePreset,
    customIdleRateStr,
    results,
    setActiveTab,
    setCurrency,
    setTripDistanceStr,
    setIsRoundTrip,
    setDieselPriceStr,
    setLoadAdjustment,
    setBasePegPriceStr,
    setFscCurrentPriceStr,
    setFscRefEconomyStr,
    setFscDistanceStr,
    setBaseLinehaulStr,
    setIdleHoursStr,
    setIdleFrequency,
    setCustomIdleRateStr,
    handleRegionChange,
    handleEconomyUnitChange,
    handlePresetSelect,
    handleFuelEconomyInput,
    handleTankCapacityInput,
    handleIdlePresetSelect,
    handleReset,
    handleCopyEstimate,
  } = calc;

  const distUnit = getDistanceUnitLabel(region);
  const distSingular = region === 'eu' ? 'km' : 'mile';
  const distShort = region === 'eu' ? 'km' : 'mi';
  const volUnit = getVolumeUnitLabel(region);
  const econLabel = getEconomyUnitLabel(economyUnit);
  const currSymbol = CURRENCIES[currency].symbol;

  const tabs: { id: CalculatorTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'trip',
      label: 'Fuel Cost Per Mile / Km',
      icon: <Gauge className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'surcharge',
      label: 'Fuel Surcharge (FSC) & Levy',
      icon: <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'idling',
      label: 'Idling Fuel & Cost',
      icon: <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const regions: { id: RegionMode; label: string; spec: string }[] = [
    { id: 'us', label: 'US / Imperial', spec: 'Miles · US MPG · $' },
    { id: 'uk', label: 'UK HGV', spec: 'Miles · UK MPG / L · £' },
    { id: 'eu', label: 'EU / Metric', spec: 'Km · L/100km · €' },
  ];

  const loadOptions: { id: LoadAdjustment; label: string; delta: string }[] = [
    { id: 'empty', label: 'Empty / Deadhead', delta: '+12% MPG' },
    { id: 'standard', label: 'Standard Freight Load', delta: 'Baseline' },
    { id: 'heavy', label: 'Max GVWR / Mountain', delta: '-12% MPG' },
  ];

  return (
    <section
      id="calculator"
      aria-label="Semi Truck Fuel Cost and Surcharge Calculator"
      className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
    >
      {/* Top Unit & Region Configuration Bar */}
      <div className="px-5 py-4 sm:px-7 bg-slate-50/70 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            Region &amp; Units
          </span>
          <div
            role="group"
            aria-label="Unit and Region Toggle"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
          >
            {regions.map((r) => {
              const active = region === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRegionChange(r.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          {region === 'uk' && (
            <div
              role="group"
              aria-label="UK Economy Unit"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              <button
                type="button"
                onClick={() => handleEconomyUnitChange('uk_mpg')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  economyUnit === 'uk_mpg'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                UK MPG
              </button>
              <button
                type="button"
                onClick={() => handleEconomyUnitChange('l_per_100km')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  economyUnit === 'l_per_100km'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                L/100km
              </button>
            </div>
          )}

          {region === 'eu' && (
            <div
              role="group"
              aria-label="EU / Metric Currency"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              {EU_CURRENCY_OPTIONS.map((code: CurrencyCode) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    currency === code
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CURRENCIES[code].symbol}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Unit Summary */}
        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>{region === 'us' ? 'Miles' : region === 'uk' ? 'Miles (UK)' : 'Kilometers'}</span>
          <span aria-hidden="true">·</span>
          <span>{econLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{region === 'us' ? 'US Gallons' : 'Litres'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-700">{CURRENCIES[currency].label}</span>
        </div>
      </div>

      {/* Commercial Truck & HGV Fleet Presets */}
      <div className="px-5 py-4 sm:px-7 border-b border-slate-200 bg-white space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label
            htmlFor="fleet-preset-select"
            className="text-sm font-semibold text-slate-800 flex items-center gap-2"
          >
            <Truck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>Commercial Truck &amp; HGV Fleet Preset</span>
          </label>
          <select
            id="fleet-preset-select"
            value={selectedPreset}
            onChange={(e) => handlePresetSelect(e.target.value as TruckPresetId)}
            className="w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          >
            {TRUCK_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        {/* Quick-Select Interactive Preset Buttons */}
        <div
          role="group"
          aria-label="Quick-select commercial truck presets"
          className="flex flex-wrap gap-2"
        >
          {TRUCK_PRESETS.map((preset) => {
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetSelect(preset.id)}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  active
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Calculator Modes"
        className="px-5 sm:px-7 pt-3 bg-slate-50/50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                isActive
                  ? 'border-blue-700 text-blue-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 rounded-t-lg'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Calculator Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-7 p-5 sm:p-7 space-y-6 bg-white">
          {activeTab === 'trip' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Trip Distance */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="trip-distance"
                    className="block text-sm font-medium text-slate-700"
                  >
                    One-Way Trip Distance
                  </label>
                  <div className="relative">
                    <input
                      id="trip-distance"
                      type="number"
                      min="0"
                      step="1"
                      value={tripDistanceStr}
                      onChange={(e) => setTripDistanceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      {distUnit}
                    </span>
                  </div>
                </div>

                {/* Diesel Fuel Price */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="diesel-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Diesel Fuel Price
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 pointer-events-none">
                      {currSymbol}
                    </span>
                    <input
                      id="diesel-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={dieselPriceStr}
                      onChange={(e) => setDieselPriceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      /{volUnit}
                    </span>
                  </div>
                </div>

                {/* Fuel Economy */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fuel-economy"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Truck Fuel Economy
                  </label>
                  <div className="relative">
                    <input
                      id="fuel-economy"
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={fuelEconomyStr}
                      onChange={(e) => handleFuelEconomyInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-20 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      {econLabel}
                    </span>
                  </div>
                </div>

                {/* Tank Capacity */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="tank-capacity"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Total Tank Capacity (Dual Tanks)
                  </label>
                  <div className="relative">
                    <input
                      id="tank-capacity"
                      type="number"
                      min="1"
                      step="1"
                      value={tankCapacityStr}
                      onChange={(e) => handleTankCapacityInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-14 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      {volUnit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Round Trip / Deadhead Return Switch */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50/70">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    <span>Round Trip / Deadhead Return (×2)</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Doubles distance to {formatNumber(results.effectiveDistance, 0)} {distUnit} for out-and-back runs.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isRoundTrip}
                  aria-label="Toggle round trip deadhead return"
                  onClick={() => setIsRoundTrip((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isRoundTrip ? 'bg-blue-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                      isRoundTrip ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Load Weight Adjustment Selector */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700">
                  Load Weight &amp; Terrain Adjustment
                </span>
                <div
                  role="group"
                  aria-label="Load weight adjustment"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                >
                  {loadOptions.map((opt) => {
                    const active = loadAdjustment === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLoadAdjustment(opt.id)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                          active
                            ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-snug">{opt.label}</div>
                        <div
                          className={`mt-1 text-xs font-mono tabular-nums ${
                            active ? 'text-blue-700 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {opt.delta}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'surcharge' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Base / Peg Diesel Price */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="base-peg-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Base / Peg Diesel Price
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 pointer-events-none">
                      {currSymbol}
                    </span>
                    <input
                      id="base-peg-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={basePegPriceStr}
                      onChange={(e) => setBasePegPriceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      /{volUnit}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Benchmark diesel rate in shipper contract.
                  </p>
                </div>

                {/* Current Diesel Price */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fsc-current-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Current Diesel Price
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 pointer-events-none">
                      {currSymbol}
                    </span>
                    <input
                      id="fsc-current-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={fscCurrentPriceStr}
                      onChange={(e) => setFscCurrentPriceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      /{volUnit}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Weekly DOE / regional retail diesel index.
                  </p>
                </div>

                {/* Reference / Fleet MPG */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fsc-ref-economy"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Reference / Fleet Fuel Economy
                  </label>
                  <div className="relative">
                    <input
                      id="fsc-ref-economy"
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={fscRefEconomyStr}
                      onChange={(e) => setFscRefEconomyStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-20 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      {econLabel}
                    </span>
                  </div>
                </div>

                {/* Loaded Trip Distance */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fsc-distance"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Loaded Trip Distance
                  </label>
                  <div className="relative">
                    <input
                      id="fsc-distance"
                      type="number"
                      min="0"
                      step="1"
                      value={fscDistanceStr}
                      onChange={(e) => setFscDistanceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      {distUnit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Base Linehaul Rate */}
              <div className="space-y-1.5">
                <label
                  htmlFor="base-linehaul"
                  className="block text-sm font-medium text-slate-700"
                >
                  Base Linehaul / Freight Rate{' '}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 pointer-events-none">
                    {currSymbol}
                  </span>
                  <input
                    id="base-linehaul"
                    type="number"
                    min="0"
                    step="10"
                    placeholder="e.g. 2450"
                    value={baseLinehaulStr}
                    onChange={(e) => setBaseLinehaulStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-4 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Enter contract linehaul revenue to calculate the fuel surcharge percentage (%) and adjusted invoice total.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'idling' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Idling Hours */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="idle-hours"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Engine Idling Duration
                  </label>
                  <div className="relative">
                    <input
                      id="idle-hours"
                      type="number"
                      min="0"
                      step="0.5"
                      value={idleHoursStr}
                      onChange={(e) => setIdleHoursStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      hours
                    </span>
                  </div>
                </div>

                {/* Current Diesel Price */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="idle-diesel-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Current Diesel Price
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 pointer-events-none">
                      {currSymbol}
                    </span>
                    <input
                      id="idle-diesel-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={dieselPriceStr}
                      onChange={(e) => setDieselPriceStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-16 py-2.5 text-base font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      /{volUnit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Frequency Selector */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700">
                  Idling Frequency
                </span>
                <div
                  role="group"
                  aria-label="Idling frequency selector"
                  className="grid grid-cols-3 gap-2"
                >
                  {(
                    [
                      { id: 'day', label: 'Per Day' },
                      { id: 'week', label: 'Per Week (5 days)' },
                      { id: 'trip', label: 'Per Trip' },
                    ] as { id: IdleFrequency; label: string }[]
                  ).map((freq) => {
                    const active = idleFrequency === freq.id;
                    return (
                      <button
                        key={freq.id}
                        type="button"
                        onClick={() => setIdleFrequency(freq.id)}
                        className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {freq.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Engine Idle Rate Preset */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700">
                  Engine Idle Burn Rate
                </span>
                <div
                  role="group"
                  aria-label="Engine idle rate presets"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {IDLE_PRESETS.map((preset) => {
                    const active = idlePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleIdlePresetSelect(preset.id)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold">{preset.label}</div>
                        <div
                          className={`mt-0.5 text-xs font-mono tabular-nums ${
                            active ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {preset.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {idlePreset === 'custom' && (
                  <div className="pt-2 space-y-1.5">
                    <label
                      htmlFor="custom-idle-rate"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Custom Hourly Idle Consumption
                    </label>
                    <div className="relative max-w-xs">
                      <input
                        id="custom-idle-rate"
                        type="number"
                        min="0"
                        step="0.1"
                        value={customIdleRateStr}
                        onChange={(e) => setCustomIdleRateStr(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-16 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                        {volUnit}/hr
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Live Output Dashboard */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-5 sm:p-7 flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-l border-slate-800">
          <div className="space-y-6">
            {/* Hero Metric Card */}
            {activeTab === 'trip' && (
              <>
                <div className="p-5 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-xs font-medium text-slate-400">
                    Fuel Cost Per {region === 'eu' ? 'Kilometer' : 'Mile'}
                  </div>
                  <div className="mt-1.5 text-4xl sm:text-5xl font-mono font-bold tabular-nums tracking-tight text-amber-400">
                    {formatCurrency(results.costPerDistUnit, currency, 3)}
                    <span className="text-base font-normal text-slate-400 ml-1.5">
                      /{distShort}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                    {region === 'eu'
                      ? `${formatCurrency(results.costPerMile, currency, 3)} /mi equivalent`
                      : `${formatCurrency(results.costPerKm, currency, 3)} /km equivalent`}
                    <span aria-hidden="true"> · </span>
                    <span>
                      Effective {formatNumber(results.adjustedEcon, 1)} {econLabel}
                    </span>
                  </div>
                </div>

                <dl className="divide-y divide-slate-800 text-sm">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Estimated Total Trip Diesel Cost</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white text-base">
                      {formatCurrency(results.totalTripCost, currency, 2)}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Total Diesel Needed</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white text-right">
                      {region === 'us' ? (
                        <>
                          <span>{formatNumber(results.totalGallonsNeeded, 1)} gal</span>
                          <span className="block text-xs font-normal text-slate-400">
                            {formatNumber(results.totalLitresNeeded, 1)} L
                          </span>
                        </>
                      ) : (
                        <>
                          <span>{formatNumber(results.totalLitresNeeded, 1)} L</span>
                          <span className="block text-xs font-normal text-slate-400">
                            {formatNumber(results.totalGallonsNeeded, 1)} US gal
                          </span>
                        </>
                      )}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Full Dual-Tank Fill-Up Cost</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white">
                      {formatCurrency(results.fullTankCost, currency, 2)}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Estimated Refuel Stops Required</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white text-right">
                      <span>
                        {results.refuelStopsCount === 0
                          ? '0 stops'
                          : `${results.refuelStopsCount} ${
                              results.refuelStopsCount === 1 ? 'stop' : 'stops'
                            }`}
                      </span>
                      <span className="block text-xs font-normal text-slate-400">
                        {formatNumber(results.refuelStopsExact, 2)}× tank capacity
                      </span>
                    </dd>
                  </div>
                </dl>
              </>
            )}

            {activeTab === 'surcharge' && (
              <>
                <div className="p-5 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-xs font-medium text-slate-400">
                    Fuel Surcharge / Levy Per {region === 'eu' ? 'Km' : 'Mile'}
                  </div>
                  <div className="mt-1.5 text-4xl sm:text-5xl font-mono font-bold tabular-nums tracking-tight text-amber-400">
                    {formatCurrency(results.surchargePerUnit, currency, 3)}
                    <span className="text-base font-normal text-slate-400 ml-1.5">
                      /{distShort}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                    {results.priceSpread >= 0 ? (
                      <>
                        Spread: +{formatCurrency(results.priceSpread, currency, 2)}/{volUnit} above peg
                      </>
                    ) : (
                      <>
                        Diesel is {formatCurrency(Math.abs(results.priceSpread), currency, 2)}/{volUnit} below base peg (0 surcharge)
                      </>
                    )}
                  </div>
                </div>

                <dl className="divide-y divide-slate-800 text-sm">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Total Trip Fuel Surcharge / Levy</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white text-base">
                      {formatCurrency(results.totalTripSurcharge, currency, 2)}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Fuel Surcharge Percentage</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white">
                      {results.surchargePercent !== null
                        ? `${formatNumber(results.surchargePercent, 2)}%`
                        : 'Enter linehaul rate'}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Adjusted Total Freight Invoice</dt>
                    <dd className="font-mono font-semibold tabular-nums text-emerald-400 text-base">
                      {results.baseLinehaul > 0
                        ? formatCurrency(results.adjustedInvoiceTotal, currency, 2)
                        : formatCurrency(results.totalTripSurcharge, currency, 2)}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Loaded Distance Billed</dt>
                    <dd className="font-mono font-medium tabular-nums text-slate-300">
                      {formatNumber(parseFloat(fscDistanceStr) || 0, 0)} {distUnit}
                    </dd>
                  </div>
                </dl>
              </>
            )}

            {activeTab === 'idling' && (
              <>
                <div className="p-5 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-xs font-medium text-slate-400">
                    Total Idling Diesel Cost ({idleFrequency === 'day' ? 'Per Day' : idleFrequency === 'week' ? 'Per Week' : 'Per Trip'})
                  </div>
                  <div className="mt-1.5 text-4xl sm:text-5xl font-mono font-bold tabular-nums tracking-tight text-amber-400">
                    {formatCurrency(results.totalIdleCost, currency, 2)}
                  </div>
                  <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                    Burn rate: {formatNumber(results.hourlyBurnVolume, 2)} {volUnit}/hr
                    <span aria-hidden="true"> · </span>
                    <span>{idleHoursStr || '0'} hrs</span>
                  </div>
                </div>

                <dl className="divide-y divide-slate-800 text-sm">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Total Diesel Burned Idling</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white text-right">
                      {region === 'us' ? (
                        <>
                          <span>{formatNumber(results.totalIdleGallons, 2)} gal</span>
                          <span className="block text-xs font-normal text-slate-400">
                            {formatNumber(results.totalIdleLitres, 1)} L
                          </span>
                        </>
                      ) : (
                        <>
                          <span>{formatNumber(results.totalIdleLitres, 1)} L</span>
                          <span className="block text-xs font-normal text-slate-400">
                            {formatNumber(results.totalIdleGallons, 2)} US gal
                          </span>
                        </>
                      )}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">Equivalent Driving Distance Lost</dt>
                    <dd className="font-mono font-semibold tabular-nums text-white">
                      {formatNumber(results.equivalentDistanceLost, 1)} {distUnit}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-300">
                      Annualized Idle Cost
                      <span className="block text-xs text-slate-400">
                        {idleFrequency === 'week'
                          ? '50 working weeks / yr (250 days)'
                          : '250 working days / yr'}
                      </span>
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums text-rose-400 text-base">
                      {formatCurrency(results.annualIdleCost, currency, 0)}/yr
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyEstimate}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Copy Trip &amp; Surcharge Estimate</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
