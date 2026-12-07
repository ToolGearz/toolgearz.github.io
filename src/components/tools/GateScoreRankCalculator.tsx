import React, { useState, useMemo } from 'react';

interface GatePreset {
  id: string;
  label: string;
  summary: string;
  mcq1Correct: number;
  mcq1Wrong: number;
  mcq2Correct: number;
  mcq2Wrong: number;
  natMsq1Correct: number;
  natMsq1Wrong: number;
  natMsq2Correct: number;
  natMsq2Wrong: number;
  qualifyingMarks: number;
  topAvgMarks: number;
}

const PRESETS: GatePreset[] = [
  {
    id: 'top-ranker',
    label: 'Strong Target (70+ Marks)',
    summary: 'High accuracy across MCQs and NAT/MSQs targeting top PSU/IIT cutoffs',
    mcq1Correct: 14,
    mcq1Wrong: 2,
    mcq2Correct: 18,
    mcq2Wrong: 2,
    natMsq1Correct: 8,
    natMsq1Wrong: 3,
    natMsq2Correct: 10,
    natMsq2Wrong: 3,
    qualifyingMarks: 27.6,
    topAvgMarks: 78.5,
  },
  {
    id: 'qualifying-safe',
    label: 'Safe Qualifier (~45 Marks)',
    summary: 'Balanced 65-question attempt clearing general cutoff comfortably',
    mcq1Correct: 10,
    mcq1Wrong: 4,
    mcq2Correct: 11,
    mcq2Wrong: 4,
    natMsq1Correct: 6,
    natMsq1Wrong: 5,
    natMsq2Correct: 6,
    natMsq2Wrong: 6,
    qualifyingMarks: 27.6,
    topAvgMarks: 78.5,
  },
  {
    id: 'high-negative',
    label: 'Heavy Negative Impact',
    summary: 'Illustrates how excessive MCQ guessing erodes raw marks',
    mcq1Correct: 8,
    mcq1Wrong: 12,
    mcq2Correct: 8,
    mcq2Wrong: 12,
    natMsq1Correct: 5,
    natMsq1Wrong: 4,
    natMsq2Correct: 5,
    natMsq2Wrong: 4,
    qualifyingMarks: 27.6,
    topAvgMarks: 78.5,
  },
  {
    id: 'borderline',
    label: 'Borderline Cutoff (28 Marks)',
    summary: 'Testing marginal qualification threshold sensitivity',
    mcq1Correct: 7,
    mcq1Wrong: 5,
    mcq2Correct: 6,
    mcq2Wrong: 3,
    natMsq1Correct: 5,
    natMsq1Wrong: 5,
    natMsq2Correct: 5,
    natMsq2Wrong: 5,
    qualifyingMarks: 27.6,
    topAvgMarks: 78.5,
  },
];

function estimateBand(score: number): string {
  if (score >= 850) return 'Top 0.2% (Top IIT M.Tech / Major PSUs)';
  if (score >= 700) return 'Top 1% – 2% (Premier NITs / IIT Interdisciplinary)';
  if (score >= 550) return 'Strong Tier (State Universities / Core NITs)';
  if (score >= 350) return 'Qualified (Eligible for Counseling)';
  return 'Below Typical General Qualifying Cutoff';
}

