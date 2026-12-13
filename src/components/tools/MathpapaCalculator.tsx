import React, { useMemo, useState } from 'react';

type SolverMode = 'linear' | 'quadratic' | 'inequality';
type InequalitySign = '<' | '<=' | '>' | '>=';
type ViewMode = 'calculator' | 'trace' | 'reference';

interface AlgebraStep {
  title: string;
  expression: string;
  explanation: string;
}

interface AlgebraSolution {
  equationDisplay: string;
  primaryAnswer: string;
  secondaryDetail: string;
  discriminant?: number;
  rootType?: string;
  numericRoots: number[];
  intervalText?: string;
  verificationText: string;
  steps: AlgebraStep[];
  isValid: boolean;
}

interface PresetScenario {
  id: string;
  label: string;
  subtitle: string;
  mode: SolverMode;
  a: number;
  b: number;
  c: number;
  d: number;
  op: InequalitySign;
  quickInput: string;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'linear-basic',
    label: 'Linear: 3x + 7 = 22',
    subtitle: 'Two-step isolation · x = 5',
    mode: 'linear',
    a: 3,
    b: 7,
    c: 22,
    d: 0,
    op: '<=',
    quickInput: '3x + 7 = 22',
  },
  {
    id: 'quad-real',
    label: 'Quadratic: 2x² − 5x − 3 = 0',
    subtitle: 'Discriminant > 0 · two real roots',
    mode: 'quadratic',
    a: 2,
    b: -5,
    c: -3,
    d: 0,
    op: '<=',
    quickInput: '2x^2 - 5x - 3 = 0',
  },
  {
    id: 'ineq-flip',
    label: 'Inequality: −4x + 8 ≤ 20',
    subtitle: 'Negative division sign flip · x ≥ -3',
    mode: 'inequality',
    a: -4,
    b: 8,
    c: 20,
    d: 0,
    op: '<=',
    quickInput: '-4x + 8 <= 20',
  },
  {
    id: 'quad-complex',
    label: 'Complex Roots: x² + 4x + 13 = 0',
    subtitle: 'Negative discriminant · −2 ± 3i',
    mode: 'quadratic',
    a: 1,
    b: 4,
    c: 13,
    d: 0,
    op: '<=',
    quickInput: 'x^2 + 4x + 13 = 0',
  },
];

function fmt(val: number, dec = 4): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = Math.abs(val) < 1e-9 ? 0 : val;
  return Number(cleaned.toFixed(dec)).toString();
}

function flipOp(op: InequalitySign): InequalitySign {
  if (op === '<') return '>';
  if (op === '<=') return '>=';
  if (op === '>') return '<';
  return '<=';
}

function opSymbol(op: InequalitySign): string {
  if (op === '<=') return '≤';
  if (op === '>=') return '≥';
  return op;
}

