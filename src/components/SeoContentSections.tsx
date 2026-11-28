import React from 'react';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import {
  COMPARISON_ROWS,
  DIESEL_SAVING_TIPS,
  FAQ_ITEMS,
} from '../data/presets';
import { TruckPresetId } from '../types/calculator';

interface SeoContentSectionsProps {
  onLoadPresetFromTable: (presetId: TruckPresetId) => void;
}

export const SeoContentSections: React.FC<SeoContentSectionsProps> = ({
  onLoadPresetFromTable,
}) => {
  return (
    <div className="space-y-16 pt-12">
      {/* 1. Quick How-To Guide */}
      <section id="how-to-guide" className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How to Calculate Semi Truck Fuel Cost, Freight Levies &amp; Idling Waste
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Built for owner-operators, fleet dispatchers, and UK/EU transport planners, this three-mode calculator converts imperial and metric diesel metrics instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="text-xs font-mono font-semibold text-blue-700">01. Trip Cost Per Mile</div>
            <h3 className="text-lg font-bold text-slate-900">
              Select Region, Rig Preset &amp; Load Weight
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Choose US Imperial, UK HGV, or EU Metric units, pick a commercial truck preset (such as a Class 8 sleeper or 44-tonne lorry), and enter your route mileage, diesel price, and load weight adjustment to view exact cost per mile or km and required refuel stops.
            </p>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="text-xs font-mono font-semibold text-blue-700">02. Freight Fuel Surcharge</div>
            <h3 className="text-lg font-bold text-slate-900">
              Compute Contract FSC &amp; Fuel Levies
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Switch to the Fuel Surcharge (FSC) tab, enter your shipper’s base peg diesel price, the current pump index, and contract reference MPG. Add your base linehaul rate to verify the exact surcharge percentage and adjusted freight invoice total.
            </p>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <div className="text-xs font-mono font-semibold text-blue-700">03. Idling Expense Audit</div>
            <h3 className="text-lg font-bold text-slate-900">
              Quantify Overnight &amp; PTO Diesel Burn
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Open the Idling tab to measure daily, weekly, or per-trip diesel lost during rest breaks, cab climate control, or PTO operation—including equivalent driving miles forfeited and annualized 250-day fleet cost.
            </p>
          </article>
        </div>
      </section>

      {/* 2. Commercial Semi Truck & HGV Comparison Table */}
      <section id="comparison-table" className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Commercial Semi Truck &amp; HGV MPG, Tank Capacity &amp; 1,000-Mile Diesel Cost Comparison
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Benchmark fuel economy, dual-tank diesel capacity, cost per mile, and 1,000-mile trip expense calculated at a baseline diesel price of{' '}
            <span className="font-mono font-semibold text-slate-900">$3.85 / US gal</span>. Click any truck to load its parameters into the calculator.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4 sm:px-5">Truck Type</th>
                  <th className="py-3.5 px-4">Average MPG / L/100km</th>
                  <th className="py-3.5 px-4">Tank Size</th>
                  <th className="py-3.5 px-4 text-right">Diesel Cost / Mile</th>
                  <th className="py-3.5 px-4 text-right">1,000-Mile Fuel Cost</th>
                  <th className="py-3.5 px-4 sm:px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.presetId}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3.5 px-4 sm:px-5 font-semibold text-slate-900">
                      {row.truckType}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700">
                      {row.avgEconomy}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700">
                      {row.tankSize}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-900 text-right">
                      {row.costPerMile}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-blue-700 text-right">
                      {row.thousandMileCost}
                    </td>
                    <td className="py-3.5 px-4 sm:px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onLoadPresetFromTable(row.presetId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Load Preset</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Calculation Formulas Section */}
      <section id="formulas" className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Standard Trucking Fuel Cost, Surcharge &amp; Idling Formulas
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Every output inside ToolGearz uses transparent, audit-ready logistics formulas recognized across North American, UK, and European freight contracts.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                1. Semi Truck Fuel Cost Per Mile
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Determines direct diesel operating expense per mile (or convert L/100km ÷ 100 × price/L for metric cost per km).
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900 text-amber-400 font-mono text-xs sm:text-sm tabular-nums leading-relaxed">
              Fuel Cost Per Mile = Diesel Price ÷ Truck MPG
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                2. Truck Fuel Surcharge (FSC) Per Mile
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Calculates the variable freight fuel levy owed when diesel exceeds the shipper contract’s base peg benchmark.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900 text-amber-400 font-mono text-xs sm:text-sm tabular-nums leading-relaxed">
              FSC Per Mile = (Current Diesel Price − Base Peg Price) ÷ Reference MPG
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                3. Commercial Engine Idling Fuel Cost
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Measures stationary diesel expenditure during mandatory HOS rest periods, dock delays, or PTO operation.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900 text-amber-400 font-mono text-xs sm:text-sm tabular-nums leading-relaxed">
              Idling Fuel Cost = Idle Hours × Hourly Burn Rate (gal/hr or L/hr) × Diesel Price
            </div>
          </article>
        </div>
      </section>

      {/* 4. Diesel-Saving Tips */}
      <section id="diesel-tips" className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            5 Practical Diesel-Saving Strategies for Commercial Fleets &amp; Owner-Operators
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Fuel accounts for 25% to 35% of total per-mile operating costs. These field-proven operational changes protect net margin regardless of pump spikes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DIESEL_SAVING_TIPS.map((tip, idx) => (
            <article
              key={tip.index}
              className={`bg-white border border-slate-200 rounded-xl p-6 space-y-3 ${
                idx === 0 ? 'lg:col-span-2' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-mono font-semibold text-slate-500">
                  Tip {tip.index}
                </span>
                <span className="font-mono font-semibold text-blue-700">
                  {tip.metric}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 leading-snug">
                {tip.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{tip.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. FAQ Accordion Section */}
      <section id="faq" className="space-y-6 pb-8">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions: Semi Truck Fuel Cost, HGV MPG &amp; Fuel Levies
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Quick reference answers for calculating truck diesel consumption per km, UK HGV fuel economy, and freight fuel surcharges.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => (
            <details key={idx} className="group" open={idx === 0}>
              <summary className="flex items-center justify-between gap-4 px-6 py-4 sm:py-5 cursor-pointer select-none hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700">
                <h3 className="text-base font-semibold text-slate-900 pr-4">
                  {item.question}
                </h3>
                <ChevronDown
                  className="faq-chevron w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed max-w-4xl">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
