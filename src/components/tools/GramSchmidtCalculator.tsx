import React, { useMemo, useState } from 'react';

type Dimension = 2 | 3;
type VectorCount = 2 | 3;
type ViewMode = 'calculator' | 'trace' | 'reference';

interface ProjectionStep {
  targetIndex: number;
  basisIndex: number;
  numeratorDot: number;
  denominatorDot: number;
  coefficient: number;
  projectionVector: number[];
}

interface VectorResult {
  index: number;
  input: number[];
  orthogonal: number[];
  norm: number;
  orthonormal: number[] | null;
  isDependent: boolean;
  projections: ProjectionStep[];
}

interface DotCheck {
  pair: string;
  dot: number;
  isOrthogonal: boolean;
}

interface GramSchmidtOutput {
  results: VectorResult[];
  dotChecks: DotCheck[];
  independentCount: number;
  hasDependentVector: boolean;
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  dimension: Dimension;
  count: VectorCount;
  vectors: number[][];
}

const PRESETS: PresetScenario[] = [
  {
    id: 'skew-r3',
    label: 'Skewed R³ Basis',
    subtitle: '3 symmetric vectors in 3D space',
    dimension: 3,
    count: 3,
    vectors: [
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
    ],
  },
  {
    id: 'plane-r2',
    label: '2D Non-Orthogonal Pair',
    subtitle: 'Classic planar projection example',
    dimension: 2,
    count: 2,
    vectors: [
      [3, 1],
      [2, 4],
    ],
  },
  {
    id: 'pythagorean-r3',
    label: 'Integer Norm R³',
    subtitle: 'Clean rational orthogonalization',
    dimension: 3,
    count: 3,
    vectors: [
      [1, 2, 2],
      [-1, 0, 2],
      [0, 0, 1],
    ],
  },
  {
    id: 'dependent-r3',
    label: 'Linearly Dependent Set',
    subtitle: 'Demonstrates zero-residual collapse',
    dimension: 3,
    count: 3,
    vectors: [
      [1, 2, 1],
      [2, 4, 2],
      [1, 0, 3],
    ],
  },
];

const EPSILON = 1e-9;

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    sum += a[i] * b[i];
  }
  return sum;
}

function vectorNorm(v: number[]): number {
  return Math.sqrt(dotProduct(v, v));
}

function formatNum(value: number, decimals = 4): string {
  if (!Number.isFinite(value)) return '0';
  const cleaned = Math.abs(value) < EPSILON ? 0 : value;
  return Number(cleaned.toFixed(decimals)).toString();
}

function formatVector(v: number[], decimals = 4): string {
  return `[${v.map((n) => formatNum(n, decimals)).join(', ')}]`;
}

