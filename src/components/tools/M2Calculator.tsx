import React, { useMemo, useState } from 'react';

type LengthUnit = 'm' | 'cm' | 'mm' | 'ft' | 'in';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface AreaZone {
  id: number;
  name: string;
  length: string;
  width: string;
  qty: string;
  unit: LengthUnit;
}

interface ComputedZone {
  id: number;
  name: string;
  lengthM: number;
  widthM: number;
  qty: number;
  singleAreaM2: number;
  totalAreaM2: number;
  sharePct: number;
}

interface AreaSummary {
  zones: ComputedZone[];
  netM2: number;
  wasteM2: number;
  grossM2: number;
  estimatedCost: number;
  conversions: {
    sqFt: number;
    sqYd: number;
    sqCm: number;
    acres: number;
    hectares: number;
  };
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  wastePct: number;
  pricePerM2: number;
  zones: Array<{ name: string; length: number; width: number; qty: number; unit: LengthUnit }>;
}

const TO_METERS: Record<LengthUnit, number> = {
  m: 1,
  cm: 0.01,
  mm: 0.001,
  ft: 0.3048,
  in: 0.0254,
};

const PRESETS: PresetScenario[] = [
  {
    id: 'living-floor',
    label: 'Living Room + Hallway',
    subtitle: '6.5×4.2m + 3.8×1.4m · 10% waste',
    wastePct: 10,
    pricePerM2: 48,
    zones: [
      { name: 'Living Room', length: 6.5, width: 4.2, qty: 1, unit: 'm' },
      { name: 'Entry Hallway', length: 3.8, width: 1.4, qty: 1, unit: 'm' },
    ],
  },
  {
    id: 'bathroom-tile',
    label: 'Bathroom Wall & Floor',
    subtitle: 'Diagonal tile · 15% waste · $62/m²',
    wastePct: 15,
    pricePerM2: 62,
    zones: [
      { name: 'Floor Slab', length: 3.2, width: 2.4, qty: 1, unit: 'm' },
      { name: 'Shower Walls', length: 2.4, width: 1.8, qty: 2, unit: 'm' },
    ],
  },
  {
    id: 'turf-yard',
    label: 'Backyard Lawn Turf',
    subtitle: '12.5m × 8.0m · 5% trim allowance',
    wastePct: 5,
    pricePerM2: 29,
    zones: [{ name: 'Main Lawn', length: 12.5, width: 8.0, qty: 1, unit: 'm' }],
  },
  {
    id: 'imperial-room',
    label: 'Imperial Room (ft → m²)',
    subtitle: '14 ft × 12 ft converted to m²',
    wastePct: 10,
    pricePerM2: 40,
    zones: [{ name: 'Bedroom Suite', length: 14, width: 12, qty: 1, unit: 'ft' }],
  },
];

function fmt(val: number, dec = 2): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = Math.abs(val) < 1e-10 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toLocaleString('en-US', {
    maximumFractionDigits: dec,
  });
}

