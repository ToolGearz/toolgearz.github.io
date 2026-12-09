import { useState, useMemo } from 'react';

interface PresetScenario {
  label: string;
  a: string;
  b: string;
  c: string;
}

const PRESETS: PresetScenario[] = [
  { label: 'Two Real Roots', a: '1', b: '-5', c: '6' },
  { label: 'Repeated Root (Δ = 0)', a: '1', b: '-6', c: '9' },
  { label: 'Complex Roots (Δ < 0)', a: '2', b: '2', c: '5' },
  { label: 'Downward Parabola', a: '-1', b: '4', c: '5' },
];

const BUILD_PROMPT = `Build a single-file React + TypeScript component named DiscriminantCalculator.tsx using Tailwind CSS and React hooks (useState, useMemo) with zero external local imports.

Requirements:
1. Inputs & Presets: Provide inputs for quadratic coefficients a, b, and c representing ax² + bx + c = 0, plus 4 one-click scenario presets (Two Real Roots, Repeated Root, Complex Roots, Downward Parabola) and a Reset button.
2. Exact Discriminant & Root Engine:
   - Compute discriminant Δ = b² - 4ac.
   - Classify root nature as Two Distinct Real Roots (Δ > 0), One Repeated Real Root (Δ = 0), or Two Complex Conjugate Roots (Δ < 0).
   - Calculate exact decimal roots (or complex conjugate p ± qi when Δ < 0), vertex coordinates (h, k) where h = -b / (2a) and k = ah² + bh + c, and axis of symmetry x = h.
   - Handle the degenerate linear case (a = 0) gracefully with a clear notice and linear root calculation.
3. Visual Plot, Sign Spectrum & Trace:
   - Render an SVG parabola graph plotting y = ax² + bx + c with coordinate axes, vertex marker, and real x-intercepts.
   - Display a visual discriminant spectrum bar contrasting negative, zero, and positive discriminant zones.
   - Show a step-by-step substitution trace for Δ, roots, and vertex.
4. SEO Educational Article & Copy Box:
   - Do not render an <h1> tag, header navbar, or footer inside the component. Start sections with <h2> and <h3>.
   - Below the calculator, include a 1,300+ word guide with an AEO direct answer, step-by-step derivation, 3 worked examples, a GEO comparison table, common mistakes, 7 FAQs, and this copyable English prompt box with a Copy Prompt button.`;

function fmt(val: number, decimals = 4): string {
  if (!Number.isFinite(val)) return '—';
  const clean = Math.abs(val) < 1e-10 ? 0 : Number(val.toFixed(decimals));
  return clean.toString();
}

