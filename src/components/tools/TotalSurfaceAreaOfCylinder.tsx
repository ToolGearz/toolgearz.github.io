import React, { useState, useMemo } from 'react';

type RadiusMode = 'radius' | 'diameter';
type UnitType = 'cm' | 'm' | 'mm' | 'in' | 'ft';

interface PresetScenario {
  label: string;
  description: string;
  mode: RadiusMode;
  radialVal: number;
  height: number;
  unit: UnitType;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Standard Soda Can',
    description: 'r = 3.3 cm, h = 12.2 cm',
    mode: 'radius',
    radialVal: 3.3,
    height: 12.2,
    unit: 'cm',
  },
  {
    label: '55-Gal Industrial Drum',
    description: 'd = 57.2 cm, h = 85.1 cm',
    mode: 'diameter',
    radialVal: 57.2,
    height: 85.1,
    unit: 'cm',
  },
  {
    label: 'Concrete Pillar',
    description: 'r = 0.4 m, h = 3.5 m',
    mode: 'radius',
    radialVal: 0.4,
    height: 3.5,
    unit: 'm',
  },
  {
    label: 'Unit Cylinder',
    description: 'r = 1 in, h = 1 in',
    mode: 'radius',
    radialVal: 1,
    height: 1,
    unit: 'in',
  },
];

