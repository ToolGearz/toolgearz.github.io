import { useState, useMemo } from 'react';

type MatrixDim = '2x2' | '2x3' | '3x3' | '3x4';

interface StepSnapshot {
  operation: string;
  matrix: number[][];
}

interface PresetScenario {
  label: string;
  dim: MatrixDim;
  values: string[][];
}

const DIM_CONFIG: Record<MatrixDim, { rows: number; cols: number; label: string }> = {
  '2x2': { rows: 2, cols: 2, label: '2 × 2' },
  '2x3': { rows: 2, cols: 3, label: '2 × 3' },
  '3x3': { rows: 3, cols: 3, label: '3 × 3' },
  '3x4': { rows: 3, cols: 4, label: '3 × 4' },
};

const PRESETS: PresetScenario[] = [
  {
    label: '3×4 Unique System',
    dim: '3x4',
    values: [
      ['2', '1', '-1', '8'],
      ['-3', '-1', '2', '-11'],
      ['-2', '1', '2', '-3'],
    ],
  },
  {
    label: '3×3 Invertible (Rank 3)',
    dim: '3x3',
    values: [
      ['1', '2', '-1'],
      ['2', '5', '1'],
      ['-1', '1', '4'],
    ],
  },
  {
    label: '2×3 Dependent System',
    dim: '2x3',
    values: [
      ['1', '2', '4'],
      ['2', '4', '8'],
    ],
  },
  {
    label: '3×4 Rank-Deficient',
    dim: '3x4',
    values: [
      ['1', '2', '-1', '3'],
      ['2', '4', '-2', '6'],
      ['-1', '-2', '1', '5'],
    ],
  },
];

const BUILD_PROMPT = `Build a single-file React + TypeScript component named ReducedEchelonFormCalculator.tsx using Tailwind CSS and React hooks (useState, useMemo) with zero external local imports.

Requirements:
1. Matrix Size Selector & Presets: Support 2×2, 2×3, 3×3, and 3×4 editable matrix grids with 4 one-click presets (3×4 Unique System, 3×3 Invertible, 2×3 Dependent System, 3×4 Rank-Deficient) and a Reset button.
2. Gauss-Jordan Elimination Engine:
   - Run full Reduced Row Echelon Form (RREF) reduction using partial pivoting for numerical stability.
   - Normalize floating-point noise below 1e-10 to zero, scale each pivot row so the leading entry equals 1, and eliminate all entries above and below each pivot.
   - Record every elementary row operation (row swap, row scaling, row replacement) alongside snapshot matrices.
   - Compute Pivot Columns (1-indexed), Matrix Rank, Nullity (Free Variables), and Row Consistency check.
3. Visual Output & Trace:
   - Render the final RREF matrix highlighting leading 1 pivot cells.
   - Display a proportional Rank vs. Nullity column bar and an expandable or clean step-by-step elementary row operation trace.
4. SEO Educational Article & Copy Box:
   - Do not render an <h1> tag, header navbar, or footer inside the component. Start sections with <h2> and <h3>.
   - Below the calculator, include a 1,300+ word guide covering an AEO direct answer, Gauss-Jordan steps, 3 worked examples, a GEO comparison table (REF vs RREF), common errors, 7 FAQs, and this copyable English prompt box with a Copy Prompt button.`;

function cleanNum(val: number): number {
  if (Math.abs(val) < 1e-10) return 0;
  return val;
}

