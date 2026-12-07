import React, { useState, useMemo } from 'react';

type SystemMode = '2x2' | '3x3';
type ConsistencyStatus = 'Unique Solution' | 'Infinite Solutions' | 'Inconsistent (No Solution)';

interface EquationPreset {
  id: string;
  label: string;
  summary: string;
  mode: SystemMode;
  matrix: number[][];
}

interface SolverResult {
  status: ConsistencyStatus;
  determinant: number;
  solutions: number[] | null;
  fractions: string[] | null;
  steps: string[];
  cramersDetail: string[];
  rankA: number;
  rankAug: number;
}

const PRESETS: EquationPreset[] = [
  {
    id: '2x2-unique',
    label: '2x2 Standard System',
    summary: '2x + 3y = 13 and 4x - y = 5 (unique integer solution)',
    mode: '2x2',
    matrix: [
      [2, 3, 13],
      [4, -1, 5],
      [0, 0, 0],
    ],
  },
  {
    id: '3x3-circuit',
    label: '3x3 Engineering System',
    summary: '3-variable linear system with x = 2, y = -1, z = 3',
    mode: '3x3',
    matrix: [
      [1, 1, 1, 4],
      [2, -1, 3, 14],
      [3, 2, -1, 1],
    ],
  },
  {
    id: '2x2-inconsistent',
    label: '2x2 Parallel Lines',
    summary: 'Inconsistent system with zero determinant and no solution',
    mode: '2x2',
    matrix: [
      [3, -6, 12],
      [1, -2, 7],
      [0, 0, 0],
    ],
  },
  {
    id: '2x2-infinite',
    label: '2x2 Coincident Lines',
    summary: 'Dependent system with infinitely many solutions',
    mode: '2x2',
    matrix: [
      [2, 4, 10],
      [1, 2, 5],
      [0, 0, 0],
    ],
  },
];

const EPS = 1e-9;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function toFractionString(value: number): string {
  if (Math.abs(value) < EPS) return '0';
  if (Math.abs(value - Math.round(value)) < 1e-7) {
    return String(Math.round(value));
  }
  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);
  let bestNum = 1;
  let bestDen = 1;
  let bestErr = Infinity;
  for (let den = 1; den <= 1000; den++) {
    const num = Math.round(absVal * den);
    const err = Math.abs(absVal - num / den);
    if (err < bestErr) {
      bestErr = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-8) break;
    }
  }
  if (bestErr > 1e-5) return value.toFixed(4);
  const div = gcd(bestNum, bestDen);
  const n = bestNum / div;
  const d = bestDen / div;
  return d === 1 ? `${sign}${n}` : `${sign}${n}/${d}`;
}

function fmtNum(n: number): string {
  if (Math.abs(n) < EPS) return '0';
  if (Math.abs(n - Math.round(n)) < 1e-7) return String(Math.round(n));
  return Number(n.toFixed(4)).toString();
}

function det2(a: number[][]): number {
  return a[0][0] * a[1][1] - a[0][1] * a[1][0];
}

function det3(a: number[][]): number {
  return (
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  );
}

function computeRank(mat: number[][], rows: number, cols: number): number {
  const m = mat.slice(0, rows).map((r) => r.slice(0, cols));
  let rank = 0;
  for (let col = 0; col < cols && rank < rows; col++) {
    let pivot = rank;
    for (let r = rank + 1; r < rows; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) {
        pivot = r;
      }
    }
    if (Math.abs(m[pivot][col]) < EPS) continue;
    [m[rank], m[pivot]] = [m[pivot], m[rank]];
    const pv = m[rank][col];
    for (let c = col; c < cols; c++) {
      m[rank][c] /= pv;
    }
    for (let r = 0; r < rows; r++) {
      if (r !== rank && Math.abs(m[r][col]) > EPS) {
        const factor = m[r][col];
        for (let c = col; c < cols; c++) {
          m[r][c] -= factor * m[rank][c];
        }
      }
    }
    rank++;
  }
  return rank;
}

