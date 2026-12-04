import React, { useMemo, useState } from 'react';

type SystemSize = 2 | 3;

interface EquationPreset {
  id: string;
  label: string;
  size: SystemSize;
  matrix: number[][];
}

const PRESETS: EquationPreset[] = [
  {
    id: '2x2-clean',
    label: '2×2 Integer System',
    size: 2,
    matrix: [
      [2, 3, 13],
      [5, -1, 7],
    ],
  },
  {
    id: '2x2-fraction',
    label: '2×2 Fraction System',
    size: 2,
    matrix: [
      [3, 4, 10],
      [2, -5, 1],
    ],
  },
  {
    id: '3x3-unique',
    label: '3×3 Unique System',
    size: 3,
    matrix: [
      [1, 1, 1, 6],
      [2, -1, 3, 9],
      [-1, 2, 1, 6],
    ],
  },
  {
    id: '2x2-parallel',
    label: '2×2 Parallel (No Solution)',
    size: 2,
    matrix: [
      [2, -4, 6],
      [1, -2, 5],
    ],
  },
];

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

function toFractionString(value: number, maxDen = 10000): string {
  if (!Number.isFinite(value)) return 'NaN';
  if (Math.abs(value) < 1e-10) return '0';
  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);
  if (Math.abs(absVal - Math.round(absVal)) < 1e-9) {
    return `${sign}${Math.round(absVal)}`;
  }

  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = absVal;
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(b);
    const auxH = h1;
    h1 = a * h1 + h2;
    h2 = auxH;
    const auxK = k1;
    k1 = a * k1 + k2;
    k2 = auxK;
    if (k1 > maxDen) {
      return `${value.toFixed(6).replace(/\.?0+$/, '')}`;
    }
    const approx = h1 / k1;
    if (Math.abs(absVal - approx) < 1e-9) {
      const divisor = gcd(h1, k1);
      return `${sign}${h1 / divisor}/${k1 / divisor}`;
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return `${value.toFixed(6).replace(/\.?0+$/, '')}`;
}

function formatNum(v: number): string {
  if (Math.abs(v) < 1e-10) return '0';
  return Number(v.toFixed(6)).toString();
}

function formatEquation(row: number[], vars: string[]): string {
  const n = vars.length;
  const parts: string[] = [];
  for (let j = 0; j < n; j++) {
    const coef = row[j];
    const absC = Math.abs(coef);
    const signStr = coef < 0 ? '-' : '+';
    const coefStr = Math.abs(absC - 1) < 1e-9 ? '' : formatNum(absC);
    if (j === 0) {
      parts.push(`${coef < 0 ? '-' : ''}${coefStr}${vars[j]}`);
    } else {
      parts.push(`${signStr} ${coefStr}${vars[j]}`);
    }
  }
  return `${parts.join(' ')} = ${formatNum(row[n])}`;
}

function determinant(mat: number[][]): number {
  const n = mat.length;
  if (n === 2) {
    return mat[0][0] * mat[1][1] - mat[0][1] * mat[1][0];
  }
  if (n === 3) {
    return (
      mat[0][0] * (mat[1][1] * mat[2][2] - mat[1][2] * mat[2][1]) -
      mat[0][1] * (mat[1][0] * mat[2][2] - mat[1][2] * mat[2][0]) +
      mat[0][2] * (mat[1][0] * mat[2][1] - mat[1][1] * mat[2][0])
    );
  }
  return 0;
}

