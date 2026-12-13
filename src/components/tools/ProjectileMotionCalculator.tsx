import React, { useMemo, useState } from 'react';

type UnitSystem = 'metric' | 'imperial';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface TrajectoryRow {
  step: number;
  t: number;
  x: number;
  y: number;
  vy: number;
  speed: number;
}

interface ProjectileResult {
  valid: boolean;
  v0: number;
  angleDeg: number;
  h0: number;
  g: number;
  vx0: number;
  vy0: number;
  timeToPeak: number;
  maxHeight: number;
  timeOfFlight: number;
  horizontalRange: number;
  impactVy: number;
  impactSpeed: number;
  impactAngleDeg: number;
  rows: TrajectoryRow[];
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  unitSystem: UnitSystem;
  v0: number;
  angleDeg: number;
  h0: number;
  g: number;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'optimal-45',
    label: '45° Optimal Flat Throw',
    subtitle: '25 m/s · ground launch · max range',
    unitSystem: 'metric',
    v0: 25,
    angleDeg: 45,
    h0: 0,
    g: 9.81,
  },
  {
    id: 'elevated-chute',
    label: 'Elevated Launch (12 m)',
    subtitle: '18 m/s at 30° from roof/platform',
    unitSystem: 'metric',
    v0: 18,
    angleDeg: 30,
    h0: 12,
    g: 9.81,
  },
  {
    id: 'horizontal-drop',
    label: '0° Horizontal Drop',
    subtitle: '12 m/s horizontal off 20 m ledge',
    unitSystem: 'metric',
    v0: 12,
    angleDeg: 0,
    h0: 20,
    g: 9.81,
  },
  {
    id: 'imperial-ballistic',
    label: 'Imperial Arc (ft/s)',
    subtitle: '100 ft/s · 60° · h₀ = 5 ft',
    unitSystem: 'imperial',
    v0: 100,
    angleDeg: 60,
    h0: 5,
    g: 32.174,
  },
];

