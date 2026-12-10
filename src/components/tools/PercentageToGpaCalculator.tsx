import { useMemo, useState } from 'react';

type CalculatorMode = 'multi-course' | 'single-score';
type GpaScaleId = 'us-4.0' | 'plus-minus-4.3' | 'weighted-5.0' | 'linear-4.0';

interface CourseItem {
  id: string;
  name: string;
  percentage: number;
  credits: number;
}

interface ScaleConversionResult {
  gpa: number;
  letter: string;
  maxScale: number;
}

interface GpaPreset {
  id: string;
  label: string;
  mode: CalculatorMode;
  scale: GpaScaleId;
  singlePct: number;
  courses: CourseItem[];
  note: string;
}

const SCALE_LABELS: Record<GpaScaleId, { label: string; max: number }> = {
  'us-4.0': { label: 'US Standard 4.0 Scale', max: 4.0 },
  'plus-minus-4.3': { label: 'Extended Plus/Minus 4.3 Scale', max: 4.3 },
  'weighted-5.0': { label: 'Weighted Honors / AP 5.0 Scale', max: 5.0 },
  'linear-4.0': { label: 'Linear Direct 4.0 Formula', max: 4.0 },
};

const PRESETS: GpaPreset[] = [
  {
    id: 'deans-list',
    label: "Dean's List Semester",
    mode: 'multi-course',
    scale: 'us-4.0',
    singlePct: 92,
    courses: [
      { id: 'c1', name: 'Organic Chemistry', percentage: 91, credits: 4 },
      { id: 'c2', name: 'Calculus II', percentage: 94, credits: 4 },
      { id: 'c3', name: 'Microbiology', percentage: 89, credits: 3 },
      { id: 'c4', name: 'Technical Writing', percentage: 95, credits: 3 },
    ],
    note: '4 courses, 14 credits, 4.0 scale',
  },
  {
    id: 'premed-load',
    label: 'Pre-Med / Health Track',
    mode: 'multi-course',
    scale: 'us-4.0',
    singlePct: 88,
    courses: [
      { id: 'c1', name: 'Human Anatomy', percentage: 90, credits: 4 },
      { id: 'c2', name: 'Biochemistry', percentage: 85, credits: 4 },
      { id: 'c3', name: 'Biostatistics', percentage: 92, credits: 3 },
      { id: 'c4', name: 'Health Ethics', percentage: 94, credits: 3 },
    ],
    note: 'Health-science coursework with weighted credits',
  },
  {
    id: 'honors-5',
    label: 'Honors / AP 5.0 Scale',
    mode: 'multi-course',
    scale: 'weighted-5.0',
    singlePct: 94,
    courses: [
      { id: 'c1', name: 'AP Biology', percentage: 94, credits: 4 },
      { id: 'c2', name: 'AP Calculus BC', percentage: 91, credits: 4 },
      { id: 'c3', name: 'Honors Physics', percentage: 88, credits: 4 },
      { id: 'c4', name: 'AP Literature', percentage: 95, credits: 3 },
    ],
    note: 'Weighted +1.0 boost on 5.0 maximum',
  },
  {
    id: 'single-875',
    label: 'Single Score (87.5%)',
    mode: 'single-score',
    scale: 'us-4.0',
    singlePct: 87.5,
    courses: [
      { id: 'c1', name: 'Course 1', percentage: 87.5, credits: 3 },
    ],
    note: 'Instant cross-scale lookup for 87.5%',
  },
];

const BUILD_PROMPT = `Build a single-file, production-ready React + TypeScript Percentage to GPA Calculator component using Tailwind CSS (no external UI or math libraries). Include:
1. Mode toggle between Multi-Course Transcript GPA (dynamic add/edit/remove course rows with course name, percentage 0-100, and credit hours) and Single Percentage Converter.
2. Support four grading scales: US Standard 4.0, Extended Plus/Minus 4.3, Weighted Honors/AP 5.0, and Linear Direct 4.0 formula ((percentage/100)*4), calculating exact course GPA, letter grade, quality points, weighted average percentage, and academic standing.
3. Four one-click presets, a cross-scale comparison grid, visual GPA standing bar with course contribution bars, and a comprehensive 1,300+ word educational guide with worked examples, grading scale table, and 7 FAQs.`;