export default function GateScoreRankCalculator() {
  const [activePreset, setActivePreset] = useState<string>('top-ranker');
  const [mcq1Correct, setMcq1Correct] = useState<number>(14);
  const [mcq1Wrong, setMcq1Wrong] = useState<number>(2);
  const [mcq2Correct, setMcq2Correct] = useState<number>(18);
  const [mcq2Wrong, setMcq2Wrong] = useState<number>(2);
  const [natMsq1Correct, setNatMsq1Correct] = useState<number>(8);
  const [natMsq1Wrong, setNatMsq1Wrong] = useState<number>(3);
  const [natMsq2Correct, setNatMsq2Correct] = useState<number>(10);
  const [natMsq2Wrong, setNatMsq2Wrong] = useState<number>(3);
  const [totalPaperQuestions, setTotalPaperQuestions] = useState<number>(65);
  const [qualifyingMarks, setQualifyingMarks] = useState<number>(27.6);
  const [topAvgMarks, setTopAvgMarks] = useState<number>(78.5);

  const applyPreset = (preset: GatePreset) => {
    setActivePreset(preset.id);
    setMcq1Correct(preset.mcq1Correct);
    setMcq1Wrong(preset.mcq1Wrong);
    setMcq2Correct(preset.mcq2Correct);
    setMcq2Wrong(preset.mcq2Wrong);
    setNatMsq1Correct(preset.natMsq1Correct);
    setNatMsq1Wrong(preset.natMsq1Wrong);
    setNatMsq2Correct(preset.natMsq2Correct);
    setNatMsq2Wrong(preset.natMsq2Wrong);
    setTotalPaperQuestions(65);
    setQualifyingMarks(preset.qualifyingMarks);
    setTopAvgMarks(preset.topAvgMarks);
  };

  const result = useMemo(() => {
    const pos1Mark = mcq1Correct + natMsq1Correct;
    const pos2Mark = (mcq2Correct + natMsq2Correct) * 2;
    const positiveMarks = pos1Mark + pos2Mark;

    const neg1Mark = mcq1Wrong * (1 / 3);
    const neg2Mark = mcq2Wrong * (2 / 3);
    const negativePenalty = neg1Mark + neg2Mark;

    const rawMarks = positiveMarks - negativePenalty;

    const totalAttempted =
      mcq1Correct +
      mcq1Wrong +
      mcq2Correct +
      mcq2Wrong +
      natMsq1Correct +
      natMsq1Wrong +
      natMsq2Correct +
      natMsq2Wrong;

    const totalCorrect = mcq1Correct + mcq2Correct + natMsq1Correct + natMsq2Correct;
    const totalWrong = mcq1Wrong + mcq2Wrong + natMsq1Wrong + natMsq2Wrong;
    const unanswered = Math.max(0, totalPaperQuestions - totalAttempted);

    const accuracyPercent = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;

    // Official GATE Score formula: S = S_q + (S_t - S_q) * (M - M_q) / (M_t - M_q)
    // S_q = 350, S_t = 900, clamped [0, 1000]
    const denom = Math.max(1, topAvgMarks - qualifyingMarks);
    const computedScore = 350 + ((900 - 350) * (rawMarks - qualifyingMarks)) / denom;
    const gateScore = Math.max(0, Math.min(1000, Math.round(computedScore)));
    const isQualified = rawMarks >= qualifyingMarks;

    return {
      positiveMarks,
      negativePenalty,
      neg1Mark,
      neg2Mark,
      rawMarks,
      totalAttempted,
      totalCorrect,
      totalWrong,
      unanswered,
      accuracyPercent,
      gateScore,
      isQualified,
      bandLabel: estimateBand(gateScore),
      overLimitWarning: totalAttempted > totalPaperQuestions,
    };
  }, [
    mcq1Correct,
    mcq1Wrong,
    mcq2Correct,
    mcq2Wrong,
    natMsq1Correct,
    natMsq1Wrong,
    natMsq2Correct,
    natMsq2Wrong,
    totalPaperQuestions,
    qualifyingMarks,
    topAvgMarks,
  ]);

  const posWidth = Math.min(100, Math.max(0, result.positiveMarks));
  const negWidth = Math.min(100 - posWidth, Math.max(0, result.negativePenalty));

  const setInt = (setter: React.Dispatch<React.SetStateAction<number>>) => (raw: string) => {
    setActivePreset('custom');
    setter(Math.max(0, Math.floor(Number(raw) || 0)));
  };

  return (
    <div className="space-y-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              GATE Marks, Negative Marking & Normalized Score Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter 1-mark and 2-mark MCQ counts (−1/3 and −2/3 penalty) alongside NAT/MSQ counts (0 negative marking).
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPreset(PRESETS[0])}
            className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Reset Preset
          </button>
        </div>

        <div className="mb-7">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Exam Attempt Presets</div>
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
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  MCQs (With Negative Marking: −1/3 & −2/3)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="mcq1-c" className="block text-[11px] font-medium text-slate-600">
                    1-Mark Right
                  </label>
                  <input
                    id="mcq1-c"
                    type="number"
                    min={0}
                    value={mcq1Correct}
                    onChange={(e) => setInt(setMcq1Correct)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="mcq1-w" className="block text-[11px] font-medium text-slate-600">
                    1-Mark Wrong
                  </label>
                  <input
                    id="mcq1-w"
                    type="number"
                    min={0}
                    value={mcq1Wrong}
                    onChange={(e) => setInt(setMcq1Wrong)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="mcq2-c" className="block text-[11px] font-medium text-slate-600">
                    2-Mark Right
                  </label>
                  <input
                    id="mcq2-c"
                    type="number"
                    min={0}
                    value={mcq2Correct}
                    onChange={(e) => setInt(setMcq2Correct)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="mcq2-w" className="block text-[11px] font-medium text-slate-600">
                    2-Mark Wrong
                  </label>
                  <input
                    id="mcq2-w"
                    type="number"
                    min={0}
                    value={mcq2Wrong}
                    onChange={(e) => setInt(setMcq2Wrong)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  NAT & MSQ Questions (Zero Negative Marking)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="nat1-c" className="block text-[11px] font-medium text-slate-600">
                    1-Mark Right
                  </label>
                  <input
                    id="nat1-c"
                    type="number"
                    min={0}
                    value={natMsq1Correct}
                    onChange={(e) => setInt(setNatMsq1Correct)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="nat1-w" className="block text-[11px] font-medium text-slate-600">
                    1-Mark Wrong
                  </label>
                  <input
                    id="nat1-w"
                    type="number"
                    min={0}
                    value={natMsq1Wrong}
                    onChange={(e) => setInt(setNatMsq1Wrong)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="nat2-c" className="block text-[11px] font-medium text-slate-600">
                    2-Mark Right
                  </label>
                  <input
                    id="nat2-c"
                    type="number"
                    min={0}
                    value={natMsq2Correct}
                    onChange={(e) => setInt(setNatMsq2Correct)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="nat2-w" className="block text-[11px] font-medium text-slate-600">
                    2-Mark Wrong
                  </label>
                  <input
                    id="nat2-w"
                    type="number"
                    min={0}
                    value={natMsq2Wrong}
                    onChange={(e) => setInt(setNatMsq2Wrong)(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="gate-total-q" className="block text-xs font-medium text-slate-700">
                  Total Questions
                </label>
                <input
                  id="gate-total-q"
                  type="number"
                  min={1}
                  value={totalPaperQuestions}
                  onChange={(e) => setInt(setTotalPaperQuestions)(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="gate-mq" className="block text-xs font-medium text-slate-700">
                  Qualifying Marks (M_q)
                </label>
                <input
                  id="gate-mq"
                  type="number"
                  min={5}
                  max={80}
                  step={0.1}
                  value={qualifyingMarks}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setQualifyingMarks(Math.max(1, Number(e.target.value) || 25));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="gate-mt" className="block text-xs font-medium text-slate-700">
                  Top 0.1% Avg (M_t)
                </label>
                <input
                  id="gate-mt"
                  type="number"
                  min={30}
                  max={100}
                  step={0.5}
                  value={topAvgMarks}
                  onChange={(e) => {
                    setActivePreset('custom');
                    setTopAvgMarks(Math.max(10, Number(e.target.value) || 75));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            {result.overLimitWarning && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                Attempted questions ({result.totalAttempted}) exceed total questions ({totalPaperQuestions}). Double-check your entered counts.
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">Net Raw GATE Marks (Out of 100)</div>
                  <div className="mt-1 text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 sm:text-4xl">
                    {result.rawMarks.toFixed(2)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Estimated GATE Score</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                    {result.gateScore} / 1000
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">Positive Marks</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-emerald-700">
                    +{result.positiveMarks.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Negative Penalty</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-rose-700">
                    −{result.negativePenalty.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Attempt Accuracy</div>
                  <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {result.accuracyPercent.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">100-Mark Paper Breakdown</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {result.totalCorrect} right · {result.totalWrong} wrong · {result.unanswered} skipped
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${posWidth}%` }}
                    className="bg-emerald-600 transition-all duration-200"
                    title={`Gross Positive Marks: ${result.positiveMarks.toFixed(2)}`}
                  />
                  <div
                    style={{ width: `${negWidth}%` }}
                    className="bg-rose-500 transition-all duration-200"
                    title={`Negative Penalty: ${result.negativePenalty.toFixed(2)}`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                    <span>Gross Positive (+{result.positiveMarks.toFixed(2)})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                    <span>MCQ Deductions (−{result.negativePenalty.toFixed(2)})</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Estimated Standing</span>
                  <span
                    className={`font-semibold ${
                      result.isQualified ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {result.isQualified ? 'Above Qualifying Cutoff' : 'Below Qualifying Cutoff'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{result.bandLabel}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
              <div>
                <div className="text-[11px] text-slate-500">1-Mk MCQ Penalty</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-rose-700">
                  −{result.neg1Mark.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">2-Mk MCQ Penalty</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-rose-700">
                  −{result.neg2Mark.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Attempted / Total</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {result.totalAttempted} / {totalPaperQuestions}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            How Does the GATE Calculator Compute Raw Marks and GATE Score?
          </h2>
          <p className="text-base text-slate-700">
            A GATE calculator computes your net raw marks out of 100 by adding +1 or +2 points for
            every correct answer across MCQs, MSQs, and NATs, then subtracting 1/3 mark for each
            wrong 1-mark MCQ and 2/3 mark for each wrong 2-mark MCQ. It then converts raw marks
            into an official 0–1000 normalized GATE score using qualifying marks and the top 0.1%
            benchmark.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 sm:text-sm">
            Raw Marks = (Right_1 × 1 + Right_2 × 2) − (Wrong_MCQ1 / 3 + 2 × Wrong_MCQ2 / 3) |
            GATE Score = 350 + (900 − 350) × (M − M_q) / (M_t − M_q)
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How GATE Marking & Score Normalization Work Step by Step
          </h2>
          <p>
            The Graduate Aptitude Test in Engineering (GATE) uses a 65-question, 100-mark exam
            pattern combining 15 marks of General Aptitude with 85 marks of core engineering or
            science subjects. Using a dedicated <strong>gate calculator</strong> immediately after
            official response sheets are released prevents manual fraction errors across the three
            question formats.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 1: Separate MCQs from MSQs and NATs Before Applying Negative Marking
          </h3>
          <p>
            Not every wrong answer triggers a penalty in GATE. Multiple Choice Questions (MCQs)
            carry strict negative marking—one-third (0.333) deducted for an incorrect 1-mark MCQ and
            two-thirds (0.667) deducted for an incorrect 2-mark MCQ. By contrast, Numerical Answer
            Type (NAT) questions and Multiple Select Questions (MSQs) have zero negative marking.
            Separating these buckets is crucial because guessing on NATs or MSQs carries no
            downside, whereas random MCQ guessing destroys raw marks rapidly.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 2: Sum Gross Positive Marks and Deduct Exact MCQ Penalties
          </h3>
          <p>
            Multiply total correct 1-mark answers by 1 and correct 2-mark answers by 2. Subtract
            (Wrong 1-mark MCQs ÷ 3) and (Wrong 2-mark MCQs × 2 ÷ 3). Unanswered questions earn 0
            and lose 0. Dividing total correct responses by total attempted responses produces your
            accuracy percentage, a key diagnostic metric for test-taking strategy.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Step 3: Convert Raw Marks to the Official 0–1000 GATE Score
          </h3>
          <p>
            Because exam difficulty varies across subjects and multi-session shifts, admissions
            committees and PSUs evaluate your normalized GATE score out of 1000 rather than raw
            marks alone. In the official formula, <span className="font-mono">M_q</span> is the
            qualifying mark for General category candidates (anchored at score 350), and{' '}
            <span className="font-mono">M_t</span> is the average mark of the top 0.1% or top 10
            candidates (anchored at score 900).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked GATE Score Scenarios with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Top-Tier IIT & PSU Contender (74.67 Raw Marks)
          </h3>
          <p>
            Suppose a Computer Science candidate gets 14 right and 2 wrong in 1-mark MCQs, 18 right
            and 2 wrong in 2-mark MCQs, plus 8 right in 1-mark NAT/MSQs and 10 right in 2-mark
            NAT/MSQs (with 3 wrong each in NAT/MSQs). Gross positive marks equal 14 + 36 + 8 + 20 =
            78.00. Negative marking applies only to MCQs: (2 × 1/3) + (2 × 2/3) = 0.67 + 1.33 =
            2.00 marks deducted, yielding 76.00 net raw marks. With M_q = 27.6 and M_t = 78.5, the
            estimated GATE score reaches 350 + 550 × (76.00 − 27.6) / (78.5 − 27.6) = 873 out of
            1000.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Safe Qualifier with Balanced Attempts (43.33 Raw Marks)
          </h3>
          <p>
            A candidate scoring 10 right / 4 wrong in 1-mark MCQs, 11 right / 4 wrong in 2-mark
            MCQs, and 6 right in each NAT/MSQ category earns 10 + 22 + 6 + 12 = 50.00 gross marks.
            MCQ penalties total (4/3) + (8/3) = 12/3 = 4.00 marks, giving 46.00 net raw marks.
            Plugging M = 46.00 into the same normalization parameters produces a GATE score of 549,
            clearing qualification comfortably for NIT admissions.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Cost of Aggressive MCQ Guessing (27.00 Raw Marks)
          </h3>
          <p>
            Consider an examinee who achieves 8 right in 1-mark MCQs, 8 right in 2-mark MCQs, and 5
            right in both 1-mark and 2-mark NAT/MSQs (39.00 gross marks), but guesses wildly and
            gets 12 wrong in 1-mark MCQs and 12 wrong in 2-mark MCQs. Negative penalties hit (12 ×
            1/3) + (12 × 2/3) = 4.00 + 8.00 = 12.00 marks lost, dragging raw marks down to 27.00—just
            below a 27.6 qualifying cutoff. Skipping uncertain MCQs would have kept the score safely
            above 39.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            GATE Question Format & Negative Marking Reference Table
          </h2>
          <p>
            Every 65-question GATE paper distributes 100 marks across General Aptitude (15 marks)
            and core subject sections (85 marks) using the exact scoring rules summarized below.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Question Type</th>
                  <th className="px-4 py-3 text-right">Correct Marks</th>
                  <th className="px-4 py-3 text-right">Wrong Penalty</th>
                  <th className="px-4 py-3">Partial Credit?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono tabular-nums text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">1-Mark MCQ (Single Choice)</td>
                  <td className="px-4 py-3 text-right text-emerald-700">+1.00</td>
                  <td className="px-4 py-3 text-right text-rose-700">−0.33 (1/3)</td>
                  <td className="px-4 py-3 font-sans text-slate-600">No</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">2-Mark MCQ (Single Choice)</td>
                  <td className="px-4 py-3 text-right text-emerald-700">+2.00</td>
                  <td className="px-4 py-3 text-right text-rose-700">−0.67 (2/3)</td>
                  <td className="px-4 py-3 font-sans text-slate-600">No</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">1-Mark MSQ (Multiple Select)</td>
                  <td className="px-4 py-3 text-right text-emerald-700">+1.00</td>
                  <td className="px-4 py-3 text-right text-slate-700">0.00</td>
                  <td className="px-4 py-3 font-sans text-slate-600">No (All options exact)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">2-Mark MSQ (Multiple Select)</td>
                  <td className="px-4 py-3 text-right text-emerald-700">+2.00</td>
                  <td className="px-4 py-3 text-right text-slate-700">0.00</td>
                  <td className="px-4 py-3 font-sans text-slate-600">No (All options exact)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium text-slate-900">1-Mark & 2-Mark NAT (Numerical)</td>
                  <td className="px-4 py-3 text-right text-emerald-700">+1.00 / +2.00</td>
                  <td className="px-4 py-3 text-right text-slate-700">0.00</td>
                  <td className="px-4 py-3 font-sans text-slate-600">Tolerance range allowed</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Scoring Mistakes & Exam Strategy Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Do Not Assume Partial Credit on MSQs
          </h3>
          <p>
            A frequent misconception when checking answer keys with a gate calculator is awarding
            partial credit for selecting two out of three correct options in an MSQ. Official GATE
            evaluation is strictly binary for MSQs: you earn full marks only if your selected subset
            matches the official key 100%, and 0 marks otherwise. Fortunately, there is no negative
            marking if you miss an option.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Check Multi-Session Normalization for High-Volume Papers
          </h3>
          <p>
            Papers with massive registration counts—such as Computer Science (CS), Civil (CE), and
            Mechanical (ME)—often run across two or more exam sessions. If your branch uses
            multi-session normalization, your normalized marks{' '}
            <span className="font-mono">M</span> may shift slightly upward or downward relative to
            raw response-sheet marks before the 0–1000 GATE score formula is applied.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Never Leave NATs or MSQs Blank
          </h3>
          <p>
            Because NAT and MSQ items carry zero negative penalty, leaving them blank guarantees 0
            points, whereas an educated estimate has positive expected value. Reserve strict
            elimination discipline for MCQs—only guess an MCQ when you have reliably eliminated at
            least two of the four options.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the GATE Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How is negative marking calculated in GATE 1-mark and 2-mark questions?
            </h3>
            <p className="mt-1 text-sm">
              Negative marking applies exclusively to Multiple Choice Questions (MCQs). Every wrong
              1-mark MCQ deducts 1/3 (0.333) mark, and every wrong 2-mark MCQ deducts 2/3 (0.667)
              mark. Three wrong 1-mark MCQs wipe out one correct 1-mark answer. MSQs and NAT
              questions carry zero negative marking.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. What is the difference between GATE raw marks and GATE score?
            </h3>
            <p className="mt-1 text-sm">
              Raw marks are your direct exam total out of 100 after positive marks and negative
              deductions. Your GATE score (scaled 0 to 1000) is a standardized metric derived from
              raw marks, the general qualifying mark (M_q), and the top 0.1% average mark (M_t),
              allowing fair comparison across different paper difficulties and years.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. Is there any negative marking for MSQ or NAT questions in GATE?
            </h3>
            <p className="mt-1 text-sm">
              No. Neither Multiple Select Questions (MSQs) nor Numerical Answer Type (NAT)
              questions carry negative marking. If you enter an incorrect number on a NAT or choose
              an incomplete option combination on an MSQ, you simply score 0 marks for that question
              with no deduction from your total.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. How many total questions and marks are in a standard GATE paper?
            </h3>
            <p className="mt-1 text-sm">
              A standard GATE paper consists of 65 questions totaling 100 marks over 3 hours. Ten
              questions (15 marks) belong to General Aptitude—five 1-mark and five 2-mark
              questions—while 55 questions (85 marks) test core subject and engineering mathematics
              concepts through 1-mark and 2-mark items.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. How accurate is the normalized GATE score estimator?
            </h3>
            <p className="mt-1 text-sm">
              Our calculator implements the exact official GATE score formula published in the
              information brochure. Because official qualifying marks (M_q) and top 0.1% average
              marks (M_t) vary each year by subject paper, adjusting those two benchmark inputs to
              match your branch's historical or expected values makes the score estimate highly
              reliable.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. What happens if a question is marked MTA (Marks to All) in the final key?
            </h3>
            <p className="mt-1 text-sm">
              When an ambiguous or flawed question is declared Marks to All (MTA) by the organizing
              institute, every candidate who appeared for the exam receives full +1 or +2 credit for
              that question regardless of whether they attempted it, and any negative penalty is
              removed. Simply add that item to your correct count.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. What GATE score is generally required for top IITs or PSUs?
            </h3>
            <p className="mt-1 text-sm">
              While cutoffs depend on branch and category, a normalized GATE score above 750–850
              (typically 65+ raw marks in major branches) usually positions General-category
              candidates competitively for top IIT M.Tech specializations and PSU shortlist calls,
              whereas scores between 500 and 700 open strong NIT and interdisciplinary IIT seats.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