function solveLinearSystem(mode: SystemMode, rawMatrix: number[][]): SolverResult {
  const n = mode === '2x2' ? 2 : 3;
  const coeff = rawMatrix.slice(0, n).map((row) => row.slice(0, n));
  const rhs = rawMatrix.slice(0, n).map((row) => row[n]);
  const aug = rawMatrix.slice(0, n).map((row) => row.slice(0, n + 1));

  const determinant = mode === '2x2' ? det2(coeff) : det3(coeff);
  const rankA = computeRank(coeff, n, n);
  const rankAug = computeRank(aug, n, n + 1);

  const steps: string[] = [];
  const cramersDetail: string[] = [];

  if (mode === '2x2') {
    const [a1, b1, c1] = aug[0];
    const [a2, b2, c2] = aug[1];
    steps.push(`Write augmented system: (${fmtNum(a1)})x + (${fmtNum(b1)})y = ${fmtNum(c1)} and (${fmtNum(a2)})x + (${fmtNum(b2)})y = ${fmtNum(c2)}.`);
    steps.push(`Compute coefficient determinant D = (${fmtNum(a1)})(${fmtNum(b2)}) − (${fmtNum(b1)})(${fmtNum(a2)}) = ${fmtNum(determinant)}.`);

    if (Math.abs(determinant) > EPS) {
      const dx = c1 * b2 - b1 * c2;
      const dy = a1 * c2 - c1 * a2;
      const x = dx / determinant;
      const y = dy / determinant;
      cramersDetail.push(`D = ${fmtNum(determinant)}`);
      cramersDetail.push(`Dx = (${fmtNum(c1)})(${fmtNum(b2)}) − (${fmtNum(b1)})(${fmtNum(c2)}) = ${fmtNum(dx)}`);
      cramersDetail.push(`Dy = (${fmtNum(a1)})(${fmtNum(c2)}) − (${fmtNum(c1)})(${fmtNum(a2)}) = ${fmtNum(dy)}`);
      steps.push(`Eliminate variable or apply Cramer's Rule: x = Dx / D = ${fmtNum(dx)} / ${fmtNum(determinant)} = ${fmtNum(x)}.`);
      steps.push(`Solve for second variable: y = Dy / D = ${fmtNum(dy)} / ${fmtNum(determinant)} = ${fmtNum(y)}.`);
      steps.push(`Verification check: Equation 1 evaluates to ${fmtNum(a1 * x + b1 * y)} (target ${fmtNum(c1)}).`);

      return {
        status: 'Unique Solution',
        determinant,
        solutions: [x, y],
        fractions: [toFractionString(x), toFractionString(y)],
        steps,
        cramersDetail,
        rankA,
        rankAug,
      };
    }

    if (rankA < rankAug) {
      steps.push(`Since D = 0 and rank(A) = ${rankA} < rank([A|b]) = ${rankAug}, the equations represent parallel lines that never intersect.`);
      return {
        status: 'Inconsistent (No Solution)',
        determinant: 0,
        solutions: null,
        fractions: null,
        steps,
        cramersDetail: ['D = 0, Dx or Dy is non-zero → system is inconsistent.'],
        rankA,
        rankAug,
      };
    }

    steps.push(`Since D = 0 and rank(A) = rank([A|b]) = ${rankA}, one equation is a scalar multiple of the other (coincident lines).`);
    return {
      status: 'Infinite Solutions',
      determinant: 0,
      solutions: null,
      fractions: null,
      steps,
      cramersDetail: ['D = 0, Dx = 0, Dy = 0 → dependent system with infinite solutions.'],
      rankA,
      rankAug,
    };
  }

  // 3x3 Gaussian elimination + Cramer's detail
  steps.push(`Compute 3×3 determinant det(A) via cofactor expansion = ${fmtNum(determinant)}.`);
  const work = aug.map((r) => [...r]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(work[r][col]) > Math.abs(work[pivot][col])) pivot = r;
    }
    if (Math.abs(work[pivot][col]) < EPS) continue;
    if (pivot !== col) {
      [work[col], work[pivot]] = [work[pivot], work[col]];
      steps.push(`Swap Row ${col + 1} with Row ${pivot + 1} for numerical pivot stability.`);
    }
    const pv = work[col][col];
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(work[r][col]) > EPS) {
        const factor = work[r][col] / pv;
        for (let c = col; c < 4; c++) {
          work[r][c] -= factor * work[col][c];
        }
        steps.push(`Eliminate column ${col + 1} in Row ${r + 1} using R${r + 1} ← R${r + 1} − (${fmtNum(factor)})·R${col + 1}.`);
      }
    }
  }

  if (Math.abs(determinant) > EPS) {
    const z = work[2][3] / work[2][2];
    const y = (work[1][3] - work[1][2] * z) / work[1][1];
    const x = (work[0][3] - work[0][1] * y - work[0][2] * z) / work[0][0];

    const dxMat = coeff.map((r, i) => [rhs[i], r[1], r[2]]);
    const dyMat = coeff.map((r, i) => [r[0], rhs[i], r[2]]);
    const dzMat = coeff.map((r, i) => [r[0], r[1], rhs[i]]);
    cramersDetail.push(`D = ${fmtNum(determinant)}`);
    cramersDetail.push(`Dx = ${fmtNum(det3(dxMat))}, Dy = ${fmtNum(det3(dyMat))}, Dz = ${fmtNum(det3(dzMat))}`);

    steps.push(`Back-substitute from bottom row: z = ${fmtNum(z)}, y = ${fmtNum(y)}, x = ${fmtNum(x)}.`);
    steps.push(`Verification: Eq 1 = ${fmtNum(aug[0][0] * x + aug[0][1] * y + aug[0][2] * z)} (target ${fmtNum(aug[0][3])}).`);

    return {
      status: 'Unique Solution',
      determinant,
      solutions: [x, y, z],
      fractions: [toFractionString(x), toFractionString(y), toFractionString(z)],
      steps,
      cramersDetail,
      rankA,
      rankAug,
    };
  }

  if (rankA < rankAug) {
    steps.push(`Rank(A) = ${rankA} is less than Rank([A|b]) = ${rankAug}; elimination leaves a 0 = non-zero contradiction row.`);
    return {
      status: 'Inconsistent (No Solution)',
      determinant: 0,
      solutions: null,
      fractions: null,
      steps,
      cramersDetail: ['D = 0 and Rank(A) < Rank([A|b]) → No solution exists.'],
      rankA,
      rankAug,
    };
  }

  steps.push(`Rank(A) = Rank([A|b]) = ${rankA} < 3; at least one free parameter exists, yielding infinitely many solutions.`);
  return {
    status: 'Infinite Solutions',
    determinant: 0,
    solutions: null,
    fractions: null,
    steps,
    cramersDetail: ['D = 0 and Rank(A) = Rank([A|b]) < 3 → Infinitely many solutions.'],
    rankA,
    rankAug,
  };
}

