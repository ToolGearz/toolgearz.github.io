import React, { useMemo, useState } from 'react';

type ObjectiveType = 'max' | 'min';
type InequalityOp = '<=' | '>=';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface ConstraintInput {
  id: number;
  label: string;
  a: string;
  b: string;
  op: InequalityOp;
  rhs: string;
  enabled: boolean;
}

interface ParsedConstraint {
  id: number;
  label: string;
  a: number;
  b: number;
  op: InequalityOp;
  rhs: number;
}

interface CornerEvaluation {
  x: number;
  y: number;
  z: number;
  isOptimal: boolean;
  bindingConstraints: string[];
}

interface ConstraintStatus {
  label: string;
  lhsValue: number;
  rhs: number;
  op: InequalityOp;
  slackOrSurplus: number;
  isBinding: boolean;
}

interface LPSolution {
  status: 'optimal' | 'infeasible' | 'unbounded';
  optimalPoint: { x: number; y: number } | null;
  optimalZ: number | null;
  corners: CornerEvaluation[];
  orderedPolygon: { x: number; y: number }[];
  constraintStatuses: ConstraintStatus[];
  parsedConstraints: ParsedConstraint[];
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  objective: ObjectiveType;
  c1: number;
  c2: number;
  constraints: Array<{ label: string; a: number; b: number; op: InequalityOp; rhs: number; enabled: boolean }>;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'profit-max',
    label: 'Factory Profit Max',
    subtitle: 'Max 40x + 30y · 2 constraints',
    objective: 'max',
    c1: 40,
    c2: 30,
    constraints: [
      { label: 'Machine Hours', a: 2, b: 1, op: '<=', rhs: 100, enabled: true },
      { label: 'Assembly Labor', a: 1, b: 2, op: '<=', rhs: 80, enabled: true },
      { label: 'Raw Material', a: 1, b: 1, op: '<=', rhs: 70, enabled: false },
    ],
  },
  {
    id: 'diet-min',
    label: 'Cost Minimization',
    subtitle: 'Min 3x + 5y · ≥ requirements',
    objective: 'min',
    c1: 3,
    c2: 5,
    constraints: [
      { label: 'Protein Minimum', a: 1, b: 2, op: '>=', rhs: 10, enabled: true },
      { label: 'Fiber Minimum', a: 3, b: 1, op: '>=', rhs: 15, enabled: true },
      { label: 'Calorie Cap', a: 1, b: 1, op: '<=', rhs: 20, enabled: true },
    ],
  },
  {
    id: 'warehouse-3',
    label: '3-Constraint Mix',
    subtitle: 'Max 50x + 40y · 3 tight bounds',
    objective: 'max',
    c1: 50,
    c2: 40,
    constraints: [
      { label: 'Wood Supply', a: 2, b: 1, op: '<=', rhs: 18, enabled: true },
      { label: 'Shelf Slots', a: 1, b: 1, op: '<=', rhs: 12, enabled: true },
      { label: 'Finishing Time', a: 1, b: 3, op: '<=', rhs: 24, enabled: true },
    ],
  },
  {
    id: 'fractional-opt',
    label: 'Fractional Vertex',
    subtitle: 'Max 12x + 18y · non-integer (5.6, 3.6)',
    objective: 'max',
    c1: 12,
    c2: 18,
    constraints: [
      { label: 'Line A Cap', a: 3, b: 2, op: '<=', rhs: 24, enabled: true },
      { label: 'Line B Cap', a: 1, b: 4, op: '<=', rhs: 20, enabled: true },
      { label: 'Extra Cap', a: 1, b: 1, op: '<=', rhs: 15, enabled: false },
    ],
  },
];

const EPS = 1e-7;

function fmt(val: number, dec = 4): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = Math.abs(val) < 1e-8 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function isFeasible(x: number, y: number, constraints: ParsedConstraint[]): boolean {
  if (x < -EPS || y < -EPS) return false;
  for (const c of constraints) {
    const val = c.a * x + c.b * y;
    if (c.op === '<=' && val > c.rhs + EPS) return false;
    if (c.op === '>=' && val < c.rhs - EPS) return false;
  }
  return true;
}

