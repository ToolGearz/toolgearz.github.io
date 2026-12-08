import React, { useState, useMemo } from 'react';

interface PresetScenario {
  label: string;
  description: string;
  birthYear: number;
  birthMonth: number | '';
  birthDay: number | '';
  targetYear: number;
  targetMonth: number | '';
  targetDay: number | '';
}

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const PRESETS: PresetScenario[] = [
  {
    label: 'Year-Only Quick Check',
    description: 'Born 1995 → Year 2026',
    birthYear: 1995,
    birthMonth: '',
    birthDay: '',
    targetYear: 2026,
    targetMonth: '',
    targetDay: '',
  },
  {
    label: 'Exact Date Calculation',
    description: 'Jun 15, 1992 → Dec 8, 2026',
    birthYear: 1992,
    birthMonth: 6,
    birthDay: 15,
    targetYear: 2026,
    targetMonth: 12,
    targetDay: 8,
  },
  {
    label: 'Retirement Year 2045',
    description: 'Born 1985 → Target 2045',
    birthYear: 1985,
    birthMonth: 3,
    birthDay: 10,
    targetYear: 2045,
    targetMonth: 3,
    targetDay: 10,
  },
  {
    label: 'Leap Year Birth (Feb 29)',
    description: 'Feb 29, 2000 → Dec 8, 2026',
    birthYear: 2000,
    birthMonth: 2,
    birthDay: 29,
    targetYear: 2026,
    targetMonth: 12,
    targetDay: 8,
  },
];

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getGenerationLabel(birthYear: number): string {
  if (birthYear >= 2025) return 'Generation Beta (2025+)';
  if (birthYear >= 2013) return 'Generation Alpha (2013–2024)';
  if (birthYear >= 1997) return 'Generation Z (1997–2012)';
  if (birthYear >= 1981) return 'Millennial (1981–1996)';
  if (birthYear >= 1965) return 'Generation X (1965–1980)';
  if (birthYear >= 1946) return 'Baby Boomer (1946–1964)';
  if (birthYear >= 1928) return 'Silent Generation (1928–1945)';
  return 'Greatest Generation (Before 1928)';
}