export default function SimultaneousEquationsCalculator() {
  const [activePreset, setActivePreset] = useState<string>('2x2-unique');
  const [mode, setMode] = useState<SystemMode>('2x2');
  const [matrix, setMatrix] = useState<number[][]>(PRESETS[0].matrix);

  const applyPreset = (preset: EquationPreset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setMatrix(preset.matrix.map((row) => [...row]));
  };

  const switchMode = (nextMode: SystemMode) => {
    setActivePreset('custom');
    setMode(nextMode);
    if (nextMode === '2x2') {
      setMatrix([
        [matrix[0]?.[0] ?? 2, matrix[0]?.[1] ?? 3, matrix[0]?.[2] ?? 13],
        [matrix[1]?.[0] ?? 4, matrix[1]?.[1] ?? -1, matrix[1]?.[2] ?? 5],
        [0, 0, 0],
      ]);
    } else {
      setMatrix([
        [1, 1, 1, 4],
        [2, -1, 3, 14],
        [3, 2, -1, 1],
      ]);
    }
  };

  const updateCell = (rowIdx: number, colIdx: number, raw: string) => {
    setActivePreset('custom');
    const val = raw === '' || raw === '-' ? 0 : Number(raw) || 0;
    setMatrix((prev) =>
      prev.map((row, r) =>
        r === rowIdx ? row.map((cell, c) => (c === colIdx ? val : cell)) : row
      )
    );
  };

  const result = useMemo(() => solveLinearSystem(mode, matrix), [mode, matrix]);

  const varLabels = mode === '2x2' ? ['x', 'y'] : ['x', 'y', 'z'];
  const rowCount = mode === '2x2' ? 2 : 3;

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              2x2 & 3x3 Simultaneous Linear Equation Solver
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter coefficients for each equation to compute exact fractions, decimals, determinant checks, and step-by-step elimination.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(['2x2', '3x3'] as SystemMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m === '2x2' ? '2 Variables (2×2)' : '3 Variables (3×3)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Equation Presets</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((preset) => {
              const isSelected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">{preset.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] line-clamp-1 ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.summary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="text-xs font-semibold text-slate-700">
              Coefficient Matrix ({mode === '2x2' ? 'aᵢx + bᵢy = cᵢ' : 'aᵢx + bᵢy + cᵢz = dᵢ'})
            </div>
            <div className="space-y-3">
              {Array.from({ length: rowCount }).map((_, rIdx) => (
                <div
                  key={rIdx}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                >
                  <span className="w-8 text-xs font-semibold text-slate-500">Eq {rIdx + 1}:</span>
                  {varLabels.map((vLabel, cIdx) => (
                    <React.Fragment key={vLabel}>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="any"
                          aria-label={`Equation ${rIdx + 1} coefficient for ${vLabel}`}
                          value={matrix[rIdx]?.[cIdx] ?? 0}
                          onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                          className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <span className="text-sm font-mono font-semibold text-slate-700">
                          {vLabel}
                        </span>
                      </div>
                      {cIdx < varLabels.length - 1 && (
                        <span className="text-sm font-medium text-slate-400">+</span>
                      )}
                    </React.Fragment>
                  ))}
                  <span className="text-sm font-semibold text-slate-500">=</span>
                  <input
                    type="number"
                    step="any"
                    aria-label={`Equation ${rIdx + 1} constant`}
                    value={matrix[rIdx]?.[rowCount] ?? 0}
                    onChange={(e) => updateCell(rIdx, rowCount, e.target.value)}
                    className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-800">
                Cramer's Rule & Matrix Diagnostics
              </div>
              <div className="mt-2 space-y-1 font-mono text-xs text-slate-700 tabular-nums">
                {result.cramersDetail.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
                <div>
                  Rank(A) = {result.rankA} · Rank([A|b]) = {result.rankAug}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">System Consistency Status</div>
                  <div
                    className={`mt-1 text-xl font-bold ${
                      result.status === 'Unique Solution'
                        ? 'text-emerald-700'
                        : result.status === 'Infinite Solutions'
                        ? 'text-sky-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {result.status}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Determinant det(A)</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
                    {fmtNum(result.determinant)}
                  </div>
                </div>
              </div>

              {result.solutions && result.fractions ? (
                <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                  {varLabels.map((vLabel, idx) => (
                    <div key={vLabel}>
                      <div className="text-xs text-slate-500">Variable {vLabel}</div>
                      <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                        {result.fractions![idx]}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500">
                        ≈ {fmtNum(result.solutions![idx])}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 border-b border-slate-200 pb-5 text-sm text-slate-700">
                  {result.status === 'Inconsistent (No Solution)'
                    ? 'The equations contradict each other geometrically (parallel planes or lines with distinct intercepts). No set of variable values satisfies all equations simultaneously.'
                    : 'The equations are linearly dependent (coincident lines or planes). Infinitely many ordered pairs or triples satisfy the system.'}
                </div>
              )}

              <div className="mt-5">
                <div className="mb-2.5 text-xs font-semibold text-slate-800">
                  Step-by-Step Solution Trace
                </div>
                <ol className="space-y-2 text-xs text-slate-700">
                  {result.steps.map((step, index) => (
                    <li key={index} className="flex gap-2.5">
                      <span className="font-mono font-semibold text-slate-400 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-mono leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Does a Simultaneous Equations Calculator Solve Linear Systems?
          </h2>
          <p className="text-base text-slate-700">
            A simultaneous equations calculator finds the shared values of unknown variables (x, y,
            and z) that satisfy two or more linear equations at the exact same time. It evaluates the
            coefficient determinant to test whether a unique intersection exists, then uses Cramer's
            rule or Gaussian elimination with back-substitution to return exact fractions, decimal
            values, and rank diagnostics.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            2×2 System: x = (c₁b₂ − b₁c₂) / (a₁b₂ − b₁a₂) , y = (a₁c₂ − c₁a₂) / (a₁b₂ − b₁a₂) |
            Unique solution iff det(A) ≠ 0
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Step-by-Step Methods: Elimination, Substitution & Cramer's Rule
          </h2>
          <p>
            Every linear system of two or three equations can be solved through three equivalent
            algebraic frameworks. Understanding what our{' '}
            <strong>simultaneous equations calculator</strong> executes under the hood helps you
            verify homework, engineering mesh circuits, and supply-demand equilibrium models.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Determinant & Consistency Classification (Rank Test)
          </h3>
          <p>
            Before solving for variables, the solver constructs the coefficient matrix A and the
            augmented matrix [A|b]. If the determinant det(A) is non-zero, the lines (in 2D) or
            planes (in 3D) intersect at exactly one unique point. When det(A) equals zero, the
            Rouché–Capelli rank theorem distinguishes the two degenerate cases: if Rank(A) equals
            Rank([A|b]), the equations overlap with infinitely many solutions; if Rank(A) is strictly
            less than Rank([A|b]), an algebraic contradiction (such as 0 = 5) proves there is no
            solution.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Gaussian Elimination with Partial Pivoting (Best for 3×3 Systems)
          </h3>
          <p>
            For three-variable systems, Gaussian elimination selects the largest absolute pivot in
            each column to minimize floating-point rounding drift, then subtracts multiples of the
            pivot row from rows below it until the matrix becomes upper triangular. Once the bottom
            equation contains only z, back-substitution solves z, substitutes it upward to find y,
            and finally resolves x.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Cramer's Rule & Exact Rational Fraction Conversion
          </h3>
          <p>
            Cramer's rule replaces each column of the coefficient matrix with the right-hand-side
            constants to form Dₓ, Dᵧ, and D_z, dividing each by the main determinant D. Because raw
            floating-point division can obscure clean rational answers like 7/3, this calculator runs
            a continued-fraction rationalizer to present both exact simplified fractions and
            four-decimal approximations.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Simultaneous Equations Examples
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Unique 2×2 System (2x + 3y = 13 and 4x − y = 5)
          </h3>
          <p>
            First compute the determinant D = (2)(−1) − (3)(4) = −2 − 12 = −14. Since D ≠ 0, a
            unique intersection exists. Next compute Dₓ = (13)(−1) − (3)(5) = −13 − 15 = −28, so x
            = −28 / −14 = 2. Compute Dᵧ = (2)(5) − (13)(4) = 10 − 52 = −42, giving y = −42 / −14 =
            3. Substituting back confirms 2(2) + 3(3) = 13 and 4(2) − 3 = 5.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: 3×3 Engineering Circuit Mesh (x + y + z = 4, 2x − y + 3z = 14, 3x + 2y − z = 1)
          </h3>
          <p>
            Subtracting 2×Row 1 from Row 2 eliminates x and produces −3y + z = 6. Subtracting 3×Row
            1 from Row 3 produces −y − 4z = −11. Multiplying the second reduced equation by 3 and
            subtracting from the first eliminates y: 13z = 39, which immediately yields z = 3.
            Back-substituting z = 3 into −3y + 3 = 6 gives y = −1, and x + (−1) + 3 = 4 yields x = 2.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Inconsistent Parallel System (3x − 6y = 12 and x − 2y = 7)
          </h3>
          <p>
            Here D = (3)(−2) − (−6)(1) = −6 + 6 = 0. Multiplying the second equation by 3 produces
            3x − 6y = 21, which contradicts 3x − 6y = 12. Geometrically, both lines share the exact
            same slope (1/2) but have different y-intercepts (−2 vs. −3.5). Because Rank(A) = 1 and
            Rank([A|b]) = 2, the calculator flags the system as Inconsistent (No Solution).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Linear System Classification & Method Comparison Table
          </h2>
          <p>
            Use the reference table below to diagnose any 2×2 or 3×3 linear system from its
            determinant and matrix ranks, and choose the fastest manual verification method.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Condition</th>
                  <th className="px-4 py-3">Matrix Rank Test</th>
                  <th className="px-4 py-3">2D / 3D Geometry</th>
                  <th className="px-4 py-3">Solution Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-mono font-semibold text-emerald-700">det(A) ≠ 0</td>
                  <td className="px-4 py-3 font-mono">Rank(A) = Rank([A|b]) = n</td>
                  <td className="px-4 py-3">Lines or planes meet at one point</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">Exactly 1 Unique</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono font-semibold text-sky-700">det(A) = 0</td>
                  <td className="px-4 py-3 font-mono">Rank(A) = Rank([A|b]) &lt; n</td>
                  <td className="px-4 py-3">Coincident lines or intersecting line of planes</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">Infinitely Many</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono font-semibold text-rose-700">det(A) = 0</td>
                  <td className="px-4 py-3 font-mono">Rank(A) &lt; Rank([A|b])</td>
                  <td className="px-4 py-3">Parallel lines or non-intersecting planes</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">0 (Inconsistent)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Algebra Mistakes & Verification Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Always Align Equations into Standard Form First
          </h3>
          <p>
            Before entering coefficients into any simultaneous equations calculator, rewrite every
            equation in standard form ax + by = c with variables in the left-hand column order and
            constants isolated on the right. Entering an equation written as y = 2x − 5 directly as
            (1, 2, −5) flips the sign of x; rearranged properly, it is −2x + 1y = −5.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Include Zero Coefficients for Missing Variables
          </h3>
          <p>
            In 3×3 systems, one equation often omits a variable, such as 2x + z = 9. You must enter 0
            in the y coefficient box rather than shifting z left into the y column. Preserving
            positional columns ensures the matrix determinant and Cramer's numerators correspond to
            the right unknowns.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Verify by Plugging Solutions into All Original Equations
          </h3>
          <p>
            Checking only the first equation can miss arithmetic errors made during elimination.
            Always substitute your solved (x, y, z) tuple into every original equation simultaneously
            to confirm zero residual error across the entire system.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About Simultaneous Equations
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. When should I use substitution versus elimination to solve simultaneous equations?
            </h3>
            <p className="mt-1 text-sm">
              Substitution is fastest when one variable already has a coefficient of 1 or −1, making
              it trivial to isolate. Elimination (or matrix row reduction) is cleaner and less
              error-prone when all coefficients are integers different from 1, or when solving 3×3
              and larger systems where repeated substitution creates messy fractions early on.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. What does a determinant of zero mean in a simultaneous equations calculator?
            </h3>
            <p className="mt-1 text-sm">
              A determinant of zero indicates that the coefficient rows are linearly dependent—one
              row is a linear combination of the others. When det(A) = 0, Cramer's rule cannot
              divide by zero, and the system has either no solution (parallel, inconsistent
              equations) or infinitely many solutions (redundant, dependent equations).
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Can this calculator solve equations with decimals or negative coefficients?
            </h3>
            <p className="mt-1 text-sm">
              Yes. Both integer and decimal coefficients—positive, negative, or zero—are supported in
              both 2×2 and 3×3 modes. The solver uses double-precision arithmetic with partial
              pivoting to avoid division-by-zero instability and displays simplified rational
              fractions whenever the underlying answer is an exact ratio.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. How do I enter an equation like y = 3x + 4 into the 2×2 solver?
            </h3>
            <p className="mt-1 text-sm">
              Move the variable term to the left side so the equation matches ax + by = c.
              Subtracting 3x from both sides of y = 3x + 4 gives −3x + 1y = 4. Enter −3 for the x
              coefficient, 1 for the y coefficient, and 4 for the constant on the right.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Why are there infinitely many solutions instead of just one?
            </h3>
            <p className="mt-1 text-sm">
              Infinitely many solutions occur when two equations represent the exact same line (such
              as x + 2y = 5 and 2x + 4y = 10), or when three planes intersect along a common line.
              Because every point along that shared line satisfies all equations, there is no
              single isolated coordinate pair.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Does Cramer's rule work for 3×3 simultaneous equations too?
            </h3>
            <p className="mt-1 text-sm">
              Yes. For 3×3 systems with a non-zero determinant, x = Dₓ/D, y = Dᵧ/D, and z = D_z/D
              produce the exact same unique solution as Gaussian elimination. While Gaussian
              elimination is computationally faster for computers on larger matrices, Cramer's rule is
              excellent for verifying individual variable values independently.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. What real-world problems use 2×2 and 3×3 simultaneous equations?
            </h3>
            <p className="mt-1 text-sm">
              Simultaneous linear equations appear everywhere: Kirchhoff's voltage and current laws
              in electrical engineering, static force equilibrium in structural trusses, market
              supply-and-demand price clearing in economics, chemical stoichiometry balancing, and
              portfolio allocation constraints in finance.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