function solveLinearProgram(
  objective: ObjectiveType,
  c1: number,
  c2: number,
  constraints: ParsedConstraint[]
): LPSolution {
  interface LineEq {
    a: number;
    b: number;
    rhs: number;
    name: string;
  }

  const lines: LineEq[] = [
    { a: 1, b: 0, rhs: 0, name: 'x = 0' },
    { a: 0, b: 1, rhs: 0, name: 'y = 0' },
    ...constraints.map((c) => ({ a: c.a, b: c.b, rhs: c.rhs, name: c.label })),
  ];

  const rawPoints: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < lines.length; i += 1) {
    for (let j = i + 1; j < lines.length; j += 1) {
      const l1 = lines[i];
      const l2 = lines[j];
      const det = l1.a * l2.b - l2.a * l1.b;
      if (Math.abs(det) < 1e-10) continue;
      const x = (l1.rhs * l2.b - l2.rhs * l1.b) / det;
      const y = (l1.a * l2.rhs - l2.a * l1.rhs) / det;
      if (Number.isFinite(x) && Number.isFinite(y) && isFeasible(x, y, constraints)) {
        rawPoints.push({
          x: Math.abs(x) < EPS ? 0 : x,
          y: Math.abs(y) < EPS ? 0 : y,
        });
      }
    }
  }

  // Deduplicate feasible corners
  const uniqueCorners: Array<{ x: number; y: number }> = [];
  for (const pt of rawPoints) {
    const exists = uniqueCorners.some(
      (u) => Math.hypot(u.x - pt.x, u.y - pt.y) < 1e-5
    );
    if (!exists) uniqueCorners.push(pt);
  }

  if (uniqueCorners.length === 0) {
    return {
      status: 'infeasible',
      optimalPoint: null,
      optimalZ: null,
      corners: [],
      orderedPolygon: [],
      constraintStatuses: [],
      parsedConstraints: constraints,
    };
  }

  // Check unboundedness along extreme rays in the first quadrant
  const baseCorner = uniqueCorners[0];
  const baseZ = c1 * baseCorner.x + c2 * baseCorner.y;
  const candidateRays: Array<{ dx: number; dy: number }> = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 1, dy: 1 },
  ];
  for (const c of constraints) {
    if (Math.abs(c.a) > EPS || Math.abs(c.b) > EPS) {
      candidateRays.push({ dx: c.b, dy: -c.a });
      candidateRays.push({ dx: -c.b, dy: c.a });
    }
  }

  let isUnbounded = false;
  const FAR = 1e5;
  for (const ray of candidateRays) {
    if (ray.dx < -EPS || ray.dy < -EPS) continue;
    const testX = baseCorner.x + ray.dx * FAR;
    const testY = baseCorner.y + ray.dy * FAR;
    if (isFeasible(testX, testY, constraints)) {
      const farZ = c1 * testX + c2 * testY;
      if (objective === 'max' && farZ > baseZ + 1e3) isUnbounded = true;
      if (objective === 'min' && farZ < baseZ - 1e3) isUnbounded = true;
    }
  }

  if (isUnbounded) {
    return {
      status: 'unbounded',
      optimalPoint: null,
      optimalZ: null,
      corners: uniqueCorners.map((pt) => ({
        x: pt.x,
        y: pt.y,
        z: c1 * pt.x + c2 * pt.y,
        isOptimal: false,
        bindingConstraints: [],
      })),
      orderedPolygon: uniqueCorners,
      constraintStatuses: [],
      parsedConstraints: constraints,
    };
  }

  let bestZ = objective === 'max' ? -Infinity : Infinity;
  let bestPt = uniqueCorners[0];
  for (const pt of uniqueCorners) {
    const z = c1 * pt.x + c2 * pt.y;
    if ((objective === 'max' && z > bestZ) || (objective === 'min' && z < bestZ)) {
      bestZ = z;
      bestPt = pt;
    }
  }

  const corners: CornerEvaluation[] = uniqueCorners.map((pt) => {
    const z = c1 * pt.x + c2 * pt.y;
    const binding: string[] = [];
    if (Math.abs(pt.x) < 1e-5) binding.push('x = 0');
    if (Math.abs(pt.y) < 1e-5) binding.push('y = 0');
    constraints.forEach((c) => {
      if (Math.abs(c.a * pt.x + c.b * pt.y - c.rhs) < 1e-5) {
        binding.push(c.label);
      }
    });
    return {
      x: pt.x,
      y: pt.y,
      z,
      isOptimal: Math.abs(z - bestZ) < 1e-6 && Math.hypot(pt.x - bestPt.x, pt.y - bestPt.y) < 1e-5,
      bindingConstraints: binding,
    };
  });

  // Sort polygon vertices around centroid for SVG rendering
  const cx = uniqueCorners.reduce((acc, p) => acc + p.x, 0) / uniqueCorners.length;
  const cy = uniqueCorners.reduce((acc, p) => acc + p.y, 0) / uniqueCorners.length;
  const orderedPolygon = [...uniqueCorners].sort(
    (p1, p2) => Math.atan2(p1.y - cy, p1.x - cx) - Math.atan2(p2.y - cy, p2.x - cx)
  );

  const constraintStatuses: ConstraintStatus[] = constraints.map((c) => {
    const lhsValue = c.a * bestPt.x + c.b * bestPt.y;
    const diff = Math.abs(c.rhs - lhsValue);
    return {
      label: c.label,
      lhsValue,
      rhs: c.rhs,
      op: c.op,
      slackOrSurplus: diff,
      isBinding: diff < 1e-5,
    };
  });

  return {
    status: 'optimal',
    optimalPoint: bestPt,
    optimalZ: bestZ,
    corners,
    orderedPolygon,
    constraintStatuses,
    parsedConstraints: constraints,
  };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named LinearProgrammingCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Solve 2-variable linear programming problems (Maximize or Minimize Z = c₁x + c₂y) subject to 2 or 3 editable linear inequalities (aᵢx + bᵢy ≤ or ≥ dᵢ) plus x ≥ 0, y ≥ 0.
