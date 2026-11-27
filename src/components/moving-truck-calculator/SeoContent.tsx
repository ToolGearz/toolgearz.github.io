import React, { useState, useMemo } from 'react';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import {
  TRUCK_PRESETS,
  FAQ_ITEMS,
  MONEY_SAVING_TIPS,
  DEFAULT_GAS_PRICE_USD,
  type TruckBrand,
} from '../../data/moving-trucks';

interface SeoContentProps {
  onSelectTruckFromTable: (presetId: string) => void;
}

type BrandFilter = 'All' | Exclude<TruckBrand, 'Custom'>;

export const SeoContent: React.FC<SeoContentProps> = ({
  onSelectTruckFromTable,
}) => {
  const [brandFilter, setBrandFilter] = useState<BrandFilter>('All');

  const fleetTrucks = useMemo(() => {
    const base = TRUCK_PRESETS.filter((t) => t.id !== 'custom');
    if (brandFilter === 'All') return base;
    return base.filter((t) => t.brand === brandFilter);
  }, [brandFilter]);

  const howToSteps = [
    {
      num: '01',
      title: 'Pick your rental truck size and brand',
      body: 'Choose your exact model from the U-Haul, Penske, or Budget preset list—from a 9 ft cargo van (12 MPG) up to a 26 ft box truck (7.5 MPG). The calculator immediately loads average highway MPG and fuel tank capacity.',
    },
    {
      num: '02',
      title: 'Enter route mileage and return needs',
      body: 'Type your one-way driving distance in miles or kilometers. If you are making a local move and returning the rental truck to the original pickup lot, turn on the Round Trip (×2) switch.',
    },
    {
      num: '03',
      title: 'Set local gas prices and cargo weight',
      body: 'Update the fuel price per gallon or litre to match stations along your highway corridor. Switch on Heavy / Full Household Load if the cargo box will be packed floor-to-ceiling to factor in a realistic 12% MPG drop.',
    },
    {
      num: '04',
      title: 'Plan refuel stops and final drop-off budget',
      body: 'Check your total trip fuel cost, full-tank fill-up price, and estimated refuel stops so you know how many gas station stops to schedule and what to reserve for returning the tank at its check-out level.',
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-20 mt-16 sm:mt-20">
      {/* 1. Quick How-To Guide */}
      <section aria-labelledby="how-to-heading">
        <div className="max-w-2xl mb-8">
          <h2
            id="how-to-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            How to Calculate Moving Truck Gas Costs Before Renting
          </h2>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Fuel is often the largest variable expense on a DIY move—sometimes
            rivaling the truck rental rate itself. Follow these four steps to
            budget accurately before you book.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {howToSteps.map((step) => (
            <article
              key={step.num}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono tabular-nums text-xs font-semibold text-orange-700">
                  Step {step.num}
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900 leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {step.body}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Comparison Table */}
      <section id="comparison" aria-labelledby="comparison-heading">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <h2
              id="comparison-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
            >
              Moving Truck MPG, Tank Size &amp; Estimated 500-Mile Gas Cost Comparison
            </h2>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">
              Side-by-side gas mileage, tank capacity, fill-up cost, and 500-mile
              trip estimates calculated at ${DEFAULT_GAS_PRICE_USD.toFixed(2)}/gal
              for U-Haul, Penske, and Budget trucks.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter comparison table by rental company"
            className="inline-flex p-1 bg-slate-200/75 rounded-lg self-start md:self-auto"
          >
            {(['All', 'U-Haul', 'Penske', 'Budget'] as BrandFilter[]).map(
              (brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setBrandFilter(brand)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    brandFilter === brand
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {brand === 'All' ? 'All Brands' : brand}
                </button>
              )
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th scope="col" className="py-3.5 px-5 whitespace-nowrap">
                    Truck Model
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                  >
                    Average MPG
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                  >
                    Tank Capacity
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                  >
                    Full Tank Cost ($3.45/gal)
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                  >
                    500-Mile Trip Cost
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-5 text-right whitespace-nowrap"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {fleetTrucks.map((truck) => {
                  const fullTank = truck.tankGallons * DEFAULT_GAS_PRICE_USD;
                  const trip500 = (500 / truck.mpg) * DEFAULT_GAS_PRICE_USD;
                  const gallons500 = 500 / truck.mpg;
                  return (
                    <tr
                      key={truck.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">
                          {truck.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {truck.typicalUse}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        <span className="font-semibold">{truck.mpg} MPG</span>
                        <span className="block text-xs text-slate-500">
                          {truck.lPer100km} L/100km
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {truck.tankGallons} gal
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        ${fullTank.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-bold text-slate-900">
                          ${trip500.toFixed(2)}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {gallons500.toFixed(1)} gal
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectTruckFromTable(truck.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Use Preset
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Calculation Formula Section */}
      <section id="formulas" aria-labelledby="formulas-heading">
        <div className="max-w-2xl mb-8">
          <h2
            id="formulas-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Moving Truck Fuel Cost &amp; Fill-Up Formulas
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Every estimate in our moving truck gas mileage calculator uses
            transparent, deterministic arithmetic. Here is the exact math behind
            your trip budget.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <h3 className="text-lg font-bold text-slate-900">
              Trip Fuel Cost Formula
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Divide total driving distance by your truck&apos;s fuel economy,
              then multiply by the local price per gallon.
            </p>
            <div className="mt-4 p-4 bg-slate-900 text-white rounded-xl font-mono tabular-nums text-sm sm:text-base font-medium overflow-x-auto">
              Trip Fuel Cost = (Distance ÷ MPG) × Fuel Price
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 text-xs sm:text-sm text-slate-600 space-y-1.5">
              <p>
                <strong className="text-slate-900">Example (15 ft U-Haul):</strong>{' '}
                For a 500-mile move at 10 MPG and $3.45/gal:{' '}
                <span className="font-mono tabular-nums text-slate-900">
                  (500 ÷ 10) × $3.45 = $172.50
                </span>
                .
              </p>
              <p>
                <strong className="text-slate-900">Metric Equivalent:</strong>{' '}
                <span className="font-mono tabular-nums text-slate-900">
                  (Distance km ÷ 100) × L/100km × Price per Litre
                </span>
                .
              </p>
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <h3 className="text-lg font-bold text-slate-900">
              Full Tank Fill-Up Cost Formula
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Multiply the truck&apos;s fuel tank capacity by the pump price to
              estimate a single fill-up from near-empty.
            </p>
            <div className="mt-4 p-4 bg-slate-900 text-white rounded-xl font-mono tabular-nums text-sm sm:text-base font-medium overflow-x-auto">
              Full Tank Cost = Tank Capacity × Fuel Price
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 text-xs sm:text-sm text-slate-600 space-y-1.5">
              <p>
                <strong className="text-slate-900">Example (26 ft U-Haul):</strong>{' '}
                A 60-gallon tank at $3.45/gal costs{' '}
                <span className="font-mono tabular-nums text-slate-900">
                  60 × $3.45 = $207.00
                </span>{' '}
                to fill completely.
              </p>
              <p>
                <strong className="text-slate-900">Heavy Load Penalty:</strong>{' '}
                Selecting Heavy Load multiplies MPG by{' '}
                <span className="font-mono tabular-nums text-slate-900">
                  0.88
                </span>{' '}
                (12% drop) to reflect full household weight.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* 4. Money-Saving Tips */}
      <section aria-labelledby="tips-heading">
        <div className="max-w-2xl mb-8">
          <h2
            id="tips-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            5 Practical Ways to Save Money on Moving Truck Gas
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Box trucks have flat windshields, heavy steel frames, and high
            rolling resistance. Small driving and loading habits can cut 10%–20%
            off your fuel bill.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
          {MONEY_SAVING_TIPS.map((tip, index) => (
            <div
              key={tip.title}
              className="p-5 sm:px-7 sm:py-6 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline"
            >
              <div className="md:col-span-5 flex items-baseline gap-3">
                <span className="font-mono tabular-nums text-xs font-semibold text-orange-700 shrink-0">
                  0{index + 1}.
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {tip.title}
                </h3>
              </div>
              <p className="md:col-span-7 text-sm text-slate-600 leading-relaxed">
                {tip.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. FAQ Accordion Section */}
      <section id="faq" aria-labelledby="faq-heading">
        <div className="max-w-2xl mb-8">
          <h2
            id="faq-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Moving Truck Fuel Cost &amp; Mileage FAQs
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Answers to common fuel economy, tank size, and pump questions for
            U-Haul, Penske, and Budget rental trucks.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <summary className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 cursor-pointer select-none text-left hover:bg-slate-50/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-700">
                <span className="text-sm sm:text-base font-semibold text-slate-900">
                  {item.question}
                </span>
                <ChevronDown
                  className="w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-5 pb-5 sm:px-6 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