function calculateM2Summary(
  zones: AreaZone[],
  wastePct: number,
  pricePerM2: number
): AreaSummary {
  const computed = zones.map((z) => {
    const factor = TO_METERS[z.unit];
    const l = Math.max(0, parseFloat(z.length) || 0) * factor;
    const w = Math.max(0, parseFloat(z.width) || 0) * factor;
    const q = Math.max(0, parseFloat(z.qty) || 0);
    const singleAreaM2 = l * w;
    const totalAreaM2 = singleAreaM2 * q;
    return {
      id: z.id,
      name: z.name.trim() || `Zone ${z.id}`,
      lengthM: l,
      widthM: w,
      qty: q,
      singleAreaM2,
      totalAreaM2,
      sharePct: 0,
    };
  });

  const netM2 = computed.reduce((sum, z) => sum + z.totalAreaM2, 0);
  const zonesWithShare = computed.map((z) => ({
    ...z,
    sharePct: netM2 > 0 ? (z.totalAreaM2 / netM2) * 100 : 0,
  }));

  const safeWaste = Math.max(0, wastePct);
  const wasteM2 = netM2 * (safeWaste / 100);
  const grossM2 = netM2 + wasteM2;
  const estimatedCost = grossM2 * Math.max(0, pricePerM2);

  return {
    zones: zonesWithShare,
    netM2,
    wasteM2,
    grossM2,
    estimatedCost,
    conversions: {
      sqFt: netM2 * 10.7639104167,
      sqYd: netM2 * 1.1959900463,
      sqCm: netM2 * 10000,
      acres: netM2 * 0.0002471054,
      hectares: netM2 * 0.0001,
    },
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named M2Calculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Calculate square meters (m²) from length × width across multiple editable zones/rooms with per-zone unit selectors (m, cm, mm, ft, in) and quantity multipliers.
- Support project waste factor percentage (0%, 5%, 10%, 15% or custom) and price per m² to output net m², waste allowance m², gross purchase m², and estimated material cost.
- Include 4 one-click presets, a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), full imperial/metric area conversions (sq ft, sq yd, sq cm, acres, hectares), and a visual zone proportion bar.
- Use a crisp emerald-and-teal editorial-utility aesthetic with tabular-nums, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the calculator, include a comprehensive 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a reference conversion table, common mistakes, 7 FAQs, and this copyable prompt section at the bottom.`;

export default function M2Calculator() {
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [zones, setZones] = useState<AreaZone[]>([
    { id: 1, name: 'Living Room', length: '6.5', width: '4.2', qty: '1', unit: 'm' },
    { id: 2, name: 'Entry Hallway', length: '3.8', width: '1.4', qty: '1', unit: 'm' },
  ]);
  const [wasteRaw, setWasteRaw] = useState('10');
  const [priceRaw, setPriceRaw] = useState('48');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const wastePct = parseFloat(wasteRaw) || 0;
  const pricePerM2 = parseFloat(priceRaw) || 0;

  const summary = useMemo(
    () => calculateM2Summary(zones, wastePct, pricePerM2),
    [zones, wastePct, pricePerM2]
  );

  const updateZone = (id: number, field: keyof AreaZone, value: string) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, [field]: value } : z)));
  };

  const addZone = () => {
    const nextId = zones.length > 0 ? Math.max(...zones.map((z) => z.id)) + 1 : 1;
    setZones((prev) => [
      ...prev,
      { id: nextId, name: `Zone ${nextId}`, length: '4', width: '3', qty: '1', unit: 'm' },
    ]);
  };

  const removeZone = (id: number) => {
    if (zones.length <= 1) return;
    setZones((prev) => prev.filter((z) => z.id !== id));
  };

  const applyPreset = (p: PresetScenario) => {
    setWasteRaw(String(p.wastePct));
    setPriceRaw(String(p.pricePerM2));
    setZones(
      p.zones.map((z, idx) => ({
        id: idx + 1,
        name: z.name,
        length: String(z.length),
        width: String(z.width),
        qty: String(z.qty),
        unit: z.unit,
      }))
    );
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const zoneColors = ['bg-emerald-600', 'bg-teal-500', 'bg-cyan-600', 'bg-slate-600'];

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-emerald-800 tracking-wide">
                Area &amp; Project Estimator · Square Meters (m²)
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Square Meters (m²) Area, Waste &amp; Cost Calculator
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="M2 calculator display mode"
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start md:self-auto"
            >
              {(
                [
                  { id: 'calculator', label: 'Calculator View' },
                  { id: 'trace', label: 'Step-by-Step Trace' },
                  { id: 'reference', label: 'Quick Reference' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === tab.id
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200/70">
            <div className="text-xs font-medium text-slate-500 mb-2">Scenario Presets</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-emerald-50/80 border border-slate-200/90 hover:border-emerald-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Workspace */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Inputs */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Measured Rooms / Rectangular Zones
                  </span>
                  <button
                    type="button"
                    onClick={addZone}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    + Add Zone
                  </button>
                </div>

                <div className="space-y-3">
                  {zones.map((zone, idx) => (
                    <div
                      key={zone.id}
                      className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={zone.name}
                          aria-label={`Zone ${idx + 1} name`}
                          onChange={(e) => updateZone(zone.id, 'name', e.target.value)}
                          className="text-xs font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-emerald-600 focus:outline-none"
                        />
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono tabular-nums font-semibold text-emerald-800">
                            {fmt(summary.zones[idx]?.totalAreaM2 ?? 0, 2)} m²
                          </span>
                          {zones.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeZone(zone.id)}
                              className="text-[11px] font-medium text-rose-700 hover:text-rose-900 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Length</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={zone.length}
                            onChange={(e) => updateZone(zone.id, 'length', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Width</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={zone.width}
                            onChange={(e) => updateZone(zone.id, 'width', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Unit</label>
                          <select
                            value={zone.unit}
                            onChange={(e) => updateZone(zone.id, 'unit', e.target.value)}
                            className="w-full px-2 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="m">m</option>
                            <option value="cm">cm</option>
                            <option value="mm">mm</option>
                            <option value="ft">ft</option>
                            <option value="in">in</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Qty</label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={zone.qty}
                            onChange={(e) => updateZone(zone.id, 'qty', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Waste & Pricing Controls */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="m2-waste" className="block text-xs font-semibold text-slate-700 mb-1">
                      Waste Allowance (%)
                    </label>
                    <input
                      id="m2-waste"
                      type="number"
                      min="0"
                      step="any"
                      value={wasteRaw}
                      onChange={(e) => setWasteRaw(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                    <div className="flex gap-1.5 mt-1.5">
                      {[0, 5, 10, 15].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setWasteRaw(String(pct))}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer ${
                            wastePct === pct
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="m2-price" className="block text-xs font-semibold text-slate-700 mb-1">
                      Material Price (per m²)
                    </label>
                    <input
                      id="m2-price"
                      type="number"
                      min="0"
                      step="any"
                      value={priceRaw}
                      onChange={(e) => setPriceRaw(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                    <div className="text-[11px] text-slate-500 mt-1.5">
                      Applied to gross area including waste
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Outputs */}
              <div className="lg:col-span-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                    <div className="text-xs font-medium text-emerald-900">Net Area</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-emerald-950 mt-1">
                      {fmt(summary.netM2, 2)} m²
                    </div>
                    <div className="text-[11px] text-emerald-800 mt-0.5">Exact surface area</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">With {fmt(wastePct, 1)}% Waste</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(summary.grossM2, 2)} m²
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">+{fmt(summary.wasteM2, 2)} m² allowance</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Estimated Cost</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      ${fmt(summary.estimatedCost, 2)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">At ${fmt(pricePerM2, 2)}/m²</div>
                  </div>
                </div>

                {/* Zone Proportion Bar */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Area Share by Zone</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      Total {fmt(summary.netM2, 2)} m²
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex">
                    {summary.zones.map((z, idx) => (
                      <div
                        key={z.id}
                        className={`${zoneColors[idx % zoneColors.length]} h-full transition-all duration-200`}
                        style={{ width: `${z.sharePct}%` }}
                        title={`${z.name}: ${fmt(z.sharePct, 1)}%`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                    {summary.zones.map((z) => (
                      <span key={z.id} className="font-mono tabular-nums">
                        {z.name}: {fmt(z.totalAreaM2, 2)} m² ({fmt(z.sharePct, 1)}%)
                      </span>
                    ))}
                  </div>
                </div>

                {/* Unit Conversion Matrix */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Equivalent Area Unit Conversions (Net Area)
                  </div>
                  <div className="divide-y divide-slate-200/70 text-xs sm:text-sm bg-white">
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Square Feet (sq ft / ft²)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {fmt(summary.conversions.sqFt, 2)} ft²
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Square Yards (sq yd / yd²)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {fmt(summary.conversions.sqYd, 2)} yd²
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Square Centimeters (cm²)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {fmt(summary.conversions.sqCm, 0)} cm²
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Acres (ac)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {fmt(summary.conversions.acres, 5)} ac
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Hectares (ha)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {fmt(summary.conversions.hectares, 5)} ha
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 1: Convert All Zone Dimensions to Meters</h3>
                <div className="text-xs font-mono text-slate-700 space-y-1">
                  {summary.zones.map((z) => (
                    <div key={z.id}>
                      {z.name}: {fmt(z.lengthM, 4)} m × {fmt(z.widthM, 4)} m × {z.qty} = {fmt(z.totalAreaM2, 4)} m²
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 2: Sum Net Area and Apply Waste Multiplier</h3>
                <p className="text-xs font-mono text-slate-700">
                  Net Area = {fmt(summary.netM2, 4)} m²
                  <br />
                  Gross Order Area = {fmt(summary.netM2, 4)} × (1 + {fmt(wastePct, 2)}/100) = {fmt(summary.grossM2, 4)} m²
                  <br />
                  Material Budget = {fmt(summary.grossM2, 4)} × ${fmt(pricePerM2, 2)} = ${fmt(summary.estimatedCost, 2)}
                </p>
              </div>
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Key Linear-to-Meter Factors</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                  <div>1 m = 100 cm = 1,000 mm</div>
                  <div>1 ft = 0.3048 m · 1 in = 0.0254 m</div>
                  <div>1 m² = 10.76391 ft² = 1.19599 yd²</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Recommended Waste Factors</h3>
                <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-1 text-slate-700">
                  <div>Paint / Turf (rectangular): 5% allowance</div>
                  <div>Laminate / Vinyl / Straight Tile: 10% allowance</div>
                  <div>Diagonal / Herringbone Tile: 15%–20% allowance</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word Guide */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Do You Calculate Square Meters (m²) Accurately?
          </h2>
          <p className="text-base">
            An <strong>m2 calculator</strong> calculates total surface area in square meters using the formula{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Area (m²) = Length (m) × Width (m)</code>.
            When measurements are recorded in centimeters, millimeters, feet, or inches, each linear dimension is first
            converted to meters before multiplying. Adding a waste percentage (<code className="font-mono text-sm">Area × (1 + Waste%)</code>)
            gives the exact material quantity to order.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How the M2 Area, Waste &amp; Cost Calculation Works Step by Step
          </h2>
          <p>
            Whether you are measuring an apartment floor plan for hardwood planks, estimating ceramic tile boxes for a
            renovation, sizing garden turf rolls, or comparing international real estate listings, square meters (m²) are
            the global SI standard for surface area. Calculating m² accurately prevents expensive mid-project material
            shortages and avoids overpaying for surplus stock.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Normalize Every Linear Measurement to Meters
          </h3>
          <p>
            Multiplying mixed units—such as length in meters and width in centimeters—causes off-by-100 errors. Always
            normalize every dimension to meters first: divide centimeters by <code className="font-mono text-sm">100</code>,
            divide millimeters by <code className="font-mono text-sm">1,000</code>, multiply feet by{' '}
            <code className="font-mono text-sm">0.3048</code>, and multiply inches by{' '}
            <code className="font-mono text-sm">0.0254</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Split Complex L-Shaped Rooms into Rectangular Zones
          </h3>
          <p>
            Real rooms rarely form one simple rectangle. Break L-shaped spaces, alcoves, closets, and hallways into
            non-overlapping rectangles, compute <code className="font-mono text-sm">Length × Width</code> for each zone,
            and sum them into Net Area (<code className="font-mono text-sm">m²</code>). If you have identical walls or
            repeated bays, enter one measurement and raise the Quantity multiplier.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Add Cutting Waste &amp; Compute Budget
          </h3>
          <p>
            Edge cuts, doorway trims, pattern matching, and occasional cracked tiles consume extra material beyond net
            floor area. Multiplying Net Area by <code className="font-mono text-sm">(1 + Waste% / 100)</code> yields
            Gross Order Area, and multiplying Gross Area by your price per square meter returns the realistic material
            cost before labor or adhesives.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 4: Handle Non-Rectangular Shapes and Deduct Openings
          </h3>
          <p>
            For triangular gable walls or sloped attic ceilings, compute{' '}
            <code className="font-mono text-sm">Area = 0.5 × Base × Height</code> in meters, or convert to an equivalent
            rectangle by entering half the height as width. For circular patios, swimming pool covers, or round
            landscaping beds, compute <code className="font-mono text-sm">π × r²</code> (roughly{' '}
            <code className="font-mono text-sm">3.14159 × radius²</code>). When estimating interior wall paint or stucco
            coverage, measure full wall length times ceiling height first, then subtract fixed openings—a standard
            interior door spans roughly <code className="font-mono text-sm">1.8 m²</code> (<code className="font-mono text-sm">0.9 m × 2.0 m</code>),
            while an average double-glazed bedroom window removes about <code className="font-mono text-sm">1.5 m²</code>{' '}
            to <code className="font-mono text-sm">2.2 m²</code>. Keeping zone entries clearly labeled lets contractors,
            quantity surveyors, and homeowners audit room-by-room totals on site without redoing measurements from scratch.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked M2 Calculator Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner): Living Room &amp; Hallway Flooring at $48/m²
            </h3>
            <p>
              Suppose a living room measures <code className="font-mono text-sm">6.5 m × 4.2 m</code> and an adjoining
              hallway measures <code className="font-mono text-sm">3.8 m × 1.4 m</code>. The living room contributes{' '}
              <code className="font-mono text-sm">27.30 m²</code> and the hallway contributes{' '}
              <code className="font-mono text-sm">5.32 m²</code>, totaling <code className="font-mono text-sm">32.62 m²</code>{' '}
              net area (<code className="font-mono text-sm">351.12 ft²</code>). Adding a standard{' '}
              <code className="font-mono text-sm">10%</code> straight-lay flooring waste allowance adds{' '}
              <code className="font-mono text-sm">3.26 m²</code>, requiring <code className="font-mono text-sm">35.88 m²</code>{' '}
              gross material at a budget of <code className="font-mono text-sm">35.882 × $48 = $1,722.34</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate): Multi-Surface Bathroom Tiling with 15% Diagonal Waste
            </h3>
            <p>
              For a bathroom with a <code className="font-mono text-sm">3.2 m × 2.4 m</code> floor and two tiled shower
              walls each measuring <code className="font-mono text-sm">2.4 m × 1.8 m</code>, the floor adds{' '}
              <code className="font-mono text-sm">7.68 m²</code> and the two walls add{' '}
              <code className="font-mono text-sm">2 × 4.32 = 8.64 m²</code>, totaling{' '}
              <code className="font-mono text-sm">16.32 m²</code> net area. Applying a{' '}
              <code className="font-mono text-sm">15%</code> diagonal-cut allowance adds{' '}
              <code className="font-mono text-sm">2.45 m²</code> for a gross order of{' '}
              <code className="font-mono text-sm">18.77 m²</code>, costing{' '}
              <code className="font-mono text-sm">$1,163.62</code> at <code className="font-mono text-sm">$62/m²</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Imperial Conversion): Converting a 14 ft × 12 ft Bedroom into m²
            </h3>
            <p>
              If your tape measure reads feet, convert <code className="font-mono text-sm">14 ft × 0.3048 = 4.2672 m</code>{' '}
              and <code className="font-mono text-sm">12 ft × 0.3048 = 3.6576 m</code>. Multiplying yields{' '}
              <code className="font-mono text-sm">15.6077 m²</code> (matching{' '}
              <code className="font-mono text-sm">168 ft² ÷ 10.76391 = 15.61 m²</code>). With{' '}
              <code className="font-mono text-sm">10%</code> waste, order <code className="font-mono text-sm">17.17 m²</code>{' '}
              of carpet or flooring.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Square Meter Unit Conversion &amp; Material Waste Benchmark Table
          </h2>
          <p>
            Use this benchmark table to convert square meters into imperial or land-survey units and select appropriate
            cutting allowances.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Area in m²</th>
                  <th className="py-3 px-4 font-semibold">Square Feet (ft²)</th>
                  <th className="py-3 px-4 font-semibold">Square Yards (yd²)</th>
                  <th className="py-3 px-4 font-semibold">Typical Real-World Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">1 m²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">10.76 ft²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">1.20 yd²</td>
                  <td className="py-3 px-4">Standard metric unit square (100 × 100 cm)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">10 m²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">107.64 ft²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">11.96 yd²</td>
                  <td className="py-3 px-4">Compact home office or single bedroom</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">25 m²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">269.10 ft²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">29.90 yd²</td>
                  <td className="py-3 px-4">Spacious living room or studio apartment</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">100 m²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">1,076.39 ft²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">119.60 yd²</td>
                  <td className="py-3 px-4">Three-bedroom family residence floor area</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">10,000 m²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">107,639.10 ft²</td>
                  <td className="py-3 px-4 font-mono tabular-nums">11,959.90 yd²</td>
                  <td className="py-3 px-4">1 Hectare (≈ 2.471 acres)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Estimation Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Confusing Linear Meters with Square Meters
          </h3>
          <p>
            A 10-meter-by-10-meter square is <code className="font-mono text-sm">100 m²</code>, not{' '}
            <code className="font-mono text-sm">10 m²</code>. Similarly, converting linear feet to meters uses{' '}
            <code className="font-mono text-sm">3.28084</code>, whereas converting square feet to square meters requires
            squaring that factor (<code className="font-mono text-sm">3.28084² = 10.76391</code>).
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting Box Rounding After Calculating Gross m²
          </h3>
          <p>
            Flooring and tile are sold in fixed cartons (e.g., <code className="font-mono text-sm">2.15 m²</code> per box).
            After computing gross m² with waste, always divide by carton coverage and round up to the nearest whole box
            so every plank matches the same dye/batch lot.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Fast Sanity Check Rule
          </h3>
          <p>
            In mental math, a square meter is slightly larger than a square yard and roughly{' '}
            <code className="font-mono text-sm">10.76</code> square feet. Dividing any square-foot room estimate by{' '}
            <code className="font-mono text-sm">10.76</code> immediately confirms whether your m² figure is in the right
            ballpark. Before placing a final supplier order, re-measure every room&apos;s longest wall twice with a laser
            distance meter or steel tape, confirm all dimensions are entered in matching units, and verify that your
            zone sum equals the bounding rectangle minus any unbuilt alcoves. Always keep at least one unopened spare
            box of flooring or tile from the same production dye lot for future repairs.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the M2 Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. How do I calculate square meters (m²) from centimeters?
            </h3>
            <p>
              Divide both length and width in centimeters by 100 to convert them into meters, then multiply those two
              numbers together. Equivalently, multiply length × width in centimeters and divide the product by 10,000.
              For instance, 350 cm × 240 cm = 3.5 m × 2.4 m = 8.4 m².
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. How many square feet are in 1 square meter?
            </h3>
            <p>
              One square meter equals exactly 10.7639104 square feet. To convert square meters to square feet, multiply
              by 10.764; to convert square feet back to square meters, divide by 10.764 (or multiply by 0.092903).
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. How much waste percentage should I add for flooring or tiles?
            </h3>
            <p>
              Add 5% waste for straightforward rectangular paint or turf rolls, 10% for standard straight-laid laminate,
              vinyl, or square tiles, and 15% to 20% for diagonal layouts, herringbone patterns, or rooms with many
              angled walls and pillar cutouts.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. How do I measure an L-shaped or irregular room in square meters?
            </h3>
            <p>
              Divide the floor plan into two or more clean rectangles using imaginary lines along corners or hallways.
              Enter each rectangle as a separate zone in this m2 calculator, and the tool automatically sums them into
              your exact net area.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. Is m² the same as square meters or sqm?
            </h3>
            <p>
              Yes. The notations m², sq m, sqm, and square meters all represent the exact same SI unit of area—the area
              of a square measuring one meter on every side.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. How do I calculate square meters for walls when painting?
            </h3>
            <p>
              Measure each wall&apos;s width and ceiling height in meters, add each wall as a zone (or use Quantity for
              identical opposite walls), and subtract door or window areas if needed—typically 1.8 m² per standard door
              and 1.5 m² per window.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. Why is 100 cm × 100 cm equal to 10,000 cm² instead of 100 cm²?
            </h3>
            <p>
              Because area scales in two dimensions—both length and width—converting meters to centimeters multiplies
              each axis by 100. Multiplying 100 cm by 100 cm gives 10,000 square centimeters inside a single square
              meter.
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </section>
  );
}