export default function SimultaneousEquationsCalculator() {
  const [activePresetId, setActivePresetId] = useState<string>('2x2-clean');
  const [size, setSize] = useState<SystemSize>(2);
  const [matrix, setMatrix] = useState<number[][]>([
    [2, 3, 13],
    [5, -1, 7],
  ]);
  const [copied, setCopied] = useState<boolean>(false);

  const handleSizeChange = (newSize: SystemSize) => {
    setSize(newSize);
    if (newSize === 2) {
      setActivePresetId('2x2-clean');
      setMatrix([
        [2, 3, 13],
        [5, -1, 7],
      ]);
    } else {
      setActivePresetId('3x3-unique');
      setMatrix([
        [1, 1, 1, 6],
        [2, -1, 3, 9],
        [-1, 2, 1, 6],
      ]);
    }
  };

  const applyPreset = (preset: EquationPreset) => {
    setActivePresetId(preset.id);
    setSize(preset.size);
    setMatrix(preset.matrix.map((r) => [...r]));
  };

  const handleReset = () => {
    applyPreset(PRESETS[0]);
    setCopied(false);
  };

  const updateCell = (r: number, c: number, raw: string) => {
    setActivePresetId('custom');
    const val = raw === '' || raw === '-' ? 0 : Number(raw);
    const safeVal = Number.isFinite(val) ? val : 0;
    setMatrix((prev) =>
      prev.map((row, rIdx) => (rIdx === r ? row.map((cell, cIdx) => (cIdx === c ? safeVal : cell)) : row))
    );
  };

  const solution = useMemo(() => {
    const n = size;
    const vars = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const coeffMatrix = matrix.slice(0, n).map((r) => r.slice(0, n));
    const detA = determinant(coeffMatrix);

    const aug = matrix.slice(0, n).map((r) => r.slice(0, n + 1));
    const steps: { title: string; detail: string; snapshot: string[] }[] = [];

    steps.push({
      title: 'Step 1: Initial System & Coefficient Determinant',
      detail: `Solving ${n} linear equations in ${vars.join(', ')}. Determinant det(A) = ${formatNum(detA)}.`,
      snapshot: aug.map((row) => formatEquation(row, vars)),
    });

    let pivotRow = 0;
    const pivotCols: number[] = [];

    for (let col = 0; col < n && pivotRow < n; col++) {
      let bestRow = pivotRow;
      let maxVal = Math.abs(aug[pivotRow][col]);
      for (let r = pivotRow + 1; r < n; r++) {
        if (Math.abs(aug[r][col]) > maxVal) {
          maxVal = Math.abs(aug[r][col]);
          bestRow = r;
        }
      }

      if (maxVal < 1e-10) continue;

      if (bestRow !== pivotRow) {
        const temp = aug[pivotRow];
        aug[pivotRow] = aug[bestRow];
        aug[bestRow] = temp;
        steps.push({
          title: `Swap Row ${pivotRow + 1} and Row ${bestRow + 1}`,
          detail: `Selected largest pivot in column ${vars[col]} for numerical accuracy.`,
          snapshot: aug.map((row) => formatEquation(row, vars)),
        });
      }

      const pivotVal = aug[pivotRow][col];
      if (Math.abs(pivotVal - 1) > 1e-10) {
        for (let c = col; c <= n; c++) {
          aug[pivotRow][c] /= pivotVal;
        }
        steps.push({
          title: `Divide Row ${pivotRow + 1} by ${formatNum(pivotVal)}`,
          detail: `Normalizes the leading coefficient of ${vars[col]} to 1.`,
          snapshot: aug.map((row) => formatEquation(row, vars)),
        });
      }

      let eliminatedAny = false;
      for (let r = 0; r < n; r++) {
        if (r === pivotRow) continue;
        const factor = aug[r][col];
        if (Math.abs(factor) > 1e-10) {
          for (let c = col; c <= n; c++) {
            aug[r][c] -= factor * aug[pivotRow][c];
          }
          eliminatedAny = true;
        }
      }

      if (eliminatedAny) {
        steps.push({
          title: `Eliminate ${vars[col]} from remaining equations`,
          detail: `Subtracted multiples of Row ${pivotRow + 1} to isolate ${vars[col]}.`,
          snapshot: aug.map((row) => formatEquation(row, vars)),
        });
      }

      pivotCols.push(col);
      pivotRow++;
    }

    let inconsistent = false;
    for (let r = 0; r < n; r++) {
      const allZeroCoeff = aug[r].slice(0, n).every((v) => Math.abs(v) < 1e-9);
      if (allZeroCoeff && Math.abs(aug[r][n]) > 1e-9) {
        inconsistent = true;
        break;
      }
    }

    if (inconsistent) {
      return {
        status: 'inconsistent' as const,
        detA,
        vars,
        values: [] as number[],
        shares: [] as number[],
        steps,
        checks: [] as { eq: string; lhs: number; rhs: number }[],
      };
    }

    if (pivotCols.length < n) {
      return {
        status: 'infinite' as const,
        detA,
        vars,
        values: [] as number[],
        shares: [] as number[],
        steps,
        checks: [] as { eq: string; lhs: number; rhs: number }[],
      };
    }

    const values = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      values[i] = aug[i][n];
    }

    const totalMag = values.reduce((acc, v) => acc + Math.abs(v), 0);
    const shares = values.map((v) => (totalMag > 1e-9 ? (Math.abs(v) / totalMag) * 100 : 100 / n));

    const checks = matrix.slice(0, n).map((row) => {
      const lhs = row.slice(0, n).reduce((acc, coef, idx) => acc + coef * values[idx], 0);
      return {
        eq: formatEquation(row, vars),
        lhs,
        rhs: row[n],
      };
    });

    return {
      status: 'unique' as const,
      detA,
      vars,
      values,
      shares,
      steps,
      checks,
    };
  }, [matrix, size]);

  const varLabels = size === 2 ? ['x', 'y'] : ['x', 'y', 'z'];

  const handleCopySummary = async () => {
    const eqLines = matrix.slice(0, size).map((r) => formatEquation(r, varLabels));
    const solLine =
      solution.status === 'unique'
        ? solution.vars
            .map((v, i) => `${v} = ${toFractionString(solution.values[i])} (${formatNum(solution.values[i])})`)
            .join(', ')
        : solution.status === 'infinite'
        ? 'Infinitely many solutions (dependent system)'
        : 'No solution (inconsistent parallel system)';

    const summary = [
      `Simultaneous Equations Solver (${size}×${size})`,
      ...eqLines,
      `Determinant det(A): ${formatNum(solution.detA)}`,
      `Result: ${solLine}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const barColors = ['bg-slate-800', 'bg-blue-600', 'bg-emerald-600'];

  return (
    <section className="w-full max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Linear Algebra Solver · 2×2 &amp; 3×3 Gaussian Elimination
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Simultaneous Equations Calculator
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleSizeChange(2)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                size === 2 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2×2 System
            </button>
            <button
              type="button"
              onClick={() => handleSizeChange(3)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                size === 3 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3×3 System
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SXO: One-Click Scenario Presets Bar */}
      <div className="mt-6">
        <span className="block text-xs font-semibold text-slate-700 mb-2">
          One-Click Equation System Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activePresetId === p.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Matrix Inputs */}
        <div className="lg:col-span-6 space-y-5">
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-700">
                Enter Coefficients &amp; Constants
              </p>
              <span className="text-[11px] font-mono text-slate-500">ax + by = c</span>
            </div>
            <div className="space-y-3">
              {Array.from({ length: size }).map((_, rIdx) => (
                <div key={rIdx} className="flex flex-wrap items-center gap-2">
                  <span className="w-7 text-xs font-mono text-slate-500">E{rIdx + 1}:</span>
                  {varLabels.map((vName, cIdx) => (
                    <React.Fragment key={vName}>
                      <div className="flex items-center border border-slate-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-600">
                        <input
                          type="number"
                          step="any"
                          aria-label={`Equation ${rIdx + 1} coefficient for ${vName}`}
                          value={matrix[rIdx]?.[cIdx] ?? 0}
                          onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                          className="w-14 sm:w-16 px-2 py-2 text-sm font-mono tabular-nums text-center bg-transparent focus:outline-none"
                        />
                        <span className="pr-2 text-xs font-mono font-semibold text-slate-500 select-none">
                          {vName}
                        </span>
                      </div>
                      {cIdx < size - 1 && <span className="text-sm font-mono text-slate-500">+</span>}
                    </React.Fragment>
                  ))}
                  <span className="text-sm font-mono text-slate-500">=</span>
                  <input
                    type="number"
                    step="any"
                    aria-label={`Equation ${rIdx + 1} constant`}
                    value={matrix[rIdx]?.[size] ?? 0}
                    onChange={(e) => updateCell(rIdx, size, e.target.value)}
                    className="w-16 sm:w-18 px-2 py-2 text-sm font-mono tabular-nums text-center bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Supports positive, negative, and decimal coefficients. Fractional exact answers compute automatically.
            </p>
          </div>

          {/* Substitution Check Table */}
          {solution.status === 'unique' && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                Verification Check (LHS = RHS)
              </div>
              <table className="w-full text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-3 text-left font-medium">Equation</th>
                    <th className="py-2 px-3 text-right font-medium">LHS</th>
                    <th className="py-2 px-3 text-right font-medium">RHS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {solution.checks.map((chk, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 text-slate-800">{chk.eq}</td>
                      <td className="py-2 px-3 text-right text-emerald-700">{formatNum(chk.lhs)}</td>
                      <td className="py-2 px-3 text-right text-slate-900">{formatNum(chk.rhs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Hero Card, Mini-Cards, Visual Split, Step Trace, Actions */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Result Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <p className="text-xs font-medium text-slate-300">
              {solution.status === 'unique'
                ? `Unique ${size}×${size} Solution Found`
                : solution.status === 'infinite'
                ? 'Dependent System · Infinitely Many Solutions'
                : 'Inconsistent System · No Solution'}
            </p>
            {solution.status === 'unique' ? (
              <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight">
                {solution.vars.map((v, i) => `${v} = ${toFractionString(solution.values[i])}`).join(' ,  ')}
              </div>
            ) : (
              <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-amber-300">
                {solution.status === 'infinite' ? '∞ Solutions' : '∅ Empty Set'}
              </div>
            )}
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              Determinant det(A) = {formatNum(solution.detA)} ·{' '}
              {solution.status === 'unique' ? 'Invertible non-singular matrix' : 'Singular matrix (det = 0)'}
            </p>
          </div>

          {/* Secondary Metric Mini-Cards */}
          <div className={`grid gap-3 ${size === 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
            {solution.status === 'unique' ? (
              solution.vars.map((v, idx) => (
                <div key={v} className="border border-slate-200 bg-slate-50 rounded-lg p-3">
                  <span className="block text-[11px] font-medium text-slate-500">Variable {v}</span>
                  <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                    {toFractionString(solution.values[idx])}
                  </span>
                  <span className="block text-[11px] font-mono tabular-nums text-slate-500">
                    ({formatNum(solution.values[idx])})
                  </span>
                </div>
              ))
            ) : (
              <div className="col-span-2 border border-slate-200 bg-slate-50 rounded-lg p-3">
                <span className="block text-[11px] font-medium text-slate-500">System Classification</span>
                <span className="mt-1 block text-sm font-bold text-slate-900">
                  {solution.status === 'infinite' ? 'Coincident / Dependent' : 'Parallel / Inconsistent'}
                </span>
              </div>
            )}
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Determinant</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatNum(solution.detA)}
              </span>
            </div>
          </div>

          {/* Visual Magnitude Split Bar */}
          {solution.status === 'unique' && (
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
                <span>Relative Solution Magnitude Split</span>
                <span className="font-mono tabular-nums text-slate-500">∑|var|</span>
              </div>
              <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                {solution.vars.map((v, idx) => (
                  <div
                    key={v}
                    style={{ width: `${solution.shares[idx]}%` }}
                    className={`${barColors[idx % barColors.length]} h-full transition-all duration-200`}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                {solution.vars.map((v, idx) => (
                  <div key={v} className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-xs ${barColors[idx % barColors.length]} inline-block`} />
                    <span className="text-slate-700 font-mono">
                      |{v}|: {solution.shares[idx].toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step-by-Step Elimination Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <span className="block text-xs font-semibold text-slate-800 mb-2.5">
              Step-by-Step Gaussian Elimination Trace
            </span>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {solution.steps.map((step, idx) => (
                <div key={idx} className="pb-2.5 border-b border-slate-200 last:border-0 last:pb-0">
                  <p className="text-xs font-semibold text-slate-800">{step.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{step.detail}</p>
                  <div className="mt-1.5 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-800 space-y-0.5 tabular-nums">
                    {step.snapshot.map((line, lIdx) => (
                      <div key={lIdx}>{line}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 min-w-[160px] px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? 'Copied Summary!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset Inputs
            </button>
          </div>
        </div>
      </div>

      {/* AEO, GEO & AIO Content */}
      <div className="mt-10 pt-8 border-t border-slate-200 space-y-8">
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Quick Answer &amp; Formula: Solving Simultaneous Equations
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            Simultaneous equations are solved by finding variable values that satisfy every linear equation at the same
            time. Using Gaussian elimination with partial pivoting, the solver reduces the augmented matrix [A | b] to
            reduced row-echelon form, yielding exact fractions and decimals whenever det(A) is non-zero.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula (2×2 Cramer&apos;s Rule): x = (c₁b₂ − c₂b₁) / (a₁b₂ − a₂b₁),  y = (a₁c₂ − a₂c₁) / (a₁b₂ − a₂b₁)
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Reference &amp; Scenario Comparison: Linear System Classifications
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">System Type</th>
                  <th className="py-3 px-4 font-semibold">Determinant det(A)</th>
                  <th className="py-3 px-4 font-semibold">Geometric Meaning</th>
                  <th className="py-3 px-4 font-semibold">Solution Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Independent System</td>
                  <td className="py-2.5 px-4 font-mono">det(A) ≠ 0</td>
                  <td className="py-2.5 px-4">Lines or planes cross at one point</td>
                  <td className="py-2.5 px-4">1 unique solution</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Inconsistent System</td>
                  <td className="py-2.5 px-4 font-mono">det(A) = 0 (0 = k)</td>
                  <td className="py-2.5 px-4">Parallel lines or non-meeting planes</td>
                  <td className="py-2.5 px-4">0 solutions</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Dependent System</td>
                  <td className="py-2.5 px-4 font-mono">det(A) = 0 (0 = 0)</td>
                  <td className="py-2.5 px-4">Coincident lines or shared line of planes</td>
                  <td className="py-2.5 px-4">Infinitely many</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Gaussian Elimination</td>
                  <td className="py-2.5 px-4 font-mono">2×2 &amp; 3×3 RREF</td>
                  <td className="py-2.5 px-4">Sequential row operations on [A | b]</td>
                  <td className="py-2.5 px-4">Exact classification</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Simultaneous Equations Calculator FAQs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What is the fastest method to solve 2×2 simultaneous equations?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Elimination and Cramer&apos;s rule are fastest for two unknowns. Scale equations so one variable has
                opposite coefficients, add them to cancel that variable, solve for the remaining unknown, and substitute
                back into either original equation to verify both values.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                Why does the solver display both fractions and decimal values?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Algebra coursework and engineering proofs usually require exact rational fractions such as 54/23 rather
                than rounded decimals. This calculator uses continued-fraction conversion so you can read both exact
                ratios and decimal approximations immediately.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What happens when the coefficient determinant equals zero?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                When det(A) equals zero, the coefficient matrix cannot be inverted because the equations are linearly
                dependent. The system either has no solution—when lines are parallel—or infinitely many solutions when
                equations overlap along the same line or plane.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How does Gaussian elimination handle zero coefficients in 3×3 systems?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Partial pivoting inspects the remaining rows in the active column and swaps the largest absolute value
                into the pivot position. This prevents division by zero whenever an equation omits a variable and keeps
                floating-point rounding errors minimal.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How can I verify that my simultaneous equations answer is correct?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Substitute the calculated x, y, and z values back into every original equation. If the evaluated
                left-hand side matches each right-hand constant across all rows—as shown in our LHS = RHS verification
                table—the solution is mathematically verified.
              </p>
            </div>
          </div>
        </div>

        {/* Key Assumptions & Verification Note */}
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 text-xs text-slate-600 leading-relaxed space-y-1.5">
          <p className="font-semibold text-slate-800">
            Key Assumptions, Rules &amp; Official Verification Note
          </p>
          <p>
            All computations run client-side in IEEE-754 double precision using Reduced Row-Echelon Form (RREF)
            Gaussian elimination with a 1e-10 singularity tolerance. Non-linear systems (quadratic or trigonometric terms)
            are outside linear solver scope.
          </p>
        </div>
      </div>
    </section>
  );
}