function fmt(val: number, dec = 2): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = Math.abs(val) < 1e-9 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function solveProjectile(v0: number, angleDeg: number, h0: number, g: number): ProjectileResult {
  const valid =
    Number.isFinite(v0) &&
    Number.isFinite(angleDeg) &&
    Number.isFinite(h0) &&
    Number.isFinite(g) &&
    v0 >= 0 &&
    h0 >= 0 &&
    g > 0 &&
    angleDeg >= 0 &&
    angleDeg <= 90;

  if (!valid) {
    return {
      valid: false,
      v0: 0,
      angleDeg: 0,
      h0: 0,
      g: 9.81,
      vx0: 0,
      vy0: 0,
      timeToPeak: 0,
      maxHeight: 0,
      timeOfFlight: 0,
      horizontalRange: 0,
      impactVy: 0,
      impactSpeed: 0,
      impactAngleDeg: 0,
      rows: [],
    };
  }

  const rad = (angleDeg * Math.PI) / 180;
  const vx0 = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);

  const timeToPeak = vy0 > 0 ? vy0 / g : 0;
  const maxHeight = vy0 > 0 ? h0 + (vy0 * vy0) / (2 * g) : h0;
  const timeOfFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g;
  const horizontalRange = vx0 * timeOfFlight;

  const impactVy = vy0 - g * timeOfFlight;
  const impactSpeed = Math.hypot(vx0, impactVy);
  const impactAngleDeg = (Math.atan2(Math.abs(impactVy), Math.max(vx0, 1e-9)) * 180) / Math.PI;

  const steps = 10;
  const rows: TrajectoryRow[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = (timeOfFlight * i) / steps;
    const x = vx0 * t;
    const y = Math.max(0, h0 + vy0 * t - 0.5 * g * t * t);
    const vy = vy0 - g * t;
    const speed = Math.hypot(vx0, vy);
    rows.push({ step: i, t, x, y, vy, speed });
  }

  return {
    valid: true,
    v0,
    angleDeg,
    h0,
    g,
    vx0,
    vy0,
    timeToPeak,
    maxHeight,
    timeOfFlight,
    horizontalRange,
    impactVy,
    impactSpeed,
    impactAngleDeg,
    rows,
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named ProjectileMotionCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Support initial speed v₀, launch angle θ (0°–90° slider + input), initial height h₀ (≥ 0), gravity g (9.81 m/s², 32.174 ft/s², or custom), and Metric/Imperial unit switching.
- Compute horizontal/vertical velocity components (vₓ₀, vᵧ₀), time to peak, maximum height H_max, total time of flight T, horizontal range R, impact speed, impact angle, and a 10-step time-series trajectory table.
- Include 4 one-click scenario presets, a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), velocity decomposition bar, and an interactive SVG parabolic trajectory plot marking launch height, apex, and landing point.
- Use a crisp emerald-and-teal editorial-utility layout with tabular-nums, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the calculator, include a full 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a launch-angle benchmark table, common mistakes, 7 FAQs, and this copyable prompt section at the bottom.`;

export default function ProjectileMotionCalculator() {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [v0Raw, setV0Raw] = useState('25');
  const [angleRaw, setAngleRaw] = useState('45');
  const [h0Raw, setH0Raw] = useState('0');
  const [gRaw, setGRaw] = useState('9.81');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const distUnit = unitSystem === 'metric' ? 'm' : 'ft';
  const velUnit = unitSystem === 'metric' ? 'm/s' : 'ft/s';
  const accUnit = unitSystem === 'metric' ? 'm/s²' : 'ft/s²';

  const result = useMemo(
    () =>
      solveProjectile(
        parseFloat(v0Raw),
        parseFloat(angleRaw),
        parseFloat(h0Raw),
        parseFloat(gRaw)
      ),
    [v0Raw, angleRaw, h0Raw, gRaw]
  );

  const handleUnitChange = (next: UnitSystem) => {
    if (next === unitSystem) return;
    setUnitSystem(next);
    setGRaw(next === 'metric' ? '9.81' : '32.174');
  };

  const applyPreset = (p: PresetScenario) => {
    setUnitSystem(p.unitSystem);
    setV0Raw(String(p.v0));
    setAngleRaw(String(p.angleDeg));
    setH0Raw(String(p.h0));
    setGRaw(String(p.g));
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

  // SVG trajectory curve
  const svgArc = useMemo(() => {
    const maxR = Math.max(result.horizontalRange, 1);
    const maxH = Math.max(result.maxHeight, 1);
    const padL = 28;
    const padB = 24;
    const w = 236;
    const h = 148;
    const toX = (x: number) => padL + (x / maxR) * w;
    const toY = (y: number) => 16 + h - (y / (maxH * 1.12)) * h;

    const pts: string[] = [];
    const nPts = 40;
    for (let i = 0; i <= nPts; i += 1) {
      const t = (result.timeOfFlight * i) / nPts;
      const x = result.vx0 * t;
      const y = Math.max(0, result.h0 + result.vy0 * t - 0.5 * result.g * t * t);
      pts.push(`${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
    }

    const peakX = result.vx0 * result.timeToPeak;
    return {
      pathD: pts.join(' '),
      baseY: toY(0),
      launchY: toY(result.h0),
      peakSvgX: toX(peakX),
      peakSvgY: toY(result.maxHeight),
      landSvgX: toX(result.horizontalRange),
    };
  }, [result]);

  const vxShare =
    result.v0 > 0 ? ((result.vx0 * result.vx0) / (result.v0 * result.v0)) * 100 : 50;
  const vyShare = 100 - vxShare;

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-teal-50/90 via-emerald-50/50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-teal-800 tracking-wide">
                Kinematics &amp; Site Engineering · Parabolic Trajectory Solver
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Projectile Motion Range, Height &amp; Trajectory Calculator
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Projectile calculator view mode"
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
                      ? 'bg-white text-teal-800 shadow-xs'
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
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-teal-50/80 border border-slate-200/90 hover:border-teal-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Inputs */}
              <div className="lg:col-span-5 space-y-5">
                <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => handleUnitChange('metric')}
                    className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      unitSystem === 'metric' ? 'bg-teal-700 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Metric (m, m/s)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitChange('imperial')}
                    className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      unitSystem === 'imperial' ? 'bg-teal-700 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Imperial (ft, ft/s)
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-4">
                  <div>
                    <label htmlFor="pm-v0" className="block text-xs font-semibold text-slate-800 mb-1">
                      Initial Speed v₀ ({velUnit})
                    </label>
                    <input
                      id="pm-v0"
                      type="number"
                      min="0"
                      step="any"
                      value={v0Raw}
                      onChange={(e) => setV0Raw(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="pm-angle" className="text-xs font-semibold text-slate-800">
                        Launch Angle θ (degrees)
                      </label>
                      <span className="text-xs font-mono font-bold text-teal-800">{angleRaw}°</span>
                    </div>
                    <input
                      id="pm-angle"
                      type="number"
                      min="0"
                      max="90"
                      step="any"
                      value={angleRaw}
                      onChange={(e) => setAngleRaw(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg mb-2"
                    />
                    <input
                      type="range"
                      min="0"
                      max="90"
                      step="1"
                      aria-label="Launch angle slider"
                      value={Math.min(90, Math.max(0, parseFloat(angleRaw) || 0))}
                      onChange={(e) => setAngleRaw(e.target.value)}
                      className="w-full accent-teal-700 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="pm-h0" className="block text-xs font-semibold text-slate-800 mb-1">
                        Initial Height h₀ ({distUnit})
                      </label>
                      <input
                        id="pm-h0"
                        type="number"
                        min="0"
                        step="any"
                        value={h0Raw}
                        onChange={(e) => setH0Raw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="pm-g" className="block text-xs font-semibold text-slate-800 mb-1">
                        Gravity g ({accUnit})
                      </label>
                      <input
                        id="pm-g"
                        type="number"
                        min="0.01"
                        step="any"
                        value={gRaw}
                        onChange={(e) => setGRaw(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {!result.valid && (
                    <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      Ensure v₀ ≥ 0, h₀ ≥ 0, g &gt; 0, and launch angle θ is between 0° and 90°.
                    </div>
                  )}
                </div>

                {/* Velocity Energy Split Bar */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800">Initial Velocity Components</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      vₓ₀ = {fmt(result.vx0, 2)} · vᵧ₀ = {fmt(result.vy0, 2)} {velUnit}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
                    <div className="bg-teal-600 h-full" style={{ width: `${vxShare}%` }} />
                    <div className="bg-emerald-400 h-full" style={{ width: `${vyShare}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                    <span>Horizontal {fmt(vxShare, 1)}%</span>
                    <span>Vertical {fmt(vyShare, 1)}%</span>
                  </div>
                </div>
              </div>

              {/* Right Outputs */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-teal-50/80 border border-teal-200/80">
                    <div className="text-xs font-medium text-teal-900">Time of Flight</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-teal-950 mt-1">
                      {fmt(result.timeOfFlight, 3)} s
                    </div>
                    <div className="text-[11px] text-teal-800 mt-0.5">Peak at {fmt(result.timeToPeak, 2)} s</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Max Height</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(result.maxHeight, 2)} {distUnit}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Above y = 0 ground</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Total Range</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(result.horizontalRange, 2)} {distUnit}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Horizontal distance</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Impact Speed</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {fmt(result.impactSpeed, 2)} {velUnit}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">At −{fmt(result.impactAngleDeg, 1)}°</div>
                  </div>
                </div>

                {/* SVG Parabolic Trajectory Plot */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Parabolic Flight Path Sketch</span>
                    <span className="text-[11px] text-slate-500">
                      Apex: {fmt(result.maxHeight, 2)} {distUnit} · Landing: {fmt(result.horizontalRange, 2)} {distUnit}
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
                    <svg viewBox="0 0 280 188" className="w-full h-48" role="img" aria-label="Projectile trajectory parabola">
                      <line x1="28" y1={svgArc.baseY} x2="268" y2={svgArc.baseY} stroke="#94a3b8" strokeWidth="1.2" />
                      <line x1="28" y1="12" x2="28" y2={svgArc.baseY} stroke="#cbd5e1" strokeWidth="1" />
                      {result.valid && (
                        <>
                          <path d={svgArc.pathD} fill="none" stroke="#0f766e" strokeWidth="2.5" />
                          <circle cx="28" cy={svgArc.launchY} r="3.5" fill="#0f766e" />
                          <circle cx={svgArc.peakSvgX} cy={svgArc.peakSvgY} r="3.5" fill="#d97706" />
                          <circle cx={svgArc.landSvgX} cy={svgArc.baseY} r="4" fill="#be123c" />
                        </>
                      )}
                    </svg>
                  </div>
                </div>

                {/* Time-Stepped Trajectory Table */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Time-Stepped Trajectory Table (10 Intervals)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2 px-3 font-semibold">t (s)</th>
                          <th className="py-2 px-3 font-semibold">x ({distUnit})</th>
                          <th className="py-2 px-3 font-semibold">y ({distUnit})</th>
                          <th className="py-2 px-3 font-semibold">vᵧ ({velUnit})</th>
                          <th className="py-2 px-3 font-semibold">Speed ({velUnit})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 bg-white font-mono tabular-nums">
                        {result.rows.map((r) => (
                          <tr key={r.step}>
                            <td className="py-2 px-3 text-slate-700">{fmt(r.t, 2)}</td>
                            <td className="py-2 px-3 text-slate-900">{fmt(r.x, 2)}</td>
                            <td className="py-2 px-3 font-semibold text-teal-800">{fmt(r.y, 2)}</td>
                            <td className="py-2 px-3 text-slate-700">{fmt(r.vy, 2)}</td>
                            <td className="py-2 px-3 text-slate-900">{fmt(r.speed, 2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h3 className="font-bold text-slate-900">1. Decompose Launch Velocity</h3>
                <p className="text-xs font-mono text-slate-700">
                  vₓ₀ = {fmt(result.v0, 2)} · cos({fmt(result.angleDeg, 1)}°) = {fmt(result.vx0, 4)} {velUnit}
                  <br />
                  vᵧ₀ = {fmt(result.v0, 2)} · sin({fmt(result.angleDeg, 1)}°) = {fmt(result.vy0, 4)} {velUnit}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h3 className="font-bold text-slate-900">2. Solve Peak Height &amp; Total Flight Time</h3>
                <p className="text-xs font-mono text-slate-700">
                  H_max = h₀ + vᵧ₀² / (2g) = {fmt(result.h0, 2)} + ({fmt(result.vy0, 2)}²)/(2 × {fmt(result.g, 3)}) = {fmt(result.maxHeight, 4)} {distUnit}
                  <br />
                  T = [vᵧ₀ + √(vᵧ₀² + 2gh₀)] / g = {fmt(result.timeOfFlight, 4)} s
                </p>
              </div>
              <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/80 space-y-1.5">
                <h3 className="font-bold text-teal-950">3. Compute Range &amp; Impact Velocity</h3>
                <p className="text-xs font-mono text-teal-900">
                  R = vₓ₀ · T = {fmt(result.vx0, 3)} × {fmt(result.timeOfFlight, 3)} = {fmt(result.horizontalRange, 3)} {distUnit}
                  <br />
                  v_impact = √(vₓ₀² + (vᵧ₀ − gT)²) = {fmt(result.impactSpeed, 3)} {velUnit}
                </p>
              </div>
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Ideal Vacuum Kinematic Equations</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                  <div>x(t) = (v₀ cos θ) · t</div>
                  <div>y(t) = h₀ + (v₀ sin θ) · t − ½ g t²</div>
                  <div>H_max = h₀ + (v₀ sin θ)² / (2g)</div>
                  <div>T = [vᵧ₀ + √(vᵧ₀² + 2gh₀)] / g</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Standard Gravity Constants</h3>
                <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-1 font-mono">
                  <div>Earth (SI): g = 9.81 m/s² (exact 9.80665)</div>
                  <div>Earth (Imperial): g = 32.174 ft/s²</div>
                  <div>Moon: g = 1.62 m/s² · Mars: g = 3.72 m/s²</div>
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
            What Is Projectile Motion and How Does This Calculator Compute Trajectory?
          </h2>
          <p className="text-base">
            A <strong>projectile motion calculator</strong> models the curved parabolic flight path of an object launched
            with speed <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">v₀</code> at angle{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">θ</code> from height{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">h₀</code> under constant gravity{' '}
            <code className="font-mono text-sm">g</code>. By separating horizontal coasting (<code className="font-mono text-sm">vₓ₀ = v₀ cos θ</code>)
            from vertical free-fall (<code className="font-mono text-sm">vᵧ₀ = v₀ sin θ</code>), it solves flight time{' '}
            <code className="font-mono text-sm">T</code>, maximum height <code className="font-mono text-sm">H_max</code>,
            range <code className="font-mono text-sm">R</code>, and impact velocity.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Projectile Kinematics Work Step by Step
          </h2>
          <p>
            In classical mechanics, neglecting aerodynamic drag, an object moving freely under uniform gravity follows
            two completely independent one-dimensional motions linked only by shared time{' '}
            <code className="font-mono text-sm">t</code>. Understanding how to decouple these axes is essential in
            physics coursework, material-handling chute sizing, and construction throw-clearance planning.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Resolve Initial Speed into Horizontal and Vertical Components
          </h3>
          <p>
            Convert launch angle <code className="font-mono text-sm">θ</code> from degrees to radians and compute{' '}
            <code className="font-mono text-sm">vₓ₀ = v₀ cos(θ)</code> and{' '}
            <code className="font-mono text-sm">vᵧ₀ = v₀ sin(θ)</code>. Because no horizontal force acts in vacuum
            kinematics, horizontal velocity remains strictly constant (<code className="font-mono text-sm">vₓ(t) = vₓ₀</code>)
            throughout flight.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Calculate Peak Time and Maximum Height
          </h3>
          <p>
            Gravity decelerates upward velocity at rate <code className="font-mono text-sm">g</code> until vertical speed
            hits zero at the apex: <code className="font-mono text-sm">t_peak = vᵧ₀ / g</code>. Substituting{' '}
            <code className="font-mono text-sm">t_peak</code> into the height equation yields{' '}
            <code className="font-mono text-sm">H_max = h₀ + vᵧ₀² / (2g)</code>. If launched horizontally (
            <code className="font-mono text-sm">θ = 0°</code>), peak height equals launch height{' '}
            <code className="font-mono text-sm">h₀</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Solve Total Time of Flight, Range, and Impact Velocity
          </h3>
          <p>
            Setting vertical position <code className="font-mono text-sm">y(T) = h₀ + vᵧ₀T − ½gT² = 0</code> yields a
            quadratic equation whose positive root is{' '}
            <code className="font-mono text-sm">T = [vᵧ₀ + √(vᵧ₀² + 2gh₀)] / g</code>. Multiplying{' '}
            <code className="font-mono text-sm">R = vₓ₀ · T</code> gives horizontal range, while combining{' '}
            <code className="font-mono text-sm">vₓ₀</code> and downward{' '}
            <code className="font-mono text-sm">vᵧ(T) = vᵧ₀ − gT</code> yields impact speed{' '}
            <code className="font-mono text-sm">√(vₓ₀² + vᵧ(T)²)</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 4: Express Height Directly as a Function of Horizontal Distance y(x)
          </h3>
          <p>
            To verify whether a launched object clears a wall, roof edge, or safety barrier at horizontal distance{' '}
            <code className="font-mono text-sm">x</code>, eliminate time using{' '}
            <code className="font-mono text-sm">t = x / (v₀ cos θ)</code>. Substituting into the vertical equation gives
            the path equation <code className="font-mono text-sm">y(x) = h₀ + x tan(θ) − g x² / (2 v₀² cos² θ)</code>.
            This quadratic equation in <code className="font-mono text-sm">x</code> proves mathematically why every
            ideal projectile traces a downward-opening parabola. Moreover, inspecting the time-stepped table reveals how
            vertical velocity flips smoothly from positive during ascent through zero at the apex to negative during
            descent, while total speed reaches its minimum value (<code className="font-mono text-sm">vₓ₀</code>) at the
            very top of the arc and accelerates steadily toward landing.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Projectile Motion Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner): Ground Launch at 45° and 25 m/s
            </h3>
            <p>
              With <code className="font-mono text-sm">v₀ = 25 m/s</code>, <code className="font-mono text-sm">θ = 45°</code>,{' '}
              <code className="font-mono text-sm">h₀ = 0 m</code>, and <code className="font-mono text-sm">g = 9.81 m/s²</code>,
              both initial velocity components equal <code className="font-mono text-sm">25 × 0.7071 = 17.6777 m/s</code>.
              Time to peak is <code className="font-mono text-sm">17.6777 / 9.81 = 1.802 s</code>, giving total symmetric
              flight time <code className="font-mono text-sm">T = 3.604 s</code>. Maximum height reaches{' '}
              <code className="font-mono text-sm">17.6777² / 19.62 = 15.93 m</code>, and horizontal range equals{' '}
              <code className="font-mono text-sm">17.6777 × 3.604 = 63.71 m</code> with impact speed{' '}
              <code className="font-mono text-sm">25.00 m/s</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate): Elevated Platform Launch (h₀ = 12 m, θ = 30°, v₀ = 18 m/s)
            </h3>
            <p>
              Here <code className="font-mono text-sm">vₓ₀ = 18 cos(30°) = 15.5885 m/s</code> and{' '}
              <code className="font-mono text-sm">vᵧ₀ = 18 sin(30°) = 9.00 m/s</code>. The object rises for{' '}
              <code className="font-mono text-sm">9 / 9.81 = 0.917 s</code> to apex{' '}
              <code className="font-mono text-sm">H_max = 12 + 81/19.62 = 16.13 m</code>. Solving the elevated landing
              time gives <code className="font-mono text-sm">T = [9 + √(81 + 235.44)] / 9.81 = 2.731 s</code>, yielding
              range <code className="font-mono text-sm">15.5885 × 2.731 = 42.57 m</code> and impact speed{' '}
              <code className="font-mono text-sm">23.65 m/s</code> (faster than launch speed due to the 12 m drop).
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Edge Case): Horizontal Discharge (θ = 0°, v₀ = 12 m/s, h₀ = 20 m)
            </h3>
            <p>
              When material exits a horizontal conveyor at height <code className="font-mono text-sm">20 m</code>,{' '}
              <code className="font-mono text-sm">vᵧ₀ = 0</code> and <code className="font-mono text-sm">vₓ₀ = 12 m/s</code>.
              Fall time depends solely on height: <code className="font-mono text-sm">T = √(2 × 20 / 9.81) = 2.019 s</code>.
              During that drop, it travels <code className="font-mono text-sm">12 × 2.019 = 24.23 m</code> horizontally
              and strikes ground at <code className="font-mono text-sm">23.16 m/s</code>.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Launch Angle Trajectory Comparison Table (v₀ = 25 m/s, h₀ = 0 m, g = 9.81 m/s²)
          </h2>
          <p>
            Compare how changing launch angle θ affects time of flight, peak altitude, and horizontal range at constant
            initial speed.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Launch Angle (θ)</th>
                  <th className="py-3 px-4 font-semibold">Flight Time (s)</th>
                  <th className="py-3 px-4 font-semibold">Max Height (m)</th>
                  <th className="py-3 px-4 font-semibold">Horizontal Range (m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">15°</td>
                  <td className="py-3 px-4">1.32 s</td>
                  <td className="py-3 px-4">2.13 m</td>
                  <td className="py-3 px-4">31.86 m</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">30°</td>
                  <td className="py-3 px-4">2.55 s</td>
                  <td className="py-3 px-4">7.96 m</td>
                  <td className="py-3 px-4">55.18 m</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">45° (Optimal Flat)</td>
                  <td className="py-3 px-4">3.60 s</td>
                  <td className="py-3 px-4">15.93 m</td>
                  <td className="py-3 px-4 font-semibold text-teal-800">63.71 m</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">60°</td>
                  <td className="py-3 px-4">4.41 s</td>
                  <td className="py-3 px-4">23.89 m</td>
                  <td className="py-3 px-4">55.18 m</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">75°</td>
                  <td className="py-3 px-4">4.92 s</td>
                  <td className="py-3 px-4">29.72 m</td>
                  <td className="py-3 px-4">31.86 m</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Using the Flat-Ground Range Formula When h₀ &gt; 0
          </h3>
          <p>
            The shortcut <code className="font-mono text-sm">R = v₀² sin(2θ) / g</code> holds ONLY when launch and landing
            elevations are identical (<code className="font-mono text-sm">h₀ = 0</code>). When launching from a raised
            platform (<code className="font-mono text-sm">h₀ &gt; 0</code>), flight time increases and the optimal range
            angle drops slightly below <code className="font-mono text-sm">45°</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Mixing Metric Gravity (9.81) with Imperial Speeds (ft/s)
          </h3>
          <p>
            Always match gravity units to distance units: use <code className="font-mono text-sm">g = 9.81 m/s²</code> for
            meters and <code className="font-mono text-sm">g = 32.174 ft/s²</code> for feet.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Energy Conservation Verification Rule
          </h3>
          <p>
            Verify impact speed via energy conservation: <code className="font-mono text-sm">v_impact = √(v₀² + 2gh₀)</code>.
            Notice impact speed depends solely on <code className="font-mono text-sm">v₀</code> and drop height{' '}
            <code className="font-mono text-sm">h₀</code>, never on launch angle <code className="font-mono text-sm">θ</code>.
            As a second sanity check on level ground (<code className="font-mono text-sm">h₀ = 0</code>), confirm that
            total flight time <code className="font-mono text-sm">T</code> equals exactly twice the time to peak{' '}
            <code className="font-mono text-sm">t_peak</code>, and that the horizontal position at{' '}
            <code className="font-mono text-sm">t_peak</code> equals exactly half of the total horizontal range{' '}
            <code className="font-mono text-sm">R</code>. When <code className="font-mono text-sm">h₀ &gt; 0</code>,
            total flight time always exceeds <code className="font-mono text-sm">2 · t_peak</code>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Projectile Motion Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. Which launch angle gives maximum horizontal range?
            </h3>
            <p>
              On level ground (h₀ = 0) without air resistance, 45° achieves the maximum horizontal range because sin(2θ)
              peaks at 2θ = 90°. When launching from an elevated height (h₀ &gt; 0), the optimal angle shifts progressively
              lower than 45° depending on the height-to-velocity ratio.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. Why do complementary angles like 30° and 60° land at the same flat-ground distance?
            </h3>
            <p>
              On flat ground, range is proportional to sin(2θ). Because sin(60°) equals sin(120°), complementary angles
              such as 30° and 60° (or 15° and 75°) travel identical horizontal distances, though the steeper angle flies
              higher and stays airborne longer.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. What is the vertical velocity at the highest point of a projectile&apos;s trajectory?
            </h3>
            <p>
              At maximum height, the vertical velocity vᵧ equals exactly zero for an instant while upward motion transitions
              into downward fall. However, total speed is NOT zero unless θ = 90°, because horizontal velocity vₓ = v₀ cos θ
              remains unchanged throughout flight.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. Does mass affect projectile range in ideal physics calculations?
            </h3>
            <p>
              No. In vacuum kinematics without air resistance, gravitational acceleration g pulls all objects downward at
              the exact same rate regardless of mass. Mass only influences range in the real world when aerodynamic drag
              decelerates lighter or wider objects faster.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. How does initial height h₀ affect flight time and range?
            </h3>
            <p>
              Raising initial height h₀ gives the projectile extra vertical distance to fall after passing launch level,
              extending total time of flight T and increasing horizontal range R = vₓ₀ · T proportionally, even for a 0°
              horizontal launch.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. Why is impact speed equal to launch speed when h₀ = 0?
            </h3>
            <p>
              By conservation of mechanical energy, returning to the exact starting elevation restores zero net change in
              gravitational potential energy. Consequently, kinetic energy and total speed at impact equal the initial
              launch speed, with downward vertical velocity matching −vᵧ₀.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. How accurate is this calculator when air drag is present?
            </h3>
            <p>
              Vacuum projectile equations are highly accurate for dense, compact objects moving at low-to-moderate speeds
              (such as thrown stones, conveyor aggregate, or short-range sports balls). For lightweight objects, high
              Mach speeds, or long-range ballistics, real-world aerodynamic drag shortens range and pulls the peak
              slightly forward.
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer"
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
