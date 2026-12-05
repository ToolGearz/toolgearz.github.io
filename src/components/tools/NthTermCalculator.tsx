import React, { useMemo, useState } from 'react';

type CalculatorMode = 'sequence' | 'parameters';
type ParamSequenceType = 'arithmetic' | 'geometric' | 'quadratic';
type DetectedSequenceType =
  | 'arithmetic'
  | 'geometric'
  | 'quadratic'
  | 'fibonacci'
  | 'constant'
  | 'unrecognized';

interface ScenarioPreset {
  id: string;
  label: string;
  sequence: string;
  targetN: number;
}

interface DifferenceRow {
  position: number;
  term: number;
  firstDiff: number | null;
  secondDiff: number | null;
}

interface StepExplanation {
  title: string;
  detail: string;
}

interface SequenceResult {
  isValid: boolean;
  errorMessage?: string;
  detectedType: DetectedSequenceType;
  typeLabel: string;
  formula: string;
  nthValue: number | null;
  nthValueFormatted: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  sumValue: number | null;
  sumFormatted: string;
  nextTermsStartIndex: number;
  nextTerms: number[];
  differenceRows: DifferenceRow[];
  steps: StepExplanation[];
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'linear-arithmetic',
    label: 'Linear Arithmetic: 3, 7, 11, 15',
    sequence: '3, 7, 11, 15',
    targetN: 20,
  },
  {
    id: 'geometric-growth',
    label: 'Geometric Growth: 2, 6, 18, 54',
    sequence: '2, 6, 18, 54',
    targetN: 10,
  },
  {
    id: 'quadratic-sequence',
    label: 'Quadratic Sequence: 4, 9, 16, 25',
    sequence: '4, 9, 16, 25',
    targetN: 15,
  },
  {
    id: 'decreasing-sequence',
    label: 'Decreasing Sequence: 50, 43, 36, 29',
    sequence: '50, 43, 36, 29',
    targetN: 12,
  },
];

const DEFAULT_SEQUENCE = '3, 7, 11, 15';
const DEFAULT_TARGET_N = 20;
const EPS = 1e-9;

function cleanNumber(val: number): number {
  if (!Number.isFinite(val)) return val;
  if (Math.abs(val) < EPS) return 0;
  const rounded = Math.round(val * 1e10) / 1e10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function approxEqual(a: number, b: number, relTol = 1e-7): boolean {
  const diff = Math.abs(a - b);
  if (diff <= EPS) return true;
  return diff <= relTol * Math.max(1, Math.abs(a), Math.abs(b));
}

function formatNumber(val: number | null): string {
  if (val === null || Number.isNaN(val)) return '—';
  if (!Number.isFinite(val)) return val > 0 ? '∞ (Overflow)' : '-∞ (Overflow)';
  const cleaned = cleanNumber(val);
  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
    return cleaned.toExponential(4).replace(/\.?0+e/, 'e');
  }
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 6,
  }).format(cleaned);
}

function formatCoeff(val: number): string {
  const cleaned = cleanNumber(val);
  return Number.isInteger(cleaned)
    ? cleaned.toString()
    : cleaned.toFixed(4).replace(/\.?0+$/, '');
}

function formatLinearFormula(d: number, c: number): string {
  const cd = cleanNumber(d);
  const cc = cleanNumber(c);
  if (cd === 0) {
    return `aₙ = ${formatCoeff(cc)}`;
  }
  const nPart =
    cd === 1 ? 'n' : cd === -1 ? '-n' : `${formatCoeff(cd)}n`;
  if (cc === 0) return `aₙ = ${nPart}`;
  return cc > 0
    ? `aₙ = ${nPart} + ${formatCoeff(cc)}`
    : `aₙ = ${nPart} − ${formatCoeff(Math.abs(cc))}`;
}

function formatGeometricFormula(a1: number, r: number): string {
  const ca1 = cleanNumber(a1);
  const cr = cleanNumber(r);
  if (ca1 === 0) return 'aₙ = 0';
  if (cr === 1) return `aₙ = ${formatCoeff(ca1)}`;
  const ratioStr = cr < 0 ? `(${formatCoeff(cr)})` : formatCoeff(cr);
  if (ca1 === 1) return `aₙ = ${ratioStr}^(n − 1)`;
  if (ca1 === -1) return `aₙ = -${ratioStr}^(n − 1)`;
  return `aₙ = ${formatCoeff(ca1)} × ${ratioStr}^(n − 1)`;
}

function formatQuadraticFormula(a: number, b: number, c: number): string {
  const ca = cleanNumber(a);
  const cb = cleanNumber(b);
  const cc = cleanNumber(c);
  const parts: string[] = [];

  if (ca !== 0) {
    if (ca === 1) parts.push('n²');
    else if (ca === -1) parts.push('-n²');
    else parts.push(`${formatCoeff(ca)}n²`);
  }

  if (cb !== 0) {
    const absB = Math.abs(cb);
    const bTerm = absB === 1 ? 'n' : `${formatCoeff(absB)}n`;
    if (parts.length === 0) {
      parts.push(cb < 0 ? `-${bTerm}` : bTerm);
    } else {
      parts.push(cb < 0 ? `− ${bTerm}` : `+ ${bTerm}`);
    }
  }

  if (cc !== 0 || parts.length === 0) {
    const absC = Math.abs(cc);
    if (parts.length === 0) {
      parts.push(formatCoeff(cc));
    } else {
      parts.push(cc < 0 ? `− ${formatCoeff(absC)}` : `+ ${formatCoeff(absC)}`);
    }
  }

  return `aₙ = ${parts.join(' ')}`;
}

