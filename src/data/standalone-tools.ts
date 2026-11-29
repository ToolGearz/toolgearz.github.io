export interface StandaloneTool {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  href: string;
  component?: string;
}

// Add React tools as src/components/tools/<component>.tsx and register their component here.
// Keep newest standalone routes first.
export const standaloneToolsNewestFirst: StandaloneTool[] = [
  {
    id: 'freight-rate-per-mile-calculator',
    title: 'Freight Rate Per Mile & Load Profit Calculator',
    description:
      'Calculate all-in rate per mile, fuel cost, deadhead impact, breakeven rate, and net profit for trucking loads.',
    category: 'Moving & travel',
    icon: '🚚',
    href: '/tools/freight-rate-per-mile-calculator/',
    component: 'freight-rate-per-mile-calculator',
  },
  {
    id: 'semi-truck-fuel-cost-calculator',
    title: 'Semi Truck Fuel Cost & Surcharge Calculator',
    description:
      'Estimate commercial truck fuel costs, freight fuel surcharges, and idling expenses.',
    category: 'Moving & travel',
    icon: '🚛',
    href: '/tools/semi-truck-fuel-cost-calculator/',
  },
  {
    id: 'moving-truck-fuel-cost-calculator',
    title: 'Moving Truck Fuel Cost Calculator',
    description: 'Estimate fuel costs for U-Haul, Penske, and Budget trucks.',
    category: 'Moving & travel',
    icon: '⛽',
    href: '/tools/moving-truck-fuel-cost-calculator/',
  },
];