- Implement a TypeScript corner-point vertex enumeration solver with feasibility filtering, unboundedness detection, optimal (x*, y*) and Z* calculation, and binding vs. slack/surplus constraint analysis.
- Include 4 one-click scenario presets (profit max, diet minimization, 3-constraint mix, fractional vertex), a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), a feasible corner table, constraint utilization bars, and an interactive SVG feasible-region plot.
- Use a refined amber-and-slate editorial-utility design with tabular-nums, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the solver, provide a comprehensive 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a comparison table, common mistakes, 7 FAQs, and this copyable prompt section at the bottom.`;

export default function LinearProgrammingCalculator() {
  const [objective, setObjective] = useState<ObjectiveType>('max');
  const [c1Raw, setC1Raw] = useState('40');
  const [c2Raw, setC2Raw] = useState('30');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [constraints, setConstraints] = useState<ConstraintInput[]>([
    { id: 1, label: 'Machine Hours', a: '2', b: '1', op: '<=', rhs: '100', enabled: true },
    { id: 2, label: 'Assembly Labor', a: '1', b: '2', op: '<=', rhs: '80', enabled: true },
    { id: 3, label: 'Raw Material', a: '1', b: '1', op: '<=', rhs: '70', enabled: false },
  ]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const parsedC1 = parseFloat(c1Raw) || 0;
  const parsedC2 = parseFloat(c2Raw) || 0;

  const activeConstraints = useMemo<ParsedConstraint[]>(() => {
    return constraints
      .filter((c) => c.enabled)
      .map((c) => ({
        id: c.id,
        label: c.label.trim() || `Constraint ${c.id}`,
        a: parseFloat(c.a) || 0,
        b: parseFloat(c.b) || 0,
        op: c.op,
        rhs: parseFloat(c.rhs) || 0,
      }));
  }, [constraints]);

  const solution = useMemo(
    () => solveLinearProgram(objective, parsedC1, parsedC2, activeConstraints),
    [objective, parsedC1, parsedC2, activeConstraints]
  );

  const updateConstraint = (id: number, field: keyof ConstraintInput, value: string | boolean) => {
    setConstraints((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const applyPreset = (p: PresetScenario) => {
    setObjective(p.objective);
    setC1Raw(String(p.c1));
    setC2Raw(String(p.c2));
    setConstraints(
      p.constraints.map((c, idx) => ({
        id: idx + 1,
        label: c.label,
        a: String(c.a),
        b: String(c.b),
        op: c.op,
        rhs: String(c.rhs),
        enabled: c.enabled,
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

  // SVG plot scaling
  const svgPlot = useMemo(() => {
    const pts = solution.orderedPolygon;
    const maxCoordX = Math.max(10, ...pts.map((p) => p.x * 1.25));
    const maxCoordY = Math.max(10, ...pts.map((p) => p.y * 1.25));
    const padL = 34;
    const padB = 26;
    const w = 230;
    const h = 166;
    const toSvgX = (x: number) => padL + (x / maxCoordX) * w;
    const toSvgY = (y: number) => 12 + h - (y / maxCoordY) * h;

    const polyPoints = pts
      .map((p) => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
      .join(' ');

    return {
      maxCoordX,
      maxCoordY,
      padL,
      bottomY: 12 + h,
      polyPoints,
      toSvgX,
      toSvgY,
    };
  }, [solution]);

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-amber-50/90 via-stone-50 to-slate-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-amber-800 tracking-wide">
                Operations Research · 2-Variable Simplex &amp; Corner Solver
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Linear Programming Optimization Workspace
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Linear programming view mode"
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
                      ? 'bg-white text-amber-800 shadow-xs'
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
                  className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-amber-50/80 border border-slate-200/90 hover:border-amber-300 transition-colors cursor-pointer"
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
              {/* Left Inputs */}
              <div className="lg:col-span-5 space-y-5">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Objective Function</span>
                    <div className="inline-flex p-0.5 bg-slate-200/80 rounded-lg">
                      {(['max', 'min'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setObjective(mode)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            objective === mode
                              ? 'bg-amber-700 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {mode === 'max' ? 'Maximize' : 'Minimize'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm font-mono">
                    <span className="font-semibold text-slate-700">Z =</span>
                    <input
                      type="number"
                      step="any"
                      aria-label="Coefficient c1 for x"
                      value={c1Raw}
                      onChange={(e) => setC1Raw(e.target.value)}
                      className="w-20 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                    />
                    <span className="text-slate-700">x +</span>
                    <input
                      type="number"
                      step="any"
                      aria-label="Coefficient c2 for y"
                      value={c2Raw}
                      onChange={(e) => setC2Raw(e.target.value)}
                      className="w-20 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                    />
                    <span className="text-slate-700">y</span>
                  </div>
                </div>

                {/* Constraints */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Linear Constraints (plus x ≥ 0, y ≥ 0)
                  </div>
                  {constraints.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3.5 rounded-xl border transition-colors ${
                        c.enabled
                          ? 'bg-slate-50/80 border-slate-200/90'
                          : 'bg-slate-50/40 border-slate-200/50 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <input
                          type="text"
                          value={c.label}
                          aria-label={`Label for constraint ${c.id}`}
                          onChange={(e) => updateConstraint(c.id, 'label', e.target.value)}
                          className="text-xs font-semibold text-slate-800 bg-transparent border-b border-transparent focus:border-amber-500 focus:outline-none"
                        />
                        {c.id === 3 && (
                          <button
                            type="button"
                            onClick={() => updateConstraint(c.id, 'enabled', !c.enabled)}
                            className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 cursor-pointer"
                          >
                            {c.enabled ? 'Disable 3rd' : 'Enable 3rd'}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                        <input
                          type="number"
                          step="any"
                          disabled={!c.enabled}
                          aria-label={`Constraint ${c.id} x coefficient`}
                          value={c.a}
                          onChange={(e) => updateConstraint(c.id, 'a', e.target.value)}
                          className="w-16 px-2 py-1.5 bg-white border border-slate-300 rounded-md tabular-nums"
                        />
                        <span>x +</span>
                        <input
                          type="number"
                          step="any"
                          disabled={!c.enabled}
                          aria-label={`Constraint ${c.id} y coefficient`}
                          value={c.b}
                          onChange={(e) => updateConstraint(c.id, 'b', e.target.value)}
                          className="w-16 px-2 py-1.5 bg-white border border-slate-300 rounded-md tabular-nums"
                        />
                        <span>y</span>
                        <select
                          disabled={!c.enabled}
                          aria-label={`Constraint ${c.id} inequality sign`}
                          value={c.op}
                          onChange={(e) => updateConstraint(c.id, 'op', e.target.value as InequalityOp)}
                          className="px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                        >
                          <option value="<=">≤</option>
                          <option value=">=">≥</option>
                        </select>
                        <input
                          type="number"
                          step="any"
                          disabled={!c.enabled}
                          aria-label={`Constraint ${c.id} RHS limit`}
                          value={c.rhs}
                          onChange={(e) => updateConstraint(c.id, 'rhs', e.target.value)}
                          className="w-20 px-2 py-1.5 bg-white border border-slate-300 rounded-md tabular-nums"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Results */}
              <div className="lg:col-span-7 space-y-5">
                {solution.status !== 'optimal' ? (
                  <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1.5">
                    <div className="text-sm font-bold">
                      {solution.status === 'infeasible'
                        ? 'Infeasible Problem — No Common Feasible Region'
                        : 'Unbounded Objective — Z Grows Without Limit'}
                    </div>
                    <p className="text-xs text-rose-800 leading-relaxed">
                      {solution.status === 'infeasible'
                        ? 'No non-negative point (x ≥ 0, y ≥ 0) satisfies all active inequalities simultaneously. Relax one right-hand side or flip an inequality sign.'
                        : 'The feasible region opens infinitely in a direction that improves Z. Add an upper-bound (≤) constraint or check objective signs.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
                        <div className="text-xs font-medium text-amber-900">
                          Optimal Z* ({objective === 'max' ? 'Max' : 'Min'})
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums text-amber-950 mt-1">
                          {fmt(solution.optimalZ ?? 0, 4)}
                        </div>
                        <div className="text-[11px] text-amber-800 mt-0.5">Best feasible objective</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="text-xs font-medium text-slate-600">Optimal x*</div>
                        <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                          {fmt(solution.optimalPoint?.x ?? 0, 4)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Decision variable 1</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="text-xs font-medium text-slate-600">Optimal y*</div>
                        <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                          {fmt(solution.optimalPoint?.y ?? 0, 4)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Decision variable 2</div>
                      </div>
                    </div>

                    {/* Binding vs Slack Constraint Breakdown */}
                    <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                        Constraint Status &amp; Slack / Surplus at (x*, y*)
                      </div>
                      <div className="divide-y divide-slate-200/70 bg-white">
                        {solution.constraintStatuses.map((st) => {
                          const ratio = st.rhs !== 0 ? Math.min(100, Math.max(0, (st.lhsValue / st.rhs) * 100)) : 100;
                          return (
                            <div key={st.label} className="p-3.5 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-slate-900">{st.label}</span>
                                <span className="font-mono tabular-nums text-slate-700">
                                  LHS {fmt(st.lhsValue, 2)} {st.op === '<=' ? '≤' : '≥'} {fmt(st.rhs, 2)} ·{' '}
                                  <span
                                    className={
                                      st.isBinding ? 'text-amber-800 font-semibold' : 'text-emerald-700 font-semibold'
                                    }
                                  >
                                    {st.isBinding
                                      ? 'Binding (0 slack)'
                                      : `${st.op === '<=' ? 'Slack' : 'Surplus'}: ${fmt(st.slackOrSurplus, 2)}`}
                                  </span>
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${st.isBinding ? 'bg-amber-600' : 'bg-slate-400'}`}
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Feasible Corner Points Table */}
                    <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                        Evaluated Feasible Corner Points ({solution.corners.length} Vertices)
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="py-2 px-3 font-semibold">Corner (x, y)</th>
                              <th className="py-2 px-3 font-semibold">Objective Z</th>
                              <th className="py-2 px-3 font-semibold">Active Boundaries</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 bg-white">
                            {solution.corners.map((corner, idx) => (
                              <tr key={idx} className={corner.isOptimal ? 'bg-amber-50/70 font-semibold' : ''}>
                                <td className="py-2 px-3 font-mono tabular-nums text-slate-900">
                                  ({fmt(corner.x, 3)}, {fmt(corner.y, 3)})
                                  {corner.isOptimal ? ' ★ Optimal' : ''}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-slate-900">
                                  {fmt(corner.z, 3)}
                                </td>
                                <td className="py-2 px-3 text-slate-600">
                                  {corner.bindingConstraints.join(', ')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* SVG Feasible Polygon */}
                    <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-800">
                          Feasible Region &amp; Optimal Vertex Plot
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Shaded polygon: feasible set · Amber star: optimal (x*, y*)
                        </span>
                      </div>
                      <div className="w-full bg-white border border-slate-200/80 rounded-lg overflow-hidden">
                        <svg viewBox="0 0 280 198" className="w-full h-52" role="img" aria-label="Feasible linear programming polygon">
                          <line x1={svgPlot.padL} y1="10" x2={svgPlot.padL} y2={svgPlot.bottomY} stroke="#94a3b8" strokeWidth="1.2" />
                          <line x1={svgPlot.padL} y1={svgPlot.bottomY} x2="270" y2={svgPlot.bottomY} stroke="#94a3b8" strokeWidth="1.2" />
                          {svgPlot.polyPoints && (
                            <polygon
                              points={svgPlot.polyPoints}
                              fill="rgba(217, 119, 6, 0.16)"
                              stroke="#b45309"
                              strokeWidth="2"
                            />
                          )}
                          {solution.corners.map((c, idx) => {
                            const cx = svgPlot.toSvgX(c.x);
                            const cy = svgPlot.toSvgY(c.y);
                            return (
                              <g key={idx}>
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r={c.isOptimal ? 5 : 3}
                                  fill={c.isOptimal ? '#b45309' : '#475569'}
                                />
                                {c.isOptimal && (
                                  <text
                                    x={cx + 6}
                                    y={cy - 6}
                                    fontSize="9"
                                    fontWeight="bold"
                                    fill="#78350f"
                                    fontFamily="monospace"
                                  >
                                    ({fmt(c.x, 1)}, {fmt(c.y, 1)})
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 1: Formulate Linear Program &amp; Boundary Lines</h3>
                <p className="text-xs font-mono text-slate-700">
                  {objective === 'max' ? 'Maximize' : 'Minimize'} Z = {fmt(parsedC1)}x + {fmt(parsedC2)}y subject to{' '}
                  {activeConstraints.map((c) => `${fmt(c.a)}x + ${fmt(c.b)}y ${c.op} ${fmt(c.rhs)}`).join('; ')}; x ≥ 0, y ≥ 0.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="font-bold text-slate-900">Step 2: Enumerate Pairwise Boundary Intersections</h3>
                <p className="text-xs text-slate-600">
                  By the Fundamental Theorem of Linear Programming, if an optimal finite solution exists, it occurs at a
                  vertex of the convex feasible polygon formed by the intersections of active inequalities and coordinate axes.
                  We found {solution.corners.length} feasible corner points.
                </p>
              </div>
              {solution.status === 'optimal' && solution.optimalPoint && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
                  <h3 className="font-bold text-amber-950">Step 3: Select Optimal Corner Point</h3>
                  <p className="text-xs font-mono text-amber-900">
                    Optimal vertex (x*, y*) = ({fmt(solution.optimalPoint.x, 4)}, {fmt(solution.optimalPoint.y, 4)})
                    yields Z* = {fmt(solution.optimalZ ?? 0, 4)}.
                  </p>
                </div>
              )}
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Corner-Point Theorem</h3>
                <p className="text-slate-600 leading-relaxed">
                  A linear objective Z = c₁x + c₂y over a bounded convex feasible region always attains both its global
                  maximum and global minimum at extreme corner points (basic feasible solutions). If two adjacent corners
                  share the same optimal Z*, every point along the edge connecting them is also optimal.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Slack vs. Surplus Variables</h3>
                <p className="text-slate-600 leading-relaxed">
                  For a ≤ constraint, slack = d − (ax + by) measures unused capacity. For a ≥ constraint, surplus = (ax +
                  by) − d measures excess delivered above minimum requirement. When slack or surplus equals zero, the
                  constraint is binding and restricts further improvement of Z.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1,300+ Word Guide */}
      <article className="mt-10 space-y-8 text-slate-700 leading-relaxed max-w-4xl">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            What Is a Linear Programming Calculator and How Does It Solve Optimization Problems?
          </h2>
          <p className="text-base">
            A <strong>linear programming calculator</strong> finds the optimal value of a linear objective function{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Z = c₁x + c₂y</code>—either
            maximizing profit or minimizing cost—subject to linear inequality constraints{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">aᵢx + bᵢy ≤ dᵢ</code> or{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">≥ dᵢ</code> and non-negativity{' '}
            <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">x ≥ 0, y ≥ 0</code>. It solves all
            pairwise boundary intersections, filters feasible vertices, evaluates <code className="font-mono text-sm">Z</code>,
            and identifies optimal <code className="font-mono text-sm">(x*, y*)</code> plus binding constraints.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How 2-Variable Linear Optimization Works Step by Step
          </h2>
          <p>
            Linear programming (LP) is the backbone of operations research, supply-chain scheduling, portfolio
            allocation, and industrial resource planning. Every linear inequality divides the two-dimensional{' '}
            <code className="font-mono text-sm">xy</code>-plane into an accepted half-space and an excluded half-space.
            Intersecting those half-spaces with the first quadrant (<code className="font-mono text-sm">x ≥ 0, y ≥ 0</code>)
            creates a convex polygon known as the feasible region.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Convert Inequalities into Candidate Boundary Equations
          </h3>
          <p>
            Each constraint <code className="font-mono text-sm">aᵢx + bᵢy ≤ dᵢ</code> or <code className="font-mono text-sm">≥ dᵢ</code>{' '}
            has an associated boundary line <code className="font-mono text-sm">aᵢx + bᵢy = dᵢ</code>. Including the two
            axis boundaries <code className="font-mono text-sm">x = 0</code> and <code className="font-mono text-sm">y = 0</code>,
            every pair of non-parallel lines intersects at a single point solved by Cramer&apos;s determinant rule:{' '}
            <code className="font-mono text-sm">x = (d₁b₂ − d₂b₁) / (a₁b₂ − a₂b₁)</code> and{' '}
            <code className="font-mono text-sm">y = (a₁d₂ − a₂d₁) / (a₁b₂ − a₂b₁)</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Filter Feasible Vertices and Check Boundedness
          </h3>
          <p>
            Not every line intersection lies inside the feasible polygon. Each candidate point must simultaneously satisfy
            every inequality within numerical tolerance (<code className="font-mono text-sm">10⁻⁷</code>). If zero
            candidate points pass all checks, the problem is infeasible. If the feasible set extends infinitely along a
            direction where <code className="font-mono text-sm">Z</code> improves forever, the model is unbounded.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Evaluate Objective Z and Measure Slack or Surplus
          </h3>
          <p>
            Evaluating <code className="font-mono text-sm">Z = c₁x + c₂y</code> across all feasible corner points reveals
            the optimal vertex <code className="font-mono text-sm">(x*, y*)</code>. Checking{' '}
            <code className="font-mono text-sm">|dᵢ − (aᵢx* + bᵢy*)|</code> shows which resources are fully exhausted
            (binding constraints with 0 slack) and which still retain unused capacity (slack) or excess output (surplus).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Linear Programming Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner, Maximization): Factory Production Profit
            </h3>
            <p>
              A workshop manufactures two products (<code className="font-mono text-sm">x</code> and{' '}
              <code className="font-mono text-sm">y</code>) earning $40 and $30 profit per unit:{' '}
              <code className="font-mono text-sm">Max Z = 40x + 30y</code>. Machine time limits output to{' '}
              <code className="font-mono text-sm">2x + y ≤ 100</code> hours, and assembly labor limits output to{' '}
              <code className="font-mono text-sm">x + 2y ≤ 80</code> hours, with <code className="font-mono text-sm">x, y ≥ 0</code>.
              Solving <code className="font-mono text-sm">2x + y = 100</code> with <code className="font-mono text-sm">x + 2y = 80</code>{' '}
              gives interior corner <code className="font-mono text-sm">(40, 20)</code>. Testing all four feasible corners—
              <code className="font-mono text-sm">(0, 0) → Z = 0</code>, <code className="font-mono text-sm">(50, 0) → Z = 2,000</code>,{' '}
              <code className="font-mono text-sm">(0, 40) → Z = 1,200</code>, and <code className="font-mono text-sm">(40, 20) → Z = 2,200</code>—proves
              the profit-maximizing plan is <code className="font-mono text-sm">x* = 40, y* = 20</code> with{' '}
              <code className="font-mono text-sm">Z* = $2,200</code> and both constraints binding.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate, Minimization): Minimum-Cost Nutrition Mix
            </h3>
            <p>
              A nutritionist minimizes daily ingredient cost <code className="font-mono text-sm">Min Z = 3x + 5y</code>{' '}
              subject to protein <code className="font-mono text-sm">x + 2y ≥ 10</code>, fiber{' '}
              <code className="font-mono text-sm">3x + y ≥ 15</code>, and calorie cap{' '}
              <code className="font-mono text-sm">x + y ≤ 20</code>. Intersecting the two minimum bounds yields{' '}
              <code className="font-mono text-sm">3x + y = 15</code> and <code className="font-mono text-sm">x + 2y = 10</code>,
              which solve to <code className="font-mono text-sm">x = 4, y = 3</code> with{' '}
              <code className="font-mono text-sm">Z = 3(4) + 5(3) = 27</code>. Checking extreme intercepts{' '}
              <code className="font-mono text-sm">(10, 0) → Z = 30</code> and <code className="font-mono text-sm">(0, 15) → Z = 75</code>{' '}
              confirms <code className="font-mono text-sm">(4, 3)</code> minimizes cost at <code className="font-mono text-sm">Z* = 27</code>{' '}
              with 13 units of calorie slack (<code className="font-mono text-sm">4 + 3 = 7 ≤ 20</code>).
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Fractional Edge Case): Non-Integer Optimal Solution
            </h3>
            <p>
              Unlike integer programming, standard LP allows fractional allocations. Maximize{' '}
              <code className="font-mono text-sm">Z = 12x + 18y</code> subject to{' '}
              <code className="font-mono text-sm">3x + 2y ≤ 24</code> and <code className="font-mono text-sm">x + 4y ≤ 20</code>.
              Solving both equations simultaneously gives <code className="font-mono text-sm">10y = 36 → y = 3.6</code> and{' '}
              <code className="font-mono text-sm">x = 20 − 4(3.6) = 5.6</code>. Evaluating corners yields{' '}
              <code className="font-mono text-sm">(8, 0) → 96</code>, <code className="font-mono text-sm">(0, 5) → 90</code>, and{' '}
              <code className="font-mono text-sm">(5.6, 3.6) → 12(5.6) + 18(3.6) = 132</code>. Notice simply rounding{' '}
              <code className="font-mono text-sm">(5.6, 3.6)</code> up to <code className="font-mono text-sm">(6, 4)</code>{' '}
              violates both constraints!
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Linear Programming Outcomes &amp; Solution Diagnostics Table
          </h2>
          <p>
            Use this diagnostic matrix to interpret feasible regions, simplex vertices, and constraint behavior across
            real-world optimization models.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">LP Outcome State</th>
                  <th className="py-3 px-4 font-semibold">Geometric Meaning</th>
                  <th className="py-3 px-4 font-semibold">Shadow Price / Slack Signal</th>
                  <th className="py-3 px-4 font-semibold">Recommended Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Unique Optimal Vertex</td>
                  <td className="py-3 px-4">Single corner maximizes or minimizes Z</td>
                  <td className="py-3 px-4">2+ binding constraints (slack = 0)</td>
                  <td className="py-3 px-4">Expand capacity on binding bottlenecks first</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Alternative Optima</td>
                  <td className="py-3 px-4">Objective slope matches an edge slope</td>
                  <td className="py-3 px-4">Two corners share identical Z*</td>
                  <td className="py-3 px-4">Choose either corner or convex midpoint</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Infeasible Model</td>
                  <td className="py-3 px-4">No point satisfies all inequalities</td>
                  <td className="py-3 px-4">Conflicting ≥ and ≤ thresholds</td>
                  <td className="py-3 px-4">Relax minimum target or raise resource cap</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Unbounded Objective</td>
                  <td className="py-3 px-4">Open region improves Z forever</td>
                  <td className="py-3 px-4">Missing upper-bound constraint</td>
                  <td className="py-3 px-4">Add realistic demand or capacity ceiling</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Mistakes, Modeling Tips &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Evaluating Infeasible Line Intersections
          </h3>
          <p>
            When sketching three lines on paper, two lines often cross outside the third constraint. Including that
            infeasible intersection in your Z-comparison table produces falsely inflated profits. Always test every
            candidate corner against every inequality before comparing objective values.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Rounding Fractional LP Results Without Re-Checking Feasibility
          </h3>
          <p>
            If <code className="font-mono text-sm">(x*, y*)</code> contains decimals like <code className="font-mono text-sm">5.6</code>{' '}
            and <code className="font-mono text-sm">3.6</code> when whole units are required, never round both numbers
            upward automatically—doing so almost always violates a binding resource constraint. Always verify candidate
            integer points against every inequality.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Quick Verification Rule
          </h3>
          <p>
            Plug <code className="font-mono text-sm">(x*, y*)</code> back into every constraint: each{' '}
            <code className="font-mono text-sm">≤</code> constraint must evaluate at or below its right-hand limit, each{' '}
            <code className="font-mono text-sm">≥</code> constraint must meet or exceed its floor, and at least two
            boundaries must bind tightly at the winning corner.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Linear Programming Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. What is the Corner-Point Method in linear programming?
            </h3>
            <p>
              The Corner-Point Method relies on the Fundamental Theorem of Linear Programming, which guarantees that any
              finite optimal value of a linear objective over a convex feasible polygon occurs at one of its vertices.
              By solving boundary intersections and testing feasibility, our linear programming calculator finds the exact
              global optimum without iterative guesswork.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. How do slack and surplus differ in linear programming outputs?
            </h3>
            <p>
              Slack appears on less-than-or-equal-to (≤) constraints and measures unused resource capacity left over at
              the optimal solution. Surplus appears on greater-than-or-equal-to (≥) constraints and measures how much
              the optimal solution exceeds a minimum requirement. A binding constraint always has zero slack or surplus.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. Can a linear programming problem have more than one optimal solution?
            </h3>
            <p>
              Yes. When the objective line c₁x + c₂y = Z is parallel to one of the active boundary constraints, two
              adjacent corners produce the exact same optimal objective value Z*. In that case, every point along the
              line segment joining those two corners is equally optimal.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. Why does this calculator assume x ≥ 0 and y ≥ 0?
            </h3>
            <p>
              Real-world decision variables such as units produced, hours allocated, or kilograms purchased cannot be
              negative. Non-negativity constraints (x ≥ 0, y ≥ 0) keep the feasible region inside the first quadrant,
              which is standard across textbook Simplex formulations and operations research models.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. What causes an infeasible linear programming error?
            </h3>
            <p>
              Infeasibility occurs when no single point (x, y) can satisfy all constraints simultaneously—for instance,
              requiring x + y ≥ 20 while also enforcing x + y ≤ 12. To restore feasibility, loosen the conflicting minimum
              requirement or expand the limiting capacity constraint.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. What does an unbounded solution mean in a maximization problem?
            </h3>
            <p>
              An unbounded solution means the feasible region extends indefinitely in a direction that keeps increasing Z
              (for maximization) or decreasing Z (for minimization) without hitting any constraint wall. In business
              models, unboundedness usually signals a missing demand ceiling or resource limit.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. How does 2-variable corner evaluation compare to the Simplex algorithm?
            </h3>
            <p>
              For two decision variables, enumerating all feasible corner points matches the Simplex algorithm&apos;s exact
              optimal solution while exposing every vertex in one clear table for visual inspection. The Simplex
              algorithm becomes essential when scaling to dozens or thousands of variables where full vertex enumeration
              would be computationally impractical.
            </p>
          </div>
        </section>

        <section className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Prompt to Build This Tool</h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-700 text-white hover:bg-amber-800 transition-colors cursor-pointer"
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