function parseSequenceInput(raw: string): { terms: number[]; error?: string } {
  const tokens = raw
    .split(/[,\s;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (tokens.length === 0) {
    return { terms: [], error: 'Enter at least 2 comma-separated numbers to analyze a sequence.' };
  }

  const terms: number[] = [];
  for (const token of tokens) {
    const parsed = Number(token);
    if (!Number.isFinite(parsed)) {
      return {
        terms: [],
        error: `"${token}" is not a valid number. Separate terms with commas (e.g. 3, 7, 11, 15).`,
      };
    }
    terms.push(parsed);
  }

  if (terms.length < 2) {
    return { terms: [], error: 'Enter at least 2 terms (3 or more recommended for geometric or quadratic patterns).' };
  }

  return { terms };
}

function buildDifferenceRows(terms: number[]): {
  rows: DifferenceRow[];
  firstDiffs: number[];
  secondDiffs: number[];
} {
  const firstDiffs: number[] = [];
  for (let i = 0; i < terms.length - 1; i++) {
    firstDiffs.push(cleanNumber(terms[i + 1] - terms[i]));
  }

  const secondDiffs: number[] = [];
  for (let i = 0; i < firstDiffs.length - 1; i++) {
    secondDiffs.push(cleanNumber(firstDiffs[i + 1] - firstDiffs[i]));
  }

  const rows: DifferenceRow[] = terms.map((term, idx) => ({
    position: idx + 1,
    term: cleanNumber(term),
    firstDiff: idx < firstDiffs.length ? firstDiffs[idx] : null,
    secondDiff: idx < secondDiffs.length ? secondDiffs[idx] : null,
  }));

  return { rows, firstDiffs, secondDiffs };
}

function solveFromSequence(rawSequence: string, targetN: number): SequenceResult {
  const parsed = parseSequenceInput(rawSequence);
  if (parsed.error) {
    return {
      isValid: false,
      errorMessage: parsed.error,
      detectedType: 'unrecognized',
      typeLabel: 'Invalid Input',
      formula: '—',
      nthValue: null,
      nthValueFormatted: '—',
      keyMetricLabel: 'Pattern Rule',
      keyMetricValue: '—',
      sumValue: null,
      sumFormatted: '—',
      nextTermsStartIndex: 1,
      nextTerms: [],
      differenceRows: [],
      steps: [],
    };
  }

  if (!Number.isInteger(targetN) || targetN < 1 || targetN > 10000) {
    return {
      isValid: false,
      errorMessage: 'Target position n must be a whole integer between 1 and 10,000.',
      detectedType: 'unrecognized',
      typeLabel: 'Invalid Target n',
      formula: '—',
      nthValue: null,
      nthValueFormatted: '—',
      keyMetricLabel: 'Pattern Rule',
      keyMetricValue: '—',
      sumValue: null,
      sumFormatted: '—',
      nextTermsStartIndex: 1,
      nextTerms: [],
      differenceRows: [],
      steps: [],
    };
  }

  const terms = parsed.terms;
  const { rows, firstDiffs, secondDiffs } = buildDifferenceRows(terms);
  const k = terms.length;
  const a1 = terms[0];

  // 1. Check Constant / Arithmetic
  const d0 = firstDiffs[0];
  const isArithmetic = firstDiffs.every((d) => approxEqual(d, d0));

  if (isArithmetic) {
    const isConstant = approxEqual(d0, 0);
    const d = cleanNumber(d0);
    const zeroTerm = cleanNumber(a1 - d);
    const formula = formatLinearFormula(d, zeroTerm);
    const nthVal = cleanNumber(a1 + (targetN - 1) * d);
    const sumVal = cleanNumber((targetN / 2) * (2 * a1 + (targetN - 1) * d));
    const nextTerms = Array.from({ length: 5 }, (_, idx) =>
      cleanNumber(a1 + (k + idx) * d)
    );

    const steps: StepExplanation[] = isConstant
      ? [
          {
            title: 'Inspect First Differences',
            detail: `Every consecutive difference is Δ¹ = 0, so the sequence stays constant at ${formatNumber(a1)}.`,
          },
          {
            title: 'Write General Rule',
            detail: `Because d = 0, the nth term formula simplifies to ${formula}.`,
          },
          {
            title: `Evaluate at n = ${targetN}`,
            detail: `a${targetN} = ${formatNumber(nthVal)} and the partial sum S${targetN} = ${targetN} × ${formatNumber(a1)} = ${formatNumber(sumVal)}.`,
          },
        ]
      : [
          {
            title: 'Verify Constant First Difference (d)',
            detail: `Consecutive gaps Δ¹ = [${firstDiffs.map((v) => formatNumber(v)).join(', ')}] are identical, giving common difference d = ${formatNumber(d)}.`,
          },
          {
            title: 'Build Arithmetic Nth Term Formula',
            detail: `Start from aₙ = a₁ + (n − 1)d = ${formatNumber(a1)} + (n − 1)(${formatNumber(d)}), which simplifies to ${formula}.`,
          },
          {
            title: `Substitute n = ${targetN} & Compute Sum`,
            detail: `a${targetN} = ${formatNumber(a1)} + (${targetN} − 1) × ${formatNumber(d)} = ${formatNumber(nthVal)}. Partial sum S${targetN} = (${targetN}/2) × (${formatNumber(a1)} + ${formatNumber(nthVal)}) = ${formatNumber(sumVal)}.`,
          },
        ];

    return {
      isValid: true,
      detectedType: isConstant ? 'constant' : 'arithmetic',
      typeLabel: isConstant ? 'Constant Sequence' : 'Arithmetic (Linear)',
      formula,
      nthValue: nthVal,
      nthValueFormatted: formatNumber(nthVal),
      keyMetricLabel: 'Common Difference (d)',
      keyMetricValue: `d = ${formatNumber(d)}`,
      sumValue: sumVal,
      sumFormatted: formatNumber(sumVal),
      nextTermsStartIndex: k + 1,
      nextTerms,
      differenceRows: rows,
      steps,
    };
  }

  // 2. Check Geometric
  const allNonZero = terms.slice(0, -1).every((t) => Math.abs(t) > EPS);
  if (allNonZero && k >= 3) {
    const r0 = terms[1] / terms[0];
    const isGeometric = terms.every((t, idx) =>
      idx === 0 ? true : approxEqual(t, terms[idx - 1] * r0)
    );

    if (isGeometric) {
      const r = cleanNumber(r0);
      const formula = formatGeometricFormula(a1, r);
      const nthVal = cleanNumber(a1 * Math.pow(r, targetN - 1));
      const sumVal = approxEqual(r, 1)
        ? cleanNumber(targetN * a1)
        : cleanNumber((a1 * (1 - Math.pow(r, targetN))) / (1 - r));
      const nextTerms = Array.from({ length: 5 }, (_, idx) =>
        cleanNumber(a1 * Math.pow(r, k + idx))
      );

      const ratioPreviews = terms
        .slice(0, -1)
        .map((t, idx) => `${formatNumber(terms[idx + 1])}/${formatNumber(t)} = ${formatNumber(r)}`)
        .join(', ');

      return {
        isValid: true,
        detectedType: 'geometric',
        typeLabel: 'Geometric (Exponential)',
        formula,
        nthValue: nthVal,
        nthValueFormatted: formatNumber(nthVal),
        keyMetricLabel: 'Common Ratio (r)',
        keyMetricValue: `r = ${formatNumber(r)}`,
        sumValue: sumVal,
        sumFormatted: formatNumber(sumVal),
        nextTermsStartIndex: k + 1,
        nextTerms,
        differenceRows: rows,
        steps: [
          {
            title: 'Verify Constant Common Ratio (r)',
            detail: `Dividing consecutive terms gives ${ratioPreviews}, confirming common ratio r = ${formatNumber(r)}.`,
          },
          {
            title: 'Write Geometric Formula',
            detail: `Using aₙ = a₁ × r^(n − 1) with a₁ = ${formatNumber(a1)} and r = ${formatNumber(r)} yields ${formula}.`,
          },
          {
            title: `Substitute n = ${targetN} & Compute Series Sum`,
            detail: `a${targetN} = ${formatNumber(a1)} × (${formatNumber(r)})^${targetN - 1} = ${formatNumber(nthVal)}. Sum S${targetN} = ${formatNumber(sumVal)}.`,
          },
        ],
      };
    }
  }

  // 3. Check Quadratic (Constant non-zero second difference)
  if (secondDiffs.length >= 1) {
    const d2 = secondDiffs[0];
    const isQuadratic =
      Math.abs(d2) > EPS && secondDiffs.every((val) => approxEqual(val, d2));

    if (isQuadratic) {
      const a = cleanNumber(d2 / 2);
      const b = cleanNumber(firstDiffs[0] - 3 * a);
      const c = cleanNumber(a1 - a - b);
      const formula = formatQuadraticFormula(a, b, c);
      const evalQuad = (pos: number) => cleanNumber(a * pos * pos + b * pos + c);
      const nthVal = evalQuad(targetN);
      const sumVal = cleanNumber(
        (a * targetN * (targetN + 1) * (2 * targetN + 1)) / 6 +
          (b * targetN * (targetN + 1)) / 2 +
          c * targetN
      );
      const nextTerms = Array.from({ length: 5 }, (_, idx) => evalQuad(k + 1 + idx));

      return {
        isValid: true,
        detectedType: 'quadratic',
        typeLabel: 'Quadratic (2nd-Order)',
        formula,
        nthValue: nthVal,
        nthValueFormatted: formatNumber(nthVal),
        keyMetricLabel: 'Second Difference (2a)',
        keyMetricValue: `Δ² = ${formatNumber(d2)} (a = ${formatNumber(a)})`,
        sumValue: sumVal,
        sumFormatted: formatNumber(sumVal),
        nextTermsStartIndex: k + 1,
        nextTerms,
        differenceRows: rows,
        steps: [
          {
            title: 'Find Constant Second Difference (Δ² = 2a)',
            detail: `First differences Δ¹ = [${firstDiffs.map((v) => formatNumber(v)).join(', ')}] yield a constant second difference Δ² = ${formatNumber(d2)}, so a = ${formatNumber(d2)} ÷ 2 = ${formatNumber(a)}.`,
          },
          {
            title: 'Solve Linear Coefficients b and c',
            detail: `Using 3a + b = Δ¹₁ (${formatNumber(firstDiffs[0])}) gives b = ${formatNumber(b)}. Using a + b + c = a₁ (${formatNumber(a1)}) gives c = ${formatNumber(c)}, forming ${formula}.`,
          },
          {
            title: `Evaluate at n = ${targetN} & Compute Partial Sum`,
            detail: `a${targetN} = ${formatNumber(a)}(${targetN})² + (${formatNumber(b)})(${targetN}) + (${formatNumber(c)}) = ${formatNumber(nthVal)}. Sum S${targetN} = ${formatNumber(sumVal)}.`,
          },
        ],
      };
    }
  }

  // 4. Check Fibonacci-Style Additive Sequence
  if (k >= 3) {
    const isFibonacci = terms
      .slice(2)
      .every((t, idx) => approxEqual(t, terms[idx] + terms[idx + 1]));

    if (isFibonacci) {
      const generated: number[] = [...terms];
      const limit = Math.max(targetN, k + 5);
      for (let i = k; i < limit; i++) {
        const nextVal = generated[i - 1] + generated[i - 2];
        generated.push(nextVal);
      }

      const nthVal = generated[targetN - 1];
      let sumAcc = 0;
      for (let i = 0; i < targetN; i++) {
        sumAcc += generated[i];
      }
      const nextTerms = generated.slice(k, k + 5);

      return {
        isValid: true,
        detectedType: 'fibonacci',
        typeLabel: 'Fibonacci-Style (Additive)',
        formula: `aₙ = aₙ₋₁ + aₙ₋₂ (a₁ = ${formatNumber(terms[0])}, a₂ = ${formatNumber(terms[1])})`,
        nthValue: nthVal,
        nthValueFormatted: formatNumber(nthVal),
        keyMetricLabel: 'Recurrence Rule',
        keyMetricValue: 'Sum of prior 2 terms',
        sumValue: sumAcc,
        sumFormatted: formatNumber(sumAcc),
        nextTermsStartIndex: k + 1,
        nextTerms,
        differenceRows: rows,
        steps: [
          {
            title: 'Identify Additive Recurrence',
            detail: `Every term from position 3 onward equals the sum of the two preceding terms (e.g., ${formatNumber(terms[0])} + ${formatNumber(terms[1])} = ${formatNumber(terms[2])}).`,
          },
          {
            title: 'State Recursive Nth Term Rule',
            detail: `With seed terms a₁ = ${formatNumber(terms[0])} and a₂ = ${formatNumber(terms[1])}, advance iteratively using aₙ = aₙ₋₁ + aₙ₋₂.`,
          },
          {
            title: `Iterate to Position n = ${targetN}`,
            detail: `Stepping forward through the recurrence produces a${targetN} = ${formatNumber(nthVal)} and cumulative sum S${targetN} = ${formatNumber(sumAcc)}.`,
          },
        ],
      };
    }
  }

  // 5. Unrecognized pattern — still show difference table so user can inspect gaps
  return {
    isValid: false,
    errorMessage:
      'No constant arithmetic difference, geometric ratio, quadratic second difference, or Fibonacci rule matched all entered terms. Inspect the difference table below for typos or non-polynomial gaps.',
    detectedType: 'unrecognized',
    typeLabel: 'Custom / Non-Standard',
    formula: 'No standard closed-form match',
    nthValue: null,
    nthValueFormatted: '—',
    keyMetricLabel: 'First Differences (Δ¹)',
    keyMetricValue: firstDiffs.map((v) => formatNumber(v)).join(', '),
    sumValue: null,
    sumFormatted: '—',
    nextTermsStartIndex: k + 1,
    nextTerms: [],
    differenceRows: rows,
    steps: [
      {
        title: 'Computed First Differences (Δ¹)',
        detail: `Consecutive gaps are [${firstDiffs.map((v) => formatNumber(v)).join(', ')}], which are not constant.`,
      },
      {
        title: 'Computed Second Differences (Δ²)',
        detail:
          secondDiffs.length > 0
            ? `Second differences are [${secondDiffs.map((v) => formatNumber(v)).join(', ')}], which also vary.`
            : 'Enter at least 4 terms to evaluate whether second differences stabilize.',
      },
    ],
  };
}

function solveFromParameters(
  paramType: ParamSequenceType,
  a1: number,
  d: number,
  r: number,
  quadA: number,
  quadB: number,
  quadC: number,
  targetN: number
): SequenceResult {
  if (!Number.isInteger(targetN) || targetN < 1 || targetN > 10000) {
    return {
      isValid: false,
      errorMessage: 'Target position n must be a whole integer between 1 and 10,000.',
      detectedType: 'unrecognized',
      typeLabel: 'Invalid Target n',
      formula: '—',
      nthValue: null,
      nthValueFormatted: '—',
      keyMetricLabel: 'Parameter',
      keyMetricValue: '—',
      sumValue: null,
      sumFormatted: '—',
      nextTermsStartIndex: 1,
      nextTerms: [],
      differenceRows: [],
      steps: [],
    };
  }

  if (paramType === 'arithmetic') {
    if (!Number.isFinite(a1) || !Number.isFinite(d)) {
      return {
        isValid: false,
        errorMessage: 'Enter valid numbers for first term a₁ and common difference d.',
        detectedType: 'unrecognized',
        typeLabel: 'Invalid Parameters',
        formula: '—',
        nthValue: null,
        nthValueFormatted: '—',
        keyMetricLabel: 'Common Difference (d)',
        keyMetricValue: '—',
        sumValue: null,
        sumFormatted: '—',
        nextTermsStartIndex: 1,
        nextTerms: [],
        differenceRows: [],
        steps: [],
      };
    }

    const zeroTerm = cleanNumber(a1 - d);
    const formula = formatLinearFormula(d, zeroTerm);
    const nthVal = cleanNumber(a1 + (targetN - 1) * d);
    const sumVal = cleanNumber((targetN / 2) * (2 * a1 + (targetN - 1) * d));
    const previewTerms = Array.from({ length: 5 }, (_, idx) => cleanNumber(a1 + idx * d));
    const { rows } = buildDifferenceRows(previewTerms);
    const nextTerms = Array.from({ length: 5 }, (_, idx) =>
      cleanNumber(a1 + (targetN + idx) * d)
    );

    return {
      isValid: true,
      detectedType: approxEqual(d, 0) ? 'constant' : 'arithmetic',
      typeLabel: approxEqual(d, 0) ? 'Constant Sequence' : 'Arithmetic (Linear)',
      formula,
      nthValue: nthVal,
      nthValueFormatted: formatNumber(nthVal),
      keyMetricLabel: 'Common Difference (d)',
      keyMetricValue: `d = ${formatNumber(d)}`,
      sumValue: sumVal,
      sumFormatted: formatNumber(sumVal),
      nextTermsStartIndex: targetN + 1,
      nextTerms,
      differenceRows: rows,
      steps: [
        {
          title: 'Simplify General Arithmetic Formula',
          detail: `Plug a₁ = ${formatNumber(a1)} and d = ${formatNumber(d)} into aₙ = a₁ + (n − 1)d to get ${formula}.`,
        },
        {
          title: `Solve for Target Position n = ${targetN}`,
          detail: `a${targetN} = ${formatNumber(a1)} + (${targetN} − 1) × (${formatNumber(d)}) = ${formatNumber(nthVal)}.`,
        },
        {
          title: `Calculate Partial Sum S${targetN}`,
          detail: `S${targetN} = (${targetN}/2) × (${formatNumber(a1)} + ${formatNumber(nthVal)}) = ${formatNumber(sumVal)}.`,
        },
      ],
    };
  }

  if (paramType === 'geometric') {
    if (!Number.isFinite(a1) || !Number.isFinite(r)) {
      return {
        isValid: false,
        errorMessage: 'Enter valid numbers for first term a₁ and common ratio r.',
        detectedType: 'unrecognized',
        typeLabel: 'Invalid Parameters',
        formula: '—',
        nthValue: null,
        nthValueFormatted: '—',
        keyMetricLabel: 'Common Ratio (r)',
        keyMetricValue: '—',
        sumValue: null,
        sumFormatted: '—',
        nextTermsStartIndex: 1,
        nextTerms: [],
        differenceRows: [],
        steps: [],
      };
    }

    const formula = formatGeometricFormula(a1, r);
    const nthVal = cleanNumber(a1 * Math.pow(r, targetN - 1));
    const sumVal = approxEqual(r, 1)
      ? cleanNumber(targetN * a1)
      : cleanNumber((a1 * (1 - Math.pow(r, targetN))) / (1 - r));
    const previewTerms = Array.from({ length: 5 }, (_, idx) =>
      cleanNumber(a1 * Math.pow(r, idx))
    );
    const { rows } = buildDifferenceRows(previewTerms);
    const nextTerms = Array.from({ length: 5 }, (_, idx) =>
      cleanNumber(a1 * Math.pow(r, targetN + idx))
    );

    return {
      isValid: true,
      detectedType: 'geometric',
      typeLabel: 'Geometric (Exponential)',
      formula,
      nthValue: nthVal,
      nthValueFormatted: formatNumber(nthVal),
      keyMetricLabel: 'Common Ratio (r)',
      keyMetricValue: `r = ${formatNumber(r)}`,
      sumValue: sumVal,
      sumFormatted: formatNumber(sumVal),
      nextTermsStartIndex: targetN + 1,
      nextTerms,
      differenceRows: rows,
      steps: [
        {
          title: 'Build Geometric Exponential Rule',
          detail: `Substitute a₁ = ${formatNumber(a1)} and r = ${formatNumber(r)} into aₙ = a₁ × r^(n − 1) to get ${formula}.`,
        },
        {
          title: `Evaluate Term a${targetN}`,
          detail: `a${targetN} = ${formatNumber(a1)} × (${formatNumber(r)})^${targetN - 1} = ${formatNumber(nthVal)}.`,
        },
        {
          title: `Calculate Partial Sum S${targetN}`,
          detail: approxEqual(r, 1)
            ? `Because r = 1, S${targetN} = ${targetN} × ${formatNumber(a1)} = ${formatNumber(sumVal)}.`
            : `S${targetN} = ${formatNumber(a1)} × (1 − (${formatNumber(r)})^${targetN}) / (1 − ${formatNumber(r)}) = ${formatNumber(sumVal)}.`,
        },
      ],
    };
  }

  // Quadratic
  if (!Number.isFinite(quadA) || !Number.isFinite(quadB) || !Number.isFinite(quadC)) {
    return {
      isValid: false,
      errorMessage: 'Enter valid numbers for quadratic coefficients a, b, and c.',
      detectedType: 'unrecognized',
      typeLabel: 'Invalid Parameters',
      formula: '—',
      nthValue: null,
      nthValueFormatted: '—',
      keyMetricLabel: 'Second Difference (2a)',
      keyMetricValue: '—',
      sumValue: null,
      sumFormatted: '—',
      nextTermsStartIndex: 1,
      nextTerms: [],
      differenceRows: [],
      steps: [],
    };
  }

  const evalQuad = (pos: number) => cleanNumber(quadA * pos * pos + quadB * pos + quadC);
  const formula = formatQuadraticFormula(quadA, quadB, quadC);
  const nthVal = evalQuad(targetN);
  const sumVal = cleanNumber(
    (quadA * targetN * (targetN + 1) * (2 * targetN + 1)) / 6 +
      (quadB * targetN * (targetN + 1)) / 2 +
      quadC * targetN
  );
  const previewTerms = Array.from({ length: 5 }, (_, idx) => evalQuad(idx + 1));
  const { rows } = buildDifferenceRows(previewTerms);
  const nextTerms = Array.from({ length: 5 }, (_, idx) => evalQuad(targetN + 1 + idx));

  return {
    isValid: true,
    detectedType: 'quadratic',
    typeLabel: 'Quadratic (2nd-Order)',
    formula,
    nthValue: nthVal,
    nthValueFormatted: formatNumber(nthVal),
    keyMetricLabel: 'Second Difference (2a)',
    keyMetricValue: `Δ² = ${formatNumber(2 * quadA)} (a = ${formatNumber(quadA)})`,
    sumValue: sumVal,
    sumFormatted: formatNumber(sumVal),
    nextTermsStartIndex: targetN + 1,
    nextTerms,
    differenceRows: rows,
    steps: [
      {
        title: 'Construct Quadratic Rule',
        detail: `Using a = ${formatNumber(quadA)}, b = ${formatNumber(quadB)}, and c = ${formatNumber(quadC)} yields ${formula}.`,
      },
      {
        title: `Evaluate at Position n = ${targetN}`,
        detail: `a${targetN} = (${formatNumber(quadA)})(${targetN})² + (${formatNumber(quadB)})(${targetN}) + (${formatNumber(quadC)}) = ${formatNumber(nthVal)}.`,
      },
      {
        title: `Calculate Partial Sum S${targetN}`,
        detail: `Applying closed-form power summation for Σ(an² + bn + c) gives S${targetN} = ${formatNumber(sumVal)}.`,
      },
    ],
  };
}

export default function NthTermCalculator() {
  const [mode, setMode] = useState<CalculatorMode>('sequence');
  const [sequenceInput, setSequenceInput] = useState<string>(DEFAULT_SEQUENCE);
  const [targetNInput, setTargetNInput] = useState<string>(String(DEFAULT_TARGET_N));
  const [activePresetId, setActivePresetId] = useState<string>('linear-arithmetic');

  // Known parameter inputs
  const [paramType, setParamType] = useState<ParamSequenceType>('arithmetic');
  const [paramA1, setParamA1] = useState<string>('3');
  const [paramD, setParamD] = useState<string>('4');
  const [paramR, setParamR] = useState<string>('3');
  const [quadA, setQuadA] = useState<string>('1');
  const [quadB, setQuadB] = useState<string>('2');
  const [quadC, setQuadC] = useState<string>('1');

  const [copied, setCopied] = useState<boolean>(false);

  const parsedTargetN = Number(targetNInput);

  const result = useMemo<SequenceResult>(() => {
    if (mode === 'sequence') {
      return solveFromSequence(sequenceInput, parsedTargetN);
    }
    return solveFromParameters(
      paramType,
      Number(paramA1),
      Number(paramD),
      Number(paramR),
      Number(quadA),
      Number(quadB),
      Number(quadC),
      parsedTargetN
    );
  }, [mode, sequenceInput, parsedTargetN, paramType, paramA1, paramD, paramR, quadA, quadB, quadC]);

  const handlePresetClick = (preset: ScenarioPreset) => {
    setMode('sequence');
    setSequenceInput(preset.sequence);
    setTargetNInput(String(preset.targetN));
    setActivePresetId(preset.id);
    setCopied(false);
  };

  const handleReset = () => {
    setMode('sequence');
    setSequenceInput(DEFAULT_SEQUENCE);
    setTargetNInput(String(DEFAULT_TARGET_N));
    setActivePresetId('linear-arithmetic');
    setParamType('arithmetic');
    setParamA1('3');
    setParamD('4');
    setParamR('3');
    setQuadA('1');
    setQuadB('2');
    setQuadC('1');
    setCopied(false);
  };

  const handleCopySolution = async () => {
    if (!result.isValid) return;
    const summaryLines = [
      `Nth Term Calculator Solution`,
      `Sequence Type: ${result.typeLabel}`,
      `Formula: ${result.formula}`,
      `Value at n = ${parsedTargetN}: ${result.nthValueFormatted}`,
      `Sum of first ${parsedTargetN} terms (Sₙ): ${result.sumFormatted}`,
      `${result.keyMetricLabel}: ${result.keyMetricValue}`,
      `Next 5 Terms (a${result.nextTermsStartIndex}–a${result.nextTermsStartIndex + 4}): ${result.nextTerms.map((v) => formatNumber(v)).join(', ')}`,
      '',
      'Step-by-Step Breakdown:',
      ...result.steps.map((s, idx) => `${idx + 1}. ${s.title}: ${s.detail}`),
    ];

    try {
      await navigator.clipboard.writeText(summaryLines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10 text-slate-900">
      {/* Scenario Presets Strip (SXO) */}
      <section aria-labelledby="presets-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="presets-heading" className="text-sm font-semibold text-slate-700">
            Quick Scenario Presets
          </h2>
          <span className="text-xs text-slate-500">
            Click a preset to auto-fill sequence terms and target position
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = mode === 'sequence' && activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  isActive
                    ? 'bg-sky-50 border-sky-600 text-sky-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="block truncate font-mono tabular-nums">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Interactive Calculator */}
      <section
        aria-label="Interactive Nth Term Calculator"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Mode & Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5 shadow-xs">
          {/* Mode Switcher */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-600">
              Calculation Mode
            </span>
            <div
              role="tablist"
              aria-label="Calculator input mode"
              className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'sequence'}
                onClick={() => setMode('sequence')}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  mode === 'sequence'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Find Formula from Sequence
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'parameters'}
                onClick={() => setMode('parameters')}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  mode === 'parameters'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Known Parameters
              </button>
            </div>
          </div>

          {mode === 'sequence' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="sequence-terms-input"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Sequence Terms (comma-separated)
                </label>
                <input
                  id="sequence-terms-input"
                  type="text"
                  value={sequenceInput}
                  onChange={(e) => {
                    setSequenceInput(e.target.value);
                    setActivePresetId('');
                  }}
                  placeholder="e.g. 5, 9, 13, 17"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Enter 3+ terms to auto-detect Arithmetic, Geometric, Quadratic, or Fibonacci rules. Supports negatives and decimals.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Sequence Type
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {(['arithmetic', 'geometric', 'quadratic'] as ParamSequenceType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setParamType(type)}
                      className={`px-2.5 py-2 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                        paramType === type
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {paramType === 'arithmetic' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="param-a1-arith"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      First Term (a₁)
                    </label>
                    <input
                      id="param-a1-arith"
                      type="number"
                      step="any"
                      value={paramA1}
                      onChange={(e) => setParamA1(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-d"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Common Diff (d)
                    </label>
                    <input
                      id="param-d"
                      type="number"
                      step="any"
                      value={paramD}
                      onChange={(e) => setParamD(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                </div>
              )}

              {paramType === 'geometric' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="param-a1-geo"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      First Term (a₁)
                    </label>
                    <input
                      id="param-a1-geo"
                      type="number"
                      step="any"
                      value={paramA1}
                      onChange={(e) => setParamA1(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-r"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Common Ratio (r)
                    </label>
                    <input
                      id="param-r"
                      type="number"
                      step="any"
                      value={paramR}
                      onChange={(e) => setParamR(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                </div>
              )}

              {paramType === 'quadratic' && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="param-quad-a"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      n² Coeff (a)
                    </label>
                    <input
                      id="param-quad-a"
                      type="number"
                      step="any"
                      value={quadA}
                      onChange={(e) => setQuadA(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-quad-b"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      n Coeff (b)
                    </label>
                    <input
                      id="param-quad-b"
                      type="number"
                      step="any"
                      value={quadB}
                      onChange={(e) => setQuadB(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-quad-c"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Constant (c)
                    </label>
                    <input
                      id="param-quad-c"
                      type="number"
                      step="any"
                      value={quadC}
                      onChange={(e) => setQuadC(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Target Position n */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="target-n-input"
                className="text-sm font-semibold text-slate-800"
              >
                Target Position (n)
              </label>
              <div className="flex items-center gap-1">
                {[10, 20, 50, 100].map((quickN) => (
                  <button
                    key={quickN}
                    type="button"
                    onClick={() => setTargetNInput(String(quickN))}
                    className={`px-2 py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                      parsedTargetN === quickN
                        ? 'bg-sky-50 border-sky-600 text-sky-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    n={quickN}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="target-n-input"
              type="number"
              min={1}
              max={10000}
              step={1}
              value={targetNInput}
              onChange={(e) => setTargetNInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopySolution}
              disabled={!result.isValid}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <svg
                className="w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {copied ? (
                  <polyline points="20 6 9 17 4 12" />
                ) : (
                  <>
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </>
                )}
              </svg>
              <span>{copied ? 'Copied Solution' : 'Copy Solution'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right Column: Primary Results & Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          {!result.isValid && result.errorMessage && (
            <div
              role="alert"
              className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-sm"
            >
              <p className="font-semibold">Check Sequence Input</p>
              <p className="mt-1 text-amber-900">{result.errorMessage}</p>
            </div>
          )}

          {/* Primary Hero Output Card */}
          <div className="bg-slate-900 text-white rounded-xl p-5 sm:p-6 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-300">
                  Exact Nth Term Formula
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-white tabular-nums break-words">
                  {result.formula}
                </p>
              </div>
              <div className="sm:text-right space-y-1.5 pt-4 sm:pt-0 border-t sm:border-t-0 sm:border-l border-slate-700/80 sm:pl-5">
                <p className="text-xs font-medium text-slate-300">
                  Value at Position n = {Number.isInteger(parsedTargetN) && parsedTargetN > 0 ? parsedTargetN : '—'}
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-sky-400 tabular-nums">
                  {result.nthValueFormatted}
                </p>
              </div>
            </div>
          </div>

          {/* 4 Secondary Mini-Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">Sequence Type Detected</p>
              <p className="text-base font-semibold text-slate-900">{result.typeLabel}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">{result.keyMetricLabel}</p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {result.keyMetricValue}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Sum of First {Number.isInteger(parsedTargetN) && parsedTargetN > 0 ? parsedTargetN : 'n'} Terms (Sₙ)
              </p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {result.sumFormatted}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Next 5 Terms (a{result.nextTermsStartIndex}–a{result.nextTermsStartIndex + 4})
              </p>
              <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {result.nextTerms.length > 0
                  ? result.nextTerms.map((v) => formatNumber(v)).join(', ')
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Step-by-Step Difference & Term Breakdown */}
      {result.differenceRows.length > 0 && (
        <section
          aria-labelledby="breakdown-heading"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="breakdown-heading" className="text-lg font-semibold text-slate-900">
              Visual Difference Table &amp; Step-by-Step Substitution
            </h2>
            <span className="text-xs text-slate-500">
              Comparing consecutive first differences (Δ¹) and second differences (Δ²)
            </span>
          </div>

          {/* Horizontal Difference Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    Metric
                  </th>
                  {result.differenceRows.map((row) => (
                    <th
                      key={`head-${row.position}`}
                      scope="col"
                      className="px-4 py-2.5 text-center font-mono tabular-nums whitespace-nowrap"
                    >
                      n = {row.position}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono text-sm tabular-nums">
                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3 font-sans text-xs font-semibold text-slate-700 bg-slate-50/60 whitespace-nowrap"
                  >
                    Term Value (aₙ)
                  </th>
                  {result.differenceRows.map((row) => (
                    <td
                      key={`term-${row.position}`}
                      className="px-4 py-3 text-center font-semibold text-slate-900 whitespace-nowrap"
                    >
                      {formatNumber(row.term)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3 font-sans text-xs font-semibold text-slate-700 bg-slate-50/60 whitespace-nowrap"
                  >
                    1st Difference (Δ¹)
                  </th>
                  {result.differenceRows.map((row) => (
                    <td
                      key={`d1-${row.position}`}
                      className="px-4 py-3 text-center text-sky-700 whitespace-nowrap"
                    >
                      {row.firstDiff !== null
                        ? `${row.firstDiff > 0 ? '+' : ''}${formatNumber(row.firstDiff)}`
                        : '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="px-4 py-3 font-sans text-xs font-semibold text-slate-700 bg-slate-50/60 whitespace-nowrap"
                  >
                    2nd Difference (Δ²)
                  </th>
                  {result.differenceRows.map((row) => (
                    <td
                      key={`d2-${row.position}`}
                      className="px-4 py-3 text-center text-slate-600 whitespace-nowrap"
                    >
                      {row.secondDiff !== null
                        ? `${row.secondDiff > 0 ? '+' : ''}${formatNumber(row.secondDiff)}`
                        : '—'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Explicit Algebraic Substitution Steps */}
          {result.steps.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Algebraic Solution Steps
              </h3>
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {result.steps.map((step, index) => (
                  <li
                    key={step.title}
                    className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5"
                  >
                    <p className="text-xs font-semibold text-sky-700">
                      0{index + 1}. {step.title}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">{step.detail}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {/* AEO Quick Answer & Formula Box (45-60 words) */}
      <section
        aria-labelledby="quick-answer-heading"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-2.5"
      >
        <h2 id="quick-answer-heading" className="text-lg font-semibold text-slate-900">
          How an Nth Term Calculator Works
        </h2>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          An nth term calculator identifies the algebraic rule governing a number sequence and computes any term at position n. Depending on the pattern, it applies the arithmetic formula aₙ = a₁ + (n − 1)d, the geometric formula aₙ = a₁ × r^(n − 1), or the quadratic second-difference model aₙ = an² + bn + c.
        </p>
      </section>

      {/* GEO/AIO Sequence Formula Comparison Table */}
      <section aria-labelledby="comparison-heading" className="space-y-3">
        <h2 id="comparison-heading" className="text-lg font-semibold text-slate-900">
          Sequence Formula Reference Table
        </h2>
        <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Sequence Type
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Pattern Rule
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  General Nth Term Formula
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Sum Formula (Sₙ)
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Example Sequence
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm text-slate-700">
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                  Arithmetic (Linear)
                </td>
                <td className="px-4 py-3">Constant first difference (+d)</td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  aₙ = a₁ + (n − 1)d
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  Sₙ = (n/2)(2a₁ + (n − 1)d)
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  3, 7, 11, 15 (aₙ = 4n − 1)
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                  Geometric (Exponential)
                </td>
                <td className="px-4 py-3">Constant ratio between terms (×r)</td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  aₙ = a₁ × r^(n − 1)
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  Sₙ = a₁(1 − rⁿ) / (1 − r)
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  2, 6, 18, 54 (aₙ = 2 × 3^(n − 1))
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                  Quadratic (2nd-Order)
                </td>
                <td className="px-4 py-3">Constant second difference (Δ² = 2a)</td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  aₙ = an² + bn + c
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  a·Σn² + b·Σn + c·n
                </td>
                <td className="px-4 py-3 font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                  4, 9, 16, 25 (aₙ = n² + 2n + 1)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 5 Question-Based FAQs */}
      <section aria-labelledby="faq-heading" className="space-y-4">
        <h2 id="faq-heading" className="text-lg font-semibold text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              How does an nth term calculator find a sequence formula?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              An nth term calculator inspects consecutive terms to check whether differences or ratios remain constant. If first differences match, it builds a linear arithmetic rule. If ratios match, it generates a geometric power formula. If second differences stay constant, it solves simultaneous coefficients for a quadratic equation.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              What is the difference between an arithmetic and a geometric sequence?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              An arithmetic sequence adds or subtracts a fixed number called the common difference to reach each next term, creating linear growth. A geometric sequence multiplies or divides each term by a constant common ratio, producing rapid exponential growth or decay as the position n increases.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              How do you find the nth term of a quadratic sequence using second differences?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              To solve a quadratic sequence, calculate the first differences between terms, then find the second differences between those gaps. Divide the constant second difference by two to get coefficient a in an² + bn + c, then subtract an² from the original terms to find linear terms bn + c.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              Can this calculator handle negative numbers, decimals, and decreasing sequences?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Yes. The solver accepts negative integers, decimals, and decreasing progressions without extra setup. When terms shrink, the common difference becomes negative or the common ratio drops below one. Alternating positive and negative terms are automatically recognized as geometric sequences with a negative common ratio.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 md:col-span-2">
            <h3 className="text-base font-semibold text-slate-900">
              How do you calculate the sum of the first n terms (Sₙ)?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Once the sequence type is known, the partial sum Sₙ totals every term from position 1 through n. Arithmetic progressions use Sₙ = (n/2)(2a₁ + (n−1)d), geometric series use Sₙ = a₁(1 − rⁿ)/(1 − r), and quadratic sequences sum standard power-of-n identities automatically.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