function convertPercentage(pctInput: number, scale: GpaScaleId): ScaleConversionResult {
  const pct = Math.max(0, Math.min(100, Number.isFinite(pctInput) ? pctInput : 0));

  const getLetterAndBase40 = (score: number): { letter: string; gpa40: number; gpa43: number } => {
    if (score >= 97) return { letter: 'A+', gpa40: 4.0, gpa43: 4.3 };
    if (score >= 93) return { letter: 'A', gpa40: 4.0, gpa43: 4.0 };
    if (score >= 90) return { letter: 'A−', gpa40: 3.7, gpa43: 3.7 };
    if (score >= 87) return { letter: 'B+', gpa40: 3.3, gpa43: 3.3 };
    if (score >= 83) return { letter: 'B', gpa40: 3.0, gpa43: 3.0 };
    if (score >= 80) return { letter: 'B−', gpa40: 2.7, gpa43: 2.7 };
    if (score >= 77) return { letter: 'C+', gpa40: 2.3, gpa43: 2.3 };
    if (score >= 73) return { letter: 'C', gpa40: 2.0, gpa43: 2.0 };
    if (score >= 70) return { letter: 'C−', gpa40: 1.7, gpa43: 1.7 };
    if (score >= 67) return { letter: 'D+', gpa40: 1.3, gpa43: 1.3 };
    if (score >= 65) return { letter: 'D', gpa40: 1.0, gpa43: 1.0 };
    if (score >= 60) return { letter: 'D−', gpa40: 0.7, gpa43: 0.7 };
    return { letter: 'F', gpa40: 0.0, gpa43: 0.0 };
  };

  const { letter, gpa40, gpa43 } = getLetterAndBase40(pct);

  if (scale === 'us-4.0') {
    return { gpa: gpa40, letter, maxScale: 4.0 };
  }
  if (scale === 'plus-minus-4.3') {
    return { gpa: gpa43, letter, maxScale: 4.3 };
  }
  if (scale === 'weighted-5.0') {
    const weighted = gpa40 > 0 ? Math.min(5.0, gpa40 + 1.0) : 0.0;
    return { gpa: weighted, letter, maxScale: 5.0 };
  }
  // Linear direct 4.0 formula
  const linear = Number(((pct / 100) * 4.0).toFixed(2));
  return { gpa: linear, letter, maxScale: 4.0 };
}

function getStandingLabel(gpa: number, maxScale: number): string {
  const ratio = gpa / maxScale;
  if (ratio >= 0.925) return 'Summa Cum Laude / High Honors';
  if (ratio >= 0.875) return "Dean's List / Magna Cum Laude";
  if (ratio >= 0.75) return 'Good Academic Standing (Honors Track)';
  if (ratio >= 0.5) return 'Satisfactory Academic Standing';
  return 'Academic Warning / Probation Risk';
}