export default function AgeCalculatorByYear() {
  const [birthYear, setBirthYear] = useState<string>('1995');
  const [birthMonth, setBirthMonth] = useState<string>('');
  const [birthDay, setBirthDay] = useState<string>('');
  const [targetYear, setTargetYear] = useState<string>('2026');
  const [targetMonth, setTargetMonth] = useState<string>('12');
  const [targetDay, setTargetDay] = useState<string>('8');

  const parsed = useMemo(() => {
    const bY = parseInt(birthYear, 10);
    const tY = parseInt(targetYear, 10);

    if (Number.isNaN(bY) || Number.isNaN(tY) || bY < 1900 || tY < 1900 || bY > 2200 || tY > 2300) {
      return { error: 'Enter valid 4-digit years between 1900 and 2200.' };
    }

    if (tY < bY) {
      return { error: 'Target year must be equal to or later than the birth year.' };
    }

    const hasFullBirth = birthMonth !== '' && birthDay !== '';
    const hasFullTarget = targetMonth !== '' && targetDay !== '';

    const bM = birthMonth === '' ? 1 : parseInt(birthMonth, 10);
    const bD = birthDay === '' ? 1 : parseInt(birthDay, 10);
    const tM = targetMonth === '' ? 12 : parseInt(targetMonth, 10);
    const tD = targetDay === '' ? 31 : parseInt(targetDay, 10);

    const maxBD = daysInMonth(bY, bM);
    const maxTD = daysInMonth(tY, tM);

    if (bD < 1 || bD > maxBD) {
      return {
        error: `${MONTHS[bM - 1].label} ${bY} only has ${maxBD} days.`,
      };
    }
    if (tD < 1 || tD > maxTD) {
      return {
        error: `${MONTHS[tM - 1].label} ${tY} only has ${maxTD} days.`,
      };
    }

    const yearDiff = tY - bY;
    const isExactMode = hasFullBirth && hasFullTarget;

    const birthDateUTC = new Date(Date.UTC(bY, bM - 1, bD));
    const targetDateUTC = new Date(Date.UTC(tY, tM - 1, tD));

    if (isExactMode && targetDateUTC.getTime() < birthDateUTC.getTime()) {
      return { error: 'Target date cannot be earlier than the birth date.' };
    }

    let exactYears = yearDiff;
    let exactMonths = 0;
    let exactDays = 0;
    let totalDays = Math.round(yearDiff * 365.2425);

    if (isExactMode) {
      let y = tY - bY;
      let m = tM - bM;
      let d = tD - bD;

      if (d < 0) {
        m -= 1;
        const prevMonthYear = tM === 1 ? tY - 1 : tY;
        const prevMonth = tM === 1 ? 12 : tM - 1;
        d += daysInMonth(prevMonthYear, prevMonth);
      }
      if (m < 0) {
        y -= 1;
        m += 12;
      }

      exactYears = y;
      exactMonths = m;
      exactDays = d;
      totalDays = Math.floor(
        (targetDateUTC.getTime() - birthDateUTC.getTime()) / (1000 * 60 * 60 * 24)
      );
    }

    const totalMonthsApprox = isExactMode
      ? exactYears * 12 + exactMonths
      : yearDiff * 12;
    const totalWeeks = Math.floor(totalDays / 7);
    const remDaysInWeeks = totalDays % 7;
    const totalHours = totalDays * 24;

    const birthWeekday = hasFullBirth ? WEEKDAYS[birthDateUTC.getUTCDay()] : null;

    // Next birthday countdown when exact mode is active
    let daysUntilBirthday: number | null = null;
    if (isExactMode) {
      let nextBdayYear = tY;
      let nextBdayMonth = bM;
      let nextBdayDay = bD;
      if (bM === 2 && bD === 29 && daysInMonth(nextBdayYear, 2) < 29) {
        nextBdayDay = 28;
      }
      let nextBday = new Date(Date.UTC(nextBdayYear, nextBdayMonth - 1, nextBdayDay));
      if (nextBday.getTime() <= targetDateUTC.getTime()) {
        nextBdayYear += 1;
        nextBdayDay =
          bM === 2 && bD === 29 && daysInMonth(nextBdayYear, 2) < 29 ? 28 : bD;
        nextBday = new Date(Date.UTC(nextBdayYear, nextBdayMonth - 1, nextBdayDay));
      }
      daysUntilBirthday = Math.round(
        (nextBday.getTime() - targetDateUTC.getTime()) / (1000 * 60 * 60 * 24)
      );
    }

    const milestones = [18, 21, 30, 40, 50, 60, 65, 75, 80, 100].map((age) => ({
      age,
      year: bY + age,
      status:
        bY + age < tY
          ? 'Reached'
          : bY + age === tY
          ? 'This Year'
          : `In ${bY + age - tY} yrs`,
    }));

    return {
      error: null,
      bY,
      tY,
      yearDiff,
      isExactMode,
      exactYears,
      exactMonths,
      exactDays,
      totalMonthsApprox,
      totalDays,
      totalWeeks,
      remDaysInWeeks,
      totalHours,
      birthWeekday,
      daysUntilBirthday,
      generation: getGenerationLabel(bY),
      milestones,
    };
  }, [birthYear, birthMonth, birthDay, targetYear, targetMonth, targetDay]);

  const applyPreset = (p: PresetScenario) => {
    setBirthYear(String(p.birthYear));
    setBirthMonth(p.birthMonth === '' ? '' : String(p.birthMonth));
    setBirthDay(p.birthDay === '' ? '' : String(p.birthDay));
    setTargetYear(String(p.targetYear));
    setTargetMonth(p.targetMonth === '' ? '' : String(p.targetMonth));
    setTargetDay(p.targetDay === '' ? '' : String(p.targetDay));
  };

  return (
    <div className="space-y-10">
      {/* Interactive Calculator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Age by Year & Exact Date Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter a birth year and target year for an instant age calculation, or include month and day for exact calendar years, months, and days.
          </p>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-500">Quick Scenarios</div>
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

        {/* Inputs */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Birth Input Group */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 text-sm font-bold text-slate-900">
              Birth Year & Optional Date
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="age-birth-year" className="block text-xs font-medium text-slate-600">
                  Birth Year
                </label>
                <input
                  id="age-birth-year"
                  type="number"
                  min={1900}
                  max={2200}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label htmlFor="age-birth-month" className="block text-xs font-medium text-slate-600">
                  Month (Opt.)
                </label>
                <select
                  id="age-birth-month"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="">Any Month</option>
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="age-birth-day" className="block text-xs font-medium text-slate-600">
                  Day (Opt.)
                </label>
                <input
                  id="age-birth-day"
                  type="number"
                  min={1}
                  max={31}
                  placeholder="Any"
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Target Input Group */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 text-sm font-bold text-slate-900">
              Target / Reference Year
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="age-target-year" className="block text-xs font-medium text-slate-600">
                  Target Year
                </label>
                <input
                  id="age-target-year"
                  type="number"
                  min={1900}
                  max={2300}
                  value={targetYear}
                  onChange={(e) => setTargetYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label htmlFor="age-target-month" className="block text-xs font-medium text-slate-600">
                  Month (Opt.)
                </label>
                <select
                  id="age-target-month"
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="">Year-Only</option>
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="age-target-day" className="block text-xs font-medium text-slate-600">
                  Day (Opt.)
                </label>
                <input
                  id="age-target-day"
                  type="number"
                  min={1}
                  max={31}
                  placeholder="Any"
                  value={targetDay}
                  onChange={(e) => setTargetDay(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {parsed.error && (
          <div className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {parsed.error}
          </div>
        )}

        {/* Results */}
        {!parsed.error && parsed.yearDiff !== undefined && (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {parsed.isExactMode ? 'Exact Chronological Age' : 'Age in Target Year'}
                  </div>
                  {parsed.isExactMode ? (
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 md:text-3xl">
                      {parsed.exactYears} years, {parsed.exactMonths} months, {parsed.exactDays} days
                    </div>
                  ) : (
                    <div className="mt-1">
                      <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 md:text-3xl">
                        {parsed.yearDiff === 0
                          ? '0 years old'
                          : `${parsed.yearDiff - 1} or ${parsed.yearDiff} years old`}
                      </span>
                      <p className="mt-1 text-xs text-slate-600">
                        Turns {parsed.yearDiff} in {parsed.tY} (age is {Math.max(0, parsed.yearDiff - 1)} before birthday, {parsed.yearDiff} on or after birthday).
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-left md:text-right">
                  <div className="text-xs text-slate-500">Demographic Cohort</div>
                  <div className="mt-0.5 text-sm font-bold text-blue-700">
                    {parsed.generation}
                  </div>
                  {parsed.birthWeekday && (
                    <div className="mt-0.5 text-xs text-slate-600">
                      Born on a {parsed.birthWeekday}
                    </div>
                  )}
                </div>
              </div>

              {/* Life Progress Bar (0–100 yrs scale) */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                  <span>100-Year Life Benchmark</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {Math.min(100, parsed.isExactMode ? parsed.exactYears : parsed.yearDiff)}% of a century
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(1, parsed.isExactMode ? parsed.exactYears : parsed.yearDiff)
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Equivalent Units */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Total Months</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {parsed.totalMonthsApprox.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">Total Weeks</div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {parsed.totalWeeks.toLocaleString()}
                    {parsed.isExactMode && parsed.remDaysInWeeks > 0
                      ? ` + ${parsed.remDaysInWeeks}d`
                      : ''}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">
                    {parsed.isExactMode ? 'Exact Total Days' : 'Approx. Total Days'}
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {parsed.totalDays.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="text-xs text-slate-500">
                    {parsed.daysUntilBirthday !== null ? 'Next Birthday' : 'Approx. Hours'}
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {parsed.daysUntilBirthday !== null
                      ? `${parsed.daysUntilBirthday} days`
                      : parsed.totalHours.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Milestone Years Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Key Life & Health Milestone Years (Born {parsed.bY})
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {parsed.milestones.map((m) => (
                  <div
                    key={m.age}
                    className={`rounded-lg border px-3 py-2.5 ${
                      m.status === 'This Year'
                        ? 'border-blue-300 bg-blue-50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-500">
                      Age {m.age}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                      {m.year}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-600">
                      {m.status}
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
            How Do You Calculate Age by Birth Year?
          </h2>
          <p>
            To calculate age by birth year, subtract the birth year from the target or current year (Age = Target Year − Birth Year). If the person’s birthday has already occurred in that calendar year, the difference is their exact age; if their birthday has not yet arrived, their current age is one year less (Target Year − Birth Year − 1).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How the Age Calculator by Year Works Step by Step
          </h2>
          <p>
            Age calculation seems simple at first glance, yet calendar irregularities—unequal month lengths of 28, 30, or 31 days and quadrennial leap years—create subtle edge cases in medical scheduling, retirement planning, and school enrollment cutoffs. Understanding both year-only subtraction and exact calendar-date calculation ensures accurate results in every context.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            1. Year-Only Age Range Calculation
          </h3>
          <p>
            When you only know someone’s birth year—for instance, verifying a patient’s approximate age from a chart or projecting a retirement year—subtract Birth Year from Target Year. Because a calendar year spans 365 or 366 days, any individual born in year Y is either (Target Year − Y − 1) years old before their birthday or (Target Year − Y) years old on and after their birthday. Providing both numbers prevents off-by-one errors during eligibility checks.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            2. Exact Chronological Age (Years, Months, and Days)
          </h3>
          <p>
            When you supply the birth month and birth day alongside the target month and day, the calculator computes exact calendar duration following the standard Western Gregorian convention. Start by comparing the day numbers: if Target Day is less than Birth Day, borrow the exact number of days in the calendar month immediately preceding the target date (31, 30, 28, or 29 in a leap year) and decrement the month count by 1. Next, if Target Month is less than Birth Month, borrow 12 months from the year difference. The remaining Year, Month, and Day counts give the exact chronological age.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            3. Handling Leap Years and Total Days Lived
          </h3>
          <p>
            To compute total days lived without drifting off by leap days, the calculator converts both the birth date and target date to UTC midnight timestamps and divides the elapsed milliseconds by 86,400,000. This automatically counts every February 29 leap day occurring between the birth year and the target year—whether a year is divisible by 4, while applying the Gregorian century rule (years like 1900 are not leap years, whereas 2000 is).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Three Worked Age Calculation Examples with Exact Numbers
          </h2>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1 (Beginner): Year-Only Age Lookup (Born 1995 in 2026)
          </h3>
          <p>
            Suppose someone was born in 1995 and you want to know their age in 2026. Subtracting 2026 − 1995 equals 31. Therefore, they turn 31 during 2026: they are 30 years old on all calendar days prior to their 2026 birthday and 31 years old from their birthday through December 31, 2026. Across the entire year, they have lived approximately 372 months or roughly 11,323 days.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2 (Intermediate): Exact Calendar Borrowing (Born Oct 25, 1988 → Jul 10, 2026)
          </h3>
          <p>
            Let’s compute the exact age on July 10, 2026 for a person born on October 25, 1988. First subtract days: 10 − 25 is negative, so borrow the days of June 2026 (30 days) and reduce July (month 7) to June (month 6). Days = (10 + 30) − 25 = 15 days. Next subtract months: 6 − 10 is negative, so borrow 12 months from 2026 (making it 2025). Months = (6 + 12) − 10 = 8 months. Finally subtract years: 2025 − 1988 = 37 years. The exact age is 37 years, 8 months, and 15 days.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3 (Edge Case): Leap Day Birth (Born Feb 29, 2000 → Dec 8, 2026)
          </h3>
          <p>
            A person born on February 29, 2000 experiences a calendar leap birthday only once every four years (2004, 2008, 2012, 2016, 2020, 2024, 2028), yet their chronological age still increments every year. By December 8, 2026, subtracting 2026 − 2000 = 26 years, 12 − 2 = 10 months? Careful: February 29 to December 8 crosses from day 29 to day 8, so we borrow November 2026’s 30 days: (8 + 30) − 29 = 9 days, leaving 11 − 2 = 9 months. Their exact age is 26 years, 9 months, and 9 days (9,779 total days lived).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Birth Year to Age & Demographic Generation Reference Table (2026)
          </h2>
          <p>
            The reference table below maps benchmark birth years to their 2026 age bracket, full-century milestone year, and standard demographic generation label.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Birth Year</th>
                  <th className="px-4 py-2.5 font-semibold">Age in 2026</th>
                  <th className="px-4 py-2.5 font-semibold">Turns 65 In</th>
                  <th className="px-4 py-2.5 font-semibold">Generation Cohort</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">1950</td>
                  <td className="px-4 py-2 font-mono">75 or 76 yrs</td>
                  <td className="px-4 py-2 font-mono">2015</td>
                  <td className="px-4 py-2">Baby Boomer</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">1960</td>
                  <td className="px-4 py-2 font-mono">65 or 66 yrs</td>
                  <td className="px-4 py-2 font-mono">2025</td>
                  <td className="px-4 py-2">Baby Boomer</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">1970</td>
                  <td className="px-4 py-2 font-mono">55 or 56 yrs</td>
                  <td className="px-4 py-2 font-mono">2035</td>
                  <td className="px-4 py-2">Generation X</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">1980</td>
                  <td className="px-4 py-2 font-mono">45 or 46 yrs</td>
                  <td className="px-4 py-2 font-mono">2045</td>
                  <td className="px-4 py-2">Generation X</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">1990</td>
                  <td className="px-4 py-2 font-mono">35 or 36 yrs</td>
                  <td className="px-4 py-2 font-mono">2055</td>
                  <td className="px-4 py-2">Millennial</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">2000</td>
                  <td className="px-4 py-2 font-mono">25 or 26 yrs</td>
                  <td className="px-4 py-2 font-mono">2065</td>
                  <td className="px-4 py-2">Generation Z</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">2010</td>
                  <td className="px-4 py-2 font-mono">15 or 16 yrs</td>
                  <td className="px-4 py-2 font-mono">2075</td>
                  <td className="px-4 py-2">Generation Z</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-mono font-semibold">2020</td>
                  <td className="px-4 py-2 font-mono">5 or 6 yrs</td>
                  <td className="px-4 py-2 font-mono">2085</td>
                  <td className="px-4 py-2">Generation Alpha</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Common Age Calculation Mistakes and Verification Tips
          </h2>
          <h3 className="text-lg font-semibold text-slate-900">
            Dividing Total Days by 365 Instead of Using Calendar Years
          </h3>
          <p>
            A frequent mistake in spreadsheets and quick scripts is dividing total elapsed days by 365. Over an 80-year lifespan, there are roughly 20 leap days, causing a naive 365-day division to drift ahead by nearly three weeks. Even dividing by 365.25 can occasionally shift a birthday by one day depending on whether the span crosses a century year or starts right after February. Always subtract calendar years, months, and days directly when legal or health eligibility depends on an exact birthday.
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Accounting for Cultural Age Systems vs. Chronological Age
          </h3>
          <p>
            Medical dosages, pension eligibility, insurance underwriting, and passport applications worldwide rely on international chronological age (starting at 0 at birth and adding 1 on each birthday). If you are checking a traditional East Asian age count—where newborns start at age 1 and gain a year at the New Year—note that those counts run 1 to 2 years higher than chronological age.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions About the Age Calculator by Year
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. How can I find my exact age if I only enter my birth year?
              </h3>
              <p className="mt-1 text-sm">
                When only the birth year and target year are entered, the age calculator by year displays the two possible ages for that calendar year: Target Year − Birth Year − 1 before your birthday, and Target Year − Birth Year on or after your birthday. Adding your birth month and day narrows it down to a single exact figure.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                2. How old is someone born in 1990 right now in 2026?
              </h3>
              <p className="mt-1 text-sm">
                Someone born in 1990 turns 36 years old during 2026. If their birthday has already passed in 2026, they are 36; if their birthday is later in the year, they are currently 35 years old.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Does the age calculator include leap year days automatically?
              </h3>
              <p className="mt-1 text-sm">
                Yes. When calculating total days lived and exact calendar day borrowing, the calculator uses full Gregorian leap-year rules—including February 29 every four years and proper century exceptions such as 1900 (non-leap) and 2000 (leap).
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                4. Can I calculate how old I will be in a future year like 2040 or 2050?
              </h3>
              <p className="mt-1 text-sm">
                Yes. Simply type any future year into the Target Year field (such as 2040, 2050, or 2065) to project your exact future age, total days lived by that year, and upcoming milestone dates for retirement or health screenings.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                5. How is age calculated for someone born on February 29?
              </h3>
              <p className="mt-1 text-sm">
                Legally and chronologically, a leap-day baby ages one full year after each 12-month cycle completes. In non-leap years, most jurisdictions recognize March 1 (or February 28 depending on local statute) as the legal transition date for turning a year older.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                6. Why is knowing exact chronological age important for health tracking?
              </h3>
              <p className="mt-1 text-sm">
                Pediatric growth percentiles, vaccination schedules, preventive cancer screenings (such as starting at age 45 or 50), and cardiovascular risk calculators all depend on precise chronological age in years and months rather than rounded year estimates.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900">
                7. How do I calculate how many days old I am?
              </h3>
              <p className="mt-1 text-sm">
                Select your birth month and birth day along with the target date in the calculator above. The tool counts every calendar day between the two dates—including every 31-day month and leap day—and outputs your exact total days, weeks, and months lived.
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