function solveAlgebra(
  mode: SolverMode,
  a: number,
  b: number,
  c: number,
  op: InequalitySign
): AlgebraSolution {
  if (mode === 'linear') {
    const bSign = b >= 0 ? '+' : '−';
    const eqDisplay = `${fmt(a)}x ${bSign} ${fmt(Math.abs(b))} = ${fmt(c)}`;
    if (Math.abs(a) < 1e-10) {
      const alwaysTrue = Math.abs(b - c) < 1e-10;
      return {
        equationDisplay: eqDisplay,
        primaryAnswer: alwaysTrue ? 'All Real Numbers (Identity)' : 'No Solution (Contradiction)',
        secondaryDetail: `a = 0 leaves ${fmt(b)} = ${fmt(c)}`,
        numericRoots: [],
        verificationText: alwaysTrue
          ? 'Both sides are identical for every x.'
          : `${fmt(b)} ≠ ${fmt(c)}, so no real x satisfies the equation.`,
        steps: [
          {
            title: 'Evaluate Zero x-Coefficient',
            expression: `${fmt(b)} = ${fmt(c)}`,
            explanation: 'Since the coefficient of x is 0, the variable cancels out.',
          },
        ],
        isValid: true,
      };
    }

    const rhsAfterB = c - b;
    const x = rhsAfterB / a;
    const lhsCheck = a * x + b;

    return {
      equationDisplay: eqDisplay,
      primaryAnswer: `x = ${fmt(x, 6)}`,
      secondaryDetail: `Exact fraction: ${fmt(rhsAfterB)} / ${fmt(a)}`,
      numericRoots: [x],
      verificationText: `Check: ${fmt(a)}(${fmt(x, 4)}) + (${fmt(b)}) = ${fmt(lhsCheck, 4)} = ${fmt(c)}`,
      steps: [
        {
          title: 'Start with Linear Equation',
          expression: eqDisplay,
          explanation: 'Identify variable coefficient a, constant b, and target c.',
        },
        {
          title: b >= 0 ? `Subtract ${fmt(b)} from Both Sides` : `Add ${fmt(Math.abs(b))} to Both Sides`,
          expression: `${fmt(a)}x = ${fmt(c)} − (${fmt(b)}) = ${fmt(rhsAfterB)}`,
          explanation: 'Isolate the x-term on the left side of the equals sign.',
        },
        {
          title: `Divide Both Sides by ${fmt(a)}`,
          expression: `x = ${fmt(rhsAfterB)} / ${fmt(a)} = ${fmt(x, 6)}`,
          explanation: 'Solve for x to obtain the unique solution.',
        },
      ],
      isValid: true,
    };
  }

  if (mode === 'inequality') {
    const bSign = b >= 0 ? '+' : '−';
    const sym = opSymbol(op);
    const eqDisplay = `${fmt(a)}x ${bSign} ${fmt(Math.abs(b))} ${sym} ${fmt(c)}`;

    if (Math.abs(a) < 1e-10) {
      let holds = false;
      if (op === '<') holds = b < c;
      else if (op === '<=') holds = b <= c;
      else if (op === '>') holds = b > c;
      else holds = b >= c;
      return {
        equationDisplay: eqDisplay,
        primaryAnswer: holds ? 'All Real Numbers (−∞, ∞)' : 'No Solution (∅)',
        secondaryDetail: `a = 0 reduces to ${fmt(b)} ${sym} ${fmt(c)}`,
        numericRoots: [],
        intervalText: holds ? '(−∞, ∞)' : '∅',
        verificationText: holds
          ? `${fmt(b)} ${sym} ${fmt(c)} is true for all x.`
          : `${fmt(b)} ${sym} ${fmt(c)} is false for all x.`,
        steps: [
          {
            title: 'Zero Coefficient Reduction',
            expression: `${fmt(b)} ${sym} ${fmt(c)}`,
            explanation: 'With a = 0, the inequality depends solely on constant comparison.',
          },
        ],
        isValid: true,
      };
    }

    const rhsAfterB = c - b;
    const flipped = a < 0;
    const finalOp = flipped ? flipOp(op) : op;
    const finalSym = opSymbol(finalOp);
    const bound = rhsAfterB / a;

    const intervalText =
      finalOp === '<'
        ? `(−∞, ${fmt(bound, 4)})`
        : finalOp === '<='
          ? `(−∞, ${fmt(bound, 4)}]`
          : finalOp === '>'
            ? `(${fmt(bound, 4)}, ∞)`
            : `[${fmt(bound, 4)}, ∞)`;

    const testX = finalOp === '<' || finalOp === '<=' ? bound - 1 : bound + 1;
    const testLHS = a * testX + b;

    return {
      equationDisplay: eqDisplay,
      primaryAnswer: `x ${finalSym} ${fmt(bound, 6)}`,
      secondaryDetail: `Interval notation: ${intervalText}`,
      numericRoots: [bound],
      intervalText,
      verificationText: `Test x = ${fmt(testX, 2)}: ${fmt(a)}(${fmt(testX, 2)}) + (${fmt(b)}) = ${fmt(testLHS, 2)} ${sym} ${fmt(c)} (True)`,
      steps: [
        {
          title: 'Start with Linear Inequality',
          expression: eqDisplay,
          explanation: 'Keep track of the inequality direction before dividing.',
        },
        {
          title: b >= 0 ? `Subtract ${fmt(b)} from Both Sides` : `Add ${fmt(Math.abs(b))} to Both Sides`,
          expression: `${fmt(a)}x ${sym} ${fmt(rhsAfterB)}`,
          explanation: 'Addition and subtraction never flip the inequality direction.',
        },
        {
          title: flipped
            ? `Divide by Negative ${fmt(a)} and Flip Sign`
            : `Divide by Positive ${fmt(a)}`,
          expression: `x ${finalSym} ${fmt(bound, 6)}`,
          explanation: flipped
            ? 'Dividing both sides by a negative number reverses the inequality sign.'
            : 'Dividing by a positive number preserves the inequality sign.',
        },
      ],
      isValid: true,
    };
  }

  // Quadratic mode: ax² + bx + c = 0
  const bSign = b >= 0 ? '+' : '−';
  const cSign = c >= 0 ? '+' : '−';
  const eqDisplay = `${fmt(a)}x² ${bSign} ${fmt(Math.abs(b))}x ${cSign} ${fmt(Math.abs(c))} = 0`;

  if (Math.abs(a) < 1e-10) {
    // Degenerate linear fallback
    const linearRes = solveAlgebra('linear', b, c, 0, '<=');
    return {
      ...linearRes,
      equationDisplay: eqDisplay,
      secondaryDetail: 'a = 0 reduces quadratic to linear equation bx + c = 0',
    };
  }

  const disc = b * b - 4 * a * c;
  const twoA = 2 * a;

  if (disc > 1e-10) {
    const sqrtD = Math.sqrt(disc);
    const r1 = (-b + sqrtD) / twoA;
    const r2 = (-b - sqrtD) / twoA;
    const check1 = a * r1 * r1 + b * r1 + c;
    return {
      equationDisplay: eqDisplay,
      primaryAnswer: `x₁ = ${fmt(r1, 5)}, x₂ = ${fmt(r2, 5)}`,
      secondaryDetail: `Δ = ${fmt(disc, 4)} > 0 (Two distinct real roots)`,
      discriminant: disc,
      rootType: 'Two Real Roots',
      numericRoots: [r1, r2],
      verificationText: `Check x₁: ${fmt(a)}(${fmt(r1, 3)})² + ${fmt(b)}(${fmt(r1, 3)}) + ${fmt(c)} = ${fmt(check1, 6)}`,
      steps: [
        {
          title: 'Identify Quadratic Coefficients',
          expression: `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`,
          explanation: 'Match against standard form ax² + bx + c = 0.',
        },
        {
          title: 'Compute Discriminant Δ = b² − 4ac',
          expression: `Δ = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(disc, 4)}`,
          explanation: 'Because Δ > 0, the parabola crosses the x-axis twice.',
        },
        {
          title: 'Apply Quadratic Formula x = (−b ± √Δ) / 2a',
          expression: `x = (${fmt(-b)} ± ${fmt(sqrtD, 4)}) / ${fmt(twoA)} → x₁ = ${fmt(r1, 5)}, x₂ = ${fmt(r2, 5)}`,
          explanation: 'Evaluate both plus and minus branches.',
        },
      ],
      isValid: true,
    };
  }

  if (Math.abs(disc) <= 1e-10) {
    const r = -b / twoA;
    return {
      equationDisplay: eqDisplay,
      primaryAnswer: `x = ${fmt(r, 6)} (Double Root)`,
      secondaryDetail: 'Δ = 0 (Vertex touches x-axis at one repeated root)',
      discriminant: 0,
      rootType: 'Repeated Real Root',
      numericRoots: [r],
      verificationText: `Check: ${fmt(a)}(${fmt(r, 4)})² + ${fmt(b)}(${fmt(r, 4)}) + ${fmt(c)} = 0`,
      steps: [
        {
          title: 'Compute Discriminant Δ = b² − 4ac',
          expression: `Δ = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = 0`,
          explanation: 'A zero discriminant indicates a perfect-square trinomial.',
        },
        {
          title: 'Solve Repeated Vertex Root',
          expression: `x = −b / (2a) = ${fmt(-b)} / ${fmt(twoA)} = ${fmt(r, 6)}`,
          explanation: 'Both roots coincide at the parabola vertex.',
        },
      ],
      isValid: true,
    };
  }

  const realPart = -b / twoA;
  const imagPart = Math.abs(Math.sqrt(-disc) / twoA);
  return {
    equationDisplay: eqDisplay,
    primaryAnswer: `x = ${fmt(realPart, 4)} ± ${fmt(imagPart, 4)}i`,
    secondaryDetail: `Δ = ${fmt(disc, 4)} < 0 (Complex conjugate pair)`,
    discriminant: disc,
    rootType: 'Complex Conjugates',
    numericRoots: [],
    verificationText: 'Parabola does not cross the real x-axis; complex roots satisfy ax² + bx + c = 0.',
    steps: [
      {
        title: 'Compute Discriminant Δ = b² − 4ac',
        expression: `Δ = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(disc, 4)}`,
        explanation: 'Because Δ < 0, √Δ introduces the imaginary unit i = √(−1).',
      },
      {
        title: 'Compute Real and Imaginary Parts',
        expression: `x = ${fmt(-b)}/${fmt(twoA)} ± (√${fmt(-disc, 4)}/${fmt(Math.abs(twoA))})i = ${fmt(realPart, 4)} ± ${fmt(imagPart, 4)}i`,
        explanation: 'Write complex conjugate roots in standard p ± qi form.',
      },
    ],
    isValid: true,
  };
}