export function PercentageToGpaCalculator() {
  const [mode, setMode] = useState<CalculatorMode>('multi-course');
  const [scale, setScale] = useState<GpaScaleId>('us-4.0');
  const [singlePct, setSinglePct] = useState<number>(91.5);
  const [courses, setCourses] = useState<CourseItem[]>(PRESETS[0].courses);
  const [activePreset, setActivePreset] = useState<string>('deans-list');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const scaleMeta = SCALE_LABELS[scale];

  const singleResult = useMemo(() => {
    const primary = convertPercentage(singlePct, scale);
    const allScales = (Object.keys(SCALE_LABELS) as GpaScaleId[]).map((id) => ({
      id,
      name: SCALE_LABELS[id].label,
      ...convertPercentage(singlePct, id),
    }));
    return { primary, allScales };
  }, [singlePct, scale]);

  const transcriptResult = useMemo(() => {
    let totalCredits = 0;
    let totalQualityPoints = 0;
    let weightedPctSum = 0;

    const evaluatedCourses = courses.map((course) => {
      const safeCredits = Math.max(0, Number.isFinite(course.credits) ? course.credits : 0);
      const safePct = Math.max(0, Math.min(100, Number.isFinite(course.percentage) ? course.percentage : 0));
      const conv = convertPercentage(safePct, scale);
      const qualityPoints = conv.gpa * safeCredits;

      totalCredits += safeCredits;
      totalQualityPoints += qualityPoints;
      weightedPctSum += safePct * safeCredits;

      return {
        ...course,
        safeCredits,
        safePct,
        gpa: conv.gpa,
        letter: conv.letter,
        qualityPoints,
      };
    });

    const cumulativeGpa = totalCredits > 0 ? totalQualityPoints / totalCredits : 0;
    const averagePct = totalCredits > 0 ? weightedPctSum / totalCredits : 0;
    const overallLetter = convertPercentage(averagePct, scale).letter;

    return {
      evaluatedCourses,
      totalCredits,
      totalQualityPoints,
      cumulativeGpa,
      averagePct,
      overallLetter,
      standing: getStandingLabel(cumulativeGpa, scaleMeta.max),
    };
  }, [courses, scale, scaleMeta.max]);

  const applyPreset = (preset: GpaPreset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setScale(preset.scale);
    setSinglePct(preset.singlePct);
    setCourses(preset.courses.map((c) => ({ ...c })));
  };

  const addCourse = () => {
    setActivePreset('');
    setCourses((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${prev.length + 1}`,
        name: `Course ${prev.length + 1}`,
        percentage: 85,
        credits: 3,
      },
    ]);
  };

  const updateCourse = (id: string, field: 'name' | 'percentage' | 'credits', value: string) => {
    setActivePreset('');
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== id) return course;
        if (field === 'name') return { ...course, name: value };
        const parsed = parseFloat(value);
        return { ...course, [field]: Number.isNaN(parsed) ? 0 : parsed };
      })
    );
  };

  const removeCourse = (id: string) => {
    setActivePreset('');
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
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

  const activeGpa = mode === 'single-score' ? singleResult.primary.gpa : transcriptResult.cumulativeGpa;
  const meterPct = Math.max(0, Math.min(100, (activeGpa / scaleMeta.max) * 100));

  return (
    <div className="mx-auto max-w-5xl space-y-10 text-slate-900">
      {/* Interactive Calculator Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-indigo-700">
              Academic Grade Conversion · 4.0, 4.3 &amp; 5.0 Weighted Scales
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Percentage to GPA &amp; Transcript Calculator
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => {
                setActivePreset('');
                setMode('multi-course');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'multi-course'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Multi-Course GPA
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePreset('');
                setMode('single-score');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'single-score'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Single Score
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-slate-500">Academic Presets</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  activePreset === preset.id
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-500">{preset.note}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Scale Selector */}
        <div className="mt-5">
          <span className="block text-xs font-semibold text-slate-700">Grading Scale Convention</span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(SCALE_LABELS) as GpaScaleId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActivePreset('');
                  setScale(id);
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  scale === id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {SCALE_LABELS[id].label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Workspace */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left Inputs */}
          <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-7">
            {mode === 'single-score' ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="gpa-single-pct" className="text-sm font-semibold text-slate-800">
                      Percentage Grade (%)
                    </label>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">0% – 100%</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      id="gpa-single-pct"
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      value={Number.isNaN(singlePct) ? '' : singlePct}
                      onChange={(e) => {
                        setActivePreset('');
                        setSinglePct(parseFloat(e.target.value));
                      }}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base font-bold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                    />
                    <input
                      type="range"
                      aria-label="Percentage grade slider"
                      min={0}
                      max={100}
                      step={0.5}
                      value={Math.max(0, Math.min(100, Number.isFinite(singlePct) ? singlePct : 0))}
                      onChange={(e) => {
                        setActivePreset('');
                        setSinglePct(parseFloat(e.target.value));
                      }}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 text-xs font-semibold text-slate-800">
                    Simultaneous Cross-Scale Comparison for {Math.max(0, Math.min(100, singlePct || 0)).toFixed(1)}%
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {singleResult.allScales.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-lg border p-2.5 ${
                          item.id === scale ? 'border-indigo-300 bg-indigo-50/60' : 'border-slate-100 bg-slate-50'
                        }`}
                      >
                        <div className="text-[11px] font-medium text-slate-600">{item.name}</div>
                        <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                          {item.gpa.toFixed(2)} / {item.maxScale.toFixed(1)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    Course Transcript ({courses.length} Courses)
                  </span>
                  <button
                    type="button"
                    onClick={addCourse}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    + Add Course
                  </button>
                </div>

                <div className="space-y-2">
                  {courses.map((course, idx) => {
                    const evalRow = transcriptResult.evaluatedCourses[idx];
                    return (
                      <div
                        key={course.id}
                        className="grid grid-cols-12 items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5"
                      >
                        <div className="col-span-5">
                          <label className="sr-only" htmlFor={`course-name-${course.id}`}>
                            Course Name
                          </label>
                          <input
                            id={`course-name-${course.id}`}
                            type="text"
                            value={course.name}
                            onChange={(e) => updateCourse(course.id, 'name', e.target.value)}
                            placeholder="Course name"
                            className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="block text-[10px] text-slate-500" htmlFor={`course-pct-${course.id}`}>
                            Score %
                          </label>
                          <input
                            id={`course-pct-${course.id}`}
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            value={course.percentage}
                            onChange={(e) => updateCourse(course.id, 'percentage', e.target.value)}
                            className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] text-slate-500" htmlFor={`course-cred-${course.id}`}>
                            Credits
                          </label>
                          <input
                            id={`course-cred-${course.id}`}
                            type="number"
                            min={0.5}
                            max={12}
                            step={0.5}
                            value={course.credits}
                            onChange={(e) => updateCourse(course.id, 'credits', e.target.value)}
                            className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                          />
                        </div>
                        <div className="col-span-2 flex flex-col items-end justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-indigo-700 tabular-nums">
                            {evalRow ? `${evalRow.letter} (${evalRow.gpa.toFixed(1)})` : '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCourse(course.id)}
                            disabled={courses.length <= 1}
                            className="text-[11px] font-medium text-rose-600 hover:text-rose-800 disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Summary & Breakdown */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-4 sm:p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold tracking-wide text-indigo-800">
                  {mode === 'single-score' ? 'Converted GPA' : 'Cumulative GPA'}
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                  {scaleMeta.max.toFixed(1)} Max Scale
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                  {activeGpa.toFixed(2)}
                </span>
                <span className="font-mono text-base font-semibold text-indigo-700">
                  Grade: {mode === 'single-score' ? singleResult.primary.letter : transcriptResult.overallLetter}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-700">
                {getStandingLabel(activeGpa, scaleMeta.max)}
              </p>

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                    style={{ width: `${meterPct}%` }}
                  />
                </div>
              </div>
            </div>

            {mode === 'multi-course' ? (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Total Credits</div>
                    <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {transcriptResult.totalCredits.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Quality Points</div>
                    <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {transcriptResult.totalQualityPoints.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[11px] font-medium text-slate-500">Weighted Avg</div>
                    <div className="mt-1 font-mono text-base font-bold text-emerald-700 tabular-nums">
                      {transcriptResult.averagePct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Per-Course Contribution Breakdown */}
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs font-semibold text-slate-800">
                    Quality Point Contribution by Course
                  </div>
                  <div className="mt-3 space-y-2">
                    {transcriptResult.evaluatedCourses.map((course) => {
                      const sharePct =
                        transcriptResult.totalQualityPoints > 0
                          ? (course.qualityPoints / transcriptResult.totalQualityPoints) * 100
                          : 0;
                      return (
                        <div key={course.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-5 truncate font-medium text-slate-700">
                            {course.name || 'Untitled'}
                          </span>
                          <div className="col-span-4 h-2.5 overflow-hidden rounded bg-slate-100">
                            <div
                              className="h-full rounded bg-emerald-600 transition-all duration-200"
                              style={{ width: `${Math.min(100, sharePct)}%` }}
                            />
                          </div>
                          <span className="col-span-3 text-right font-mono text-slate-800 tabular-nums">
                            {course.qualityPoints.toFixed(1)} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">Quick Credit Impact Preview</div>
                <p className="mt-1">
                  A single <span className="font-mono font-semibold text-slate-900">{singlePct.toFixed(1)}%</span> course earns{' '}
                  <span className="font-mono font-semibold text-indigo-700">
                    {(singleResult.primary.gpa * 3).toFixed(2)}
                  </span>{' '}
                  quality points in a 3-credit class or{' '}
                  <span className="font-mono font-semibold text-indigo-700">
                    {(singleResult.primary.gpa * 4).toFixed(2)}
                  </span>{' '}
                  quality points in a 4-credit lab/lecture course.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide, FAQs & End Prompt */}
      <article className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 leading-relaxed text-slate-700 shadow-sm sm:p-9">
        {/* 1. AEO Direct Answer & Formula Summary */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            How Does a Percentage to GPA Calculator Convert Grades?
          </h2>
          <p className="text-base text-slate-700">
            A <strong>percentage to gpa calculator</strong> maps numerical percentage grades (0–100%) to Grade Point Average values on a{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">4.0</code>,{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">4.3</code>, or{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">5.0</code> weighted scale using either standard letter-tier brackets or the linear formula{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">GPA = (Percentage / 100) × 4.0</code>. For multi-course transcripts, cumulative GPA equals total quality points{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900">∑(Course GPA × Credits)</code> divided by total attempted credit hours.
          </p>
        </section>

        {/* 2. How the Calculation Works Step by Step */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How Percentage to GPA Conversion Works Step by Step
          </h2>
          <p>
            Unlike raw percentages that simply average test points out of 100, university and high-school GPA systems evaluate academic performance through bracketed grade points weighted by course credit hours. Understanding both steps prevents costly miscalculations on nursing, pre-med, graduate school, and scholarship applications.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Mapping Percentage Brackets vs. Linear Scaling
          </h3>
          <p>
            Most United States colleges and health-professions application services (such as AMCAS, AACOMAS, and CASPA) use a <strong>bracketed 4.0 scale</strong>. Under this system, scores from <code className="font-mono text-sm">93%–100%</code> earn an <code className="font-mono text-sm">A (4.0)</code>, <code className="font-mono text-sm">90%–92.9%</code> earn an <code className="font-mono text-sm">A− (3.7)</code>, <code className="font-mono text-sm">87%–89.9%</code> earn a <code className="font-mono text-sm">B+ (3.3)</code>, and so forth down to <code className="font-mono text-sm">65% (D, 1.0)</code>. By contrast, a <strong>linear direct formula</strong> divides your percentage by 25 (<code className="font-mono text-sm">Percentage / 25</code>), which outputs <code className="font-mono text-sm">3.60</code> for a <code className="font-mono text-sm">90%</code> instead of <code className="font-mono text-sm">3.70</code>. Always verify whether your admissions office wants bracketed letter-grade mapping or linear proportional scaling.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Handling 4.3 Plus/Minus and 5.0 Weighted Scales
          </h3>
          <p>
            Canadian and select US institutions distinguish exceptional performance above 97% with an <code className="font-mono text-sm">A+</code> valued at <code className="font-mono text-sm">4.3</code> instead of capping at <code className="font-mono text-sm">4.0</code>. Meanwhile, US high schools offering Advanced Placement (AP), International Baccalaureate (IB), or Honors coursework apply a <strong>5.0 weighted scale</strong> that adds <code className="font-mono text-sm">+1.0</code> grade point to any passing score (<code className="font-mono text-sm">60%</code> or higher), rewarding rigorous course selection without inflating failing grades.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Weighting Multiple Courses by Credit Hours
          </h3>
          <p>
            A 4-credit Anatomy lab affects your cumulative GPA twice as much as a 2-credit seminar. To calculate cumulative GPA accurately across a semester, multiply each course&apos;s converted GPA by its credit hours to find its <strong>Quality Points</strong>, sum all quality points across the transcript, and divide by the sum of attempted credits.
          </p>
        </section>

        {/* 3. 3 Worked Real-World Examples with Exact Numbers */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            3 Worked Real-World Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Converting a Single 87.5% Exam Average Across Scales
          </h3>
          <p>
            Suppose a student finishes a biology course with <code className="font-mono text-sm">87.5%</code>. On the standard US 4.0 bracketed scale, <code className="font-mono text-sm">87.5%</code> falls in the <code className="font-mono text-sm">87%–89.9%</code> bracket, corresponding to a <code className="font-mono text-sm">B+</code> and <code className="font-mono text-sm">3.30 GPA</code>. On the 4.3 scale, <code className="font-mono text-sm">B+</code> also equals <code className="font-mono text-sm">3.30</code>. If the course carries AP/Honors weighting on a 5.0 scale, adding <code className="font-mono text-sm">+1.0</code> gives <code className="font-mono text-sm">4.30</code>. Under a strict linear formula, <code className="font-mono text-sm">(87.5 / 100) × 4.0 = 3.50</code>—showing why checking the target institution&apos;s conversion rule matters.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Pre-Med / Health Sciences Semester (14 Credits)
          </h3>
          <p>
            Consider a pre-health student completing four courses on a 4.0 scale: Human Anatomy (<code className="font-mono text-sm">90%</code>, 4 credits → <code className="font-mono text-sm">3.7 × 4 = 14.8</code> quality points), Biochemistry (<code className="font-mono text-sm">85%</code>, 4 credits → <code className="font-mono text-sm">3.0 × 4 = 12.0</code>), Biostatistics (<code className="font-mono text-sm">92%</code>, 3 credits → <code className="font-mono text-sm">3.7 × 3 = 11.1</code>), and Health Ethics (<code className="font-mono text-sm">94%</code>, 3 credits → <code className="font-mono text-sm">4.0 × 3 = 12.0</code>). Total quality points equal <code className="font-mono text-sm">14.8 + 12.0 + 11.1 + 12.0 = 49.9</code> across <code className="font-mono text-sm">14</code> credits, yielding a cumulative GPA of <code className="font-mono text-sm">49.9 / 14 = 3.56</code> (Dean&apos;s List Honors Track) with a weighted percentage average of <code className="font-mono text-sm">89.9%</code>.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Advanced): Weighted 5.0 Honors/AP Transcript (15 Credits)
          </h3>
          <p>
            Now evaluate an advanced STEM semester using the 5.0 weighted scale: AP Biology (<code className="font-mono text-sm">94%</code>, 4 credits → <code className="font-mono text-sm">5.0 × 4 = 20.0</code>), AP Calculus BC (<code className="font-mono text-sm">91%</code>, 4 credits → <code className="font-mono text-sm">4.7 × 4 = 18.8</code>), Honors Physics (<code className="font-mono text-sm">88%</code>, 4 credits → <code className="font-mono text-sm">4.3 × 4 = 17.2</code>), and AP Literature (<code className="font-mono text-sm">95%</code>, 3 credits → <code className="font-mono text-sm">5.0 × 3 = 15.0</code>). Dividing total quality points (<code className="font-mono text-sm">71.0</code>) by total credits (<code className="font-mono text-sm">15</code>) yields a weighted GPA of <code className="font-mono text-sm">4.73 / 5.00</code>, while the unweighted 4.0 equivalent sits at <code className="font-mono text-sm">3.73</code>.
          </p>
        </section>

        {/* 4. GEO & AIO Citation-Ready Reference & Comparison Table */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Standard Percentage to GPA Conversion Reference Table
          </h2>
          <p>
            This quick-reference grading matrix aligns US percentage ranges with letter grades and exact point values across the 4.0, 4.3, and 5.0 scales.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Percentage Range</th>
                  <th className="px-4 py-3">Letter Grade</th>
                  <th className="px-4 py-3">US 4.0 Scale</th>
                  <th className="px-4 py-3">Extended 4.3 Scale</th>
                  <th className="px-4 py-3">Weighted 5.0 Scale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono text-xs tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">97% – 100%</td>
                  <td className="px-4 py-2">A+</td>
                  <td className="px-4 py-2">4.0</td>
                  <td className="px-4 py-2">4.3</td>
                  <td className="px-4 py-2">5.0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">93% – 96.9%</td>
                  <td className="px-4 py-2">A</td>
                  <td className="px-4 py-2">4.0</td>
                  <td className="px-4 py-2">4.0</td>
                  <td className="px-4 py-2">5.0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">90% – 92.9%</td>
                  <td className="px-4 py-2">A−</td>
                  <td className="px-4 py-2">3.7</td>
                  <td className="px-4 py-2">3.7</td>
                  <td className="px-4 py-2">4.7</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">87% – 89.9%</td>
                  <td className="px-4 py-2">B+</td>
                  <td className="px-4 py-2">3.3</td>
                  <td className="px-4 py-2">3.3</td>
                  <td className="px-4 py-2">4.3</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">83% – 86.9%</td>
                  <td className="px-4 py-2">B</td>
                  <td className="px-4 py-2">3.0</td>
                  <td className="px-4 py-2">3.0</td>
                  <td className="px-4 py-2">4.0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">80% – 82.9%</td>
                  <td className="px-4 py-2">B−</td>
                  <td className="px-4 py-2">2.7</td>
                  <td className="px-4 py-2">2.7</td>
                  <td className="px-4 py-2">3.7</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">77% – 79.9%</td>
                  <td className="px-4 py-2">C+</td>
                  <td className="px-4 py-2">2.3</td>
                  <td className="px-4 py-2">2.3</td>
                  <td className="px-4 py-2">3.3</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">73% – 76.9%</td>
                  <td className="px-4 py-2">C</td>
                  <td className="px-4 py-2">2.0</td>
                  <td className="px-4 py-2">2.0</td>
                  <td className="px-4 py-2">3.0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">65% – 72.9%</td>
                  <td className="px-4 py-2">C− to D</td>
                  <td className="px-4 py-2">1.7 – 1.0</td>
                  <td className="px-4 py-2">1.7 – 1.0</td>
                  <td className="px-4 py-2">2.7 – 2.0</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-semibold text-slate-900">Below 60%</td>
                  <td className="px-4 py-2">F</td>
                  <td className="px-4 py-2">0.0</td>
                  <td className="px-4 py-2">0.0</td>
                  <td className="px-4 py-2">0.0</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Common Mistakes, Optimization Tips & Verification Rules */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Mistakes, Optimization Tips &amp; Verification Rules
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Averaging Percentages Before Converting to GPA
          </h3>
          <p>
            A frequent mistake is averaging all course percentages first (e.g., <code className="font-mono text-sm">100%</code> and <code className="font-mono text-sm">80%</code> → <code className="font-mono text-sm">90%</code> → <code className="font-mono text-sm">3.7 GPA</code>) instead of converting each course individually first (<code className="font-mono text-sm">4.0 + 2.7 = 6.7 / 2 = 3.35 GPA</code>). Because 4.0 scales cap at <code className="font-mono text-sm">93%</code>, a <code className="font-mono text-sm">99%</code> cannot raise your GPA above <code className="font-mono text-sm">4.0</code> to offset a <code className="font-mono text-sm">78%</code> in another class. Always convert per-course before computing your weighted average.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Ignoring Credit Hours on Labs and Clinical Rotations
          </h3>
          <p>
            In nursing, pre-med, and engineering programs, science lectures with laboratories often carry 4 or 5 credits while electives carry 1 to 3 credits. Treating all courses equally distorts your true standing. Entering exact credit hours into our multi-course calculator ensures high-credit core classes carry their proper weight.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Verification Rules Before Submitting Applications
          </h3>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Check International Equivalency:</strong> European (ECTS), Indian (10-point CGPA), and UK Honours degrees do not convert linearly via <code className="font-mono text-sm">Pct / 25</code>; centralized services like WES evaluate relative grading curves.
            </li>
            <li>
              <strong>Exclude Pass/Fail Credits:</strong> Courses graded Pass/Satisfactory (P/S) count toward earned credit totals for graduation but are excluded from GPA denominator credits.
            </li>
            <li>
              <strong>Confirm Weighted vs. Unweighted Rules:</strong> Most college admissions committees recalculate weighted 5.0 transcripts back down to an unweighted 4.0 scale for fair comparison.
            </li>
          </ul>
        </section>

        {/* 6. 7 Detailed Question-Based FAQs */}
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Percentage to GPA Calculator
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How do I use a percentage to gpa calculator for multiple courses?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Select Multi-Course GPA mode, pick your school&apos;s grading scale (4.0, 4.3, 5.0, or linear), and enter each class&apos;s percentage score and credit hours. The percentage to gpa calculator converts each course to grade points, multiplies by credits for quality points, and divides total quality points by total credits.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. What is an 85% percentage grade on a 4.0 GPA scale?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                On the standard US 4.0 bracketed scale, an <code className="font-mono">85%</code> falls inside the <code className="font-mono">83%–86.9%</code> range, which equals a solid <code className="font-mono">B</code> or <code className="font-mono">3.00 GPA</code>. If an institution uses a direct linear conversion formula instead of letter brackets, <code className="font-mono">(85 / 100) × 4.0</code> yields <code className="font-mono">3.40</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Is 90% a 3.7 or a 4.0 GPA?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                On plus/minus US university scales, <code className="font-mono">90%–92.9%</code> converts to an <code className="font-mono">A−</code> worth <code className="font-mono">3.70</code>, while <code className="font-mono">93%</code> and above earns a full <code className="font-mono">4.00 (A)</code>. Some institutions without plus/minus grading award <code className="font-mono">4.0</code> starting at <code className="font-mono">90%</code>, so always check your registrar&apos;s policy.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Why can&apos;t I just multiply my percentage by 4 and divide by 100?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                The linear formula <code className="font-mono">(Percentage / 100) × 4.0</code> treats <code className="font-mono">75%</code> as <code className="font-mono">3.0</code> and <code className="font-mono">50%</code> as <code className="font-mono">2.0</code>, whereas real academic transcripts treat <code className="font-mono">75%</code> as a <code className="font-mono">C (2.0)</code> and anything below <code className="font-mono">60%</code> as <code className="font-mono">0.0</code>. Using bracketed mapping prevents overestimating GPA by <code className="font-mono">0.5–1.0</code> points.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How is a 5.0 weighted GPA different from a 4.0 unweighted GPA?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                An unweighted 4.0 scale assigns identical grade points regardless of course difficulty. A weighted 5.0 scale adds <code className="font-mono">+1.0</code> point for Honors, AP, or IB classes (and often <code className="font-mono">+0.5</code> for mid-tier Honors), allowing an <code className="font-mono">A</code> in AP Biology to score <code className="font-mono">5.0</code> instead of <code className="font-mono">4.0</code>.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. What GPA do nursing, medical, and health-science programs usually require?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Most competitive nursing and allied-health programs require a minimum cumulative GPA between <code className="font-mono">3.0</code> and <code className="font-mono">3.5</code> (roughly <code className="font-mono">83%–90%</code>), with special emphasis on science prerequisite GPA across Anatomy, Physiology, Microbiology, and Chemistry courses.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do I convert a GPA back into a rough percentage?
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                While exact percentages cannot be uniquely recovered from bracketed GPAs, you can estimate your midpoint percentage from our reference table: a <code className="font-mono">4.0</code> corresponds to <code className="font-mono">93%–100%</code>, a <code className="font-mono">3.5</code> sits near <code className="font-mono">88%–90%</code>, a <code className="font-mono">3.0</code> matches <code className="font-mono">83%–86%</code>, and a <code className="font-mono">2.0</code> aligns with <code className="font-mono">73%–76%</code>.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Prompt to Build This Tool */}
        <section className="space-y-3 border-t border-slate-100 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Prompt to Build This Tool
            </h2>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {copiedPrompt ? 'Copied Prompt' : 'Copy Prompt'}
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Copy the prompt below to recreate this self-contained Percentage to GPA Calculator in React, TypeScript, and Tailwind CSS:
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {BUILD_PROMPT}
          </pre>
        </section>
      </article>
    </div>
  );
}

export default PercentageToGpaCalculator;
