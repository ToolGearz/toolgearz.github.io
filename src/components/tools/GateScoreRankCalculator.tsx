import React, { useMemo, useState } from 'react';

interface BranchPreset {
  id: string;
  label: string;
  qualifyingGen: number;
  topMean: number;
}

interface ScenarioPreset {
  id: string;
  label: string;
  branchId: string;
  category: CategoryType;
  ga1C: number;
  ga1W: number;
  ga2C: number;
  ga2W: number;
  t1McqC: number;
  t1McqW: number;
  t1NoNegC: number;
  t2McqC: number;
  t2McqW: number;
  t2NoNegC: number;
}

type CategoryType = 'GEN' | 'OBC' | 'SCST';

const BRANCH_PRESETS: BranchPreset[] = [
  { id: 'CS', label: 'CS & IT', qualifyingGen: 27.6, topMean: 82.4 },
  { id: 'EC', label: 'Electronics (EC)', qualifyingGen: 25.0, topMean: 76.5 },
  { id: 'EE', label: 'Electrical (EE)', qualifyingGen: 25.7, topMean: 78.2 },
  { id: 'ME', label: 'Mechanical (ME)', qualifyingGen: 28.6, topMean: 80.1 },
  { id: 'CE', label: 'Civil (CE)', qualifyingGen: 28.3, topMean: 79.4 },
  { id: 'DA', label: 'Data Science (DA)', qualifyingGen: 37.1, topMean: 81.8 },
];

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'cse-target',
    label: 'GATE CSE (PSU / IIT)',
    branchId: 'CS',
    category: 'GEN',
    ga1C: 4,
    ga1W: 1,
    ga2C: 4,
    ga2W: 1,
    t1McqC: 11,
    t1McqW: 2,
    t1NoNegC: 7,
    t2McqC: 10,
    t2McqW: 3,
    t2NoNegC: 8,
  },
  {
    id: 'me-target',
    label: 'GATE Mechanical',
    branchId: 'ME',
    category: 'GEN',
    ga1C: 4,
    ga1W: 0,
    ga2C: 4,
    ga2W: 1,
    t1McqC: 10,
    t1McqW: 2,
    t1NoNegC: 8,
    t2McqC: 11,
    t2McqW: 2,
    t2NoNegC: 7,
  },
  {
    id: 'topper-85',
    label: 'Top 100 Attempt (~84M)',
    branchId: 'CS',
    category: 'GEN',
    ga1C: 5,
    ga1W: 0,
    ga2C: 5,
    ga2W: 0,
    t1McqC: 13,
    t1McqW: 1,
    t1NoNegC: 9,
    t2McqC: 13,
    t2McqW: 1,
    t2NoNegC: 11,
  },
  {
    id: 'cutoff-check',
    label: 'Cutoff Qualifier Check',
    branchId: 'EC',
    category: 'OBC',
    ga1C: 3,
    ga1W: 2,
    ga2C: 2,
    ga2W: 2,
    t1McqC: 7,
    t1McqW: 4,
    t1NoNegC: 4,
    t2McqC: 4,
    t2McqW: 3,
    t2NoNegC: 4,
  },
];

