import {
  CurrencyCode,
  EconomyUnit,
  LoadAdjustment,
  RegionMode,
} from '../types/calculator';
import { CURRENCIES } from '../data/presets';

export const LITRES_PER_US_GAL = 3.785411784;
export const LITRES_PER_UK_GAL = 4.54609;
export const KM_PER_MILE = 1.609344;
export const US_MPG_L100_FACTOR = (LITRES_PER_US_GAL * 100) / KM_PER_MILE; // ~235.214583
export const UK_MPG_L100_FACTOR = (LITRES_PER_UK_GAL * 100) / KM_PER_MILE; // ~282.480936

export const REGION_DEFAULTS: Record<
  RegionMode,
  {
    currency: CurrencyCode;
    dieselPrice: number;
    basePegPrice: number;
    distanceDefault: number;
    economyUnit: EconomyUnit;
  }
> = {
  us: {
    currency: 'USD',
    dieselPrice: 3.85,
    basePegPrice: 3.25,
    distanceDefault: 1000,
    economyUnit: 'us_mpg',
  },
  uk: {
    currency: 'GBP',
    dieselPrice: 1.48,
    basePegPrice: 1.25,
    distanceDefault: 500,
    economyUnit: 'uk_mpg',
  },
  eu: {
    currency: 'EUR',
    dieselPrice: 1.65,
    basePegPrice: 1.4,
    distanceDefault: 1000,
    economyUnit: 'l_per_100km',
  },
};

export function economyToLitresPer100Km(value: number, unit: EconomyUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (unit === 'l_per_100km') return value;
  if (unit === 'us_mpg') return US_MPG_L100_FACTOR / value;
  return UK_MPG_L100_FACTOR / value;
}

export function litresPer100KmToEconomy(lPer100Km: number, targetUnit: EconomyUnit): number {
  if (!Number.isFinite(lPer100Km) || lPer100Km <= 0) return 0;
  if (targetUnit === 'l_per_100km') return lPer100Km;
  if (targetUnit === 'us_mpg') return US_MPG_L100_FACTOR / lPer100Km;
  return UK_MPG_L100_FACTOR / lPer100Km;
}

export function convertEconomy(
  value: number,
  fromUnit: EconomyUnit,
  toUnit: EconomyUnit
): number {
  if (fromUnit === toUnit) return value;
  const l100 = economyToLitresPer100Km(value, fromUnit);
  return litresPer100KmToEconomy(l100, toUnit);
}

export function getLoadMultiplier(adjustment: LoadAdjustment): number {
  if (adjustment === 'empty') return 1.12;
  if (adjustment === 'heavy') return 0.88;
  return 1.0;
}

export function applyLoadToEconomy(
  baseEconomy: number,
  unit: EconomyUnit,
  adjustment: LoadAdjustment
): number {
  if (!Number.isFinite(baseEconomy) || baseEconomy <= 0) return 0;
  const factor = getLoadMultiplier(adjustment);
  if (unit === 'l_per_100km') {
    return baseEconomy / factor;
  }
  return baseEconomy * factor;
}

/**
 * Returns litres of diesel consumed per active distance unit (mile or km)
 */
export function getLitresPerDistanceUnit(
  economyValue: number,
  economyUnit: EconomyUnit,
  distanceIsMiles: boolean
): number {
  const l100 = economyToLitresPer100Km(economyValue, economyUnit);
  if (l100 <= 0) return 0;
  const litresPerKm = l100 / 100;
  return distanceIsMiles ? litresPerKm * KM_PER_MILE : litresPerKm;
}

export function formatCurrency(
  amount: number,
  currencyCode: CurrencyCode,
  decimals = 2
): string {
  const symbol = CURRENCIES[currencyCode].symbol;
  if (!Number.isFinite(amount)) return `${symbol}0.${'0'.repeat(decimals)}`;
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function roundTo(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function getVolumeUnitLabel(region: RegionMode, plural = true): string {
  if (region === 'us') return plural ? 'gal' : 'gal';
  return plural ? 'L' : 'L';
}

export function getDistanceUnitLabel(region: RegionMode, plural = true): string {
  if (region === 'eu') return plural ? 'km' : 'km';
  return plural ? 'miles' : 'mi';
}

export function getEconomyUnitLabel(unit: EconomyUnit): string {
  if (unit === 'us_mpg') return 'US MPG';
  if (unit === 'uk_mpg') return 'UK MPG';
  return 'L/100km';
}
