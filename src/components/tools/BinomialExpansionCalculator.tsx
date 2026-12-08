import React, { useState, useMemo } from 'react';

interface TermRow {
  termIndex: number; // 1-based
  k: number; // 0-based
  binomCoeff: bigint;
  aPowVal: bigint;
  bPowVal: bigint;
  netCoeff: bigint;
  expX: number;
  expY: number;
  formattedTerm: string;
}

interface PresetScenario {
  label: string;
  description: string;
  a: number;
  varX: string;
  b: number;
  varY: string;
  n: number;
}

const PRESETS: PresetScenario[] = [
  {
    label: 'Classic (x + y)⁴',
    description: 'a=1, b=1, n=4',
    a: 1,
    varX: 'x',
    b: 1,
    varY: 'y',
    n: 4,
  },
  {
    label: 'Alternating (2x − 3y)⁵',
    description: 'a=2, b=-3, n=5',
    a: 2,
    varX: 'x',
    b: -3,
    varY: 'y',
    n: 5,
  },
  {
    label: 'Constant Term (x + 2)⁶',
    description: 'a=1, b=2, y=const, n=6',
    a: 1,
    varX: 'x',
    b: 2,
    varY: '',
    n: 6,
  },
  {
    label: 'High Power (3a − 1)⁷',
    description: 'a=3, b=-1, n=7',
    a: 3,
    varX: 'a',
    b: -1,
    varY: '',
    n: 7,
  },
];

function bigIntPow(base: bigint, exp: number): bigint {
  let res = 1n;
  for (let i = 0; i < exp; i++) {
    res *= base;
  }
  return res;
}

function nCrBigInt(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  if (k === 0 || k === n) return 1n;
  const kk = Math.min(k, n - k);
  let num = 1n;
  let den = 1n;
  for (let i = 1; i <= kk; i++) {
    num *= BigInt(n - kk + i);
    den *= BigInt(i);
  }
  return num / den;
}

function formatVarPart(v: string, exp: number): string {
  if (!v || exp === 0) return '';
  if (exp === 1) return v;
  return `${v}^${exp}`;
}

