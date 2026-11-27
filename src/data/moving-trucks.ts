export type TruckBrand = 'Custom' | 'U-Haul' | 'Penske' | 'Budget';

export interface TruckPreset {
  id: string;
  brand: TruckBrand;
  name: string;
  shortLabel: string;
  sizeCategory: string;
  mpg: number;
  lPer100km: number;
  tankGallons: number;
  typicalUse: string;
  quickPill?: boolean;
}

export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
}

export const MILES_TO_KM = 1.609344;
export const GAL_TO_LITRES = 3.785411784;
export const MPG_L100_FACTOR = 235.214583;
export const DEFAULT_GAS_PRICE_USD = 3.45;

export const METRIC_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
];

export const TRUCK_PRESETS: TruckPreset[] = [
  {
    id: 'custom',
    brand: 'Custom',
    name: 'Custom Moving Truck (Manual entry)',
    shortLabel: 'Custom Truck',
    sizeCategory: 'Custom',
    mpg: 10,
    lPer100km: 23.5,
    tankGallons: 40,
    typicalUse: 'Enter your own truck MPG & tank specs',
  },
  {
    id: 'uhaul-cargo-van',
    brand: 'U-Haul',
    name: 'U-Haul Cargo Van / 9 ft Van',
    shortLabel: 'U-Haul Cargo Van',
    sizeCategory: 'Cargo Van (9 ft)',
    mpg: 12,
    lPer100km: 19.6,
    tankGallons: 31,
    typicalUse: 'Studio apartment or light deliveries',
    quickPill: true,
  },
  {
    id: 'uhaul-10',
    brand: 'U-Haul',
    name: 'U-Haul 10 ft Moving Truck',
    shortLabel: 'U-Haul 10 ft',
    sizeCategory: '10 ft',
    mpg: 10,
    lPer100km: 23.5,
    tankGallons: 40,
    typicalUse: 'Studio to 1-bedroom apartment',
  },
  {
    id: 'uhaul-15',
    brand: 'U-Haul',
    name: 'U-Haul 15 ft Moving Truck',
    shortLabel: 'U-Haul 15 ft',
    sizeCategory: '15 ft',
    mpg: 10,
    lPer100km: 23.5,
    tankGallons: 40,
    typicalUse: '1 to 2-bedroom apartment',
    quickPill: true,
  },
  {
    id: 'uhaul-17',
    brand: 'U-Haul',
    name: 'U-Haul 17 ft Moving Truck',
    shortLabel: 'U-Haul 17 ft',
    sizeCategory: '17 ft',
    mpg: 9,
    lPer100km: 26.1,
    tankGallons: 40,
    typicalUse: '2-bedroom home',
  },
  {
    id: 'uhaul-20',
    brand: 'U-Haul',
    name: 'U-Haul 20 ft Moving Truck',
    shortLabel: 'U-Haul 20 ft',
    sizeCategory: '20 ft',
    mpg: 8,
    lPer100km: 29.4,
    tankGallons: 40,
    typicalUse: '2 to 3-bedroom home',
    quickPill: true,
  },
  {
    id: 'uhaul-26',
    brand: 'U-Haul',
    name: 'U-Haul 26 ft Moving Truck',
    shortLabel: 'U-Haul 26 ft',
    sizeCategory: '26 ft',
    mpg: 7.5,
    lPer100km: 31.4,
    tankGallons: 60,
    typicalUse: '3 to 4+ bedroom house',
    quickPill: true,
  },
  {
    id: 'penske-12',
    brand: 'Penske',
    name: 'Penske 12 ft Moving Truck',
    shortLabel: 'Penske 12 ft',
    sizeCategory: '12 ft',
    mpg: 11,
    lPer100km: 21.4,
    tankGallons: 33,
    typicalUse: '1 to 2 rooms or studio',
    quickPill: true,
  },
  {
    id: 'penske-16',
    brand: 'Penske',
    name: 'Penske 16 ft Moving Truck',
    shortLabel: 'Penske 16 ft',
    sizeCategory: '16 ft',
    mpg: 10,
    lPer100km: 23.5,
    tankGallons: 33,
    typicalUse: '2 to 3 rooms / 2-bed apartment',
    quickPill: true,
  },
  {
    id: 'penske-22',
    brand: 'Penske',
    name: 'Penske 22 ft Box Truck',
    shortLabel: 'Penske 22 ft',
    sizeCategory: '22 ft',
    mpg: 8.5,
    lPer100km: 27.7,
    tankGallons: 50,
    typicalUse: '3 to 5 rooms / medium home',
  },
  {
    id: 'penske-26',
    brand: 'Penske',
    name: 'Penske 26 ft Box Truck',
    shortLabel: 'Penske 26 ft',
    sizeCategory: '26 ft',
    mpg: 7.5,
    lPer100km: 31.4,
    tankGallons: 50,
    typicalUse: '5 to 7 rooms / full household',
  },
  {
    id: 'budget-12',
    brand: 'Budget',
    name: 'Budget 12 ft Moving Truck',
    shortLabel: 'Budget 12 ft',
    sizeCategory: '12 ft',
    mpg: 11,
    lPer100km: 21.4,
    tankGallons: 33,
    typicalUse: '1 to 2 rooms or studio',
  },
  {
    id: 'budget-16',
    brand: 'Budget',
    name: 'Budget 16 ft Moving Truck',
    shortLabel: 'Budget 16 ft',
    sizeCategory: '16 ft',
    mpg: 9.5,
    lPer100km: 24.8,
    tankGallons: 33,
    typicalUse: '2 to 3-bedroom apartment',
    quickPill: true,
  },
  {
    id: 'budget-26',
    brand: 'Budget',
    name: 'Budget 26 ft Moving Truck',
    shortLabel: 'Budget 26 ft',
    sizeCategory: '26 ft',
    mpg: 7.5,
    lPer100km: 31.4,
    tankGallons: 50,
    typicalUse: '3 to 4+ bedroom house',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'How much does it cost to fill up a 26 ft box truck?',
    answer:
      'At the national average of $3.45 per gallon, filling a 26 ft box truck from empty costs $207.00 for a U-Haul 26 ft truck (60-gallon tank) and $172.50 for a Penske or Budget 26 ft box truck (50-gallon tank). If gas is $4.00/gal in your area, budget $200 to $240 per full fill-up.',
  },
  {
    question: 'How many miles per gallon does a 15 ft U-Haul truck get?',
    answer:
      'A 15 ft U-Haul moving truck averages 10 MPG (23.5 L/100km) under steady highway driving. When packed with a full household load, climbing steep grades, or driving above 65 mph, fuel economy typically drops by roughly 12% to around 8.8 MPG.',
  },
  {
    question: 'How much gas will a 16 ft Penske truck use on a trip?',
    answer:
      'A Penske 16 ft moving truck averages 10 MPG (23.5 L/100km) with a 33-gallon tank. For a 500-mile one-way move, it uses roughly 50 gallons of regular gas ($172.50 at $3.45/gal) and requires at least one mid-trip refuel stop.',
  },
  {
    question: 'What is the gas mileage of a Budget 16 foot moving truck?',
    answer:
      'A Budget 16 ft moving truck gets approximately 9.5 MPG (24.8 L/100km) with a 33-gallon fuel tank. Under a heavy household load, expect roughly 8.4 MPG, or about 59.5 gallons for a 500-mile trip.',
  },
  {
    question: 'How many miles per gallon does a U-Haul cargo van get?',
    answer:
      'A U-Haul 9 ft Cargo Van averages 12 MPG (19.6 L/100km) and carries a 31-gallon fuel tank. Its smaller aerodynamic profile makes it the most fuel-efficient moving rental option, offering roughly 372 miles per tank on level highways.',
  },
  {
    question: 'Do moving trucks take regular gas or diesel?',
    answer:
      'Virtually all U-Haul, Budget, and consumer Penske trucks (from 9 ft cargo vans up to 26 ft moving trucks) run on regular 87-octane unleaded gasoline. Some commercial Penske 22 ft and 26 ft box trucks use ultra-low-sulfur diesel—always verify the sticker inside the fuel door and your rental contract before fueling.',
  },
];