export default function DiscriminantCalculator() {
  const [aStr, setAStr] = useState<string>('1');
  const [bStr, setBStr] = useState<string>('-5');
  const [cStr, setCStr] = useState<string>('6');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const parsed = useMemo(() => {
    const a = Number(aStr);
    const b = Number(bStr);
    const c = Number(cStr);
    const valid =
      aStr.trim() !== '' &&
      bStr.trim() !== '' &&
      cStr.trim() !== '' &&
      Number.isFinite(a) &&
      Number.isFinite(b) &&
      Number.isFinite(c);
    return { a: valid ? a : 0, b: valid ? b : 0, c: valid ? c : 0, valid };
  }, [aStr, bStr, cStr]);

  const result = useMemo(() => {
    const { a, b, c, valid } = parsed;
    const eps = 1e-10;

    if (!valid) {
      return {
        valid: false,
        isQuadratic: false,
        discriminant: 0,
        nature: 'Invalid Input',
        rootsText: '—',
        realRoots: [] as number[],
        vertex: null as { h: number; k: number } | null,
        steps: ['Enter valid finite numbers for coefficients a, b, and c.'],
      };
    }

    if (Math.abs(a) <= eps) {
      const steps = [
        `1. Coefficient a = 0 reduces the equation to linear form: ${fmt(b)}x + (${fmt(c)}) = 0.`,
      ];
      let linearRootText = 'No solution (0 = c ≠ 0)';
      if (Math.abs(b) > eps) {
        const x = -c / b;
        linearRootText = `x = ${fmt(x)}`;
        steps.push(`2. Solve linear equation: x = -(${fmt(c)}) / (${fmt(b)}) = ${fmt(x)}.`);
      } else if (Math.abs(c) <= eps) {
        linearRootText = 'Infinite solutions (0 = 0)';
        steps.push('2. All coefficients equal zero; every real x satisfies the identity.');
      } else {
        steps.push('2. Contradiction: nonzero constant cannot equal zero.');
      }

      return {
        valid: true,
        isQuadratic: false,
        discriminant: b * b,
        nature: 'Linear Equation (a = 0)',
        rootsText: linearRootText,
        realRoots: Math.abs(b) > eps ? [-c / b] : [],
        vertex: null,
        steps,
      };
    }

    const bSq = b * b;
    const fourAC = 4 * a * c;
    const discriminant = bSq - fourAC;
    const h = -b / (2 * a);
    const k = a * h * h + b * h + c;

    const steps: string[] = [
      `1. Identify coefficients: a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}.`,
      `2. Substitute into Δ = b² - 4ac: Δ = (${fmt(b)})² - 4(${fmt(a)})(${fmt(c)}) = ${fmt(bSq)} - (${fmt(fourAC)}) = ${fmt(discriminant)}.`,
    ];

    let nature = '';
    let rootsText = '';
    const realRoots: number[] = [];

    if (discriminant > eps) {
      nature = 'Two Distinct Real Roots';
      const sqrtD = Math.sqrt(discriminant);
      const r1 = (-b - sqrtD) / (2 * a);
      const r2 = (-b + sqrtD) / (2 * a);
      const sorted = [r1, r2].sort((u, v) => u - v);
      realRoots.push(sorted[0], sorted[1]);
      rootsText = `x₁ = ${fmt(sorted[0])}, x₂ = ${fmt(sorted[1])}`;
      steps.push(
        `3. Since Δ = ${fmt(discriminant)} > 0, compute x = (-b ± √Δ) / (2a) = (${fmt(-b)} ± ${fmt(sqrtD)}) / (${fmt(2 * a)}).`
      );
      steps.push(`4. Real roots: x₁ = ${fmt(sorted[0])} and x₂ = ${fmt(sorted[1])}.`);
    } else if (Math.abs(discriminant) <= eps) {
      nature = 'One Repeated Real Root';
      const root = h;
      realRoots.push(root);
      rootsText = `x = ${fmt(root)} (multiplicity 2)`;
      steps.push(
        `3. Since Δ = 0, the repeated root sits at x = -b / (2a) = ${fmt(-b)} / (${fmt(2 * a)}) = ${fmt(root)}.`
      );
    } else {
      nature = 'Two Complex Conjugate Roots';
      const imagPart = Math.sqrt(Math.abs(discriminant)) / Math.abs(2 * a);
      const realPart = h;
      rootsText = `x = ${fmt(realPart)} ± ${fmt(imagPart)}i`;
      steps.push(
        `3. Since Δ = ${fmt(discriminant)} < 0, roots are complex conjugates: p = -b / (2a) = ${fmt(realPart)}, q = √(|Δ|) / |2a| = ${fmt(imagPart)}.`
      );
      steps.push(`4. Complex roots: ${fmt(realPart)} - ${fmt(imagPart)}i and ${fmt(realPart)} + ${fmt(imagPart)}i.`);
    }

    steps.push(
      `5. Vertex coordinates: h = -b / (2a) = ${fmt(h)}, k = f(${fmt(h)}) = ${fmt(k)}. Axis of symmetry: x = ${fmt(h)}.`
    );

    return {
      valid: true,
      isQuadratic: true,
      discriminant,
      nature,
      rootsText,
      realRoots,
      vertex: { h, k },
      steps,
    };
  }, [parsed]);

  const parabolaSvg = useMemo(() => {
    if (!result.valid || !result.isQuadratic || !result.vertex) return null;
    const { a, b, c } = parsed;
    const { h, k } = result.vertex;
    const spread = Math.max(
      4,
      result.realRoots.length === 2
        ? Math.abs(result.realRoots[1] - result.realRoots[0]) * 1.15
        : 4
    );
    const xMin = h - spread;
    const xMax = h + spread;

    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 100; i++) {
      const x = xMin + (i / 100) * (xMax - xMin);
      pts.push({ x, y: a * x * x + b * x + c });
    }

    const allY = [...pts.map((p) => p.y), 0, k];
    const yMinRaw = Math.min(...allY);
    const yMaxRaw = Math.max(...allY);
    const padYVal = Math.max(1, (yMaxRaw - yMinRaw) * 0.12);
    const yMin = yMinRaw - padYVal;
    const yMax = yMaxRaw + padYVal;

    const w = 520;
    const hPx = 220;
    const padX = 28;
    const padY = 18;

    const sx = (x: number) => padX + ((x - xMin) / (xMax - xMin)) * (w - 2 * padX);
    const sy = (y: number) => hPx - padY - ((y - yMin) / (yMax - yMin)) * (hPx - 2 * padY);

    const pathD = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(2)} ${sy(p.y).toFixed(2)}`)
      .join(' ');

    return {
      w,
      hPx,
      pathD,
      axisY: sy(0),
      axisX: xMin <= 0 && xMax >= 0 ? sx(0) : null,
      vertexPt: { x: sx(h), y: sy(k), label: `V(${fmt(h, 2)}, ${fmt(k, 2)})` },
      rootPts: result.realRoots.map((r) => ({ x: sx(r), y: sy(0), label: fmt(r, 2) })),
    };
  }, [parsed, result]);

  const applyPreset = (p: PresetScenario) => {
    setAStr(p.a);
    setBStr(p.b);
    setCStr(p.c);
  };

  const resetAll = () => {
    setAStr('1');
    setBStr('-5');
    setCStr('6');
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

  const discZone = !result.isQuadratic
    ? 'linear'
    : result.discriminant > 1e-10
      ? 'positive'
      : Math.abs(result.discriminant) <= 1e-10
        ? 'zero'
        : 'negative';

  return (
    <section className="mx-auto w-full max-w-5xl space-y-10 text-slate-900">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Quadratic Discriminant &amp; Root Solver
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Evaluate <span className="font-mono text-slate-800">Δ = b² - 4ac</span> for{' '}
              <span className="font-mono text-slate-800">ax² + bx + c = 0</span> with exact roots and vertex.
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

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Presets:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-700 hover:text-sky-800 whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700">a (x²)</span>
                <input
                  type="number"
                  step="any"
                  value={aStr}
                  onChange={(e) => setAStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">b (x)</span>
                <input
                  type="number"
                  step="any"
                  value={bStr}
                  onChange={(e) => setBStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700">c (const)</span>
                <input
                  type="number"
                  step="any"
                  value={cStr}
                  onChange={(e) => setCStr(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="text-xs text-slate-500">Active Equation</div>
              <div className="font-mono text-sm font-medium text-slate-900">
                ({fmt(parsed.a)})x² + ({fmt(parsed.b)})x + ({fmt(parsed.c)}) = 0
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Step-by-Step Substitution Trace
              </h3>
              <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 font-mono">
                {result.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Discriminant (Δ)</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-900">
                  {result.isQuadratic ? fmt(result.discriminant) : 'N/A'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
                <div className="text-xs text-slate-500">Root Nature</div>
                <div className="mt-1 text-base font-semibold text-slate-900">
                  {result.nature}
                </div>
                <div className="mt-1 font-mono text-sm tabular-nums text-slate-700">
                  {result.rootsText}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Parabola Vertex (h, k)</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {result.vertex
                    ? `(${fmt(result.vertex.h)}, ${fmt(result.vertex.k)})`
                    : 'Not applicable'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Axis of Symmetry</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {result.vertex ? `x = ${fmt(result.vertex.h)}` : 'Not applicable'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-700 mb-2.5">
                Discriminant Sign Spectrum
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div
                  className={`rounded-md border px-2 py-2 font-medium ${
                    discZone === 'negative'
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  Δ &lt; 0 · Complex Roots
                </div>
                <div
                  className={`rounded-md border px-2 py-2 font-medium ${
                    discZone === 'zero'
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  Δ = 0 · Repeated Root
                </div>
                <div
                  className={`rounded-md border px-2 py-2 font-medium ${
                    discZone === 'positive'
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  Δ &gt; 0 · Two Real Roots
                </div>
              </div>
            </div>

            {parabolaSvg && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-medium text-slate-800">Parabola Graph &amp; Intercepts</span>
                  <span>Vertex and real x-intercepts plotted</span>
                </div>
                <svg
                  viewBox={`0 0 ${parabolaSvg.w} ${parabolaSvg.hPx}`}
                  className="w-full h-52 rounded bg-slate-50 border border-slate-100"
                  role="img"
                  aria-label="Parabola graph showing vertex and roots"
                >
                  <line
                    x1={0}
                    x2={parabolaSvg.w}
                    y1={parabolaSvg.axisY}
                    y2={parabolaSvg.axisY}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  {parabolaSvg.axisX !== null && (
                    <line
                      x1={parabolaSvg.axisX}
                      x2={parabolaSvg.axisX}
                      y1={0}
                      y2={parabolaSvg.hPx}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                  )}
                  <path
                    d={parabolaSvg.pathD}
                    fill="none"
                    stroke="#0F4C81"
                    strokeWidth="2.25"
                  />
                  <circle
                    cx={parabolaSvg.vertexPt.x}
                    cy={parabolaSvg.vertexPt.y}
                    r="4.5"
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={parabolaSvg.vertexPt.x}
                    y={parabolaSvg.vertexPt.y > 28 ? parabolaSvg.vertexPt.y - 9 : parabolaSvg.vertexPt.y + 16}
                    textAnchor="middle"
                    className="fill-slate-800 text-[10px] font-mono"
                  >
                    {parabolaSvg.vertexPt.label}
                  </text>
                  {parabolaSvg.rootPts.map((rp, i) => (
                    <g key={i}>
                      <circle
                        cx={rp.x}
                        cy={rp.y}
                        r="4.5"
                        fill="#0284C7"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={rp.x}
                        y={rp.y + 15}
                        textAnchor="middle"
                        className="fill-sky-900 text-[10px] font-mono"
                      >
                        {rp.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1,300+ Word Search-Driven Guide + 7 FAQs + Copyable End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-9 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            What Is the Discriminant and How Does This Discriminant Calculator Work?
          </h2>
          <p>
            The discriminant of a quadratic equation <span className="font-mono text-slate-900">ax² + bx + c = 0</span> (with <span className="font-mono text-slate-900">a ≠ 0</span>) is defined by <span className="font-mono text-slate-900">Δ = b² - 4ac</span>. Because <span className="font-mono text-slate-900">Δ</span> sits inside the square root of the quadratic formula <span className="font-mono text-slate-900">x = (-b ± √Δ) / (2a)</span>, this discriminant calculator immediately determines whether the equation has two real roots, one repeated root, or two complex conjugate roots.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How the Discriminant Calculation Works Step by Step
          </h2>
          <p>
            Before evaluating the discriminant, make sure your quadratic expression is written in standard form: <span className="font-mono">ax² + bx + c = 0</span>. Every term must sit on one side of the equals sign so that <span className="font-mono">a</span> multiplies <span className="font-mono">x²</span>, <span className="font-mono">b</span> multiplies <span className="font-mono">x</span>, and <span className="font-mono">c</span> is the standalone constant.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 1: Square the Linear Coefficient (b²)
          </h3>
          <p>
            Take the coefficient <span className="font-mono">b</span>—including any negative sign—and square it. Because squaring any real number yields a non-negative value (<span className="font-mono">b² ≥ 0</span>), the first term of the discriminant is always zero or positive. Writing parentheses around negative values, such as <span className="font-mono">(-5)² = 25</span>, prevents sign-inversion errors during hand calculation.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 2: Multiply 4·a·c and Subtract from b²
          </h3>
          <p>
            Multiply <span className="font-mono">4</span> by both <span className="font-mono">a</span> and <span className="font-mono">c</span>, then subtract that product from <span className="font-mono">b²</span>. Pay close attention when <span className="font-mono">a</span> and <span className="font-mono">c</span> have opposite signs: in that scenario, <span className="font-mono">4ac</span> is negative, so subtracting a negative number adds a positive quantity to <span className="font-mono">b²</span>, guaranteeing <span className="font-mono">Δ &gt; 0</span> and two real roots.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Step 3: Classify Roots, Compute x-Intercepts, and Locate the Vertex
          </h3>
          <p>
            Once <span className="font-mono">Δ</span> is known, root classification is immediate. Positive <span className="font-mono">Δ</span> produces two real solutions via <span className="font-mono">(-b ± √Δ) / (2a)</span>; zero <span className="font-mono">Δ</span> collapses the <span className="font-mono">± √Δ</span> term to zero, leaving one tangent root <span className="font-mono">-b / (2a)</span>; and negative <span className="font-mono">Δ</span> produces complex conjugates <span className="font-mono">-b / (2a) ± (√|Δ| / |2a|)i</span>. Regardless of <span className="font-mono">Δ</span>, the parabola vertex always sits at <span className="font-mono">h = -b / (2a)</span> and <span className="font-mono">k = ah² + bh + c</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-base font-semibold text-slate-900">
            Example 1 (Beginner — Projectile Height Crossing Ground): x² - 5x + 6 = 0
          </h3>
          <p>
            With <span className="font-mono">a = 1, b = -5, c = 6</span>, computing the discriminant yields <span className="font-mono">Δ = (-5)² - 4(1)(6) = 25 - 24 = 1</span>. Because <span className="font-mono">Δ = 1 &gt; 0</span> (and is a perfect square), the quadratic has two rational real roots: <span className="font-mono">x₁ = (5 - 1) / 2 = 2</span> and <span className="font-mono">x₂ = (5 + 1) / 2 = 3</span>. Its vertex sits at <span className="font-mono">h = 2.5</span>, <span className="font-mono">k = (2.5)² - 5(2.5) + 6 = -0.25</span>, representing a parabola dipping slightly below the x-axis between <span className="font-mono">x = 2</span> and <span className="font-mono">x = 3</span>.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 2 (Intermediate — Tangent Arch Clearance): x² - 6x + 9 = 0
          </h3>
          <p>
            Entering <span className="font-mono">a = 1, b = -6, c = 9</span> gives <span className="font-mono">Δ = (-6)² - 4(1)(9) = 36 - 36 = 0</span>. Because <span className="font-mono">Δ = 0</span>, the parabola touches the x-axis at exactly one point without crossing below it. The repeated root equals the vertex x-coordinate: <span className="font-mono">x = 6 / 2 = 3</span>, with vertex <span className="font-mono">(3, 0)</span>. In structural geometry or revenue break-even models, <span className="font-mono">Δ = 0</span> indicates exact tangency—just touching a target threshold once.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Example 3 (Advanced — Damped Oscillator Characteristic Equation): 2x² + 2x + 5 = 0
          </h3>
          <p>
            In electrical RLC circuits and mechanical vibration systems, characteristic equations often yield negative discriminants. With <span className="font-mono">a = 2, b = 2, c = 5</span>, we compute <span className="font-mono">Δ = 2² - 4(2)(5) = 4 - 40 = -36</span>. Because <span className="font-mono">Δ &lt; 0</span>, the parabola never crosses the horizontal axis; its vertex <span className="font-mono">(-0.5, 4.5)</span> opens upward entirely above <span className="font-mono">y = 0</span>. The two complex conjugate roots are <span className="font-mono">x = -2 / 4 ± (√36 / 4)i = -0.5 ± 1.5i</span>, signaling oscillatory decay in engineering analysis.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Discriminant Root &amp; Geometry Comparison Table
          </h2>
          <p>
            Use this structured reference table to link the numerical sign of <span className="font-mono">Δ = b² - 4ac</span> directly to root count, number type, factorization behavior, and parabola x-axis intersections.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5 font-semibold">Discriminant Value</th>
                  <th className="px-4 py-2.5 font-semibold">Root Count &amp; Type</th>
                  <th className="px-4 py-2.5 font-semibold">x-Axis Intersections</th>
                  <th className="px-4 py-2.5 font-semibold">Factoring Over Rationals</th>
                  <th className="px-4 py-2.5 font-semibold">Sample Quadratic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-mono">Δ &gt; 0 (Perfect Square)</td>
                  <td className="px-4 py-2.5">2 Distinct Rational Roots</td>
                  <td className="px-4 py-2.5">2 Crossings</td>
                  <td className="px-4 py-2.5">Clean integer/rational factors</td>
                  <td className="px-4 py-2.5 font-mono">x² - 5x + 6 (Δ = 1)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">Δ &gt; 0 (Non-Square)</td>
                  <td className="px-4 py-2.5">2 Distinct Irrational Roots</td>
                  <td className="px-4 py-2.5">2 Crossings</td>
                  <td className="px-4 py-2.5">Requires √Δ radical</td>
                  <td className="px-4 py-2.5 font-mono">x² - 4x + 1 (Δ = 12)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">Δ = 0</td>
                  <td className="px-4 py-2.5">1 Repeated Real Root</td>
                  <td className="px-4 py-2.5">1 Tangent Point (Vertex)</td>
                  <td className="px-4 py-2.5">Perfect square trinomial</td>
                  <td className="px-4 py-2.5 font-mono">x² - 6x + 9 (Δ = 0)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono">Δ &lt; 0</td>
                  <td className="px-4 py-2.5">2 Complex Conjugate Roots</td>
                  <td className="px-4 py-2.5">0 Real Crossings</td>
                  <td className="px-4 py-2.5">Irreducible over ℝ</td>
                  <td className="px-4 py-2.5 font-mono">2x² + 2x + 5 (Δ = -36)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Common Mistakes, Verification Rules &amp; Algebra Tips
          </h2>
          <h3 className="text-base font-semibold text-slate-900">
            Sign Errors on Negative b and Negative c
          </h3>
          <p>
            Two sign slips cause the majority of manual quadratic mistakes: evaluating <span className="font-mono">-5²</span> as <span className="font-mono">-25</span> instead of <span className="font-mono">(-5)² = +25</span>, and failing to flip the minus sign in <span className="font-mono">-4ac</span> when either <span className="font-mono">a</span> or <span className="font-mono">c</span> is negative. Always wrap negative coefficients in parentheses before squaring or multiplying.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Rearranging Equations Before Reading a, b, and c
          </h3>
          <p>
            If an equation is given as <span className="font-mono">2x² + 5x = 3</span>, reading <span className="font-mono">c = 3</span> is wrong. Subtract 3 from both sides first to form <span className="font-mono">2x² + 5x - 3 = 0</span> so that <span className="font-mono">c = -3</span>. Only standard form guarantees accurate discriminant values.
          </p>

          <h3 className="text-base font-semibold text-slate-900">
            Quick Verification Using Vieta&apos;s Formulas
          </h3>
          <p>
            After finding roots <span className="font-mono">x₁</span> and <span className="font-mono">x₂</span> (whether real or complex), verify both immediately with Vieta&apos;s identities: their sum must equal <span className="font-mono">x₁ + x₂ = -b / a</span> and their product must equal <span className="font-mono">x₁ · x₂ = c / a</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Frequently Asked Questions About the Discriminant
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. What does the discriminant tell you in a quadratic equation?
              </h3>
              <p className="mt-1">
                The discriminant <span className="font-mono">Δ = b² - 4ac</span> tells you the exact number and nature of solutions without needing to complete the full quadratic formula. A positive discriminant means two distinct real roots, zero means one repeated real root, and a negative discriminant means two complex conjugate roots.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How do you use this discriminant calculator?
              </h3>
              <p className="mt-1">
                Enter your standard-form coefficients <span className="font-mono">a</span>, <span className="font-mono">b</span>, and <span className="font-mono">c</span> from <span className="font-mono">ax² + bx + c = 0</span>. The discriminant calculator computes <span className="font-mono">b² - 4ac</span>, displays the root classification, calculates exact real or complex roots, plots the parabola, and lists the vertex coordinates.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Can a discriminant be negative?
              </h3>
              <p className="mt-1">
                Yes. Whenever <span className="font-mono">4ac</span> is larger than <span className="font-mono">b²</span>, the discriminant is negative. Geometrically, this means the parabola opens entirely above or entirely below the x-axis without touching it, producing two complex conjugate solutions containing the imaginary unit <span className="font-mono">i = √(-1)</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. When does a quadratic equation have rational roots?
              </h3>
              <p className="mt-1">
                For rational coefficients <span className="font-mono">a, b, c</span>, a quadratic has rational roots if and only if <span className="font-mono">Δ ≥ 0</span> and <span className="font-mono">Δ</span> is a rational square (such as <span className="font-mono">0, 1, 4, 9, 16, 25</span>). When <span className="font-mono">Δ</span> is not a perfect square, the square root remains irrational.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. What happens if coefficient a equals zero?
              </h3>
              <p className="mt-1">
                If <span className="font-mono">a = 0</span>, the <span className="font-mono">x²</span> term vanishes, so the equation is linear (<span className="font-mono">bx + c = 0</span>) rather than quadratic. You cannot divide by <span className="font-mono">2a = 0</span> in the quadratic formula; instead, solve directly as <span className="font-mono">x = -c / b</span> when <span className="font-mono">b ≠ 0</span>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. How is the discriminant connected to the parabola vertex?
              </h3>
              <p className="mt-1">
                The y-coordinate of the parabola vertex is directly proportional to the negative discriminant: <span className="font-mono">k = -Δ / (4a)</span>. When <span className="font-mono">Δ = 0</span>, <span className="font-mono">k = 0</span> so the vertex rests directly on the x-axis. Larger positive <span className="font-mono">Δ</span> pushes the vertex farther past the x-axis.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. Why does a negative discriminant matter in physics and engineering?
              </h3>
              <p className="mt-1">
                In second-order differential equations describing springs, shock absorbers, and electrical circuits, a negative discriminant signals an underdamped system that oscillates smoothly before settling, whereas a positive discriminant indicates an overdamped response that returns to equilibrium without oscillating.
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