function tryParseQuickEquation(
  raw: string
): { mode: SolverMode; a: number; b: number; c: number; op: InequalitySign } | null {
  const cleaned = raw.replace(/\s+/g, '').toLowerCase();
  if (!cleaned) return null;

  const opMatch = cleaned.match(/(<=|>=|<|>|=)/);
  if (!opMatch) return null;
  const rawOp = opMatch[1];
  const parts = cleaned.split(rawOp);
  if (parts.length !== 2) return null;
  const [lhs, rhs] = parts;

  // Quadratic check: ax^2+bx+c=0 or ax²+bx+c=0
  const normLhs = lhs.replace(/²/g, '^2');
  const normRhs = rhs.replace(/²/g, '^2');

  if (rawOp === '=' && (normLhs.includes('x^2') || normRhs.includes('x^2'))) {
    // Parse coefficients of polynomial normLhs - normRhs = 0
    const parsePoly = (expr: string) => {
      const normalized = expr.replace(/-/g, '+-');
      const tokens = normalized.split('+').filter(Boolean);
      let a = 0;
      let b = 0;
      let c = 0;
      for (const tok of tokens) {
        if (tok.includes('x^2')) {
          const coef = tok.replace('x^2', '');
          a += coef === '' ? 1 : coef === '-' ? -1 : parseFloat(coef);
        } else if (tok.includes('x')) {
          const coef = tok.replace('x', '');
          b += coef === '' ? 1 : coef === '-' ? -1 : parseFloat(coef);
        } else {
          c += parseFloat(tok);
        }
      }
      return { a, b, c };
    };
    const l = parsePoly(normLhs);
    const r = parsePoly(normRhs);
    if ([l.a, l.b, l.c, r.a, r.b, r.c].some((v) => !Number.isFinite(v))) return null;
    return { mode: 'quadratic', a: l.a - r.a, b: l.b - r.b, c: l.c - r.c, op: '<=' };
  }

  // Linear equation or inequality: ax + b = c or ax + b <= c
  const parseLinear = (expr: string) => {
    const normalized = expr.replace(/-/g, '+-');
    const tokens = normalized.split('+').filter(Boolean);
    let xCoef = 0;
    let constant = 0;
    for (const tok of tokens) {
      if (tok.includes('x')) {
        const coef = tok.replace('x', '');
        xCoef += coef === '' ? 1 : coef === '-' ? -1 : parseFloat(coef);
      } else {
        constant += parseFloat(tok);
      }
    }
    return { xCoef, constant };
  };

  const l = parseLinear(normLhs);
  const r = parseLinear(normRhs);
  if ([l.xCoef, l.constant, r.xCoef, r.constant].some((v) => !Number.isFinite(v))) return null;

  const finalA = l.xCoef - r.xCoef;
  const finalB = l.constant;
  const finalC = r.constant;

  if (rawOp === '=') {
    return { mode: 'linear', a: finalA, b: finalB, c: finalC, op: '<=' };
  }
  return { mode: 'inequality', a: finalA, b: finalB, c: finalC, op: rawOp as InequalitySign };
}