function fmtCell(val: number): string {
  const c = cleanNum(val);
  if (c === 0) return '0';
  const rounded = Number(c.toFixed(4));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function cloneMatrix(m: number[][]): number[][] {
  return m.map((row) => [...row]);
}

export default function ReducedEchelonFormCalculator() {
  const [dim, setDim] = useState<MatrixDim>('3x4');
  const [grid, setGrid] = useState<string[][]>(PRESETS[0].values);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const handleDimChange = (nextDim: MatrixDim) => {
    const { rows, cols } = DIM_CONFIG[nextDim];
    const nextGrid: string[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        if (grid[r]?.[c] !== undefined) return grid[r][c];
        return r === c ? '1' : '0';
      })
    );
    setDim(nextDim);
    setGrid(nextGrid);
  };

  const updateCell = (r: number, c: number, val: string) => {
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
      )
    );
  };

  const solver = useMemo(() => {
    const { rows, cols } = DIM_CONFIG[dim];
    let valid = true;
    const initial: number[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const raw = grid[r]?.[c] ?? '0';
        const num = Number(raw);
        if (raw.trim() === '' || !Number.isFinite(num)) {
          valid = false;
          return 0;
        }
        return num;
      })
    );

    if (!valid) {
      return {
        valid: false,
        rref: initial,
        pivotCols: [] as number[],
        pivotCoords: [] as Array<{ r: number; c: number }>,
        rank: 0,
        nullity: cols,
        steps: [] as StepSnapshot[],
      };
    }

    const mat = cloneMatrix(initial);
    const steps: StepSnapshot[] = [
      { operation: 'Initial matrix A', matrix: cloneMatrix(mat) },
    ];
    const pivotCols: number[] = [];
    const pivotCoords: Array<{ r: number; c: number }> = [];
    const eps = 1e-10;

    let leadRow = 0;
    for (let col = 0; col < cols && leadRow < rows; col++) {
      let maxRow = leadRow;
      let maxAbs = Math.abs(mat[leadRow][col]);
      for (let r = leadRow + 1; r < rows; r++) {
        const candidate = Math.abs(mat[r][col]);
        if (candidate > maxAbs) {
          maxAbs = candidate;
          maxRow = r;
        }
      }

      if (maxAbs <= eps) {
        continue;
      }

      if (maxRow !== leadRow) {
        const tmp = mat[leadRow];
        mat[leadRow] = mat[maxRow];
        mat[maxRow] = tmp;
        steps.push({
          operation: `Swap R${leadRow + 1} ↔ R${maxRow + 1}`,
          matrix: cloneMatrix(mat),
        });
      }

      const pivotVal = mat[leadRow][col];
      if (Math.abs(pivotVal - 1) > eps) {
        for (let c = col; c < cols; c++) {
          mat[leadRow][c] = cleanNum(mat[leadRow][c] / pivotVal);
        }
        mat[leadRow][col] = 1;
        steps.push({
          operation: `Scale R${leadRow + 1} ← R${leadRow + 1} / (${fmtCell(pivotVal)})`,
          matrix: cloneMatrix(mat),
        });
      }

      for (let r = 0; r < rows; r++) {
        if (r === leadRow) continue;
        const factor = mat[r][col];
        if (Math.abs(factor) <= eps) continue;
        for (let c = col; c < cols; c++) {
          mat[r][c] = cleanNum(mat[r][c] - factor * mat[leadRow][c]);
        }
        mat[r][col] = 0;
        const sign = factor > 0 ? '-' : '+';
        steps.push({
          operation: `Replace R${r + 1} ← R${r + 1} ${sign} ${fmtCell(Math.abs(factor))}·R${leadRow + 1}`,
          matrix: cloneMatrix(mat),
        });
      }

      pivotCols.push(col + 1);
      pivotCoords.push({ r: leadRow, c: col });
      leadRow++;
    }

    const cleanRref = mat.map((row) => row.map((v) => cleanNum(v)));
    const rank = pivotCols.length;
    const nullity = cols - rank;

    return {
      valid: true,
      rref: cleanRref,
      pivotCols,
      pivotCoords,
      rank,
      nullity,
      steps,
    };
  }, [dim, grid]);

  const applyPreset = (p: PresetScenario) => {
    setDim(p.dim);
    setGrid(p.values.map((row) => [...row]));
  };

  const resetAll = () => applyPreset(PRESETS[0]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const { rows, cols } = DIM_CONFIG[dim];
  const rankPct = cols > 0 ? (solver.rank / cols) * 100 : 0;
  const nullityPct = Math.max(0, 100 - rankPct);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-10 text-slate-900">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Gauss-Jordan Reduced Row Echelon Form (RREF) Solver
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Convert <span className="font-mono text-slate-800">2×2</span>,{' '}
              <span className="font-mono text-slate-800">2×3</span>,{' '}
              <span className="font-mono text-slate-800">3×3</span>, or{' '}
              <span className="font-mono text-slate-800">3×4</span> matrices into exact RREF with pivot columns, rank, and row steps.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(Object.keys(DIM_CONFIG) as MatrixDim[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDimChange(d)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap ${
                  dim === d
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {DIM_CONFIG[d].label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Presets:</span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-700 hover:text-sky-800 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Input Matrix */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Input Matrix ({rows} × {cols})
                </span>
                <span className="text-xs text-slate-500">Edit cells directly</span>
              </div>

              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: rows }).map((_, r) =>
                  Array.from({ length: cols }).map((__, c) => (
                    <input
                      key={`${r}-${c}`}
                      type="number"
                      step="any"
                      aria-label={`Row ${r + 1} Column ${c + 1}`}
                      value={grid[r]?.[c] ?? '0'}
                      onChange={(e) => updateCell(r, c, e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-center font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                    />
                  ))
                )}
              </div>

              {!solver.valid && (
                <p className="mt-3 text-xs text-amber-800">
                  Enter valid finite numbers in every matrix cell.
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                <span className="font-medium text-slate-800">
                  Column Space Rank vs. Free Columns
                </span>
                <span className="font-mono tabular-nums">
                  Rank {solver.rank} / {cols}
                </span>
              </div>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{ width: `${rankPct}%` }}
                  className="bg-sky-700 transition-all duration-150"
                  title={`Pivot Columns (Rank): ${solver.rank}`}
                />
                <div
                  style={{ width: `${nullityPct}%` }}
                  className="bg-slate-300 transition-all duration-150"
                  title={`Non-Pivot Columns: ${solver.nullity}`}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-600 font-mono">
                <span>Pivot Columns: {solver.rank}</span>
                <span>Non-Pivot Columns: {solver.nullity}</span>
              </div>
            </div>
          </div>

          {/* Output RREF + Metrics + Row Operations */}
          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Matrix Rank</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-900">
                  {solver.valid ? solver.rank : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Pivot Columns</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                  {solver.valid
                    ? solver.pivotCols.length > 0
                      ? solver.pivotCols.map((c) => `C${c}`).join(', ')
                      : 'None (Zero Matrix)'
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Nullity (Free Cols)</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {solver.valid ? solver.nullity : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Reduced Row Echelon Form (RREF)
                </h3>
                <span className="text-xs text-slate-500">
                  Highlighted cells mark leading 1 pivots
                </span>
              </div>

              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {solver.rref.map((row, r) =>
                  row.map((val, c) => {
                    const isPivot = solver.pivotCoords.some(
                      (p) => p.r === r && p.c === c
                    );
                    return (
                      <div
                        key={`out-${r}-${c}`}
                        className={`rounded-md border px-2 py-2.5 text-center font-mono text-sm tabular-nums ${
                          isPivot
                            ? 'border-sky-700 bg-sky-50 font-semibold text-sky-900'
                            : 'border-slate-200 bg-slate-50 text-slate-800'
                        }`}
                      >
                        {fmtCell(val)}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Elementary Row Operations ({Math.max(0, solver.steps.length - 1)} steps)
              </h3>
              <div className="mt-3 max-h-64 overflow-y-auto space-y-2.5 pr-1">
                {solver.steps.map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="font-mono font-medium text-slate-900">
                      {idx === 0 ? 'Start: ' : `Step ${idx}: `}
                      {st.operation}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-600 space-y-0.5">
                      {st.matrix.map((mRow, ri) => (
                        <div key={ri}>[ {mRow.map((v) => fmtCell(v)).join('   ')} ]</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1,300+ Word Search-Driven Guide + 7 FAQs + Copyable End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-9 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            What Is Reduced Row Echelon Form (RREF) and How Does This Calculator Work?
          </h2>
          <p>
            A matrix is in Reduced Row Echelon Form (RREF) when all nonzero rows sit above any zero rows, every leading entry (pivot) equals <span className="font-mono text-slate-900">1</span>, each pivot sits strictly to the right of the pivot above it, and every entry both above and below each pivot equals <span className="font-mono text-slate-900">0</span>. This reduced echelon form calculator applies Gauss-Jordan elimination to return the unique RREF matrix, pivot columns, matrix rank, and full row operations.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How Gauss-Jordan Elimination Computes RREF Step by Step
          </h2>
          <p>
            Unlike basic Row Echelon Form (REF), which depends on elimination choices and stops after creating an upper-triangular staircase, Reduced Row Echelon Form is mathematically unique for every matrix. Gauss-Jordan elimination reaches this unique canonical matrix using only three legal elementary row operations that preserve the solution set of any linear system.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 1: Select a Pivot Column and Swap Rows (Partial Pivoting)
          </h3>
          <p>
            Scanning left to right across columns, the algorithm locates the first column containing a nonzero entry at or below the current active pivot row. To minimize floating-point rounding drift, partial pivoting selects the row with the largest absolute value in that column and swaps it into the active pivot position (<span className="font-mono">Rᵢ ↔ Rⱼ</span>). If every candidate entry in the column is zero, that column is non-pivot (free) and the algorithm advances to the next column.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 2: Scale the Pivot Row to Create a Leading 1
          </h3>
          <p>
            Once a nonzero pivot value <span className="font-mono">p</span> sits in position <span className="font-mono">(r, c)</span>, dividing every entry in row <span className="font-mono">r</span> by <span className="font-mono">p</span> (<span className="font-mono">Rᵣ ← Rᵣ / p</span>) normalizes the leading coefficient to exactly <span className="font-mono">1</span>. Normalizing immediately simplifies subsequent row subtractions and matches textbook RREF conventions.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 3: Eliminate Both Above and Below the Pivot
          </h3>
          <p>
            For every other row <span className="font-mono">k ≠ r</span> (both below and above row <span className="font-mono">r</span>) that has a nonzero entry <span className="font-mono">m</span> in column <span className="font-mono">c</span>, the solver performs a row replacement <span className="font-mono">Rₖ ← Rₖ - m·Rᵣ</span>. Clearing entries above the pivot during the forward sweep—or in a backward substitution pass—is what transforms ordinary Row Echelon Form into full Reduced Row Echelon Form, allowing direct solution readout without back-substitution.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-base font-semibold text-slate-900">
            Example 1 (Beginner — 3×4 Augmented Linear System): Unique Solution (x, y, z)
          </h3>
          <p>
            Consider the classic 3-variable system represented by rows <span className="font-mono">[2, 1, -1 | 8]</span>, <span className="font-mono">[-3, -1, 2 | -11]</span>, and <span className="font-mono">[-2, 1, 2 | -3]</span>. Applying partial pivoting and Gauss-Jordan elimination yields three leading 1 pivots in columns 1, 2, and 3, producing the RREF matrix <span className="font-mono">[1, 0, 0 | 2]</span>, <span className="font-mono">[0, 1, 0 | 3]</span>, and <span className="font-mono">[0, 0, 1 | -1]</span>. Rank is <span className="font-mono">3</span>, pivot columns are <span className="font-mono">C1, C2, C3</span>, and the unique solution reads directly off the final column: <span className="font-mono">x = 2, y = 3, z = -1</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 2 (Intermediate — 2×3 Dependent System): Infinite Parametric Solutions
          </h3>
          <p>
            Suppose an electrical node analysis produces two equations in two unknowns where row 2 is twice row 1: <span className="font-mono">[1, 2 | 4]</span> and <span className="font-mono">[2, 4 | 8]</span>. Dividing or subtracting <span className="font-mono">R₂ ← R₂ - 2·R₁</span> zeros out the entire second row, leaving the RREF matrix <span className="font-mono">[1, 2 | 4]</span> and <span className="font-mono">[0, 0 | 0]</span>. Here matrix rank is <span className="font-mono">1</span>, only column 1 is a pivot column, and column 2 is a free variable (<span className="font-mono">x₂ = t</span>), giving infinitely many solutions along the line <span className="font-mono">x₁ = 4 - 2t</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 3 (Advanced Edge Case — 3×4 Inconsistent System): Pivot in Augmented Column
          </h3>
          <p>
            Take rows <span className="font-mono">[1, 2, -1 | 3]</span>, <span className="font-mono">[2, 4, -2 | 6]</span>, and <span className="font-mono">[-1, -2, 1 | 5]</span>. Eliminating column 1 clears rows 2 and 3 in columns 1–3 simultaneously, turning row 3 into <span className="font-mono">[0, 0, 0 | 8]</span>. Scaling row 3 by <span className="font-mono">1/8</span> places a pivot <span className="font-mono">1</span> in column 4 and eliminates the 3 above it in row 1, yielding RREF <span className="font-mono">[1, 2, -1 | 0]</span>, <span className="font-mono">[0, 0, 0 | 1]</span>, and <span className="font-mono">[0, 0, 0 | 0]</span>. Because a pivot appears in the rightmost augmented column (<span className="font-mono">0 = 1</span>), rank is <span className="font-mono">2</span> and the linear system has no solution.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Row Echelon Form (REF) vs. Reduced Row Echelon Form (RREF) Comparison Table
          </h2>
          <p>
            Understanding the exact difference between Gaussian Row Echelon Form and Gauss-Jordan Reduced Row Echelon Form prevents grading mistakes and clarifies when back-substitution is still required.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5 font-semibold">Property</th>
                  <th className="px-4 py-2.5 font-semibold">Row Echelon Form (REF)</th>
                  <th className="px-4 py-2.5 font-semibold">Reduced Row Echelon Form (RREF)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Algorithm</td>
                  <td className="px-4 py-2.5">Gaussian Elimination</td>
                  <td className="px-4 py-2.5">Gauss-Jordan Elimination</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Pivot Value</td>
                  <td className="px-4 py-2.5">Any nonzero number (often 1)</td>
                  <td className="px-4 py-2.5">Strictly equal to 1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Zeros Around Pivot</td>
                  <td className="px-4 py-2.5">Zeros below each pivot only</td>
                  <td className="px-4 py-2.5">Zeros both above and below every pivot</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Uniqueness</td>
                  <td className="px-4 py-2.5">Not unique (depends on row choices)</td>
                  <td className="px-4 py-2.5">Mathematically unique for any matrix</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-slate-900">Solving Linear Systems</td>
                  <td className="px-4 py-2.5">Requires back-substitution</td>
                  <td className="px-4 py-2.5">Solutions read directly from RREF</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Common Linear Algebra Mistakes &amp; Verification Rules
          </h2>
          <h3 className="text-base font-semibold text-slate-900">
            Applying Row Operations to Only Part of a Row
          </h3>
          <p>
            When performing <span className="font-mono">R₂ ← R₂ - 3·R₁</span> on an augmented matrix, every single column—including the rightmost constant column—must update together. Updating coefficient columns while forgetting the augmented column silently corrupts the system&apos;s solution.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Using RREF for Determinant Calculation Without Tracking Operations
          </h3>
          <p>
            Row swaps multiply a square matrix determinant by <span className="font-mono">-1</span>, and scaling a row by <span className="font-mono">1/p</span> divides the determinant by <span className="font-mono">p</span>. Thus, turning a matrix into the identity <span className="font-mono">I</span> via RREF does not mean its determinant is 1—you must multiply all pivot scaling factors and <span className="font-mono">(-1)^swaps</span> if computing determinants.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Verifying Rank-Nullity Conservation
          </h3>
          <p>
            For any <span className="font-mono">m × n</span> coefficient matrix, the Rank-Nullity Theorem guarantees that <span className="font-mono">rank(A) + nullity(A) = n</span> (total number of columns). Checking that pivot columns plus non-pivot columns equals the matrix column count immediately validates your RREF reduction.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Frequently Asked Questions About Reduced Row Echelon Form
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What are the 4 rules for Reduced Row Echelon Form (RREF)?
              </h3>
              <p className="mt-1">
                First, all zero rows sit at the bottom of the matrix. Second, the leftmost nonzero entry (leading entry) in each nonzero row is 1. Third, each leading 1 sits strictly to the right of the leading 1 in the row above it. Fourth, every column containing a leading 1 has zeros in all other positions above and below it.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Is the Reduced Row Echelon Form of a matrix always unique?
              </h3>
              <p className="mt-1">
                Yes. Regardless of which valid sequence of row swaps, scalings, or row additions you choose, every matrix reduces to one and only one Reduced Row Echelon Form. That uniqueness makes RREF the standard test for matrix equivalence, rank, and basis spans.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. How do I find matrix rank from RREF?
              </h3>
              <p className="mt-1">
                Matrix rank equals the exact number of nonzero rows (equivalently, the number of leading 1 pivot entries or pivot columns) in the final RREF matrix. If a 3×3 matrix reduces to the identity matrix with three leading 1s, its rank is 3 and it is invertible.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. What does a row of zeros mean in Reduced Row Echelon Form?
              </h3>
              <p className="mt-1">
                A completely zero row <span className="font-mono">[0, 0, …, 0]</span> indicates linear dependence among the original rows—at least one equation was a redundant linear combination of other equations. In square matrices, any zero row proves the matrix is singular (non-invertible) with determinant equal to zero.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How do I spot an inconsistent system (no solution) in RREF?
              </h3>
              <p className="mt-1">
                In an augmented matrix <span className="font-mono">[A | b]</span>, an equation system is inconsistent whenever RREF produces a row of zeros in the coefficient section followed by a 1 in the rightmost augmented column (<span className="font-mono">[0, 0, 0 | 1]</span>), representing the impossible statement <span className="font-mono">0 = 1</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why does this reduced echelon form calculator use partial pivoting?
              </h3>
              <p className="mt-1">
                Partial pivoting swaps the largest-magnitude entry in the current column into the pivot slot before dividing. This prevents division by zero when a diagonal element happens to be zero and suppresses floating-point rounding amplification when working with decimals.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do pivot columns help find the column space and null space?
              </h3>
              <p className="mt-1">
                The columns in the original matrix <span className="font-mono">A</span> corresponding to the pivot columns of <span className="font-mono">RREF(A)</span> form a basis for the column space of <span className="font-mono">A</span>. Meanwhile, every non-pivot column represents a free variable used to parameterize the null space basis vectors.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </section>
  );
}