function computeGramSchmidt(vectors: number[][], dimension: Dimension, count: VectorCount): GramSchmidtOutput {
  const active = vectors.slice(0, count).map((vec) => vec.slice(0, dimension));
  const results: VectorResult[] = [];

  for (let i = 0; i < active.length; i += 1) {
    const v = active[i];
    const u = [...v];
    const projections: ProjectionStep[] = [];

    for (let j = 0; j < i; j += 1) {
      const prev = results[j];
      if (prev.isDependent || prev.norm < EPSILON) {
        continue;
      }
      const denom = dotProduct(prev.orthogonal, prev.orthogonal);
      const numer = dotProduct(v, prev.orthogonal);
      const coeff = numer / denom;
      const projVec = prev.orthogonal.map((val) => coeff * val);

      for (let k = 0; k < dimension; k += 1) {
        u[k] -= projVec[k];
      }

      projections.push({
        targetIndex: i + 1,
        basisIndex: j + 1,
        numeratorDot: numer,
        denominatorDot: denom,
        coefficient: coeff,
        projectionVector: projVec,
      });
    }

    const norm = vectorNorm(u);
    const isDependent = norm < EPSILON;
    const orthonormal = isDependent ? null : u.map((val) => val / norm);

    results.push({
      index: i + 1,
      input: v,
      orthogonal: isDependent ? Array(dimension).fill(0) : u,
      norm: isDependent ? 0 : norm,
      orthonormal,
      isDependent,
      projections,
    });
  }

  const dotChecks: DotCheck[] = [];
  for (let i = 0; i < results.length; i += 1) {
    for (let j = i + 1; j < results.length; j += 1) {
      const d = dotProduct(results[i].orthogonal, results[j].orthogonal);
      dotChecks.push({
        pair: `u${i + 1} · u${j + 1}`,
        dot: d,
        isOrthogonal: Math.abs(d) < 1e-6,
      });
    }
  }

  const independentCount = results.filter((r) => !r.isDependent).length;
  return {
    results,
    dotChecks,
    independentCount,
    hasDependentVector: independentCount < active.length,
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named GramSchmidtCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Support 2 or 3 input vectors in R² or R³ with editable numeric coordinates and 4 one-click presets (including a linearly dependent edge case).
- Implement an exact Gram-Schmidt solver in TypeScript computing orthogonal vectors (u₁, u₂, u₃), Euclidean norms ||uᵢ||, orthonormal basis vectors (e₁, e₂, e₃), projection coefficients (vᵢ·uⱼ)/(uⱼ·uⱼ), and pairwise dot-product orthogonality checks.
- Provide a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), a norm-retention visual breakdown bar, and an interactive 2D SVG vector projection plot.
- Use a crisp indigo-accented editorial-utility layout with tabular-nums metric cards, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the tool, include a comprehensive 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a reference comparison table, common mistakes, 7 detailed FAQs, and this copyable prompt section at the bottom.`;

export default function GramSchmidtCalculator() {
  const [dimension, setDimension] = useState<Dimension>(3);
  const [vectorCount, setVectorCount] = useState<VectorCount>(3);
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [rawVectors, setRawVectors] = useState<string[][]>([
    ['1', '1', '0'],
    ['1', '0', '1'],
    ['0', '1', '1'],
  ]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const numericVectors = useMemo(
    () =>
      rawVectors.map((row) =>
        row.map((cell) => {
          const parsed = parseFloat(cell);
          return Number.isFinite(parsed) ? parsed : 0;
        })
      ),
    [rawVectors]
  );

  const output = useMemo(
    () => computeGramSchmidt(numericVectors, dimension, vectorCount),
    [numericVectors, dimension, vectorCount]
  );

  const handleCoordChange = (vecIdx: number, compIdx: number, val: string) => {
    setRawVectors((prev) =>
      prev.map((row, r) => (r === vecIdx ? row.map((c, col) => (col === compIdx ? val : c)) : row))
    );
  };

  const applyPreset = (preset: PresetScenario) => {
    setDimension(preset.dimension);
    setVectorCount(preset.count);
    const padded = [0, 1, 2].map((r) => {
      const source = preset.vectors[r] ?? [0, 0, 0];
      return [0, 1, 2].map((c) => String(source[c] ?? 0));
    });
    setRawVectors(padded);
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

  const plotData = useMemo(() => {
    const coords: number[] = [1];
    output.results.forEach((r) => {
      coords.push(Math.abs(r.input[0] ?? 0), Math.abs(r.input[1] ?? 0));
      coords.push(Math.abs(r.orthogonal[0] ?? 0), Math.abs(r.orthogonal[1] ?? 0));
    });
    const maxAbs = Math.max(...coords, 1.5);
    const scale = 88 / maxAbs;
    return { scale, maxAbs };
  }, [output]);

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      {/* Editorial Workspace Container */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Tinted Header Strip */}
        <div className="bg-gradient-to-r from-indigo-50/90 via-violet-50/50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-indigo-700 tracking-wide">
                Linear Algebra · Orthonormal Basis Engine
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Gram-Schmidt Orthogonalization Workspace
              </h2>
            </div>

            {/* Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Calculator display mode"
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
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4 Scenario Presets */}
          <div className="mt-4 pt-4 border-t border-slate-200/70">
            <div className="text-xs font-medium text-slate-500 mb-2">Scenario Presets</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-indigo-50/80 border border-slate-200/90 hover:border-indigo-300 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Body */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Input Panel */}
              <div className="lg:col-span-5 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Vector Space
                    </label>
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
                      {([2, 3] as const).map((dim) => (
                        <button
                          key={dim}
                          type="button"
                          onClick={() => setDimension(dim)}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            dimension === dim
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          R{dim === 2 ? '² (2D)' : '³ (3D)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Number of Vectors
                    </label>
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
                      {([2, 3] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setVectorCount(cnt)}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            vectorCount === cnt
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cnt} Vectors
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Vector Inputs */}
                <div className="space-y-3">
                  {Array.from({ length: vectorCount }).map((_, vIdx) => (
                    <div
                      key={vIdx}
                      className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-800">
                          Input Vector v<sub>{vIdx + 1}</sub>
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          ||v<sub>{vIdx + 1}</sub>|| ={' '}
                          {formatNum(vectorNorm(numericVectors[vIdx].slice(0, dimension)), 3)}
                        </span>
                      </div>
                      <div
                        className={`grid gap-2 ${
                          dimension === 2 ? 'grid-cols-2' : 'grid-cols-3'
                        }`}
                      >
                        {Array.from({ length: dimension }).map((__, cIdx) => {
                          const axisName = cIdx === 0 ? 'x' : cIdx === 1 ? 'y' : 'z';
                          return (
                            <div key={cIdx}>
                              <label
                                htmlFor={`gs-v${vIdx}-c${cIdx}`}
                                className="block text-[11px] font-medium text-slate-500 mb-1"
                              >
                                {axisName}
                                <sub>{vIdx + 1}</sub>
                              </label>
                              <input
                                id={`gs-v${vIdx}-c${cIdx}`}
                                type="number"
                                step="any"
                                value={rawVectors[vIdx][cIdx]}
                                onChange={(e) => handleCoordChange(vIdx, cIdx, e.target.value)}
                                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pairwise Dot Product Check */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Orthogonality Verification (Dot Products)
                  </div>
                  <div className="space-y-1.5">
                    {output.dotChecks.map((check) => (
                      <div
                        key={check.pair}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-200/60 last:border-b-0"
                      >
                        <span className="font-mono text-slate-700">{check.pair}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {formatNum(check.dot, 6)}{' '}
                          <span
                            className={
                              check.isOrthogonal ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'
                            }
                          >
                            ({check.isOrthogonal ? 'Orthogonal' : 'Non-zero'})
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Output Panel */}
              <div className="lg:col-span-7 space-y-5">
                {/* Top Summary KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70">
                    <div className="text-xs font-medium text-indigo-800">Basis Rank</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-indigo-950 mt-1">
                      {output.independentCount} / {vectorCount}
                    </div>
                    <div className="text-[11px] text-indigo-700 mt-0.5">
                      {output.hasDependentVector ? 'Dependent vector detected' : 'Full linear independence'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Space Dimension</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      R{dimension === 2 ? '²' : '³'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Euclidean inner product</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-xs font-medium text-slate-600">Orthonormal Status</div>
                    <div className="text-lg font-bold text-slate-900 mt-1.5">
                      {output.hasDependentVector ? 'Partial Basis' : 'Verified Set'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      ||eᵢ|| = 1 for all valid axes
                    </div>
                  </div>
                </div>

                {/* Orthogonal & Orthonormal Basis Table */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Computed Orthogonal (uᵢ) &amp; Orthonormal (eᵢ) Vectors
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">4-decimal precision</span>
                  </div>
                  <div className="divide-y divide-slate-200/70">
                    {output.results.map((res) => {
                      const inputNorm = vectorNorm(res.input);
                      const retention = inputNorm > EPSILON ? Math.min(100, (res.norm / inputNorm) * 100) : 0;
                      return (
                        <div key={res.index} className="p-4 space-y-2.5 bg-white">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-semibold text-slate-900">
                              Basis Vector #{res.index}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-600">
                              ||u<sub>{res.index}</sub>|| = {formatNum(res.norm, 4)}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/70">
                              <div className="text-[11px] text-slate-500">Orthogonal u<sub>{res.index}</sub></div>
                              <div className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">
                                {res.isDependent ? '0 (Linearly Dependent)' : formatVector(res.orthogonal, 4)}
                              </div>
                            </div>
                            <div className="px-3 py-2 rounded-lg bg-indigo-50/60 border border-indigo-200/70">
                              <div className="text-[11px] text-indigo-700">Orthonormal e<sub>{res.index}</sub></div>
                              <div className="font-mono tabular-nums font-semibold text-indigo-950 mt-0.5">
                                {res.orthonormal ? formatVector(res.orthonormal, 4) : 'Undefined (Zero Norm)'}
                              </div>
                            </div>
                          </div>

                          {/* Visual Norm Retention Bar */}
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                              <span>Orthogonal Component Retention (||u{res.index}|| / ||v{res.index}||)</span>
                              <span className="font-mono tabular-nums">{formatNum(retention, 1)}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-600 rounded-full transition-all duration-200"
                                style={{ width: `${retention}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive XY Plane Projection Visual */}
                <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">
                        {dimension === 2 ? '2D Vector & Orthogonal Projection Plot' : 'XY-Plane Projection View (x, y components)'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Dashed slate: original vᵢ · Solid indigo: orthogonal uᵢ
                      </div>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      Scale ±{formatNum(plotData.maxAbs, 1)}
                    </div>
                  </div>
                  <div className="w-full overflow-hidden rounded-lg bg-white border border-slate-200/80">
                    <svg viewBox="0 0 240 200" className="w-full h-52" role="img" aria-label="Vector orthogonalization plot">
                      <line x1="120" y1="8" x2="120" y2="192" stroke="#e2e8f0" strokeWidth="1" />
                      <line x1="16" y1="100" x2="224" y2="100" stroke="#e2e8f0" strokeWidth="1" />
                      <circle cx="120" cy="100" r="2.5" fill="#475569" />
                      {output.results.map((res) => {
                        const vx = 120 + (res.input[0] ?? 0) * plotData.scale;
                        const vy = 100 - (res.input[1] ?? 0) * plotData.scale;
                        const ux = 120 + (res.orthogonal[0] ?? 0) * plotData.scale;
                        const uy = 100 - (res.orthogonal[1] ?? 0) * plotData.scale;
                        return (
                          <g key={res.index}>
                            <line
                              x1="120"
                              y1="100"
                              x2={vx}
                              y2={vy}
                              stroke="#94a3b8"
                              strokeWidth="1.75"
                              strokeDasharray="4 3"
                            />
                            <circle cx={vx} cy={vy} r="3" fill="#64748b" />
                            <text x={vx + 5} y={vy - 4} fontSize="9" fill="#475569" fontFamily="monospace">
                              v{res.index}
                            </text>
                            {!res.isDependent && (
                              <>
                                <line
                                  x1="120"
                                  y1="100"
                                  x2={ux}
                                  y2={uy}
                                  stroke="#4f46e5"
                                  strokeWidth="2.5"
                                />
                                <circle cx={ux} cy={uy} r="3.5" fill="#4f46e5" />
                                <text x={ux + 5} y={uy + 10} fontSize="9.5" fontWeight="bold" fill="#3730a3" fontFamily="monospace">
                                  u{res.index}
                                </text>
                              </>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4">
              <div className="text-sm text-slate-600">
                Complete inner-product projection trace from raw input vectors to normalized basis vectors:
              </div>
              {output.results.map((res) => (
                <div key={res.index} className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Step {res.index}: Compute u<sub>{res.index}</sub> and e<sub>{res.index}</sub>
                    </h3>
                    <span className="text-xs font-mono text-indigo-700">
                      v<sub>{res.index}</sub> = {formatVector(res.input, 3)}
                    </span>
                  </div>

                  {res.index === 1 ? (
                    <div className="text-xs font-mono bg-white p-3 rounded-lg border border-slate-200/80 text-slate-800 space-y-1">
                      <div>u₁ = v₁ = {formatVector(res.orthogonal, 4)}</div>
                      <div>||u₁|| = √({res.orthogonal.map((c) => `${formatNum(c, 3)}²`).join(' + ')}) = {formatNum(res.norm, 4)}</div>
                      <div>e₁ = u₁ / ||u₁|| = {res.orthonormal ? formatVector(res.orthonormal, 4) : 'Undefined'}</div>
                    </div>
                  ) : (
                    <div className="text-xs font-mono bg-white p-3 rounded-lg border border-slate-200/80 text-slate-800 space-y-2">
                      {res.projections.map((p) => (
                        <div key={p.basisIndex} className="pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                          <div>
                            proj<sub>u{p.basisIndex}</sub>(v<sub>{p.targetIndex}</sub>) = ((v<sub>{p.targetIndex}</sub> · u<sub>{p.basisIndex}</sub>) / (u<sub>{p.basisIndex}</sub> · u<sub>{p.basisIndex}</sub>)) · u<sub>{p.basisIndex}</sub>
                          </div>
                          <div className="text-indigo-700 mt-0.5">
                            = ({formatNum(p.numeratorDot, 4)} / {formatNum(p.denominatorDot, 4)}) · u<sub>{p.basisIndex}</sub> = {formatNum(p.coefficient, 4)} · u<sub>{p.basisIndex}</sub> = {formatVector(p.projectionVector, 4)}
                          </div>
                        </div>
                      ))}
                      <div className="pt-1 font-semibold text-slate-900">
                        u<sub>{res.index}</sub> = v<sub>{res.index}</sub> − Σ proj = {res.isDependent ? '[0, ...]' : formatVector(res.orthogonal, 4)}
                      </div>
                      <div>
                        ||u<sub>{res.index}</sub>|| = {formatNum(res.norm, 4)} → e<sub>{res.index}</sub> ={' '}
                        {res.orthonormal ? formatVector(res.orthonormal, 4) : 'Linearly dependent (cannot normalize)'}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Core Projection Formulas</h3>
                <div className="text-xs font-mono text-slate-700 space-y-1.5 bg-white p-3 rounded-lg border border-slate-200/70">
                  <div>u₁ = v₁</div>
                  <div>u₂ = v₂ − [(v₂ · u₁) / (u₁ · u₁)] u₁</div>
                  <div>u₃ = v₃ − [(v₃ · u₁)/(u₁ · u₁)] u₁ − [(v₃ · u₂)/(u₂ · u₂)] u₂</div>
                  <div>eᵢ = uᵢ / ||uᵢ||</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">QR Decomposition Connection</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Stacking the orthonormal columns e₁, e₂, e₃ forms an orthogonal matrix Q (where QᵀQ = I).
                  The upper-triangular matrix R stores the inner products rᵢⱼ = eᵢ · vⱼ on and above the diagonal,
                  yielding the exact factorization A = QR used in least-squares regression and eigenvalue solvers.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word SEO / GEO / AIO / AEO / SXO Article */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        {/* 1. AEO Direct Answer */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is the Gram-Schmidt Process and How Does This Calculator Work?
          </h2>
          <p className="text-base">
            The <strong>Gram Schmidt calculator</strong> converts any linearly independent set of vectors{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">{'{v₁, v₂, v₃}'}</code> in{' '}
            <strong>R²</strong> or <strong>R³</strong> into a mutually perpendicular orthogonal set{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">{'{u₁, u₂, u₃}'}</code> and a
            unit-length orthonormal basis{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">{'{e₁, e₂, e₃}'}</code>. It
            applies the iterative projection formula{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">
              uₖ = vₖ − Σ ((vₖ · uⱼ) / (uⱼ · uⱼ)) uⱼ
            </code>{' '}
            and normalizes each non-zero vector via{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">eₖ = uₖ / ||uₖ||</code>.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How the Gram-Schmidt Calculation Works Step by Step
          </h2>
          <p>
            In linear algebra, working with skewed or correlated basis vectors makes coordinate projections, least-squares
            fitting, and matrix factorizations error-prone and algebraically messy. The Gram-Schmidt orthogonalization
            algorithm solves this by peeling away overlapping directional components one vector at a time while preserving
            the exact span of the original subspace.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Anchor the First Orthogonal Direction (u₁)
          </h3>
          <p>
            The first input vector <code className="font-mono text-sm">v₁</code> establishes the initial reference axis.
            Because no earlier orthogonal vectors exist yet, you set{' '}
            <code className="font-mono text-sm">u₁ = v₁</code>. Its Euclidean length (L2 norm) is computed as{' '}
            <code className="font-mono text-sm">||u₁|| = √(x₁² + y₁² + z₁²)</code>. Dividing every coordinate of{' '}
            <code className="font-mono text-sm">u₁</code> by <code className="font-mono text-sm">||u₁||</code> produces
            the first unit vector <code className="font-mono text-sm">e₁</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Subtract Projections Onto Prior Orthogonal Axes (u₂, u₃)
          </h3>
          <p>
            To construct <code className="font-mono text-sm">u₂</code>, the calculator measures how much of{' '}
            <code className="font-mono text-sm">v₂</code> points along <code className="font-mono text-sm">u₁</code> using
            the scalar projection coefficient <code className="font-mono text-sm">μ₂₁ = (v₂ · u₁) / (u₁ · u₁)</code>.
            Multiplying <code className="font-mono text-sm">μ₂₁</code> by <code className="font-mono text-sm">u₁</code>{' '}
            yields the shadow (orthogonal projection) of <code className="font-mono text-sm">v₂</code> onto{' '}
            <code className="font-mono text-sm">u₁</code>. Subtracting that shadow leaves{' '}
            <code className="font-mono text-sm">u₂ = v₂ − μ₂₁u₁</code>, which is guaranteed to satisfy{' '}
            <code className="font-mono text-sm">u₂ · u₁ = 0</code>. For a third vector{' '}
            <code className="font-mono text-sm">v₃</code>, the algorithm subtracts its projections onto both{' '}
            <code className="font-mono text-sm">u₁</code> and <code className="font-mono text-sm">u₂</code>, ensuring
            mutual perpendicularity across all three axes.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Handle Linear Dependence and Normalize
          </h3>
          <p>
            If an input vector lies completely inside the span of preceding vectors—such as{' '}
            <code className="font-mono text-sm">v₂ = 2v₁</code>—subtracting its projections yields the zero vector{' '}
            <code className="font-mono text-sm">[0, 0, 0]</code>. Our Gram Schmidt calculator checks each residual norm
            against a tight floating-point tolerance (<code className="font-mono text-sm">10⁻⁹</code>) so dependent
            vectors are flagged cleanly instead of causing division-by-zero errors.
          </p>
        </section>

        {/* 3. Worked Real-World Examples */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Gram-Schmidt Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner, R²): Orthogonalizing Planar Vectors [3, 1] and [2, 4]
            </h3>
            <p>
              Suppose a 2D robotics navigation frame uses sensor axes <code className="font-mono text-sm">v₁ = [3, 1]</code>{' '}
              and <code className="font-mono text-sm">v₂ = [2, 4]</code>. First, set{' '}
              <code className="font-mono text-sm">u₁ = [3, 1]</code>, with squared norm{' '}
              <code className="font-mono text-sm">u₁ · u₁ = 3² + 1² = 10</code> and length{' '}
              <code className="font-mono text-sm">√10 ≈ 3.1623</code>. Normalizing gives{' '}
              <code className="font-mono text-sm">e₁ = [0.9487, 0.3162]</code>. Next, compute{' '}
              <code className="font-mono text-sm">v₂ · u₁ = 2(3) + 4(1) = 10</code>. The projection coefficient is{' '}
              <code className="font-mono text-sm">10 / 10 = 1</code>, so{' '}
              <code className="font-mono text-sm">proj = 1 · [3, 1] = [3, 1]</code>. Subtracting gives{' '}
              <code className="font-mono text-sm">u₂ = [2, 4] − [3, 1] = [-1, 3]</code>. Notice{' '}
              <code className="font-mono text-sm">u₁ · u₂ = 3(-1) + 1(3) = 0</code>. Dividing{' '}
              <code className="font-mono text-sm">u₂</code> by <code className="font-mono text-sm">√10</code> produces{' '}
              <code className="font-mono text-sm">e₂ = [-0.3162, 0.9487]</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate, R³): Skewed Symmetric Basis [1, 1, 0], [1, 0, 1], [0, 1, 1]
            </h3>
            <p>
              Start with <code className="font-mono text-sm">u₁ = [1, 1, 0]</code> (norm{' '}
              <code className="font-mono text-sm">√2 ≈ 1.4142</code>, so{' '}
              <code className="font-mono text-sm">e₁ = [0.7071, 0.7071, 0]</code>). For{' '}
              <code className="font-mono text-sm">v₂ = [1, 0, 1]</code>, we get{' '}
              <code className="font-mono text-sm">v₂ · u₁ = 1</code> and{' '}
              <code className="font-mono text-sm">u₁ · u₁ = 2</code>, so{' '}
              <code className="font-mono text-sm">u₂ = [1, 0, 1] − 0.5[1, 1, 0] = [0.5, -0.5, 1]</code> with{' '}
              <code className="font-mono text-sm">||u₂|| = √1.5 ≈ 1.2247</code> and{' '}
              <code className="font-mono text-sm">e₂ = [0.4082, -0.4082, 0.8165]</code>. Finally, for{' '}
              <code className="font-mono text-sm">v₃ = [0, 1, 1]</code>, we subtract{' '}
              <code className="font-mono text-sm">(1/2)u₁ = [0.5, 0.5, 0]</code> and{' '}
              <code className="font-mono text-sm">(0.5/1.5)u₂ = [0.1667, -0.1667, 0.3333]</code>, yielding{' '}
              <code className="font-mono text-sm">u₃ = [-0.6667, 0.6667, 0.6667]</code> and{' '}
              <code className="font-mono text-sm">e₃ = [-0.5774, 0.5774, 0.5774]</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Edge Case, R³): Detecting Linear Dependence in [1, 2, 1], [2, 4, 2], [1, 0, 3]
            </h3>
            <p>
              Here <code className="font-mono text-sm">v₂</code> is exactly twice <code className="font-mono text-sm">v₁</code>.
              After setting <code className="font-mono text-sm">u₁ = [1, 2, 1]</code> (norm{' '}
              <code className="font-mono text-sm">√6 ≈ 2.4495</code>), the projection of{' '}
              <code className="font-mono text-sm">v₂</code> onto <code className="font-mono text-sm">u₁</code> has
              coefficient <code className="font-mono text-sm">(2 + 8 + 2) / 6 = 2</code>, so{' '}
              <code className="font-mono text-sm">u₂ = [2, 4, 2] − 2[1, 2, 1] = [0, 0, 0]</code>. Because{' '}
              <code className="font-mono text-sm">||u₂|| = 0</code>, <code className="font-mono text-sm">v₂</code> adds no
              new dimension and is skipped when projecting <code className="font-mono text-sm">v₃ = [1, 0, 3]</code>.
              Subtracting <code className="font-mono text-sm">(4/6)[1, 2, 1]</code> from{' '}
              <code className="font-mono text-sm">v₃</code> yields{' '}
              <code className="font-mono text-sm">u₃ = [0.3333, -1.3333, 2.3333]</code>, giving a clean rank-2 basis.
            </p>
          </div>
        </section>

        {/* 4. GEO & AIO Citation Table */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Gram-Schmidt Reference Comparison Table
          </h2>
          <p>
            The summary matrix below compares Classical Gram-Schmidt, Modified Gram-Schmidt, and Householder QR across
            exactness, numerical stability, and typical engineering usage.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Method / Variant</th>
                  <th className="py-3 px-4 font-semibold">Update Rule</th>
                  <th className="py-3 px-4 font-semibold">Orthogonality Error (64-bit)</th>
                  <th className="py-3 px-4 font-semibold">Primary Use Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Classical Gram-Schmidt (CGS)</td>
                  <td className="py-3 px-4 font-mono text-xs">uₖ = vₖ − Σ (vₖ·eⱼ)eⱼ</td>
                  <td className="py-3 px-4 font-mono tabular-nums">~10⁻⁸ on ill-conditioned sets</td>
                  <td className="py-3 px-4">Symbolic hand proofs &amp; small R²/R³ problems</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Modified Gram-Schmidt (MGS)</td>
                  <td className="py-3 px-4 font-mono text-xs">Sequential in-place subtraction</td>
                  <td className="py-3 px-4 font-mono tabular-nums">~10⁻¹⁴ (substantially tighter)</td>
                  <td className="py-3 px-4">Iterative Krylov solvers &amp; scientific computing</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Normalized Orthogonal (QR)</td>
                  <td className="py-3 px-4 font-mono text-xs">A = QR, QᵀQ = I</td>
                  <td className="py-3 px-4 font-mono tabular-nums">≤ 10⁻¹⁵ (machine epsilon)</td>
                  <td className="py-3 px-4">Least-squares regression &amp; 3D camera frames</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Rank-Revealing Check</td>
                  <td className="py-3 px-4 font-mono text-xs">Skip if ||uₖ|| &lt; 10⁻⁹</td>
                  <td className="py-3 px-4 font-mono tabular-nums">Detects exact zero residuals</td>
                  <td className="py-3 px-4">Subspace dimension &amp; dependency diagnostics</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Common Mistakes & Verification */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting the Denominator (uⱼ · uⱼ) When Not Using Unit Vectors
          </h3>
          <p>
            The most frequent student mistake is writing <code className="font-mono text-sm">(v₂ · u₁)u₁</code> without
            dividing by <code className="font-mono text-sm">(u₁ · u₁)</code>. You can drop the denominator only after
            normalizing <code className="font-mono text-sm">u₁</code> into unit vector{' '}
            <code className="font-mono text-sm">e₁</code>, because <code className="font-mono text-sm">e₁ · e₁ = 1</code>.
            When working with unnormalized orthogonal vectors, always keep the denominator.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Projecting Onto Original Vectors vⱼ Instead of Orthogonal Vectors uⱼ
          </h3>
          <p>
            Always project <code className="font-mono text-sm">v₃</code> onto the already-orthogonalized vectors{' '}
            <code className="font-mono text-sm">u₁</code> and <code className="font-mono text-sm">u₂</code>—never onto{' '}
            <code className="font-mono text-sm">v₂</code>. Subtracting projections onto non-orthogonal axes double-counts
            shared components and breaks perpendicularity.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Two-Second Verification Rule
          </h3>
          <p>
            After finishing any Gram-Schmidt problem, run two fast sanity checks: verify every distinct pair satisfies{' '}
            <code className="font-mono text-sm">uᵢ · uⱼ = 0</code>, and confirm every orthonormal vector satisfies{' '}
            <code className="font-mono text-sm">||eᵢ|| = √(Σ eᵢ²) = 1</code>.
          </p>
        </section>

        {/* 6. 7 Detailed FAQs */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Gram Schmidt Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. What is the difference between orthogonal and orthonormal vectors?
            </h3>
            <p>
              Orthogonal vectors are mutually perpendicular, meaning every pairwise dot product equals zero, while their
              individual lengths can be any positive number. Orthonormal vectors satisfy that same perpendicularity
              condition plus unit length, meaning each vector has Euclidean norm equal to one. Our Gram Schmidt
              calculator outputs both sets simultaneously so you can inspect exact integer-ratio uᵢ vectors alongside
              unit-length eᵢ vectors.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. Does vector order change the Gram-Schmidt output?
            </h3>
            <p>
              Yes. Changing the order of input vectors produces a different orthogonal and orthonormal basis that still
              spans the exact same subspace. Because u₁ is locked to whichever vector you place first, swapping v₁ and
              v₂ rotates the resulting coordinate frame while keeping the subspace span, volume determinant, and
              projection subspace identical.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. What happens if one of my input vectors is linearly dependent?
            </h3>
            <p>
              If an input vector is a linear combination of earlier vectors, subtracting its projections yields the zero
              vector [0, 0] or [0, 0, 0]. A zero vector cannot be normalized into a unit vector because dividing by zero
              is undefined. The calculator detects zero-norm residuals automatically, marks the vector dependent, and
              continues building an orthonormal basis for the remaining independent dimensions.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. Can I use three vectors in 2D space (R²)?
            </h3>
            <p>
              You can enter three vectors in R², and the Gram Schmidt calculator will process them accurately, but at most
              two vectors can be linearly independent in a two-dimensional plane. Consequently, the third vector is always
              a linear combination of the first two (assuming they are non-collinear) and resolves to a zero orthogonal
              residual with Basis Rank 2 / 3.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. How is Gram-Schmidt related to QR matrix decomposition?
            </h3>
            <p>
              When you arrange input vectors as the columns of a matrix A, the orthonormal outputs e₁, e₂, and e₃ form
              the columns of the orthogonal matrix Q. The projection coefficients computed during Gram-Schmidt populate
              the upper-triangular matrix R, giving A = QR, which accelerates linear least-squares regression and
              numerical eigenvalue algorithms.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. Why do my hand calculations differ slightly from floating-point decimals?
            </h3>
            <p>
              Hand solutions typically keep square roots in exact radical form such as 1/√2 or 2/√6, whereas browser
              calculators evaluate decimal approximations. When checking dot products, values like 1e-16 represent exact
              zero up to IEEE-754 double-precision rounding. Our solver rounds clean outputs to four decimals while
              running internal checks at full 64-bit precision.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. Where is Gram-Schmidt orthogonalization applied in real engineering?
            </h3>
            <p>
              Engineers apply Gram-Schmidt orthogonalization in 3D computer graphics to re-orthogonalize camera and
              robotics rotation matrices that drift due to numerical integration, in wireless communications to separate
              orthogonal signal waveforms, and in machine learning to decorrelate feature columns prior to ridge or
              least-squares optimization.
            </p>
          </div>
        </section>

        {/* 7. Copyable Prompt to Build This Tool */}
        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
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