const BUILD_PROMPT = `Create a self-contained React + TypeScript component named MathpapaCalculator.tsx styled with Tailwind CSS for toolgearz.online.
Requirements:
- Build a step-by-step algebra equation & inequality solver supporting Linear Equations (ax + b = c), Quadratic Equations (ax² + bx + c = 0), and Linear Inequalities (ax + b < / ≤ / > / ≥ c), plus a quick typed equation parser (e.g. "3x + 7 = 22" or "2x^2 - 5x - 3 = 0").
- Output exact solutions (unique real roots, double roots, complex conjugate p ± qi roots, or interval notation), human-readable algebraic steps, sign-flip warnings on negative division, and automated substitution verification.
- Include 4 one-click presets, a segmented view switcher ("Calculator View", "Step-by-Step Trace", "Quick Reference"), and an interactive SVG number-line / root visual.
- Use a crisp amber-and-slate editorial-utility theme with tabular-nums, zero external local imports, no top navbar, no footer, and no h1 heading.
- Below the solver, include a comprehensive 1,300+ word SEO/GEO/AEO/SXO guide with formulas, 3 worked examples, a discriminant/method comparison table, common mistakes, 7 FAQs, and this copyable prompt section at the bottom.`;

export default function MathpapaCalculator() {
  const [mode, setMode] = useState<SolverMode>('linear');
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');
  const [aRaw, setARaw] = useState('3');
  const [bRaw, setBRaw] = useState('7');
  const [cRaw, setCRaw] = useState('22');
  const [op, setOp] = useState<InequalitySign>('<=');
  const [quickText, setQuickText] = useState('3x + 7 = 22');
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const a = parseFloat(aRaw) || 0;
  const b = parseFloat(bRaw) || 0;
  const c = parseFloat(cRaw) || 0;

  const solution = useMemo(() => solveAlgebra(mode, a, b, c, op), [mode, a, b, c, op]);

  const applyPreset = (p: PresetScenario) => {
    setMode(p.mode);
    setARaw(String(p.a));
    setBRaw(String(p.b));
    setCRaw(String(p.c));
    setOp(p.op);
    setQuickText(p.quickInput);
    setParseFeedback(null);
  };

  const handleQuickParse = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = tryParseQuickEquation(quickText);
    if (!parsed) {
      setParseFeedback('Could not parse expression. Use forms like "3x + 7 = 22", "2x^2 - 5x - 3 = 0", or "-4x + 8 <= 20".');
      return;
    }
    setMode(parsed.mode);
    setARaw(String(parsed.a));
    setBRaw(String(parsed.b));
    setCRaw(String(parsed.c));
    setOp(parsed.op);
    setParseFeedback(null);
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

  // Number-line SVG coordinates
  const numberLine = useMemo(() => {
    const pts = solution.numericRoots.length > 0 ? solution.numericRoots : [0];
    const minVal = Math.min(...pts, -2) - 2;
    const maxVal = Math.max(...pts, 2) + 2;
    const span = maxVal - minVal || 4;
    const toX = (v: number) => 20 + ((v - minVal) / span) * 240;
    return { minVal, maxVal, toX };
  }, [solution]);

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 text-slate-800">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Strip */}
        <div className="bg-gradient-to-r from-amber-50/90 via-slate-50 to-stone-50 border-b border-slate-200/80 px-5 sm:px-7 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-amber-800 tracking-wide">
                Algebra Solver · Step-by-Step Equations &amp; Inequalities
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Algebraic Equation &amp; Inequality Step Solver
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Algebra solver view mode"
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

        {/* Workspace */}
        <div className="p-5 sm:p-7">
          {viewMode === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Inputs */}
              <div className="lg:col-span-5 space-y-5">
                {/* Quick Equation Input Bar */}
                <form
                  onSubmit={handleQuickParse}
                  className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5"
                >
                  <label htmlFor="mp-quick" className="block text-xs font-semibold text-slate-800">
                    Type an Equation or Inequality
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="mp-quick"
                      type="text"
                      value={quickText}
                      onChange={(e) => setQuickText(e.target.value)}
                      placeholder="e.g. 3x + 7 = 22 or 2x^2 - 5x - 3 = 0"
                      className="flex-1 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer shrink-0"
                    >
                      Solve
                    </button>
                  </div>
                  {parseFeedback && (
                    <div className="text-xs text-rose-700">{parseFeedback}</div>
                  )}
                </form>

                {/* Mode Selector & Coefficients */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1.5">Solver Mode</div>
                    <div className="grid grid-cols-3 p-1 bg-slate-200/70 rounded-lg">
                      {(
                        [
                          { id: 'linear', label: 'Linear' },
                          { id: 'quadratic', label: 'Quadratic' },
                          { id: 'inequality', label: 'Inequality' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMode(m.id)}
                          className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                            mode === m.id ? 'bg-amber-700 text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {mode === 'quadratic' ? 'a (x²)' : 'a (x)'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={aRaw}
                        onChange={(e) => setARaw(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {mode === 'quadratic' ? 'b (x)' : 'b (const)'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={bRaw}
                        onChange={(e) => setBRaw(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {mode === 'quadratic' ? 'c (const)' : 'c (RHS)'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={cRaw}
                        onChange={(e) => setCRaw(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {mode === 'inequality' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Inequality Operator
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['<', '<=', '>', '>='] as InequalitySign[]).map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onClick={() => setOp(sym)}
                            className={`py-1.5 text-xs font-mono font-bold rounded-lg border cursor-pointer ${
                              op === sym
                                ? 'bg-amber-700 text-white border-amber-700'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            {opSymbol(sym)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                  <div className="text-xs font-semibold text-amber-900">Active Equation</div>
                  <div className="text-base font-mono font-bold text-amber-950">
                    {solution.equationDisplay}
                  </div>
                </div>
              </div>

              {/* Right Steps & Output */}
              <div className="lg:col-span-7 space-y-5">
                <div className="p-4 sm:p-5 rounded-xl bg-slate-900 text-white space-y-1.5">
                  <div className="text-xs font-medium text-amber-300">Solution Result</div>
                  <div className="text-2xl font-bold font-mono tabular-nums">
                    {solution.primaryAnswer}
                  </div>
                  <div className="text-xs text-slate-300">{solution.secondaryDetail}</div>
                </div>

                {/* Step-by-Step Breakdown */}
                <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                    Human-Readable Algebraic Steps
                  </div>
                  <div className="divide-y divide-slate-200/70 bg-white">
                    {solution.steps.map((st, idx) => (
                      <div key={idx} className="p-4 space-y-1.5">
                        <div className="text-xs font-semibold text-slate-900">
                          Step {idx + 1}: {st.title}
                        </div>
                        <div className="font-mono text-xs sm:text-sm bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/70 text-slate-900">
                          {st.expression}
                        </div>
                        <p className="text-xs text-slate-600">{st.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Verification & Number Line */}
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
                  <div className="text-xs font-semibold text-emerald-900">Substitution Check</div>
                  <div className="text-xs font-mono text-emerald-800">{solution.verificationText}</div>
                </div>

                {solution.numericRoots.length > 0 && (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                    <div className="text-xs font-semibold text-slate-800">Number Line Solution Plot</div>
                    <svg viewBox="0 0 280 56" className="w-full h-14 bg-white rounded-lg border border-slate-200/80" role="img" aria-label="Number line showing solutions">
                      <line x1="16" y1="28" x2="264" y2="28" stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1={numberLine.toX(0)} y1="22" x2={numberLine.toX(0)} y2="34" stroke="#cbd5e1" strokeWidth="1.2" />
                      {solution.numericRoots.map((rt, i) => {
                        const xPos = numberLine.toX(rt);
                        return (
                          <g key={i}>
                            <circle cx={xPos} cy="28" r="4.5" fill="#b45309" />
                            <text x={xPos} y="46" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#78350f" fontFamily="monospace">
                              {fmt(rt, 2)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}

          {viewMode === 'trace' && (
            <div className="space-y-3">
              {solution.steps.map((st, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-xs font-bold text-slate-900">
                    Step {idx + 1}: {st.title}
                  </div>
                  <div className="text-xs font-mono text-amber-900">{st.expression}</div>
                  <div className="text-xs text-slate-600">{st.explanation}</div>
                </div>
              ))}
            </div>
          )}

          {viewMode === 'reference' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Quadratic Formula &amp; Discriminant</h3>
                <div className="font-mono bg-white p-3 rounded-lg border border-slate-200/70 space-y-1">
                  <div>x = (−b ± √(b² − 4ac)) / (2a)</div>
                  <div>Δ &gt; 0: 2 distinct real roots</div>
                  <div>Δ = 0: 1 repeated real root</div>
                  <div>Δ &lt; 0: 2 complex conjugate roots</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Inequality Sign-Flip Rule</h3>
                <p className="text-slate-600 leading-relaxed">
                  Adding or subtracting any term preserves &lt;, ≤, &gt;, and ≥. Multiplying or dividing both sides by
                  any negative number reverses the inequality symbol (&lt; becomes &gt;, ≤ becomes ≥).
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
            What Is a Mathpapa Calculator and How Does Step-by-Step Algebra Solving Work?
          </h2>
          <p className="text-base">
            A <strong>Mathpapa calculator</strong> is an interactive algebra equation solver that breaks down linear
            equations (<code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">ax + b = c</code>),
            quadratic equations (<code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">ax² + bx + c = 0</code>),
            and linear inequalities into clear, sequential steps. Rather than showing only a bare final number, it
            explains each inverse operation, flags negative inequality flips, computes discriminants, and verifies
            solutions by substitution.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Linear, Quadratic, and Inequality Solving Works Step by Step
          </h2>
          <p>
            Algebra relies on preserving balance: whatever transformation you apply to one side of an equation must be
            applied identically to the other side until the unknown variable <code className="font-mono text-sm">x</code>{' '}
            stands isolated. Different equation families follow distinct structural strategies.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Solving Linear Equations (ax + b = c)
          </h3>
          <p>
            First undo addition or subtraction by moving the constant <code className="font-mono text-sm">b</code> to
            the right-hand side: <code className="font-mono text-sm">ax = c − b</code>. Next undo multiplication by
            dividing both sides by the leading coefficient <code className="font-mono text-sm">a</code> (provided{' '}
            <code className="font-mono text-sm">a ≠ 0</code>), yielding{' '}
            <code className="font-mono text-sm">x = (c − b) / a</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Solving Quadratic Equations (ax² + bx + c = 0)
          </h3>
          <p>
            When <code className="font-mono text-sm">x²</code> appears, simple isolation fails whenever a linear{' '}
            <code className="font-mono text-sm">bx</code> term is present. Instead, compute the discriminant{' '}
            <code className="font-mono text-sm">Δ = b² − 4ac</code> and apply the quadratic formula{' '}
            <code className="font-mono text-sm">x = (−b ± √Δ) / (2a)</code>. Positive <code className="font-mono text-sm">Δ</code>{' '}
            yields two real x-intercepts, zero yields one tangent vertex root, and negative{' '}
            <code className="font-mono text-sm">Δ</code> yields complex conjugate roots{' '}
            <code className="font-mono text-sm">p ± qi</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Solving Linear Inequalities and Reversing Signs
          </h3>
          <p>
            Linear inequalities mirror linear equations step for step, with one critical distinction: multiplying or
            dividing both sides by a negative number reverses the order relation on the number line, so{' '}
            <code className="font-mono text-sm">≤</code> flips to <code className="font-mono text-sm">≥</code> and{' '}
            <code className="font-mono text-sm">&lt;</code> flips to <code className="font-mono text-sm">&gt;</code>.
          </p>
          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Connecting Discriminants, Parabola Vertices, and Completing the Square
          </h3>
          <p>
            Every quadratic equation <code className="font-mono text-sm">ax² + bx + c = 0</code> corresponds graphically
            to a parabola <code className="font-mono text-sm">y = ax² + bx + c</code> whose axis of symmetry sits at{' '}
            <code className="font-mono text-sm">x_vertex = −b / (2a)</code>. Notice that the quadratic formula{' '}
            <code className="font-mono text-sm">(−b ± √Δ) / (2a)</code> splits cleanly into two parts: the center
            symmetry axis <code className="font-mono text-sm">−b/(2a)</code> plus and minus the symmetric offset{' '}
            <code className="font-mono text-sm">√(b² − 4ac) / (2a)</code>. Understanding this geometric split makes it
            easy to estimate roots mentally and spot arithmetic slips immediately. When coefficients are not already in
            standard form—for example, <code className="font-mono text-sm">5x − 4 = 2x + 11</code>—collect all variable
            terms onto the left side and all constant terms onto the right side first so{' '}
            <code className="font-mono text-sm">3x = 15</code> reduces cleanly in one final division step.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            3 Worked Algebra Examples with Exact Numbers
          </h2>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 1 (Beginner Linear): Solve 3x + 7 = 22
            </h3>
            <p>
              Subtract <code className="font-mono text-sm">7</code> from both sides to isolate{' '}
              <code className="font-mono text-sm">3x = 22 − 7 = 15</code>. Divide both sides by{' '}
              <code className="font-mono text-sm">3</code> to get <code className="font-mono text-sm">x = 15 / 3 = 5</code>.
              Verify by substituting back: <code className="font-mono text-sm">3(5) + 7 = 15 + 7 = 22</code>, confirming
              exact balance.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 2 (Intermediate Quadratic): Solve 2x² − 5x − 3 = 0
            </h3>
            <p>
              Identify <code className="font-mono text-sm">a = 2, b = −5, c = −3</code>. Compute the discriminant:{' '}
              <code className="font-mono text-sm">Δ = (−5)² − 4(2)(−3) = 25 + 24 = 49</code>. Since{' '}
              <code className="font-mono text-sm">√49 = 7</code>, applying the quadratic formula gives{' '}
              <code className="font-mono text-sm">x₁ = (5 + 7) / 4 = 3</code> and{' '}
              <code className="font-mono text-sm">x₂ = (5 − 7) / 4 = −0.5</code>. Checking{' '}
              <code className="font-mono text-sm">x₁ = 3</code> yields{' '}
              <code className="font-mono text-sm">2(9) − 5(3) − 3 = 18 − 15 − 3 = 0</code>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Example 3 (Inequality &amp; Complex Edge Case): −4x + 8 ≤ 20 and x² + 4x + 13 = 0
            </h3>
            <p>
              For <code className="font-mono text-sm">−4x + 8 ≤ 20</code>, subtract <code className="font-mono text-sm">8</code>{' '}
              to get <code className="font-mono text-sm">−4x ≤ 12</code>. Dividing by <code className="font-mono text-sm">−4</code>{' '}
              flips <code className="font-mono text-sm">≤</code> to <code className="font-mono text-sm">≥</code>, producing{' '}
              <code className="font-mono text-sm">x ≥ −3</code> or interval <code className="font-mono text-sm">[−3, ∞)</code>.
              Meanwhile, for <code className="font-mono text-sm">x² + 4x + 13 = 0</code>,{' '}
              <code className="font-mono text-sm">Δ = 16 − 52 = −36</code>, yielding complex conjugate roots{' '}
              <code className="font-mono text-sm">x = (−4 ± 6i) / 2 = −2 ± 3i</code>.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Algebra Equation &amp; Discriminant Reference Table
          </h2>
          <p>
            Compare equation classes, solution shapes, and verification rules at a glance before tackling multi-step
            homework or test problems.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900">
                <tr>
                  <th className="py-3 px-4 font-semibold">Equation Type</th>
                  <th className="py-3 px-4 font-semibold">Standard Form</th>
                  <th className="py-3 px-4 font-semibold">Key Condition</th>
                  <th className="py-3 px-4 font-semibold">Solution Output</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Linear Equation</td>
                  <td className="py-3 px-4 font-mono text-xs">ax + b = c</td>
                  <td className="py-3 px-4 font-mono text-xs">a ≠ 0</td>
                  <td className="py-3 px-4">Single point x = (c − b)/a</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Quadratic (2 Real)</td>
                  <td className="py-3 px-4 font-mono text-xs">ax² + bx + c = 0</td>
                  <td className="py-3 px-4 font-mono text-xs">b² − 4ac &gt; 0</td>
                  <td className="py-3 px-4">Two distinct real x-intercepts</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Quadratic (Double Root)</td>
                  <td className="py-3 px-4 font-mono text-xs">ax² + bx + c = 0</td>
                  <td className="py-3 px-4 font-mono text-xs">b² − 4ac = 0</td>
                  <td className="py-3 px-4">One repeated root x = −b/(2a)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Quadratic (Complex)</td>
                  <td className="py-3 px-4 font-mono text-xs">ax² + bx + c = 0</td>
                  <td className="py-3 px-4 font-mono text-xs">b² − 4ac &lt; 0</td>
                  <td className="py-3 px-4">Complex conjugate pair p ± qi</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">Linear Inequality</td>
                  <td className="py-3 px-4 font-mono text-xs">ax + b ≤ c</td>
                  <td className="py-3 px-4 font-mono text-xs">a &lt; 0 flips sign</td>
                  <td className="py-3 px-4">Half-infinite interval [x₀, ∞)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Common Algebra Mistakes &amp; Verification Rules
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Forgetting to Flip the Inequality Sign on Negative Division
          </h3>
          <p>
            If <code className="font-mono text-sm">−2x &lt; 10</code>, dividing by <code className="font-mono text-sm">−2</code>{' '}
            without flipping the inequality yields <code className="font-mono text-sm">x &lt; −5</code>, which fails when
            you test <code className="font-mono text-sm">x = −6</code> (<code className="font-mono text-sm">−2(−6) = 12</code>{' '}
            is not less than 10). Always flip when multiplying or dividing by any negative value.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Dropping Negative Signs Inside b² − 4ac
          </h3>
          <p>
            When <code className="font-mono text-sm">b = −5</code>, squaring <code className="font-mono text-sm">b</code>{' '}
            always gives positive <code className="font-mono text-sm">(−5)² = +25</code>, never{' '}
            <code className="font-mono text-sm">−25</code>. Similarly, when <code className="font-mono text-sm">a</code>{' '}
            and <code className="font-mono text-sm">c</code> carry opposite signs,{' '}
            <code className="font-mono text-sm">−4ac</code> becomes positive.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            One-Step Verification Rule
          </h3>
          <p>
            Plug your final root back into the original equation before moving on; for inequalities, pick one test point
            strictly inside your solution interval and verify the original statement evaluates to true. For quadratic
            equations with two real roots <code className="font-mono text-sm">x₁</code> and{' '}
            <code className="font-mono text-sm">x₂</code>, Vieta&apos;s formulas give a lightning-fast sanity check: the
            sum of your roots must equal <code className="font-mono text-sm">−b / a</code> and their product must equal{' '}
            <code className="font-mono text-sm">c / a</code>. If either sum or product disagrees, recheck the signs of{' '}
            <code className="font-mono text-sm">b</code> and <code className="font-mono text-sm">4ac</code> before
            accepting the answer.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently Asked Questions About the Mathpapa Calculator
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. What types of problems can this Mathpapa calculator solve?
            </h3>
            <p>
              This algebra solver handles single-variable linear equations (ax + b = c), quadratic equations (ax² + bx + c = 0),
              and linear inequalities (&lt;, ≤, &gt;, ≥), displaying numbered human-readable steps, exact roots or
              intervals, and automated verification checks.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. Why does the inequality sign flip when dividing by a negative number?
            </h3>
            <p>
              Multiplying or dividing by −1 reflects numbers across zero on the number line. For instance, 2 &lt; 5 is
              true, yet multiplying both sides by −1 produces −2 and −5, where −2 &gt; −5—reversing the order relation.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. What does a negative discriminant mean in a quadratic equation?
            </h3>
            <p>
              When Δ = b² − 4ac is negative, the parabola lies entirely above or below the x-axis without crossing it.
              Consequently, the equation has no real roots and instead yields two complex conjugate solutions of the form
              p + qi and p − qi.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              4. How do I check if my algebra solution is correct?
            </h3>
            <p>
              Substitute your solved value of x back into the original equation. If both sides evaluate to the exact same
              number, your solution is verified. For inequalities, confirm both the boundary equality and an interior
              test point.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              5. What happens if the x-coefficient equals zero in a linear equation?
            </h3>
            <p>
              If a = 0, the equation reduces to comparing constants b = c. If b equals c (e.g., 5 = 5), every real number
              is a solution (identity). If b ≠ c (e.g., 5 = 9), the equation is a contradiction with no solution.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              6. Should I solve quadratics by factoring or using the quadratic formula?
            </h3>
            <p>
              Factoring is fastest when coefficients are small integers with obvious factor pairs, whereas the quadratic
              formula works universally for every quadratic equation—including decimals, irrational square roots, and
              complex solutions.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              7. How do I write an inequality solution in interval notation?
            </h3>
            <p>
              Use square brackets [ or ] for closed inclusive bounds (≤ or ≥) and parentheses ( or ) for strict open
              bounds (&lt; or &gt;) and infinity symbols. For example, x ≥ −3 is written [−3, ∞), while x &lt; 4 is
              written (−∞, 4).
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
