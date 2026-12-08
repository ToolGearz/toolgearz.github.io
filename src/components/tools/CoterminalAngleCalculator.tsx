import React, { useState, useMemo } from 'react';

type AngleMode = 'deg' | 'radPi' | 'radDec';

interface PresetScenario {
  label: string;
  description: string;
  mode: AngleMode;
  degVal?: string;
  radNum?: string;
  radDen?: string;
  radDec?: string;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Over 360° (420°)',
    description: '420° → 60° (Quadrant I)',
    mode: 'deg',
    degVal: '420',
  },
  {
    label: 'Negative Angle (−135°)',
    description: '-135° → 225° (Quadrant III)',
    mode: 'deg',
    degVal: '-135',
  },
  {
    label: 'Radian Fraction (11π/4)',
    description: '11π/4 → 3π/4 (Quadrant II)',
    mode: 'radPi',
    radNum: '11',
    radDen: '4',
  },
  {
    label: 'Multi-Rotation (840°)',
    description: '840° → 120° (2+ turns)',
    mode: 'deg',
    degVal: '840',
  },
];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatPiFraction(num: number, den: number): string {
  if (num === 0) return '0';
  const g = gcd(num, den);
  const sn = num / g;
  const sd = den / g;
  const sign = sn < 0 ? '-' : '';
  const absN = Math.abs(sn);
  const numStr = absN === 1 ? 'π' : `${absN}π`;
  return sd === 1 ? `${sign}${numStr}` : `${sign}${numStr}/${sd}`;
}