export default function GateScoreRankCalculator() {
  const [activeScenario, setActiveScenario] = useState<string>('cse-target');
  const [ga1Correct, setGa1Correct] = useState<number>(4);
  const [ga1Wrong, setGa1Wrong] = useState<number>(1);
  const [ga2Correct, setGa2Correct] = useState<number>(4);
  const [ga2Wrong, setGa2Wrong] = useState<number>(1);

  const [tech1McqCorrect, setTech1McqCorrect] = useState<number>(11);
  const [tech1McqWrong, setTech1McqWrong] = useState<number>(2);
  const [tech1NoNegCorrect, setTech1NoNegCorrect] = useState<number>(7);

  const [tech2McqCorrect, setTech2McqCorrect] = useState<number>(10);
  const [tech2McqWrong, setTech2McqWrong] = useState<number>(3);
  const [tech2NoNegCorrect, setTech2NoNegCorrect] = useState<number>(8);

  const [branchId, setBranchId] = useState<string>('CS');
  const [category, setCategory] = useState<CategoryType>('GEN');
  const [qualifyingMarks, setQualifyingMarks] = useState<number>(27.6);
  const [topAvgMarks, setTopAvgMarks] = useState<number>(82.4);
  const [copied, setCopied] = useState<boolean>(false);

  const applyBranch = (id: string, cat: CategoryType = category) => {
    const branch = BRANCH_PRESETS.find((b) => b.id === id) ?? BRANCH_PRESETS[0];
    setBranchId(branch.id);
    setTopAvgMarks(branch.topMean);
    if (cat === 'GEN') {
      setQualifyingMarks(Number(branch.qualifyingGen.toFixed(1)));
    } else if (cat === 'OBC') {
      setQualifyingMarks(Number((branch.qualifyingGen * 0.9).toFixed(1)));
    } else {
      setQualifyingMarks(Number(((branch.qualifyingGen * 2) / 3).toFixed(1)));
    }
  };

  const applyScenario = (sc: ScenarioPreset) => {
    setActiveScenario(sc.id);
    setGa1Correct(sc.ga1C);
    setGa1Wrong(sc.ga1W);
    setGa2Correct(sc.ga2C);
    setGa2Wrong(sc.ga2W);
    setTech1McqCorrect(sc.t1McqC);
    setTech1McqWrong(sc.t1McqW);
    setTech1NoNegCorrect(sc.t1NoNegC);
    setTech2McqCorrect(sc.t2McqC);
    setTech2McqWrong(sc.t2McqW);
    setTech2NoNegCorrect(sc.t2NoNegC);
    setCategory(sc.category);
    applyBranch(sc.branchId, sc.category);
  };

  const handleCategoryChange = (cat: CategoryType) => {
    setCategory(cat);
    applyBranch(branchId, cat);
  };

  const handleReset = () => {
    applyScenario(SCENARIO_PRESETS[0]);
    setCopied(false);
  };

  const clampInt = (v: number, max = 65) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));

  const stats = useMemo(() => {
    const positiveMarks =
      ga1Correct * 1 +
      ga2Correct * 2 +
      tech1McqCorrect * 1 +
      tech1NoNegCorrect * 1 +
      tech2McqCorrect * 2 +
      tech2NoNegCorrect * 2;

    const penalty1Mark = (ga1Wrong + tech1McqWrong) * (1 / 3);
    const penalty2Mark = (ga2Wrong + tech2McqWrong) * (2 / 3);
    const totalPenalty = penalty1Mark + penalty2Mark;

    const rawMarks = positiveMarks - totalPenalty;
    const gaMarks = ga1Correct * 1 - ga1Wrong * (1 / 3) + ga2Correct * 2 - ga2Wrong * (2 / 3);
    const techMarks = rawMarks - gaMarks;

    const attemptedQuestions =
      ga1Correct +
      ga1Wrong +
      ga2Correct +
      ga2Wrong +
      tech1McqCorrect +
      tech1McqWrong +
      tech1NoNegCorrect +
      tech2McqCorrect +
      tech2McqWrong +
      tech2NoNegCorrect;

    const totalCorrect =
      ga1Correct + ga2Correct + tech1McqCorrect + tech1NoNegCorrect + tech2McqCorrect + tech2NoNegCorrect;
    const totalWrongMcq = ga1Wrong + ga2Wrong + tech1McqWrong + tech2McqWrong;
    const accuracyPct = attemptedQuestions > 0 ? (totalCorrect / attemptedQuestions) * 100 : 0;

    const sq = 350;
    const st = 900;
    const mq = Math.max(1, qualifyingMarks);
    const mt = Math.max(mq + 1, topAvgMarks);
    const rawGateScore = sq + (st - sq) * ((rawMarks - mq) / (mt - mq));
    const gateScore = Math.max(0, Math.min(1000, Math.round(rawGateScore)));
    const isQualified = rawMarks >= mq;

    let estimatedRankBand = 'Not Qualified / > 25,000';
    if (isQualified) {
      if (gateScore >= 900) estimatedRankBand = 'Top 1 – 100 (Est.)';
      else if (gateScore >= 820) estimatedRankBand = '100 – 450 (Est.)';
      else if (gateScore >= 750) estimatedRankBand = '450 – 1,200 (Est.)';
      else if (gateScore >= 650) estimatedRankBand = '1,200 – 3,500 (Est.)';
      else if (gateScore >= 520) estimatedRankBand = '3,500 – 9,000 (Est.)';
      else if (gateScore >= 400) estimatedRankBand = '9,000 – 18,000 (Est.)';
      else estimatedRankBand = '18,000+ (Est.)';
    }

    // Visual breakdown shares relative to 100 total marks
    const netSharePct = Math.max(0, Math.min(100, rawMarks));
    const penaltySharePct = Math.max(0, Math.min(100 - netSharePct, totalPenalty));
    const unscoredSharePct = Math.max(0, 100 - netSharePct - penaltySharePct);

    return {
      positiveMarks,
      penalty1Mark,
      penalty2Mark,
      totalPenalty,
      rawMarks,
      gaMarks,
      techMarks,
      attemptedQuestions,
      totalCorrect,
      totalWrongMcq,
      accuracyPct,
      gateScore,
      isQualified,
      estimatedRankBand,
      mq,
      mt,
      netSharePct,
      penaltySharePct,
      unscoredSharePct,
    };
  }, [
    ga1Correct,
    ga1Wrong,
    ga2Correct,
    ga2Wrong,
    tech1McqCorrect,
    tech1McqWrong,
    tech1NoNegCorrect,
    tech2McqCorrect,
    tech2McqWrong,
    tech2NoNegCorrect,
    qualifyingMarks,
    topAvgMarks,
  ]);

  const handleCopySummary = async () => {
    const summary = [
      `GATE Exam Marks & Score Summary (${branchId} · ${category})`,
      `Net Raw Marks: ${stats.rawMarks.toFixed(2)} / 100`,
      `Positive Marks: +${stats.positiveMarks.toFixed(2)}`,
      `Negative Marking Penalty: -${stats.totalPenalty.toFixed(2)}`,
      `General Aptitude: ${stats.gaMarks.toFixed(2)} / 15 | Core Tech: ${stats.techMarks.toFixed(2)} / 85`,
      `Estimated GATE Score (0–1000): ${stats.gateScore} (${stats.isQualified ? 'Qualified' : 'Below Cutoff'})`,
      `Estimated Rank Band: ${stats.estimatedRankBand}`,
      `Accuracy: ${stats.accuracyPct.toFixed(1)}% (${stats.totalCorrect}/${stats.attemptedQuestions} Qs)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="w-full max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            GATE Marks &amp; Normalized Score Estimator · MCQ, MSQ &amp; NAT
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            GATE Marks &amp; Score Calculator
          </h2>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="self-start sm:self-auto px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reset Inputs
        </button>
      </div>

      {/* SXO: One-Click Scenario Presets Bar */}
      <div className="mt-6">
        <span className="block text-xs font-semibold text-slate-700 mb-2">
          One-Click GATE Attempt Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SCENARIO_PRESETS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => applyScenario(sc)}
              className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activeScenario === sc.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{sc.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          {/* General Aptitude */}
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">Section 1: General Aptitude (15 Marks)</h3>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {stats.gaMarks.toFixed(2)} / 15
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">1-Mark MCQ Correct</label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={ga1Correct}
                    onChange={(e) => {
                      setActiveScenario('custom');
                      setGa1Correct(clampInt(Number(e.target.value), 5));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">Qs</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">1-Mark Wrong (-1/3)</label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={ga1Wrong}
                    onChange={(e) => {
                      setActiveScenario('custom');
                      setGa1Wrong(clampInt(Number(e.target.value), 5));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">Qs</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">2-Mark MCQ Correct</label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={ga2Correct}
                    onChange={(e) => {
                      setActiveScenario('custom');
                      setGa2Correct(clampInt(Number(e.target.value), 5));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">Qs</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">2-Mark Wrong (-2/3)</label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={ga2Wrong}
                    onChange={(e) => {
                      setActiveScenario('custom');
                      setGa2Wrong(clampInt(Number(e.target.value), 5));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">Qs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Section */}
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Section 2: Technical &amp; Engg Maths (85 Marks)
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {stats.techMarks.toFixed(2)} / 85
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 mb-3">
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">1M MCQ Correct</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={tech1McqCorrect}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech1McqCorrect(clampInt(Number(e.target.value), 25));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">1M Wrong (-1/3)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={tech1McqWrong}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech1McqWrong(clampInt(Number(e.target.value), 25));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">1M MSQ / NAT ✓</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={tech1NoNegCorrect}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech1NoNegCorrect(clampInt(Number(e.target.value), 25));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">2M MCQ Correct</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={tech2McqCorrect}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech2McqCorrect(clampInt(Number(e.target.value), 30));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">2M Wrong (-2/3)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={tech2McqWrong}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech2McqWrong(clampInt(Number(e.target.value), 30));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">2M MSQ / NAT ✓</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={tech2NoNegCorrect}
                  onChange={(e) => {
                    setActiveScenario('custom');
                    setTech2NoNegCorrect(clampInt(Number(e.target.value), 30));
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-500">
              MSQ and NAT wrong answers carry 0 negative penalty and are excluded from deductions.
            </p>
          </div>

          {/* Normalization Parameters */}
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900">Normalization Cutoff &amp; Stream</h3>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                {(['GEN', 'OBC', 'SCST'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'GEN' ? 'Gen' : cat === 'OBC' ? 'OBC/EWS' : 'SC/ST'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {BRANCH_PRESETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => applyBranch(b.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    branchId === b.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="gate-mq" className="block text-xs font-medium text-slate-700 mb-1">
                  Qualifying Cutoff (Mq)
                </label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    id="gate-mq"
                    type="number"
                    min={1}
                    max={99}
                    step={0.1}
                    value={qualifyingMarks}
                    onChange={(e) => setQualifyingMarks(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">marks</span>
                </div>
              </div>
              <div>
                <label htmlFor="gate-mt" className="block text-xs font-medium text-slate-700 mb-1">
                  Top 0.1% Mean (Mt)
                </label>
                <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                  <input
                    id="gate-mt"
                    type="number"
                    min={10}
                    max={100}
                    step={0.1}
                    value={topAvgMarks}
                    onChange={(e) => setTopAvgMarks(Math.max(10, Number(e.target.value)))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="pr-2.5 text-[11px] font-mono text-slate-400">marks</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Hero Card, Mini-Cards, Visual Bar, Calculation Trace, Actions */}
        <div className="lg:col-span-6 space-y-5">
          {/* Primary Hero Card */}
          <div className="bg-slate-900 text-white rounded-xl p-6">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Net Raw GATE Marks (Out of 100)</span>
              <span className={stats.isQualified ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {stats.isQualified ? 'Qualified (M ≥ Mq)' : 'Below Qualifying Cutoff'}
              </span>
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
              {stats.rawMarks.toFixed(2)}{' '}
              <span className="text-lg font-normal text-slate-400">/ 100 marks</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              Est. GATE Score: {stats.gateScore} / 1000 · {stats.estimatedRankBand}
            </p>
          </div>

          {/* 4 Secondary Metric Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">GATE Score</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {stats.gateScore} / 1000
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Positive Marks</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-emerald-700">
                +{stats.positiveMarks.toFixed(2)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Neg. Penalty</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-rose-700">
                -{stats.totalPenalty.toFixed(2)}
              </span>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-3">
              <span className="block text-[11px] font-medium text-slate-500">Accuracy</span>
              <span className="mt-1 block text-sm font-bold font-mono tabular-nums text-slate-900">
                {stats.accuracyPct.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Visual Breakdown Bar */}
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2.5">
              <span>100-Mark Composition: Net vs. Penalty vs. Unscored</span>
              <span className="font-mono tabular-nums text-slate-500">
                {stats.attemptedQuestions} / 65 Qs
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div
                style={{ width: `${stats.netSharePct}%` }}
                className="bg-emerald-600 h-full transition-all duration-200"
              />
              <div
                style={{ width: `${stats.penaltySharePct}%` }}
                className="bg-rose-600 h-full transition-all duration-200"
              />
              <div
                style={{ width: `${stats.unscoredSharePct}%` }}
                className="bg-slate-200 h-full transition-all duration-200"
              />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                <span className="font-mono tabular-nums text-slate-800">
                  Net: {stats.rawMarks.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" />
                <span className="font-mono tabular-nums text-rose-700">
                  Loss: -{stats.totalPenalty.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
                <span className="font-mono tabular-nums text-slate-600">
                  Unscored: {stats.unscoredSharePct.toFixed(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Step-by-Step Formula &amp; Score Trace
            </span>
            <ol className="space-y-1.5 text-xs font-mono tabular-nums text-slate-700">
              <li>
                1. Positive Marks = ({ga1Correct + tech1McqCorrect + tech1NoNegCorrect} × 1) + (
                {ga2Correct + tech2McqCorrect + tech2NoNegCorrect} × 2) ={' '}
                <span className="font-semibold text-emerald-700">+{stats.positiveMarks.toFixed(2)}</span>
              </li>
              <li>
                2. Penalty = ({ga1Wrong + tech1McqWrong} × 1/3) + ({ga2Wrong + tech2McqWrong} × 2/3) ={' '}
                <span className="font-semibold text-rose-700">-{stats.totalPenalty.toFixed(2)}</span>
              </li>
              <li>
                3. Net Marks (M) = {stats.positiveMarks.toFixed(2)} − {stats.totalPenalty.toFixed(2)} ={' '}
                <span className="font-semibold text-slate-900">{stats.rawMarks.toFixed(2)} / 100</span>
              </li>
              <li>
                4. Score = 350 + 550 × ({stats.rawMarks.toFixed(1)} − {stats.mq}) / ({stats.mt} − {stats.mq}) ={' '}
                <span className="font-semibold text-slate-900">{stats.gateScore}</span>
              </li>
            </ol>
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
            Quick Answer &amp; Formula: GATE Marks and Score Calculation
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            GATE raw marks equal positive marks minus negative penalties: 1/3 mark is deducted for each wrong 1-mark MCQ
            and 2/3 mark for each wrong 2-mark MCQ, while MSQ and NAT questions carry zero negative marking. Normalized
            GATE Score scales your marks from 350 at qualifying cutoff Mq up to 900 at top-0.1% average Mt.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-200 font-mono text-xs text-slate-800">
            Formula: GATE Score = 350 + (900 − 350) × [(M − Mq) / (Mt − Mq)], capped at [0, 1000]
          </div>
        </div>

        {/* GEO / AIO Reference Table */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            GATE Question Format Rules &amp; Marking Reference Table
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Question Type</th>
                  <th className="py-3 px-4 font-semibold">Correct Marks</th>
                  <th className="py-3 px-4 font-semibold">Wrong Penalty</th>
                  <th className="py-3 px-4 font-semibold">Partial Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700 tabular-nums">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">1-Mark MCQ</td>
                  <td className="py-2.5 px-4 font-mono">+1.00</td>
                  <td className="py-2.5 px-4 font-mono text-rose-700">-0.33 (1/3)</td>
                  <td className="py-2.5 px-4">No</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">2-Mark MCQ</td>
                  <td className="py-2.5 px-4 font-mono">+2.00</td>
                  <td className="py-2.5 px-4 font-mono text-rose-700">-0.67 (2/3)</td>
                  <td className="py-2.5 px-4">No</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">MSQ (Multiple Select)</td>
                  <td className="py-2.5 px-4 font-mono">+1.00 or +2.00</td>
                  <td className="py-2.5 px-4 font-mono text-emerald-700">0 (No negative)</td>
                  <td className="py-2.5 px-4">No (all correct required)</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">NAT (Numerical Answer)</td>
                  <td className="py-2.5 px-4 font-mono">+1.00 or +2.00</td>
                  <td className="py-2.5 px-4 font-mono text-emerald-700">0 (No negative)</td>
                  <td className="py-2.5 px-4">No (tolerance range)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5 Question-Based FAQs */}
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">GATE Calculator Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How does negative marking work in the GATE exam?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Negative marking applies solely to Multiple Choice Questions (MCQs). Each wrong 1-mark MCQ deducts 1/3
                (0.333) marks and each wrong 2-mark MCQ deducts 2/3 (0.667) marks. Unattempted questions, MSQs, and NAT
                numerical questions carry zero negative marking.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What is the difference between GATE marks and GATE score?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                GATE marks measure your score out of 100 on the exam paper. Your GATE score is a standardized 0–1000
                rating valid for three years, computed from your paper&apos;s qualifying cutoff (score 350) and the
                average marks of top 0.1% candidates (score 900).
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How do OBC-NCL and SC/ST category cutoffs affect GATE qualification?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                OBC-NCL and EWS qualifying cutoffs are set at 90% of the General cutoff, while SC, ST, and PwD cutoffs
                are two-thirds (66.7%) of the General cutoff. Qualifying unlocks a valid scorecard for M.Tech admissions
                and PSU recruitment eligibility.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                How does multi-session normalization affect CSE, EC, or ME marks?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Papers conducted across multiple shifts—such as CS or ME—use statistical z-score normalization based on
                top 0.1% and mean-plus-standard-deviation shift metrics. Entering your expected normalized marks into M
                gives the closest GATE score projection.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                What GATE score is usually needed for top IIT M.Tech or PSU calls?
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                In core streams like CS, EC, EE, and ME, scores above 750–800 often align with top-1,000 ranks
                competitive for older IITs and major PSUs, whereas scores between 550 and 700 commonly open NIT and
                interdisciplinary program admissions.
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
            Preset Mq and Mt benchmarks reflect representative historical GATE cycles across 65 questions totaling 100
            marks (15 General Aptitude + 85 Technical). Official qualifying marks, multi-session normalization, and All
            India Rank (AIR) are released exclusively by the organizing IIT/IISc GATE portal.
          </p>
        </div>
      </div>
    </section>
  );
}
