import { CurrencyCode, CurrencyMeta, IdlePresetId, TruckPreset } from '../types/calculator';

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  CAD: { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
};

export const EU_CURRENCY_OPTIONS: CurrencyCode[] = ['EUR', 'USD', 'CAD', 'AUD'];

export const TRUCK_PRESETS: TruckPreset[] = [
  {
    id: 'custom',
    name: 'Custom Commercial Truck (Manual entry)',
    shortLabel: 'Custom Truck',
    categoryNote: 'Manual entry',
    usMpg: 6.5,
    ukMpg: 7.8,
    lPer100Km: 36.2,
    tankGallons: 240,
    tankLitres: 908,
  },
  {
    id: 'sleeper_class8',
    name: 'Class 8 Sleeper Semi – 80,000 lbs GVWR',
    shortLabel: 'Class 8 Sleeper',
    categoryNote: '6.5 US MPG · 240 gal',
    usMpg: 6.5,
    ukMpg: 7.8,
    lPer100Km: 36.2,
    tankGallons: 240,
    tankLitres: 908,
  },
  {
    id: 'day_cab',
    name: 'Day Cab Regional Semi Tractor',
    shortLabel: 'Day Cab Semi',
    categoryNote: '7.2 US MPG · 150 gal',
    usMpg: 7.2,
    ukMpg: 8.65,
    lPer100Km: 32.7,
    tankGallons: 150,
    tankLitres: 568,
  },
  {
    id: 'heavy_haul',
    name: 'Heavy Haul / Flatbed / Oversize Semi',
    shortLabel: 'Heavy Haul',
    categoryNote: '5.5 US MPG · 300 gal',
    usMpg: 5.5,
    ukMpg: 6.6,
    lPer100Km: 42.8,
    tankGallons: 300,
    tankLitres: 1136,
  },
  {
    id: 'reefer',
    name: 'Refrigerated (Reefer) Semi Truck',
    shortLabel: 'Reefer Semi',
    categoryNote: '6.0 US MPG · 240 gal',
    usMpg: 6.0,
    ukMpg: 7.2,
    lPer100Km: 39.2,
    tankGallons: 240,
    tankLitres: 908,
  },
  {
    id: 'uk_44t',
    name: 'UK 44-Tonne Articulated HGV / Lorry',
    shortLabel: 'UK 44t HGV',
    categoryNote: '7.8 UK MPG · 600 L',
    usMpg: 6.5,
    ukMpg: 7.8,
    lPer100Km: 36.2,
    tankGallons: 158.5,
    tankLitres: 600,
  },
  {
    id: 'eu_40t',
    name: 'European 40-Tonne HGV / Lorry',
    shortLabel: 'EU 40t Lorry',
    categoryNote: '31.8 L/100km · 600 L',
    usMpg: 7.4,
    ukMpg: 8.9,
    lPer100Km: 31.8,
    tankGallons: 158.5,
    tankLitres: 600,
  },
  {
    id: 'box_truck',
    name: 'Commercial Straight / Box Truck – Class 6/7',
    shortLabel: 'Box Truck 6/7',
    categoryNote: '9.5 US MPG · 100 gal',
    usMpg: 9.5,
    ukMpg: 11.4,
    lPer100Km: 24.8,
    tankGallons: 100,
    tankLitres: 379,
  },
];

export interface IdlePresetOption {
  id: IdlePresetId;
  label: string;
  description: string;
  galPerHr: number;
  litresPerHr: number;
}

export const IDLE_PRESETS: IdlePresetOption[] = [
  {
    id: 'low',
    label: 'Standard Semi Low Idle',
    description: '~0.8 gal/hr · 3.0 L/hr',
    galPerHr: 0.8,
    litresPerHr: 3.0,
  },
  {
    id: 'ac_heat',
    label: 'High Idle with Cab A/C or Heater',
    description: '~1.0 gal/hr · 3.8 L/hr',
    galPerHr: 1.0,
    litresPerHr: 3.8,
  },
  {
    id: 'pto_reefer',
    label: 'Heavy Load / PTO / Reefer Running',
    description: '~1.3 gal/hr · 4.9 L/hr',
    galPerHr: 1.3,
    litresPerHr: 4.9,
  },
  {
    id: 'custom',
    label: 'Custom Idle Consumption',
    description: 'Manual gal/hr or L/hr',
    galPerHr: 0.9,
    litresPerHr: 3.4,
  },
];

export interface ComparisonRow {
  presetId: TruckPreset['id'];
  truckType: string;
  avgEconomy: string;
  tankSize: string;
  costPerMile: string;
  thousandMileCost: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    presetId: 'sleeper_class8',
    truckType: 'Class 8 Sleeper Semi (80,000 lbs)',
    avgEconomy: '6.5 US MPG (36.2 L/100km)',
    tankSize: '240 gal (908 L)',
    costPerMile: '$0.592',
    thousandMileCost: '$592.31',
  },
  {
    presetId: 'day_cab',
    truckType: 'Day Cab Regional Semi Tractor',
    avgEconomy: '7.2 US MPG (32.7 L/100km)',
    tankSize: '150 gal (568 L)',
    costPerMile: '$0.535',
    thousandMileCost: '$534.72',
  },
  {
    presetId: 'heavy_haul',
    truckType: 'Heavy Haul / Flatbed / Oversize',
    avgEconomy: '5.5 US MPG (42.8 L/100km)',
    tankSize: '300 gal (1,136 L)',
    costPerMile: '$0.700',
    thousandMileCost: '$700.00',
  },
  {
    presetId: 'uk_44t',
    truckType: 'UK 44-Tonne Articulated HGV',
    avgEconomy: '7.8 UK MPG (36.2 L/100km)',
    tankSize: '600 L (158.5 gal)',
    costPerMile: '$0.593',
    thousandMileCost: '$592.78',
  },
  {
    presetId: 'eu_40t',
    truckType: 'European 40-Tonne HGV / Lorry',
    avgEconomy: '7.4 US / 8.9 UK MPG (31.8 L/100km)',
    tankSize: '600 L (158.5 gal)',
    costPerMile: '$0.520',
    thousandMileCost: '$520.27',
  },
  {
    presetId: 'box_truck',
    truckType: 'Class 6/7 Straight / Box Truck',
    avgEconomy: '9.5 US MPG (24.8 L/100km)',
    tankSize: '100 gal (379 L)',
    costPerMile: '$0.405',
    thousandMileCost: '$405.26',
  },
];