export default function CoterminalAngleCalculator() {
  const [mode, setMode] = useState<AngleMode>('deg');
  const [degInput, setDegInput] = useState<string>('420');
  const [radNumInput, setRadNumInput] = useState<string>('11');
  const [radDenInput, setRadDenInput] = useState<string>('4');
  const [radDecInput, setRadDecInput] = useState<string>('7.854');

  const result = useMemo(() => {
    let angleDeg = 0;
    let angleRad = 0;
    let isExactPi = false;
    let piNum = 0;
    let piDen = 1;

    if (mode === 'deg') {
      const val = parseFloat(degInput);
      if (Number.isNaN(val) || !Number.isFinite(val)) {
        return { error: 'Enter a valid finite angle in degrees (e.g. 420 or -135).' };
      }
      angleDeg = val;
      angleRad = (val * Math.PI) / 180;
    } else if (mode === 'radPi') {
      const n = parseInt(radNumInput, 10);
      const d = parseInt(radDenInput, 10);
      if (Number.isNaN(n) || Number.isNaN(d) || d <= 0) {
        return { error: 'Enter an integer numerator and a positive integer denominator for π.' };
      }
      isExactPi = true;
      piNum = n;
      piDen = d;
      angleRad = (n * Math.PI) / d;
      angleDeg = (n * 180) / d;
    } else {
      const val = parseFloat(radDecInput);
      if (Number.isNaN(val) || !Number.isFinite(val)) {
        return { error: 'Enter a valid numeric angle in radians.' };
      }
      angleRad = val;
      angleDeg = (val * 180) / Math.PI;
    }

    // Principal angle in [0, 360)
    const modDeg = ((angleDeg % 360) + 360) % 360;
    const principalDeg = Math.abs(modDeg - 360) < 1e-9 ? 0 : modDeg;
    const principalRad = (principalDeg * Math.PI) / 180;

    // Largest negative coterminal angle in (-360, 0)
    const largestNegDeg = principalDeg === 0 ? -360 : principalDeg - 360;
    const largestNegRad = (largestNegDeg * Math.PI) / 180;

    // Principal pi fraction if exact
    let principalPiStr = '';
    let negPiStr = '';
    let refPiStr = '';
    if (isExactPi) {
      const twoPiNum = 2 * piDen;
      const pMod = ((piNum % twoPiNum) + twoPiNum) % twoPiNum;
      principalPiStr = formatPiFraction(pMod, piDen);
      const nMod = pMod === 0 ? -twoPiNum : pMod - twoPiNum;
      negPiStr = formatPiFraction(nMod, piDen);

      let refNum = pMod;
      if (principalDeg > 90 && principalDeg <= 180) refNum = piDen - pMod;
      else if (principalDeg > 180 && principalDeg <= 270) refNum = pMod - piDen;
      else if (principalDeg > 270) refNum = twoPiNum - pMod;
      refPiStr = formatPiFraction(refNum, piDen);
    }

    // Quadrant & Reference Angle
    let quadrant = '';
    let refDeg = 0;
    const eps = 1e-7;
    if (Math.abs(principalDeg - 0) < eps || Math.abs(principalDeg - 360) < eps) {
      quadrant = 'Positive X-Axis (0° / 360°)';
      refDeg = 0;
    } else if (Math.abs(principalDeg - 90) < eps) {
      quadrant = 'Positive Y-Axis (90°)';
      refDeg = 90;
    } else if (Math.abs(principalDeg - 180) < eps) {
      quadrant = 'Negative X-Axis (180°)';
      refDeg = 0;
    } else if (Math.abs(principalDeg - 270) < eps) {
      quadrant = 'Negative Y-Axis (270°)';
      refDeg = 90;
    } else if (principalDeg > 0 && principalDeg < 90) {
      quadrant = 'Quadrant I (0° – 90°)';
      refDeg = principalDeg;
    } else if (principalDeg > 90 && principalDeg < 180) {
      quadrant = 'Quadrant II (90° – 180°)';
      refDeg = 180 - principalDeg;
    } else if (principalDeg > 180 && principalDeg < 270) {
      quadrant = 'Quadrant III (180° – 270°)';
      refDeg = principalDeg - 180;
    } else {
      quadrant = 'Quadrant IV (270° – 360°)';
      refDeg = 360 - principalDeg;
    }

    const refRad = (refDeg * Math.PI) / 180;

    // Positive & Negative Coterminal series
    const positiveList: Array<{ k: number; deg: number; rad: number; piLabel?: string }> = [];
    const negativeList: Array<{ k: number; deg: number; rad: number; piLabel?: string }> = [];

    for (let i = 0; i < 4; i++) {
      const posDeg = principalDeg + i * 360;
      const posRad = (posDeg * Math.PI) / 180;
      const negDeg = largestNegDeg - i * 360;
      const negRad = (negDeg * Math.PI) / 180;

      if (isExactPi) {
        const twoPiNum = 2 * piDen;
        const pMod = ((piNum % twoPiNum) + twoPiNum) % twoPiNum;
        const nMod = pMod === 0 ? -twoPiNum : pMod - twoPiNum;
        positiveList.push({
          k: i,
          deg: posDeg,
          rad: posRad,
          piLabel: formatPiFraction(pMod + i * twoPiNum, piDen),
        });
        negativeList.push({
          k: -(i + 1),
          deg: negDeg,
          rad: negRad,
          piLabel: formatPiFraction(nMod - i * twoPiNum, piDen),
        });
      } else {
        positiveList.push({ k: i, deg: posDeg, rad: posRad });
        negativeList.push({ k: -(i + 1), deg: negDeg, rad: negRad });
      }
    }

    // Trig values
    const cleanZero = (v: number) => (Math.abs(v) < 1e-10 ? 0 : v);
    const sinVal = cleanZero(Math.sin(angleRad));
    const cosVal = cleanZero(Math.cos(angleRad));
    const tanVal = Math.abs(cosVal) < 1e-10 ? null : cleanZero(Math.tan(angleRad));

    // SVG terminal point on unit circle (center 110,110 radius 78)
    const cx = 110;
    const cy = 110;
    const r = 78;
    const termX = cx + r * Math.cos(principalRad);
    const termY = cy - r * Math.sin(principalRad);

    return {
      error: null,
      angleDeg,
      angleRad,
      isExactPi,
      principalDeg,
      principalRad,
      principalPiStr,
      largestNegDeg,
      largestNegRad,
      negPiStr,
      quadrant,
      refDeg,
      refRad,
      refPiStr,
      positiveList,
      negativeList,
      sinVal,
      cosVal,
      tanVal,
      termX,
      termY,
      turns: angleDeg / 360,
    };
  }, [mode, degInput, radNumInput, radDenInput, radDecInput]);

  const applyPreset = (p: PresetScenario) => {
    setMode(p.mode);
    if (p.degVal !== undefined) setDegInput(p.degVal);
    if (p.radNum !== undefined) setRadNumInput(p.radNum);
    if (p.radDen !== undefined) setRadDenInput(p.radDen);
    if (p.radDec !== undefined) setRadDecInput(p.radDec);
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Coterminal Angle & Reference Angle Workspace
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Find positive and negative coterminal angles in degrees (±360°k) and radians (±2πk), quadrant position, and reference angle.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'deg', label: 'Degrees (°)' },
                { id: 'radPi', label: 'Radians (π Fraction)' },
                { id: 'radDec', label: 'Radians (Decimal)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Examples</div>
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

        {/* Inputs & Unit Circle */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {mode === 'deg' && (
              <div>
                <label htmlFor="angle-deg" className="block text-sm font-semibold text-slate-800">
                  Input Angle (Degrees)
                </label>
                <div className="mt-1.5 flex max-w-sm">
                  <input
                    id="angle-deg"
                    type="number"
                    step="any"
                    value={degInput}
                    onChange={(e) => setDegInput(e.target.value)}
                    className="w-full rounded-l-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-700">
                    deg (°)
                  </span>
                </div>
              </div>
            )}

            {mode === 'radPi' && (
              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  Input Angle in Exact π Radians (Numerator × π / Denominator)
                </span>
                <div className="mt-2 flex max-w-md items-center gap-2">
                  <input
                    aria-label="Pi numerator"
                    type="number"
                    value={radNumInput}
                    onChange={(e) => setRadNumInput(e.target.value)}
                    className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="font-mono text-lg font-bold text-slate-700">π /</span>
                  <input
                    aria-label="Pi denominator"
                    type="number"
                    min={1}
                    value={radDenInput}
                    onChange={(e) => setRadDenInput(e.target.value)}
                    className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="text-xs text-slate-500">radians</span>
                </div>
              </div>
            )}

            {mode === 'radDec' && (
              <div>
                <label htmlFor="angle-rad-dec" className="block text-sm font-semibold text-slate-800">
                  Input Angle (Decimal Radians)
                </label>
                <div className="mt-1.5 flex max-w-sm">
                  <input
                    id="angle-rad-dec"
                    type="number"
                    step="any"
                    value={radDecInput}
                    onChange={(e) => setRadDecInput(e.target.value)}
                    className="w-full rounded-l-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 outline-none focus:border-blue-600"
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-700">
                    rad
                  </span>
                </div>
              </div>
            )}

            {result.error && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                {result.error}
              </div>
            )}

            {!result.error && result.principalDeg !== undefined && (
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">
                    Least Positive Coterminal [0°, 360°)
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                    {Number(result.principalDeg.toFixed(4))}°
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {result.isExactPi
                      ? `${result.principalPiStr} rad (${result.principalRad.toFixed(4)} rad)`
                      : `${result.principalRad.toFixed(4)} rad`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">
                    Largest Negative Coterminal (-360°, 0°)
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                    {Number(result.largestNegDeg.toFixed(4))}°
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {result.isExactPi
                      ? `${result.negPiStr} rad (${result.largestNegRad.toFixed(4)} rad)`
                      : `${result.largestNegRad.toFixed(4)} rad`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Terminal Quadrant / Axis</div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {result.quadrant}
                  </div>
                  <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                    Full turns: {result.turns.toFixed(3)} rev
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Reference Angle (θ_ref)</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {Number(result.refDeg.toFixed(4))}°
                  </div>
                  <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                    {result.isExactPi
                      ? `${result.refPiStr} rad`
                      : `${result.refRad.toFixed(4)} rad`}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Unit Circle SVG */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
            {!result.error && result.termX !== undefined ? (
              <>
                <svg
                  viewBox="0 0 220 220"
                  className="h-52 w-52"
                  aria-label="Unit circle showing terminal side of coterminal angle"
                >
                  {/* Axes */}
                  <line x1="15" y1="110" x2="205" y2="110" stroke="#cbd5e1" strokeWidth="1" />
                  <line x1="110" y1="15" x2="110" y2="205" stroke="#cbd5e1" strokeWidth="1" />
                  {/* Unit circle */}
                  <circle
                    cx="110"
                    cy="110"
                    r="78"
                    fill="#ffffff"
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />
                  {/* Initial Side */}
                  <line x1="110" y1="110" x2="188" y2="110" stroke="#64748b" strokeWidth="2" />
                  {/* Reference projection */}
                  <line
                    x1={result.termX}
                    y1={result.termY}
                    x2={result.termX}
                    y2="110"
                    stroke="#93c5fd"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  {/* Terminal Ray */}
                  <line
                    x1="110"
                    y1="110"
                    x2={result.termX}
                    y2={result.termY}
                    stroke="#2563eb"
                    strokeWidth="2.5"
                  />
                  <circle cx={result.termX} cy={result.termY} r="4.5" fill="#1d4ed8" />
                  <circle cx="110" cy="110" r="3" fill="#0f172a" />
                  <text x="193" y="114" className="fill-slate-500 font-mono text-[10px]">
                    0°
                  </text>
                  <text x="104" y="12" className="fill-slate-500 font-mono text-[10px]">
                    90°
                  </text>
                  <text x="2" y="114" className="fill-slate-500 font-mono text-[10px]">
                    180°
                  </text>
                  <text x="100" y="216" className="fill-slate-500 font-mono text-[10px]">
                    270°
                  </text>
                </svg>
                <div className="mt-2 font-mono text-xs tabular-nums text-slate-600">
                  sin={result.sinVal.toFixed(4)} · cos={result.cosVal.toFixed(4)} · tan=
                  {result.tanVal === null ? 'Undefined' : result.tanVal.toFixed(4)}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">Enter valid angle to plot</div>
            )}
          </div>
        </div>

        {/* Positive & Negative Coterminal Series Table */}
        {!result.error && result.positiveList && (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                Positive Coterminal Angles (θ + 360°k)
              </h3>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 font-medium">Rotation Offset</th>
                    <th className="py-1.5 font-medium">Degrees</th>
                    <th className="py-1.5 font-medium">Radians</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.positiveList.map((item) => (
                    <tr key={item.k}>
                      <td className="py-1.5 text-slate-500">+{item.k} × 360°</td>
                      <td className="py-1.5 font-semibold text-slate-900">
                        {Number(item.deg.toFixed(4))}°
                      </td>
                      <td className="py-1.5 text-blue-700">
                        {item.piLabel
                          ? `${item.piLabel} (${item.rad.toFixed(3)})`
                          : `${item.rad.toFixed(4)} rad`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                Negative Coterminal Angles (θ − 360°k)
              </h3>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 font-medium">Rotation Offset</th>
                    <th className="py-1.5 font-medium">Degrees</th>
                    <th className="py-1.5 font-medium">Radians</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.negativeList.map((item) => (
                    <tr key={item.k}>
                      <td className="py-1.5 text-slate-500">{item.k} × 360°</td>
                      <td className="py-1.5 font-semibold text-slate-900">
                        {Number(item.deg.toFixed(4))}°
                      </td>
                      <td className="py-1.5 text-blue-700">
                        {item.piLabel
                          ? `${item.piLabel} (${item.rad.toFixed(3)})`
                          : `${item.rad.toFixed(4)} rad`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Are Coterminal Angles and How Do You Find Them?
          </h2>
          <p>
            Coterminal angles are angles in standard position (with their initial side along the positive x-axis) that share the exact same terminal ray after one or more full revolutions. You find coterminal angles by adding or subtracting multiples of a full circle: θ ± 360°k in degrees, or θ ± 2πk in radians, where k is any non-zero integer.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How the Coterminal Angle Calculation Works Step by Step
          </h2>
          <p>
            Every angle in trigonometry corresponds to a rotation around the origin of the coordinate plane. Positive angles sweep counterclockwise, while negative angles sweep clockwise. Because a complete revolution returns the terminal ray back to its starting direction, infinitely many angles land on the exact same line and share identical sine, cosine, and tangent ratios.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Finding the Principal Coterminal Angle (0° to 360° or 0 to 2π)
          </h3>
          <p>
            Most trigonometry problems ask for the least positive coterminal angle inside the standard range [0°, 360°) or [0, 2π). If your given angle θ is greater than or equal to 360°, repeatedly subtract 360° (or divide by 360° and keep the positive remainder) until the result falls strictly below 360°. If θ is negative, repeatedly add 360° until the angle crosses zero into the positive domain. In radian fraction mode, simply add or subtract 2π rewritten with the same denominator (for example, 2π = 8π/4 when the denominator is 4).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Finding the Largest Negative Coterminal Angle
          </h3>
          <p>
            Once you know the principal positive angle θ_p inside (0°, 360°), subtracting exactly one full rotation produces the largest negative coterminal angle: θ_neg = θ_p − 360° (or θ_p − 2π in radians). Notice that subtracting 360° from an angle like 60° places it at −300°, which sweeps clockwise to the exact same Quadrant I ray.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Determining the Quadrant and Reference Angle
          </h3>
          <p>
            After reducing the angle to its principal positive value θ_p, you can immediately identify its quadrant and acute reference angle (the smallest angle formed with the x-axis): in Quadrant I (0°–90°), reference angle = θ_p; in Quadrant II (90°–180°), reference angle = 180° − θ_p; in Quadrant III (180°–270°), reference angle = θ_p − 180°; and in Quadrant IV (270°–360°), reference angle = 360° − θ_p.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Coterminal Angle Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Reducing a Positive Degree Angle (420°)
          </h3>
          <p>
            Find the positive and negative coterminal angles for θ = 420°. Because 420° is larger than one full turn, subtract 360°: 420° − 360° = 60°. Thus, the least positive coterminal angle is 60°, located in Quadrant I with a reference angle of 60°. To find the largest negative coterminal angle, subtract 360° again: 60° − 360° = −300°. Additional positive coterminal angles include 420° + 360° = 780° and 1140°.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Negative Angle Conversion (−135°)
          </h3>
          <p>
            Consider θ = −135°. Add 360° once: −135° + 360° = 225°. Because 225° lies between 0° and 360°, 225° is the least positive coterminal angle, placing the terminal ray in Quadrant III. Its reference angle is 225° − 180° = 45°. Meanwhile, −135° itself is already the largest negative coterminal angle, and subtracting another 360° yields −495°. In radians, 225° equals 5π/4 and −135° equals −3π/4.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Exact Radians Fraction (11π/4 rad)
          </h3>
          <p>
            Find the principal coterminal angle and reference angle for θ = 11π/4 radians. Express one full circle 2π using denominator 4: 2π = 8π/4. Subtract 8π/4 from 11π/4: 11π/4 − 8π/4 = 3π/4 (135°). Because 3π/4 sits between π/2 and π, it lies in Quadrant II. Its reference angle is π − 3π/4 = π/4 (45°), and its largest negative coterminal angle is 3π/4 − 8π/4 = −5π/4. Evaluating exact unit circle coordinates gives cos(11π/4) = −√2/2 ≈ −0.7071 and sin(11π/4) = +√2/2 ≈ +0.7071, matching 135° identically.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Quadrant, Principal Angle & Reference Angle Cheat Sheet
          </h2>
          <p>
            Use this reference matrix to verify quadrant placement, reference angle formulas, and trigonometric sign conventions for any coterminal angle once reduced into the standard principal interval [0°, 360°) or [0, 2π). Remember the classic mnemonic "All Students Take Calculus" moving counterclockwise from Quadrant I through Quadrant IV to verify which trigonometric ratios remain positive.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Quadrant</th>
                  <th className="px-4 py-2.5 font-semibold">Principal Degree Range</th>
                  <th className="px-4 py-2.5 font-semibold">Principal Radian Range</th>
                  <th className="px-4 py-2.5 font-semibold">Reference Angle Formula</th>
                  <th className="px-4 py-2.5 font-semibold">Trig Signs (sin, cos, tan)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Quadrant I</td>
                  <td className="px-4 py-2 font-mono">0° &lt; θ &lt; 90°</td>
                  <td className="px-4 py-2 font-mono">0 &lt; θ &lt; π/2</td>
                  <td className="px-4 py-2 font-mono">θ (or θ rad)</td>
                  <td className="px-4 py-2 font-mono">(+, +, +)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Quadrant II</td>
                  <td className="px-4 py-2 font-mono">90° &lt; θ &lt; 180°</td>
                  <td className="px-4 py-2 font-mono">π/2 &lt; θ &lt; π</td>
                  <td className="px-4 py-2 font-mono">180° − θ (π − θ)</td>
                  <td className="px-4 py-2 font-mono">(+, −, −)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Quadrant III</td>
                  <td className="px-4 py-2 font-mono">180° &lt; θ &lt; 270°</td>
                  <td className="px-4 py-2 font-mono">π &lt; θ &lt; 3π/2</td>
                  <td className="px-4 py-2 font-mono">θ − 180° (θ − π)</td>
                  <td className="px-4 py-2 font-mono">(−, −, +)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Quadrant IV</td>
                  <td className="px-4 py-2 font-mono">270° &lt; θ &lt; 360°</td>
                  <td className="px-4 py-2 font-mono">3π/2 &lt; θ &lt; 2π</td>
                  <td className="px-4 py-2 font-mono">360° − θ (2π − θ)</td>
                  <td className="px-4 py-2 font-mono">(−, +, −)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Mistakes and Quick Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Adding 180° or π Instead of 360° or 2π
          </h3>
          <p>
            A classic mistake is adding 180° (half a turn) instead of 360° (a full turn). Adding 180° flips the ray to the opposite quadrant, which changes the signs of sine and cosine. Two angles are only coterminal if their difference is an exact integer multiple of 360° (2π).
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Measuring Reference Angles from the Y-Axis and Handling Quadrant Boundaries
          </h3>
          <p>
            When computing a reference angle in Quadrant II or IV, never subtract from 90° or 270°. Reference angles are always measured relative to the horizontal x-axis (180° or 360°), ensuring they remain strictly acute angles between 0° and 90°. If an angle lands directly on an axis (0°, 90°, 180°, or 270°), it is called a quadrantal angle rather than belonging to an interior quadrant; at 90° and 270° cosine equals 0, making tangent undefined. When converting between degrees and radians before finding coterminal multiples, multiply degrees by π/180 or radians by 180/π. You can verify any pair of coterminal angles in seconds: their sine and cosine values will be identical down to the last decimal place, and dividing their difference by 360° (or 2π) yields an exact integer.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Coterminal Angle Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How many coterminal angles does a single angle have?
              </h3>
              <p className="mt-1 text-sm">
                Every angle has infinitely many coterminal angles—both positive and negative—because you can add or subtract 360° (or 2π radians) as many times as you wish without changing where the terminal ray points.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do you test if two angles are coterminal?
              </h3>
              <p className="mt-1 text-sm">
                Subtract one angle from the other and divide the difference by 360° (or 2π for radians). If the result is an exact whole integer (positive, negative, or zero), the two angles are coterminal.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. What is the difference between a coterminal angle and a reference angle?
              </h3>
              <p className="mt-1 text-sm">
                A coterminal angle shares the exact same terminal side in the exact same quadrant as the original angle (found via ±360°k). A reference angle is the acute positive angle (0° to 90°) between the terminal side and the nearest part of the x-axis.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How do I find a coterminal angle in radians with fractions of π?
              </h3>
              <p className="mt-1 text-sm">
                Convert 2π into a fraction sharing your angle’s denominator (for example, 2π = 6π/3 if the denominator is 3). Then add or subtract that fraction until the numerator lies between 0 and 2 times the denominator.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What is a coterminal angle for 0° or 360°?
              </h3>
              <p className="mt-1 text-sm">
                Angles coterminal with 0° include 360°, 720°, −360°, and −720° (or 2π, 4π, −2π radians). All of them lie along the positive x-axis with sin(θ) = 0 and cos(θ) = 1.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Do coterminal angles have the same trigonometric function values?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Because coterminal angles terminate at the exact same point (x, y) on the unit circle, all six trigonometric functions—sine, cosine, tangent, cosecant, secant, and cotangent—are identical for every coterminal angle.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why are coterminal angles useful in engineering and physics?
              </h3>
              <p className="mt-1 text-sm">
                In robotics, CNC machining, phase-shift AC circuits, and game development, continuous shaft rotations accumulate angles well past 360° or below 0°. Normalizing to a principal coterminal angle keeps orientation tracking bounded inside [0, 2π).
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