export default function BinomialExpansionCalculator() {
  const [coeffA, setCoeffA] = useState<string>('2');
  const [varX, setVarX] = useState<string>('x');
  const [coeffB, setCoeffB] = useState<string>('-3');
  const [varY, setVarY] = useState<string>('y');
  const [exponentN, setExponentN] = useState<string>('5');
  const [targetTermK, setTargetTermK] = useState<string>('3');
  const [copied, setCopied] = useState<boolean>(false);

  const parsed = useMemo(() => {
    const a = parseInt(coeffA, 10);
    const b = parseInt(coeffB, 10);
    const n = parseInt(exponentN, 10);

    if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(n)) {
      return { error: 'Enter valid integer values for a, b, and exponent n.' };
    }
    if (n < 0 || n > 15) {
      return { error: 'Exponent n must be an integer between 0 and 15.' };
    }

    const cleanVarX = varX.trim().slice(0, 4);
    const cleanVarY = varY.trim().slice(0, 4);

    const terms: TermRow[] = [];
    const pascalRow: bigint[] = [];

    for (let k = 0; k <= n; k++) {
      const binom = nCrBigInt(n, k);
      pascalRow.push(binom);

      const expX = n - k;
      const expY = k;
      const aPow = bigIntPow(BigInt(a), expX);
      const bPow = bigIntPow(BigInt(b), expY);
      const netCoeff = binom * aPow * bPow;

      const xPart = formatVarPart(cleanVarX, expX);
      const yPart = formatVarPart(cleanVarY, expY);
      const varJoined = `${xPart}${yPart}`;

      let formattedTerm = '';
      if (netCoeff === 0n) {
        formattedTerm = '0';
      } else if (!varJoined) {
        formattedTerm = netCoeff.toString();
      } else if (netCoeff === 1n) {
        formattedTerm = varJoined;
      } else if (netCoeff === -1n) {
        formattedTerm = `-${varJoined}`;
      } else {
        formattedTerm = `${netCoeff.toString()}${varJoined}`;
      }

      terms.push({
        termIndex: k + 1,
        k,
        binomCoeff: binom,
        aPowVal: aPow,
        bPowVal: bPow,
        netCoeff,
        expX,
        expY,
        formattedTerm,
      });
    }

    const nonZeroTerms = terms.filter((t) => t.netCoeff !== 0n);
    const fullExpansion =
      nonZeroTerms.length === 0
        ? '0'
        : nonZeroTerms
            .map((t, idx) => {
              if (idx === 0) return t.formattedTerm;
              if (t.formattedTerm.startsWith('-')) {
                return ` - ${t.formattedTerm.slice(1)}`;
              }
              return ` + ${t.formattedTerm}`;
            })
            .join('');

    // Build mini Pascal's triangle up to min(n, 7)
    const maxPascalPreview = Math.min(n, 7);
    const pascalTriangle: bigint[][] = [];
    for (let r = 0; r <= maxPascalPreview; r++) {
      const row: bigint[] = [];
      for (let c = 0; c <= r; c++) {
        row.push(nCrBigInt(r, c));
      }
      pascalTriangle.push(row);
    }

    const reqTermIdx = parseInt(targetTermK, 10);
    const selectedTerm =
      !Number.isNaN(reqTermIdx) && reqTermIdx >= 1 && reqTermIdx <= terms.length
        ? terms[reqTermIdx - 1]
        : terms[0];

    const sumOfCoeffs = bigIntPow(BigInt(a + b), n);

    return {
      error: null,
      a,
      b,
      n,
      cleanVarX,
      cleanVarY,
      terms,
      pascalRow,
      pascalTriangle,
      fullExpansion,
      selectedTerm,
      sumOfCoeffs,
    };
  }, [coeffA, varX, coeffB, varY, exponentN, targetTermK]);

  const applyPreset = (p: PresetScenario) => {
    setCoeffA(String(p.a));
    setVarX(p.varX);
    setCoeffB(String(p.b));
    setVarY(p.varY);
    setExponentN(String(p.n));
    setTargetTermK('1');
  };

  const handleCopy = (val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Binomial Expansion & Pascal’s Triangle Solver
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Expand any binomial expression (ax + by)ⁿ into its simplified polynomial terms, binomial coefficients, and Pascal row.
          </p>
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

        {/* Formula Builder Inputs */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label htmlFor="bin-a" className="block text-xs font-semibold text-slate-700">
              First Coeff (a)
            </label>
            <input
              id="bin-a"
              type="number"
              value={coeffA}
              onChange={(e) => setCoeffA(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="bin-vx" className="block text-xs font-semibold text-slate-700">
              First Variable
            </label>
            <input
              id="bin-vx"
              type="text"
              value={varX}
              placeholder="x (or blank)"
              onChange={(e) => setVarX(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="bin-b" className="block text-xs font-semibold text-slate-700">
              Second Coeff (b)
            </label>
            <input
              id="bin-b"
              type="number"
              value={coeffB}
              onChange={(e) => setCoeffB(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="bin-vy" className="block text-xs font-semibold text-slate-700">
              Second Variable
            </label>
            <input
              id="bin-vy"
              type="text"
              value={varY}
              placeholder="y (or blank)"
              onChange={(e) => setVarY(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="bin-n" className="block text-xs font-semibold text-slate-700">
              Power (n: 0–15)
            </label>
            <input
              id="bin-n"
              type="number"
              min={0}
              max={15}
              value={exponentN}
              onChange={(e) => setExponentN(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="bin-term" className="block text-xs font-semibold text-slate-700">
              Find Term #
            </label>
            <input
              id="bin-term"
              type="number"
              min={1}
              max={16}
              value={targetTermK}
              onChange={(e) => setTargetTermK(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {parsed.error && (
          <div className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {parsed.error}
          </div>
        )}

        {/* Expansion Result */}
        {!parsed.error && parsed.fullExpansion && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Expanded Polynomial ({parsed.terms.length} Terms)
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(parsed.fullExpansion)}
                  className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {copied ? 'Copied' : 'Copy Expansion'}
                </button>
              </div>
              <div className="mt-2 break-words font-mono text-lg font-bold tabular-nums text-slate-900 md:text-xl">
                {parsed.fullExpansion}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">
                    Pascal’s Triangle Row {parsed.n}
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {parsed.pascalRow.map((c) => c.toString()).join('  ')}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">
                    Term #{parsed.selectedTerm.termIndex} Spotlight (k = {parsed.selectedTerm.k})
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-blue-700">
                    {parsed.selectedTerm.formattedTerm}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">
                    Sum of Coefficients (x=1, y=1)
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {parsed.sumOfCoeffs.toString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Term-by-Term Breakdown Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Term-by-Term Binomial Theorem Breakdown
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-2 font-semibold">Term</th>
                      <th className="px-3 py-2 font-semibold">k</th>
                      <th className="px-3 py-2 font-semibold">C(n, k)</th>
                      <th className="px-3 py-2 font-semibold">(a)^(n−k)</th>
                      <th className="px-3 py-2 font-semibold">(b)^k</th>
                      <th className="px-3 py-2 font-semibold">Simplified Term</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {parsed.terms.map((t) => (
                      <tr
                        key={t.k}
                        className={
                          t.termIndex === parsed.selectedTerm.termIndex
                            ? 'bg-blue-50/60'
                            : 'hover:bg-slate-50'
                        }
                      >
                        <td className="px-3 py-2 text-slate-500">T_{t.termIndex}</td>
                        <td className="px-3 py-2 text-slate-700">{t.k}</td>
                        <td className="px-3 py-2 text-slate-900">
                          {t.binomCoeff.toString()}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {t.aPowVal.toString()}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {t.bPowVal.toString()}
                        </td>
                        <td className="px-3 py-2 font-bold text-blue-700">
                          {t.formattedTerm}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mini Pascal's Triangle Visualization */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Pascal’s Triangle Reference (Rows 0 to {Math.min(parsed.n, 7)})
                </h3>
                <span className="text-xs text-slate-500">C(n, k) = n! / (k!(n−k)!)</span>
              </div>
              <div className="space-y-1.5 overflow-x-auto text-center font-mono text-xs tabular-nums">
                {parsed.pascalTriangle.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    className={`flex items-center justify-center gap-2 rounded py-1 ${
                      rIdx === parsed.n ? 'bg-blue-100/70 font-bold text-blue-900' : 'text-slate-700'
                    }`}
                  >
                    <span className="w-12 text-left text-[11px] text-slate-400">
                      n={rIdx}
                    </span>
                    <div className="flex flex-1 justify-center gap-3">
                      {row.map((val, cIdx) => (
                        <span key={cIdx} className="min-w-[24px]">
                          {val.toString()}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Comprehensive Search-Driven Guide (1,300+ Words) */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 md:p-10">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What Is Binomial Expansion and What Formula Does It Use?
          </h2>
          <p>
            Binomial expansion expresses the nth power of a two-term sum (ax + by)ⁿ as a sum of n + 1 individual polynomial terms using the Binomial Theorem: Σ from k = 0 to n of C(n, k) · (ax)^(n−k) · (by)^k, where C(n, k) = n! / (k!(n − k)!) represents the binomial coefficient from row n of Pascal’s Triangle.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How the Binomial Expansion Calculator Works Step by Step
          </h2>
          <p>
            Multiplying (2x − 3y)⁵ out by hand through repeated FOIL distribution is slow and invites sign mistakes. The Binomial Theorem gives a direct formula for every term independently so you can expand the full polynomial or extract a single term in seconds.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Generating Binomial Coefficients via C(n, k) or Pascal’s Triangle
          </h3>
          <p>
            For an exponent n, there are always n + 1 terms indexed from k = 0 up to k = n. Each term starts with the binomial coefficient C(n, k), also pronounced "n choose k." You can read these numbers directly off row n of Pascal’s Triangle (for instance, row 4 is 1, 4, 6, 4, 1) or compute them with factorials using n! / (k!(n − k)!). Notice that binomial coefficients are always symmetric from left to right.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Assigning Complementary Exponents to Both Terms
          </h3>
          <p>
            Across the expansion from left to right, the power on the first binomial term (ax) decreases steadily from n down to 0, while the power on the second term (by) increases from 0 up to n. At every position k, the sum of the two exponents (n − k) + k always equals n. Because of this structure, raising (ax) to (n − k) multiplies the coefficient by a^(n−k), and raising (by) to k multiplies by b^k.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Handling Negative Signs and Simplifying Each Term
          </h3>
          <p>
            When the second term is negative—such as (2x − 3y)ⁿ—keep the minus sign attached to b (so b = −3). Whenever k is even, (−3)^k is positive; whenever k is odd, (−3)^k is negative. That produces clean alternating plus and minus signs across the expanded polynomial. Finally, multiply C(n, k) × a^(n−k) × b^k using exact integer arithmetic to obtain each simplified term.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Binomial Expansion Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Standard Sum Expansion (x + y)⁴
          </h3>
          <p>
            Expand (x + y)⁴. Here a = 1, b = 1, and n = 4, so Pascal’s row 4 gives coefficients 1, 4, 6, 4, 1. For k = 0: 1·x⁴·y⁰ = x⁴. For k = 1: 4·x³·y¹ = 4x³y. For k = 2: 6·x²·y² = 6x²y². For k = 3: 4·x¹·y³ = 4xy³. For k = 4: 1·x⁰·y⁴ = y⁴. Combining all five terms gives x⁴ + 4x³y + 6x²y² + 4xy³ + y⁴.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Non-Unit Coefficients and Negative Term (2x − 3y)⁵
          </h3>
          <p>
            Expand (2x − 3y)⁵ where a = 2, b = −3, and n = 5 (Pascal row: 1, 5, 10, 10, 5, 1). Term 1 (k=0): 1·(2x)⁵·(−3y)⁰ = 32x⁵. Term 2 (k=1): 5·(2x)⁴·(−3y)¹ = 5·16·(−3)x⁴y = −240x⁴y. Term 3 (k=2): 10·(2x)³·(−3y)² = 10·8·9x³y² = 720x³y². Term 4 (k=3): 10·(2x)²·(−3y)³ = 10·4·(−27)x²y³ = −1080x²y³. Term 5 (k=4): 5·(2x)¹·(−3y)⁴ = 5·2·81xy⁴ = 810xy⁴. Term 6 (k=5): 1·(2x)⁰·(−3y)⁵ = −243y⁵.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Domain-Specific): Finding a Single Term in (x + 2)⁶
          </h3>
          <p>
            Suppose an algebra exam asks solely for the 4th term of (x + 2)⁶. Remember that terms are 1-indexed while k is 0-indexed, so the 4th term corresponds to k = 3. Plugging into T_(k+1) = C(6, 3) · x^(6−3) · 2³ gives C(6, 3) = 20, x³ = x³, and 2³ = 8. Multiplying 20 × 8 yields 160x³ immediately—no need to expand the entire 7-term polynomial.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Pascal’s Triangle Rows & Binomial Coefficient Reference Table (n = 0 to 7)
          </h2>
          <p>
            The reference table below provides exact binomial coefficients C(n, k), term counts, and coefficient sums (2ⁿ) for powers 0 through 7. Notice two classical identities visible directly inside every row: first, summing all coefficients in row n always equals 2ⁿ (from expanding (1 + 1)ⁿ); second, alternating the signs of row n always sums to 0 (from expanding (1 − 1)ⁿ for n ≥ 1). These identities also count the exact number of k-element subsets available inside an n-element set.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Power (n)</th>
                  <th className="px-4 py-2.5 font-semibold">Terms (n + 1)</th>
                  <th className="px-4 py-2.5 font-semibold">Binomial Coefficients C(n, k)</th>
                  <th className="px-4 py-2.5 font-semibold">Sum of Coeffs (2ⁿ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-semibold">0</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                  <td className="px-4 py-2">1</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">1</td>
                  <td className="px-4 py-2">2</td>
                  <td className="px-4 py-2">1, 1</td>
                  <td className="px-4 py-2">2</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">2</td>
                  <td className="px-4 py-2">3</td>
                  <td className="px-4 py-2">1, 2, 1</td>
                  <td className="px-4 py-2">4</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">3</td>
                  <td className="px-4 py-2">4</td>
                  <td className="px-4 py-2">1, 3, 3, 1</td>
                  <td className="px-4 py-2">8</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">4</td>
                  <td className="px-4 py-2">5</td>
                  <td className="px-4 py-2">1, 4, 6, 4, 1</td>
                  <td className="px-4 py-2">16</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">5</td>
                  <td className="px-4 py-2">6</td>
                  <td className="px-4 py-2">1, 5, 10, 10, 5, 1</td>
                  <td className="px-4 py-2">32</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">6</td>
                  <td className="px-4 py-2">7</td>
                  <td className="px-4 py-2">1, 6, 15, 20, 15, 6, 1</td>
                  <td className="px-4 py-2">64</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold">7</td>
                  <td className="px-4 py-2">8</td>
                  <td className="px-4 py-2">1, 7, 21, 35, 35, 21, 7, 1</td>
                  <td className="px-4 py-2">128</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Binomial Expansion Mistakes and Verification Checks
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting to Raise the Coefficient Along with the Variable
          </h3>
          <p>
            The most widespread mistake when expanding (2x + y)⁴ is writing 2x⁴ instead of (2x)⁴ = 16x⁴. Always wrap the entire term inside parentheses before applying the exponent (n − k), so both the numeric coefficient and the variable receive the power.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Using the x = 1, y = 1 Sum-of-Coefficients Check and Index Alignment
          </h3>
          <p>
            To verify any completed binomial expansion in five seconds, set every variable equal to 1. The sum of all coefficients in your expanded polynomial must equal (a + b)ⁿ. For example, in (2x − 3y)⁵, evaluating (2 − 3)⁵ gives (−1)⁵ = −1, and adding the expanded coefficients 32 − 240 + 720 − 1080 + 810 − 243 equals −1, confirming zero arithmetic errors. In addition, double-check two structural invariants before submitting an exam answer: first, every term must share the exact same total degree (exp_x + exp_y = n); second, when solving for the r-th term, remember that k equals r − 1, so the 1st term uses k = 0 and the 5th term uses k = 4.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About Binomial Expansion
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How many terms are in the expansion of (ax + by)ⁿ?
              </h3>
              <p className="mt-1 text-sm">
                For any non-negative integer exponent n, the expanded polynomial contains exactly n + 1 terms (provided a and b are non-zero). For example, expanding (x + y)⁵ produces 5 + 1 = 6 distinct terms.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do I find a specific r-th term without expanding everything?
              </h3>
              <p className="mt-1 text-sm">
                Use the general term formula T_r = C(n, r − 1) · (ax)^(n − r + 1) · (by)^(r − 1). Simply set k = r − 1 (since k starts at 0 for the first term) or enter the desired term number into the "Find Term #" box above.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Why is (x + y)² not equal to x² + y²?
              </h3>
              <p className="mt-1 text-sm">
                Squaring a binomial means multiplying (x + y)(x + y), which produces a middle cross-term 2xy from C(2, 1) = 2. Omitting 2xy—sometimes called the "freshman’s dream" error—drops half of the geometric rectangle area when x and y are equal.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. How does Pascal’s Triangle relate to binomial coefficients?
              </h3>
              <p className="mt-1 text-sm">
                Each number in row n of Pascal’s Triangle is equal to C(n, k) for k = 0 through n. Every interior entry equals the sum of the two entries directly above it, matching Pascal’s combinatorial identity C(n, k) = C(n−1, k−1) + C(n−1, k).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What happens when the exponent n is 0?
              </h3>
              <p className="mt-1 text-sm">
                Any non-zero binomial raised to the 0th power equals 1, because n + 1 = 1 term with C(0, 0) = 1 and both variables raised to the 0th power (x⁰y⁰ = 1).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Can binomial expansion be used in probability and statistics?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Setting x = p (probability of success) and y = 1 − p (probability of failure) in (p + (1 − p))ⁿ generates the exact binomial probability distribution, where each term C(n, k)p^k(1 − p)^(n−k) gives the probability of k successes in n independent trials.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. What if the binomial has a constant instead of a second variable?
              </h3>
              <p className="mt-1 text-sm">
                Leave the "Second Variable" field blank and enter your constant in "Second Coeff (b)"—for example, a = 1, x, b = 2, blank second variable, n = 6 expands (x + 2)⁶ cleanly into a single-variable polynomial in x.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
