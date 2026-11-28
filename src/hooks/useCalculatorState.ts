import { useMemo, useState } from 'react';
import { IDLE_PRESETS, TRUCK_PRESETS } from '../data/presets';
import {
  CalculatorTab,
  CurrencyCode,
  EconomyUnit,
  IdleFrequency,
  IdlePresetId,
  LoadAdjustment,
  RegionMode,
  TruckPresetId,
} from '../types/calculator';
import {
  KM_PER_MILE,
  LITRES_PER_US_GAL,
  REGION_DEFAULTS,
  applyLoadToEconomy,
  convertEconomy,
  economyToLitresPer100Km,
  formatCurrency,
  formatNumber,
  getDistanceUnitLabel,
  getEconomyUnitLabel,
  getLitresPerDistanceUnit,
  getVolumeUnitLabel,
  roundTo,
} from '../utils/conversions';

function toNum(val: string, fallback = 0): number {
  const n = parseFloat(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function useCalculatorState() {
  const [region, setRegion] = useState<RegionMode>('us');
  const [economyUnit, setEconomyUnit] = useState<EconomyUnit>('us_mpg');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [activeTab, setActiveTab] = useState<CalculatorTab>('trip');
  const [selectedPreset, setSelectedPreset] = useState<TruckPresetId>('sleeper_class8');

  // Tab 1: Trip & Consumption
  const [tripDistanceStr, setTripDistanceStr] = useState('1000');
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [fuelEconomyStr, setFuelEconomyStr] = useState('6.5');
  const [dieselPriceStr, setDieselPriceStr] = useState('3.85');
  const [tankCapacityStr, setTankCapacityStr] = useState('240');
  const [loadAdjustment, setLoadAdjustment] = useState<LoadAdjustment>('standard');

  // Tab 2: Fuel Surcharge (FSC)
  const [basePegPriceStr, setBasePegPriceStr] = useState('3.25');
  const [fscCurrentPriceStr, setFscCurrentPriceStr] = useState('3.85');
  const [fscRefEconomyStr, setFscRefEconomyStr] = useState('6.5');
  const [fscDistanceStr, setFscDistanceStr] = useState('1000');
  const [baseLinehaulStr, setBaseLinehaulStr] = useState('2450');

  // Tab 3: Idling
  const [idleHoursStr, setIdleHoursStr] = useState('4');
  const [idleFrequency, setIdleFrequency] = useState<IdleFrequency>('day');
  const [idlePreset, setIdlePreset] = useState<IdlePresetId>('low');
  const [customIdleRateStr, setCustomIdleRateStr] = useState('0.8');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Switch Region Mode with instant mathematical conversion across all tabs
  const handleRegionChange = (nextRegion: RegionMode) => {
    if (nextRegion === region) return;
    const prevRegion = region;
    const prevIsMiles = prevRegion !== 'eu';
    const nextIsMiles = nextRegion !== 'eu';
    const prevDefaults = REGION_DEFAULTS[prevRegion];
    const nextDefaults = REGION_DEFAULTS[nextRegion];
    const nextEconUnit = nextDefaults.economyUnit;

    // 1. Convert distances (miles <-> km)
    if (prevIsMiles !== nextIsMiles) {
      const factor = nextIsMiles ? 1 / KM_PER_MILE : KM_PER_MILE;
      setTripDistanceStr(String(Math.round(toNum(tripDistanceStr) * factor)));
      setFscDistanceStr(String(Math.round(toNum(fscDistanceStr) * factor)));
    }

    // 2. Convert economy values (Tab 1 & Tab 2)
    const convTripEcon = convertEconomy(toNum(fuelEconomyStr, 6.5), economyUnit, nextEconUnit);
    const convFscEcon = convertEconomy(toNum(fscRefEconomyStr, 6.5), economyUnit, nextEconUnit);
    setFuelEconomyStr(String(roundTo(convTripEcon, 1)));
    setFscRefEconomyStr(String(roundTo(convFscEcon, 1)));

    // 3. Convert tank capacity (US gal <-> Litres)
    const prevVolIsGallons = prevRegion === 'us';
    const nextVolIsGallons = nextRegion === 'us';
    if (prevVolIsGallons !== nextVolIsGallons) {
      const cap = toNum(tankCapacityStr, 240);
      const convertedCap = nextVolIsGallons ? cap / LITRES_PER_US_GAL : cap * LITRES_PER_US_GAL;
      setTankCapacityStr(String(Math.round(convertedCap)));
    }

    // 4. Convert custom idle burn rate (gal/hr <-> L/hr)
    if (prevVolIsGallons !== nextVolIsGallons) {
      const idleRate = toNum(customIdleRateStr, 0.8);
      const convertedRate = nextVolIsGallons
        ? idleRate / LITRES_PER_US_GAL
        : idleRate * LITRES_PER_US_GAL;
      setCustomIdleRateStr(String(roundTo(convertedRate, 2)));
    }

    // 5. Scale diesel prices proportionally to realistic regional pump prices
    const currentDiesel = toNum(dieselPriceStr, prevDefaults.dieselPrice);
    const dieselRatio = currentDiesel / prevDefaults.dieselPrice;
    const nextDiesel = roundTo(nextDefaults.dieselPrice * dieselRatio, 2);
    setDieselPriceStr(nextDiesel.toFixed(2));

    const currentFscDiesel = toNum(fscCurrentPriceStr, prevDefaults.dieselPrice);
    const fscRatio = currentFscDiesel / prevDefaults.dieselPrice;
    setFscCurrentPriceStr(roundTo(nextDefaults.dieselPrice * fscRatio, 2).toFixed(2));

    const currentPeg = toNum(basePegPriceStr, prevDefaults.basePegPrice);
    const pegRatio = currentPeg / prevDefaults.basePegPrice;
    setBasePegPriceStr(roundTo(nextDefaults.basePegPrice * pegRatio, 2).toFixed(2));

    setRegion(nextRegion);
    setEconomyUnit(nextEconUnit);
    setCurrency(nextDefaults.currency);
  };

  // Switch UK economy sub-unit (UK MPG <-> L/100km)
  const handleEconomyUnitChange = (nextUnit: EconomyUnit) => {
    if (nextUnit === economyUnit) return;
    const convTrip = convertEconomy(toNum(fuelEconomyStr, 7.8), economyUnit, nextUnit);
    const convFsc = convertEconomy(toNum(fscRefEconomyStr, 7.8), economyUnit, nextUnit);
    setFuelEconomyStr(String(roundTo(convTrip, 1)));
    setFscRefEconomyStr(String(roundTo(convFsc, 1)));
    setEconomyUnit(nextUnit);
  };

  // Apply Fleet Preset
  const handlePresetSelect = (presetId: TruckPresetId) => {
    setSelectedPreset(presetId);
    if (presetId === 'custom') return;
    const preset = TRUCK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const econVal =
      economyUnit === 'us_mpg'
        ? preset.usMpg
        : economyUnit === 'uk_mpg'
        ? preset.ukMpg
        : preset.lPer100Km;
    setFuelEconomyStr(String(roundTo(econVal, 1)));
    setFscRefEconomyStr(String(roundTo(econVal, 1)));

    const tankVal = region === 'us' ? preset.tankGallons : preset.tankLitres;
    setTankCapacityStr(String(Math.round(tankVal)));
  };

  // Handle manual economy or tank edits (marks preset as custom if diverging)
  const handleFuelEconomyInput = (val: string) => {
    setFuelEconomyStr(val);
    setSelectedPreset('custom');
  };

  const handleTankCapacityInput = (val: string) => {
    setTankCapacityStr(val);
    setSelectedPreset('custom');
  };

  const handleIdlePresetSelect = (id: IdlePresetId) => {
    setIdlePreset(id);
    if (id !== 'custom') {
      const found = IDLE_PRESETS.find((p) => p.id === id);
      if (found) {
        setCustomIdleRateStr(
          String(region === 'us' ? found.galPerHr : found.litresPerHr)
        );
      }
    }
  };

  // Reset active region to realistic defaults
  const handleReset = () => {
    const defaults = REGION_DEFAULTS[region];
    const sleeper = TRUCK_PRESETS.find((p) => p.id === 'sleeper_class8')!;
    setSelectedPreset('sleeper_class8');
    setEconomyUnit(defaults.economyUnit);
    setCurrency(defaults.currency);

    const econVal =
      defaults.economyUnit === 'us_mpg'
        ? sleeper.usMpg
        : defaults.economyUnit === 'uk_mpg'
        ? sleeper.ukMpg
        : sleeper.lPer100Km;

    setTripDistanceStr(String(defaults.distanceDefault));
    setIsRoundTrip(false);
    setFuelEconomyStr(String(roundTo(econVal, 1)));
    setDieselPriceStr(defaults.dieselPrice.toFixed(2));
    setTankCapacityStr(String(region === 'us' ? sleeper.tankGallons : sleeper.tankLitres));
    setLoadAdjustment('standard');

    setBasePegPriceStr(defaults.basePegPrice.toFixed(2));
    setFscCurrentPriceStr(defaults.dieselPrice.toFixed(2));
    setFscRefEconomyStr(String(roundTo(econVal, 1)));
    setFscDistanceStr(String(defaults.distanceDefault));
    setBaseLinehaulStr(region === 'uk' ? '1450' : region === 'eu' ? '1850' : '2450');

    setIdleHoursStr('4');
    setIdleFrequency('day');
    setIdlePreset('low');
    setCustomIdleRateStr(region === 'us' ? '0.8' : '3.0');

    showToast('Calculator reset to regional defaults.');
  };

  // --- Computed Results ---
  const results = useMemo(() => {
    const isMiles = region !== 'eu';
    const isUsGallons = region === 'us';

    // Tab 1 Calculations
    const rawDist = toNum(tripDistanceStr);
    const effectiveDistance = isRoundTrip ? rawDist * 2 : rawDist;
    const baseEcon = toNum(fuelEconomyStr);
    const adjustedEcon = applyLoadToEconomy(baseEcon, economyUnit, loadAdjustment);
    const dieselPrice = toNum(dieselPriceStr); // per gal in US, per L in UK/EU
    const tankCapacity = toNum(tankCapacityStr); // gal in US, L in UK/EU

    const litresPerDistUnit = getLitresPerDistanceUnit(adjustedEcon, economyUnit, isMiles);
    const volumePerDistUnit = isUsGallons
      ? litresPerDistUnit / LITRES_PER_US_GAL
      : litresPerDistUnit;

    const costPerDistUnit = volumePerDistUnit * dieselPrice;
    const totalTripCost = costPerDistUnit * effectiveDistance;
    const totalVolumeNeeded = volumePerDistUnit * effectiveDistance;
    const totalLitresNeeded = isUsGallons
      ? totalVolumeNeeded * LITRES_PER_US_GAL
      : totalVolumeNeeded;
    const totalGallonsNeeded = isUsGallons
      ? totalVolumeNeeded
      : totalVolumeNeeded / LITRES_PER_US_GAL;

    const fullTankCost = tankCapacity * dieselPrice;
    const refuelStopsExact = tankCapacity > 0 ? totalVolumeNeeded / tankCapacity : 0;
    const refuelStopsCount =
      totalVolumeNeeded > tankCapacity && tankCapacity > 0
        ? Math.floor(totalVolumeNeeded / tankCapacity)
        : 0;

    // Secondary cross-distance metric for reference
    const costPerKm = isMiles ? costPerDistUnit / KM_PER_MILE : costPerDistUnit;
    const costPerMile = isMiles ? costPerDistUnit : costPerDistUnit * KM_PER_MILE;

    // Tab 2 Calculations (FSC / Fuel Levy)
    const basePeg = toNum(basePegPriceStr);
    const fscCurrent = toNum(fscCurrentPriceStr);
    const fscRefEcon = toNum(fscRefEconomyStr);
    const fscDistance = toNum(fscDistanceStr);
    const baseLinehaul = toNum(baseLinehaulStr);

    const priceSpread = fscCurrent - basePeg;
    const fscLitresPerDist = getLitresPerDistanceUnit(fscRefEcon, economyUnit, isMiles);
    const fscVolumePerDist = isUsGallons
      ? fscLitresPerDist / LITRES_PER_US_GAL
      : fscLitresPerDist;

    const rawSurchargePerUnit = priceSpread * fscVolumePerDist;
    const surchargePerUnit = Math.max(0, rawSurchargePerUnit);
    const totalTripSurcharge = surchargePerUnit * fscDistance;
    const surchargePercent =
      baseLinehaul > 0 ? (totalTripSurcharge / baseLinehaul) * 100 : null;
    const adjustedInvoiceTotal = baseLinehaul + totalTripSurcharge;

    // Tab 3 Calculations (Idling)
    const idleHours = toNum(idleHoursStr);
    const activeIdleObj = IDLE_PRESETS.find((p) => p.id === idlePreset) ?? IDLE_PRESETS[0];
    const hourlyBurnVolume =
      idlePreset === 'custom'
        ? toNum(customIdleRateStr)
        : isUsGallons
        ? activeIdleObj.galPerHr
        : activeIdleObj.litresPerHr;

    const totalIdleVolume = idleHours * hourlyBurnVolume;
    const totalIdleGallons = isUsGallons
      ? totalIdleVolume
      : totalIdleVolume / LITRES_PER_US_GAL;
    const totalIdleLitres = isUsGallons
      ? totalIdleVolume * LITRES_PER_US_GAL
      : totalIdleVolume;

    const totalIdleCost = totalIdleVolume * dieselPrice;

    // Equivalent driving distance lost using active truck economy
    const l100 = economyToLitresPer100Km(adjustedEcon, economyUnit);
    const equivalentKmLost = l100 > 0 ? (totalIdleLitres / l100) * 100 : 0;
    const equivalentDistanceLost = isMiles
      ? equivalentKmLost / KM_PER_MILE
      : equivalentKmLost;

    // Annualized idle cost (250 working days/yr)
    const annualIdleCost =
      idleFrequency === 'day'
        ? totalIdleCost * 250
        : idleFrequency === 'week'
        ? totalIdleCost * 50
        : totalIdleCost * 250;

    return {
      isMiles,
      isUsGallons,
      effectiveDistance,
      adjustedEcon,
      costPerDistUnit,
      costPerMile,
      costPerKm,
      totalTripCost,
      totalVolumeNeeded,
      totalGallonsNeeded,
      totalLitresNeeded,
      fullTankCost,
      refuelStopsExact,
      refuelStopsCount,
      priceSpread,
      surchargePerUnit,
      totalTripSurcharge,
      surchargePercent,
      adjustedInvoiceTotal,
      baseLinehaul,
      hourlyBurnVolume,
      totalIdleVolume,
      totalIdleGallons,
      totalIdleLitres,
      totalIdleCost,
      equivalentDistanceLost,
      annualIdleCost,
    };
  }, [
    region,
    economyUnit,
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
  ]);

  // Build formatted clipboard summary
  const handleCopyEstimate = async () => {
    const distLabel = getDistanceUnitLabel(region);
    const volLabel = getVolumeUnitLabel(region);
    const econLabel = getEconomyUnitLabel(economyUnit);
    const presetName =
      TRUCK_PRESETS.find((p) => p.id === selectedPreset)?.name ?? 'Custom Truck';

    const lines = [
      `HAULMETRIC — SEMI TRUCK FUEL & SURCHARGE ESTIMATE`,
      `Region: ${region.toUpperCase()} (${currency}) | Vehicle: ${presetName}`,
      ``,
      `1. TRIP FUEL CONSUMPTION & COST`,
      `• Distance: ${formatNumber(results.effectiveDistance, 0)} ${distLabel}${isRoundTrip ? ' (Round Trip / Deadhead x2)' : ''}`,
      `• Effective Economy: ${formatNumber(results.adjustedEcon, 1)} ${econLabel}`,
      `• Fuel Cost Per ${region === 'eu' ? 'Km' : 'Mile'}: ${formatCurrency(results.costPerDistUnit, currency, 3)}`,
      `• Estimated Total Trip Diesel Cost: ${formatCurrency(results.totalTripCost, currency, 2)}`,
      `• Total Diesel Needed: ${formatNumber(results.totalGallonsNeeded, 1)} gal (${formatNumber(results.totalLitresNeeded, 1)} L)`,
      `• Full Tank Fill-Up Cost: ${formatCurrency(results.fullTankCost, currency, 2)}`,
      ``,
      `2. FUEL SURCHARGE (FSC) / LEVY`,
      `• Base Peg vs Current: ${formatCurrency(toNum(basePegPriceStr), currency, 2)}/${volLabel} → ${formatCurrency(toNum(fscCurrentPriceStr), currency, 2)}/${volLabel}`,
      `• Fuel Surcharge Per ${region === 'eu' ? 'Km' : 'Mile'}: ${formatCurrency(results.surchargePerUnit, currency, 3)}`,
      `• Total Trip Fuel Surcharge: ${formatCurrency(results.totalTripSurcharge, currency, 2)}${results.surchargePercent !== null ? ` (${formatNumber(results.surchargePercent, 1)}%)` : ''}`,
      ...(results.baseLinehaul > 0
        ? [`• Adjusted Freight Invoice: ${formatCurrency(results.adjustedInvoiceTotal, currency, 2)}`]
        : []),
      ``,
      `3. ENGINE IDLING ESTIMATE`,
      `• Idle Time: ${idleHoursStr || '0'} hrs (${idleFrequency === 'day' ? 'Per Day' : idleFrequency === 'week' ? 'Per Week' : 'Per Trip'})`,
      `• Idling Diesel Cost: ${formatCurrency(results.totalIdleCost, currency, 2)} (${formatNumber(results.totalIdleGallons, 1)} gal / ${formatNumber(results.totalIdleLitres, 1)} L)`,
      `• Annualized Idle Cost (250 days/yr): ${formatCurrency(results.annualIdleCost, currency, 0)}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Trip & surcharge estimate copied to clipboard.');
    } catch {
      showToast('Clipboard blocked — please copy manually.');
    }
  };

  const loadPresetWithRegion = (presetId: TruckPresetId, targetRegion: RegionMode) => {
    const preset = TRUCK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const defaults = REGION_DEFAULTS[targetRegion];
    const nextEconUnit = defaults.economyUnit;

    if (targetRegion !== region) {
      setRegion(targetRegion);
      setEconomyUnit(nextEconUnit);
      setCurrency(defaults.currency);
      setTripDistanceStr(String(defaults.distanceDefault));
      setFscDistanceStr(String(defaults.distanceDefault));
      setDieselPriceStr(defaults.dieselPrice.toFixed(2));
      setFscCurrentPriceStr(defaults.dieselPrice.toFixed(2));
      setBasePegPriceStr(defaults.basePegPrice.toFixed(2));
      setCustomIdleRateStr(targetRegion === 'us' ? '0.8' : '3.0');
    }

    const econVal =
      nextEconUnit === 'us_mpg'
        ? preset.usMpg
        : nextEconUnit === 'uk_mpg'
        ? preset.ukMpg
        : preset.lPer100Km;

    setSelectedPreset(presetId);
    setFuelEconomyStr(String(roundTo(econVal, 1)));
    setFscRefEconomyStr(String(roundTo(econVal, 1)));
    setTankCapacityStr(
      String(Math.round(targetRegion === 'us' ? preset.tankGallons : preset.tankLitres))
    );
    setActiveTab('trip');
    showToast(`${preset.shortLabel} loaded into calculator.`);
  };

  return {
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
    toastMessage,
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
    loadPresetWithRegion,
    showToast,
  };
}