export const MONEY_SAVING_TIPS = [
  {
    title: 'Cruise at 55–60 mph on open highways',
    detail:
      'Flat-front box trucks face massive aerodynamic drag above 60 mph. Slowing from 70 mph to 58 mph can improve real-world fuel economy by 10% to 15%, saving $25+ on a 500-mile move.',
  },
  {
    title: 'Match the exact fuel gauge level at drop-off',
    detail:
      'Rental agencies charge $6.00 to $9.00 per gallon plus service fees if you return a truck with less fuel than shown on the check-out contract. Snap a dashboard photo at pickup and fill up within 5 miles of drop-off.',
  },
  {
    title: 'Pack heavy boxes tight against the cab wall',
    detail:
      'Distributing dense weight (appliances, books, dressers) forward near the cab axle keeps the truck balanced, reduces rear suspension sag, and minimizes sway and wasted throttle.',
  },
  {
    title: 'Skip highway rest-plaza fuel stations',
    detail:
      'Stations directly on toll roads or interstate plazas frequently mark up gas by $0.30 to $0.60 per gallon. Exiting one or two blocks off the highway can save $15 to $30 on a 50-gallon fill-up.',
  },
  {
    title: 'Pick the smallest truck that fits your inventory',
    detail:
      'Stepping down from a 26 ft truck (7.5 MPG) to a 15 ft or 16 ft truck (10 MPG) cuts fuel usage by 25% across every mile—and leaves less empty wind resistance.',
  },
];