export default function TotalSurfaceAreaOfCylinder() {
  const [radialMode, setRadialMode] = useState<RadiusMode>('radius');
  const [radialInput, setRadialInput] = useState<string>('5');
  const [heightInput, setHeightInput] = useState<string>('10');
  const [unit, setUnit] = useState<UnitType>('cm');
  const [precision, setPrecision] = useState<number>(4);

  const parsed = useMemo(() => {
    const radRaw = parseFloat(radialInput);
    const h = parseFloat(heightInput);

    if (
      Number.isNaN(radRaw) ||
      Number.isNaN(h) ||
      radRaw <= 0 ||
      h <= 0
    ) {
      return {
        error: 'Enter positive numeric values greater than 0 for both radius/diameter and height.',
      };
    }

    const r = radialMode === 'radius' ? radRaw : radRaw / 2;
    const d = radialMode === 'diameter' ? radRaw : radRaw * 2;

    const baseArea = Math.PI * r * r;
    const twoBasesArea = 2 * baseArea;
    const lateralArea = 2 * Math.PI * r * h;
    const totalSurfaceArea = twoBasesArea + lateralArea;
    const volume = baseArea * h;
    const circumference = 2 * Math.PI * r;

    const lateralPct = (lateralArea / totalSurfaceArea) * 100;
    const basesPct = (twoBasesArea / totalSurfaceArea) * 100;

    // Symbolic coefficients of Pi
    const piCoeffTSA = 2 * r * (r + h);
    const piCoeffLSA = 2 * r * h;
    const piCoeffBase = r * r;
    const piCoeffVol = r * r * h;

    return {
      error: null,
      r,
      d,
      h,
      baseArea,
      twoBasesArea,
      lateralArea,
      totalSurfaceArea,
      volume,
      circumference,
      lateralPct,
      basesPct,
      piCoeffTSA,
      piCoeffLSA,
      piCoeffBase,
      piCoeffVol,
    };
  }, [radialMode, radialInput, heightInput]);

  const fmt = (val: number) =>
    Number(val.toFixed(precision)).toLocaleString(undefined, {
      maximumFractionDigits: precision,
    });

  const applyPreset = (p: PresetScenario) => {
    setRadialMode(p.mode);
    setRadialInput(String(p.radialVal));
    setHeightInput(String(p.height));
    setUnit(p.unit);
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Cylinder Surface Area & Volume Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Compute Total Surface Area (2πr(r + h)), Lateral Area, Base Area, and Volume using radius or diameter.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => {
                  if (radialMode === 'diameter') {
                    const v = parseFloat(radialInput);
                    if (!Number.isNaN(v)) setRadialInput(String(v / 2));
                    setRadialMode('radius');
                  }
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  radialMode === 'radius'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Use Radius (r)
              </button>
              <button
                type="button"
                onClick={() => {
                  if (radialMode === 'radius') {
                    const v = parseFloat(radialInput);
                    if (!Number.isNaN(v)) setRadialInput(String(v * 2));
                    setRadialMode('diameter');
                  }
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  radialMode === 'diameter'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Use Diameter (d)
              </button>
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Quick Real-World Presets
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
              >
                <div className="text-xs font-semibold text-slate-900">{p.label}</div>
                <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-600">
                  {p.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs + Cross-Section Diagram */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cyl-radial" className="block text-sm font-semibold text-slate-800">
                  {radialMode === 'radius' ? 'Radius (r)' : 'Diameter (d)'}
                </label>
                <div className="mt-1.5 flex">
                  <input
                    id="cyl-radial"
                    type="number"
                    step="any"
                    min="0"
                    value={radialInput}
                    onChange={(e) => setRadialInput(e.target.value)}
                    className="w-full rounded-l-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-3 font-mono text-xs font-medium text-slate-600">
                    {unit}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="cyl-height" className="block text-sm font-semibold text-slate-800">
                  Height (h)
                </label>
                <div className="mt-1.5 flex">
                  <input
                    id="cyl-height"
                    type="number"
                    step="any"
                    min="0"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    className="w-full rounded-l-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-3 font-mono text-xs font-medium text-slate-600">
                    {unit}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cyl-unit" className="block text-xs font-semibold text-slate-600">
                  Unit of Measure
                </label>
                <select
                  id="cyl-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitType)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="cm">Centimeters (cm)</option>
                  <option value="m">Meters (m)</option>
                  <option value="mm">Millimeters (mm)</option>
                  <option value="in">Inches (in)</option>
                  <option value="ft">Feet (ft)</option>
                </select>
              </div>
              <div>
                <label htmlFor="cyl-prec" className="block text-xs font-semibold text-slate-600">
                  Decimal Precision
                </label>
                <select
                  id="cyl-prec"
                  value={precision}
                  onChange={(e) => setPrecision(parseInt(e.target.value, 10))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value={2}>2 decimal places</option>
                  <option value={4}>4 decimal places</option>
                  <option value={6}>6 decimal places</option>
                </select>
              </div>
            </div>

            {parsed.error && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                {parsed.error}
              </div>
            )}
          </div>

          {/* Crisp Inline SVG Schematic */}
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
            <svg
              viewBox="0 0 260 190"
              className="h-44 w-full max-w-[260px]"
              aria-label="Right circular cylinder diagram showing radius r and height h"
            >
              {/* Cylinder body */}
              <path
                d="M 60 44 L 60 146 A 65 20 0 0 0 190 146 L 190 44"
                fill="#eff6ff"
                stroke="#1e293b"
                strokeWidth="2"
              />
              {/* Bottom dashed back arc */}
              <path
                d="M 60 146 A 65 20 0 0 1 190 146"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {/* Top ellipse */}
              <ellipse
                cx="125"
                cy="44"
                rx="65"
                ry="20"
                fill="#dbeafe"
                stroke="#1e293b"
                strokeWidth="2"
              />
              {/* Radius line */}
              <line
                x1="125"
                y1="44"
                x2="190"
                y2="44"
                stroke="#2563eb"
                strokeWidth="2"
              />
              <circle cx="125" cy="44" r="2.5" fill="#2563eb" />
              <text
                x="157"
                y="37"
                textAnchor="middle"
                className="fill-blue-700 font-mono text-[11px] font-bold"
              >
                r = {!parsed.error && parsed.r ? fmt(parsed.r) : 'r'}
              </text>
              {/* Height dimension */}
              <line
                x1="210"
                y1="44"
                x2="210"
                y2="146"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <line x1="204" y1="44" x2="216" y2="44" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="204" y1="146" x2="216" y2="146" stroke="#0f172a" strokeWidth="1.5" />
              <text
                x="220"
                y="98"
                className="fill-slate-800 font-mono text-[11px] font-bold"
              >
                h = {!parsed.error && parsed.h ? fmt(parsed.h) : 'h'}
              </text>
            </svg>
          </div>
        </div>

        {/* Results */}
        {!parsed.error && parsed.totalSurfaceArea !== undefined && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Total Surface Area (TSA = 2πr(r + h))
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-3">
                    <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 md:text-3xl">
                      {fmt(parsed.totalSurfaceArea)} {unit}²
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-blue-700">
                      ({fmt(parsed.piCoeffTSA)}π {unit}²)
                    </span>
                  </div>
                </div>
                <div className="font-mono text-xs tabular-nums text-slate-600">
                  Radius r = {fmt(parsed.r)} {unit} · Diameter d = {fmt(parsed.d)} {unit}
                </div>
              </div>

              {/* Surface Composition Breakdown Bar */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Lateral Curved Wall: {parsed.lateralPct.toFixed(1)}%
                  </span>
                  <span>
                    Top + Bottom Circular Bases: {parsed.basesPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${parsed.lateralPct}%` }}
                  />
                  <div
                    className="h-full bg-slate-700"
                    style={{ width: `${parsed.basesPct}%` }}
                  />
                </div>
              </div>

              {/* Component Metrics */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Lateral Surface Area (2πrh)</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {fmt(parsed.lateralArea)} {unit}²
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">
                    {fmt(parsed.piCoeffLSA)}π {unit}²
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Both Bases Area (2πr²)</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {fmt(parsed.twoBasesArea)} {unit}²
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">
                    Single Base: {fmt(parsed.baseArea)} {unit}²
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Cylinder Volume (πr²h)</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {fmt(parsed.volume)} {unit}³
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">
                    {fmt(parsed.piCoeffVol)}π {unit}³
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">Base Circumference (2πr)</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {fmt(parsed.circumference)} {unit}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-500">
                    π × {fmt(parsed.d)} {unit}
                  </div>
                </div>
              </div>
            </div>

            {/* Step-by-Step Formula Substitution */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Step-by-Step Formula Substitution
              </h3>
              <ol className="space-y-2 font-mono text-xs tabular-nums text-slate-700 md:text-sm">
                <li>
                  1. Base Area (single circle) = π × r² = π × {fmt(parsed.r)}² ={' '}
                  <strong className="text-slate-900">
                    {fmt(parsed.baseArea)} {unit}²
                  </strong>
                </li>
                <li>
                  2. Top + Bottom Bases = 2 × π × r² = 2 × {fmt(parsed.baseArea)} ={' '}
                  <strong className="text-slate-900">
                    {fmt(parsed.twoBasesArea)} {unit}²
                  </strong>
                </li>
                <li>
                  3. Lateral Surface Area = 2 × π × r × h = 2 × π × {fmt(parsed.r)} ×{' '}
                  {fmt(parsed.h)} ={' '}
                  <strong className="text-slate-900">
                    {fmt(parsed.lateralArea)} {unit}²
                  </strong>
                </li>
                <li>
                  4. Total Surface Area = 2πr² + 2πrh = {fmt(parsed.twoBasesArea)} +{' '}
                  {fmt(parsed.lateralArea)} ={' '}
                  <strong className="text-blue-700">
                    {fmt(parsed.totalSurfaceArea)} {unit}²
                  </strong>
                </li>
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is the Total Surface Area of a Cylinder Formula?
          </h2>
          <p>
            The total surface area (TSA) of a closed right circular cylinder is given by the formula TSA = 2πr(r + h), or equivalently 2πr² + 2πrh, where r is the radius of the circular base and h is the perpendicular height. This sums the areas of the two circular end caps (2πr²) and the curved lateral wall (2πrh).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Cylinder Surface Area Is Derived and Calculated Step by Step
          </h2>
          <p>
            To understand why 2πr(r + h) works, imagine cutting a cardboard mailing tube or aluminum beverage can apart and laying every piece flat on a table. A closed cylinder unrolls into three simple 2D shapes: two identical circles (top and bottom) plus one flat rectangle forming the curved side wall.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Converting Diameter to Radius (If Needed)
          </h3>
          <p>
            Engineering blueprints and pipe specifications frequently quote outer diameter (d) instead of radius (r). Because the radius is half the diameter (r = d / 2), always divide diameter by 2 before squaring. Alternatively, you can write the total surface area directly in terms of diameter as TSA = πd(d/2 + h) = ½πd² + πdh.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Computing the Area of Both Circular Bases (2πr²)
          </h3>
          <p>
            Each circular cap has area A_base = πr². Since a closed cylinder has both a top lid and a bottom base, multiply the single circle area by two to get 2πr². If your application involves an open-top tank, cup, or pipe open at both ends, exclude one or both bases accordingly: an open-top cylinder has surface area πr² + 2πrh, while a hollow open-ended tube uses only the lateral area 2πrh.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Computing the Lateral (Curved) Surface Area (2πrh)
          </h3>
          <p>
            When you slice the curved side of a cylinder vertically and unroll it flat, it forms a perfect rectangle. The height of that rectangle is the cylinder height h, and the width of the rectangle equals the circumference of the circular base (2πr). Multiplying width by height yields Lateral Surface Area = 2πrh. Adding 2πr² + 2πrh and factoring out 2πr produces the compact standard formula TSA = 2πr(r + h).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Cylinder Surface Area Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Textbook Cylinder (r = 5 cm, h = 10 cm)
          </h3>
          <p>
            Find the total surface area of a closed cylinder with radius 5 cm and height 10 cm. Substitute r = 5 and h = 10 into TSA = 2πr(r + h): TSA = 2 × π × 5 × (5 + 10) = 10π × 15 = 150π cm². Using π ≈ 3.14159265, the numeric total surface area is 471.2389 cm². Breaking it into parts: the two circular bases occupy 2π(25) = 50π ≈ 157.0796 cm² (33.3%), and the curved wall occupies 2π(5)(10) = 100π ≈ 314.1593 cm² (66.7%).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Standard Aluminum Soda Can (r = 3.3 cm, h = 12.2 cm)
          </h3>
          <p>
            A standard 355 mL beverage can measures roughly r = 3.3 cm in radius and h = 12.2 cm in height. Base area for both ends is 2π(3.3)² = 2π(10.89) = 21.78π ≈ 68.4239 cm². Lateral wall area is 2π(3.3)(12.2) = 80.52π ≈ 252.9610 cm². Summing both parts gives a Total Surface Area of 102.3π ≈ 321.3849 cm²—useful for calculating sheet aluminum consumption or printed label dimensions, while internal volume is π(3.3)²(12.2) ≈ 417.38 cm³.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Domain-Specific): Painting a 55-Gallon Drum Given Diameter (d = 57.2 cm, h = 85.1 cm)
          </h3>
          <p>
            Suppose you need to coat the entire exterior of a steel drum whose diameter is 57.2 cm and height is 85.1 cm. First convert diameter to radius: r = 57.2 / 2 = 28.6 cm. Compute the two circular ends: 2π(28.6)² = 1635.92π ≈ 5,139.39 cm². Compute the curved drum wall: 2π(28.6)(85.1) = 4867.72π ≈ 15,292.39 cm². Adding them together gives TSA = 20,431.78 cm², or 2.0432 m² of paint coverage per drum.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Cylinder Formulas & Open vs. Closed Surface Area Reference Table
          </h2>
          <p>
            The reference table below summarizes every cylinder geometry equation so students, machinists, and engineers can pick the exact formula matching open, hollow, or closed configurations.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Measurement</th>
                  <th className="px-4 py-2.5 font-semibold">Formula (Radius r)</th>
                  <th className="px-4 py-2.5 font-semibold">Formula (Diameter d)</th>
                  <th className="px-4 py-2.5 font-semibold">Units</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Total Surface Area (Closed)</td>
                  <td className="px-4 py-2 font-mono">2πr(r + h)</td>
                  <td className="px-4 py-2 font-mono">½πd² + πdh</td>
                  <td className="px-4 py-2">Square units (cm²)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Lateral Surface Area (Curved)</td>
                  <td className="px-4 py-2 font-mono">2πrh</td>
                  <td className="px-4 py-2 font-mono">πdh</td>
                  <td className="px-4 py-2">Square units (cm²)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Open-Top Cylinder (1 Base)</td>
                  <td className="px-4 py-2 font-mono">πr² + 2πrh</td>
                  <td className="px-4 py-2 font-mono">¼πd² + πdh</td>
                  <td className="px-4 py-2">Square units (cm²)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Single Circular Base Area</td>
                  <td className="px-4 py-2 font-mono">πr²</td>
                  <td className="px-4 py-2 font-mono">¼πd²</td>
                  <td className="px-4 py-2">Square units (cm²)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Cylinder Volume</td>
                  <td className="px-4 py-2 font-mono">πr²h</td>
                  <td className="px-4 py-2 font-mono">¼πd²h</td>
                  <td className="px-4 py-2">Cubic units (cm³)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Base Circumference</td>
                  <td className="px-4 py-2 font-mono">2πr</td>
                  <td className="px-4 py-2 font-mono">πd</td>
                  <td className="px-4 py-2">Linear units (cm)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Surface Area Mistakes and Engineering Tips
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Mixing Up Radius and Diameter or Confusing TSA with Lateral Area
          </h3>
          <p>
            The most common error on geometry tests and CAD estimates is plugging a pipe or tank diameter directly into r in 2πr(r + h), which inflates the circular base areas by 4× and the lateral area by 2×. Always verify whether your measurement spans half the circle (radius) or the full width across the center (diameter). Second, check whether the object is closed on both ends: a concrete column resting on the ground or an open cylindrical mug only exposes one circular cap plus the lateral wall.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Unit Consistency and Hollow Pipe Surface Area Adjustments
          </h3>
          <p>
            Never multiply radius in centimeters by height in meters. Convert both r and h into the same linear unit before calculating. To convert square centimeters (cm²) to square meters (m²), divide by 10,000 (100²), not 100. Likewise, to convert square inches to square feet, divide by 144 (12²). For hollow cylindrical sleeves or pipes with an outer radius R and inner radius r, the total exposed surface area equals 2πRh + 2πrh + 2π(R² − r²), accounting for the outer wall, inner bore, and two annular ring rims. If you are working backward from a target surface area and known radius to find the required height, rearrange the formula algebraically to h = (TSA / (2πr)) − r.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About Total Surface Area of a Cylinder
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What is the difference between lateral surface area and total surface area of a cylinder?
              </h3>
              <p className="mt-1 text-sm">
                Lateral surface area (2πrh) measures only the curved vertical wall wrapping around the cylinder—like a soup can label. Total surface area (2πr² + 2πrh) includes that curved lateral wall plus both the top and bottom circular bases.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do I find the total surface area of a cylinder if I only have the diameter?
              </h3>
              <p className="mt-1 text-sm">
                Divide the diameter by 2 to get the radius (r = d / 2), then apply 2πr(r + h). You can also switch this calculator’s toggle to "Use Diameter (d)" and enter the diameter directly without manual division.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. What is the total surface area of a cylinder open at one end?
              </h3>
              <p className="mt-1 text-sm">
                For an open-top cylinder such as a cup, bucket, or storage vat, subtract one circular base from the total surface area: Surface Area = πr² + 2πrh. You can read both the single base area and lateral area separately in the result cards above and add them together.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Should I leave answers in terms of π or multiply by 3.14?
              </h3>
              <p className="mt-1 text-sm">
                In algebra and standardized math exams, exact symbolic answers in terms of π (such as 150π cm²) are preferred because they avoid rounding error. For manufacturing, painting, or material purchasing, use the full floating-point decimal value calculated with high-precision π.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. Does the formula 2πr(r + h) work for an oblique (tilted) cylinder?
              </h3>
              <p className="mt-1 text-sm">
                No. The formula 2πr(r + h) applies strictly to a right circular cylinder where the central axis stands perpendicular (90°) to the circular bases. An oblique cylinder tilted at an angle has elliptical cross-sections along its slant and requires slant-height integration.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Which cylinder dimensions minimize surface area for a fixed volume?
              </h3>
              <p className="mt-1 text-sm">
                Calculus optimization proves that a closed cylinder achieves the minimum possible surface area for a given volume when its height equals its diameter (h = 2r). That is why many canned goods and industrial storage tanks approximate a 1:1 height-to-diameter ratio.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why are surface area units squared while volume units are cubed?
              </h3>
              <p className="mt-1 text-sm">
                Surface area measures a two-dimensional outer skin covering the cylinder (multiplying two linear lengths such as r × r or r × h), producing square units like cm² or ft². Volume measures three-dimensional interior capacity (πr²h), producing cubic units like cm³ or ft³.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
