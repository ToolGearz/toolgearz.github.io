export type RegionMode = 'us' | 'uk' | 'eu';

export type EconomyUnit = 'us_mpg' | 'uk_mpg' | 'l_per_100km';

export type CurrencyCode = 'USD' | 'GBP' | 'EUR' | 'CAD' | 'AUD';

export type CalculatorTab = 'trip' | 'surcharge' | 'idling';

export type LoadAdjustment = 'empty' | 'standard' | 'heavy';

export type IdlePresetId = 'low' | 'ac_heat' | 'pto_reefer' | 'custom';

export type IdleFrequency = 'day' | 'week' | 'trip';

export type TruckPresetId =
  | 'custom'
  | 'sleeper_class8'
  | 'day_cab'
  | 'heavy_haul'
  | 'reefer'
  | 'uk_44t'
  | 'eu_40t'
  | 'box_truck';

export interface TruckPreset {
  id: TruckPresetId;
  name: string;
  shortLabel: string;
  categoryNote: string;
  usMpg: number;
  ukMpg: number;
  lPer100Km: number;
  tankGallons: number;
  tankLitres: number;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
}