export const DIESEL_SAVING_TIPS = [
  {
    index: '01',
    title: 'Drop Highway Cruise Speed from 70 mph to 62 mph',
    metric: '+7–10% MPG gain',
    body: 'Aerodynamic drag increases with the square of speed. Slowing a Class 8 tractor from 70 mph to 62 mph routinely saves 0.5 to 0.7 MPG—cutting roughly $6,500+ in annual diesel spend per truck on 100,000-mile lanes.',
  },
  {
    index: '02',
    title: 'Replace Main-Engine Idling with an APU or Bunk Heater',
    metric: 'Up to 80% less idle burn',
    body: 'Idling a 13L–15L diesel engine overnight burns 0.8 to 1.0 gallons per hour. A diesel auxiliary power unit (APU) or cab bunk heater uses 0.15–0.20 gal/hr, eliminating DPF soot loading and saving thousands annually.',
  },
  {
    index: '03',
    title: 'Audit Steer, Drive, and Trailer Tire Inflation Weekly',
    metric: '1–2% fuel recovery',
    body: 'Every 10 PSI of underinflation across 18 wheel ends increases rolling resistance by roughly 1%. Cold-check steer tires at 105–110 PSI and drives/trailers at 100 PSI, or fit automatic tire inflation systems.',
  },
  {
    index: '04',
    title: 'Minimize Empty Deadhead Miles on Return Lanes',
    metric: '15–25% margin lift',
    body: 'Empty trailers still incur 85–90% of a loaded rig’s fuel burn per mile. Pairing headhauls with pre-booked regional backhauls turns pure fuel expense into revenue-generating mileage.',
  },
  {
    index: '05',
    title: 'Capture Network Fuel Card Discounts & IFTA Tax Planning',
    metric: '$0.25–$0.65/gal savings',
    body: 'Pump cash prices often exceed commercial fleet card cost-plus network pricing by $0.30 to $0.65 per gallon. Always compare pre-tax diesel prices across state or border lines rather than pump totals alone.',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'How do you calculate semi truck fuel cost per mile?',
    answer:
      'Divide your diesel fuel price per gallon by your truck’s real-world miles per gallon (MPG). For example, if diesel costs $3.85 per gallon and your Class 8 sleeper averages 6.5 US MPG, your fuel cost per mile is $3.85 ÷ 6.5 = $0.592 per mile. For a 1,000-mile run, that equals $592.31 in diesel expense.',
  },
  {
    question: 'How does a truck fuel surcharge or fuel levy calculator work?',
    answer:
      'A truck fuel surcharge (FSC) or fuel levy protects carriers from diesel volatility above a freight contract’s base peg price. Subtract the contract base peg price from the current DOE or regional diesel price, then divide by the contract reference MPG (typically 6.0 to 6.5 MPG). Multiply that per-mile surcharge by loaded miles to invoice the total trip levy.',
  },
  {
    question: 'How much fuel does a semi truck use idling per hour?',
    answer:
      'A typical Class 8 semi truck consumes around 0.8 US gallons (3.0 litres) per hour at low idle (600–700 RPM). Running high idle for cab air conditioning, bunk heating, or inverter loads raises consumption to about 1.0 gallon (3.8 litres) per hour, while PTO work or combined tractor-plus-reefer idling reaches 1.3 gallons (4.9 litres) or more per hour.',
  },
  {
    question: 'What is the average fuel consumption of an HGV in the UK (MPG & L/100km)?',
    answer:
      'A fully loaded UK 44-tonne articulated HGV (6x2 tractor with tri-axle trailer) typically returns between 7.5 and 8.5 UK MPG, which converts to roughly 33.2 to 37.7 L/100km (or 6.2 to 7.1 US MPG). Rigid 18-tonne and 26-tonne distribution lorries often achieve 10 to 13 UK MPG (21.7 to 28.2 L/100km).',
  },
  {
    question: 'How do you calculate truck diesel consumption per km?',
    answer:
      'In metric markets (EU, Canada, Australia), truck economy is measured in litres per 100 kilometers (L/100km). Divide your L/100km figure by 100 to find litres burned per single kilometer, then multiply by your trip kilometers and diesel price per litre. At 32 L/100km and €1.65/L, your diesel cost is 0.32 × €1.65 = €0.528 per km.',
  },
  {
    question: 'How much does it cost to fill up a semi truck’s dual diesel tanks?',
    answer:
      'Most North American sleeper semis carry dual 120-gallon tanks (240 gallons total) or dual 150-gallon tanks (300 gallons total). At $3.85 per gallon, a full 240-gallon fill-up costs $924.00 and a 300-gallon fill-up costs $1,155.00. European and UK 44-tonne HGVs commonly carry 600-litre tanks, costing £888.00 at £1.48/L or €990.00 at €1.65/L.',
  },
];
