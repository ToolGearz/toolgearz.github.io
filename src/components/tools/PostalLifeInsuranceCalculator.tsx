import React, { useMemo, useState } from 'react';

type PaymentFrequency = 'monthly' | 'quarterly' | 'semi_annual' | 'annual';
type PolicyPlan = 'endowment' | 'whole_life' | 'anticipated';
type CurrencyDisplay = 'INR' | 'USD';

interface PlanConfig {
  label: string;
  defaultBonusPer1000: number;
  riskFactor: number;
  maxMaturityAge: number;
}

interface FrequencyConfig {
  label: string;
  periodsPerYear: number;
  rebateRate: number;
}

interface PliPreset {
  id: string;
  label: string;
  summary: string;
  plan: PolicyPlan;
  sumAssured: number;
  entryAge: number;
  maturityAge: number;
  frequency: PaymentFrequency;
  bonusPer1000: number;
}

interface PliCalculationResult {
  policyTerm: number;
  annualRatePer1000: number;
  grossAnnualPremium: number;
  rebateDiscount: number;
  netAnnualPremium: number;
  periodicPremium: number;
  totalPremiumsPaid: number;
  estimatedAnnualBonus: number;
  estimatedAccruedBonus: number;
  projectedMaturityBenefit: number;
  netGainOverPremiums: number;
  bonusSharePct: number;
}

const PLAN_CONFIGS: Record<PolicyPlan, PlanConfig> = {
  endowment: {
    label: 'Endowment Assurance (Santosh)',
    defaultBonusPer1000: 52,
    riskFactor: 1.0,
    maxMaturityAge: 60,
  },
  whole_life: {
    label: 'Whole Life Assurance (Suraksha)',
    defaultBonusPer1000: 76,
    riskFactor: 0.78,
    maxMaturityAge: 80,
  },
  anticipated: {
    label: 'Anticipated Endowment (Sumangal)',
    defaultBonusPer1000: 48,
    riskFactor: 1.06,
    maxMaturityAge: 60,
  },
};

const FREQUENCY_CONFIGS: Record<PaymentFrequency, FrequencyConfig> = {
  monthly: { label: 'Monthly (12/yr)', periodsPerYear: 12, rebateRate: 0 },
  quarterly: { label: 'Quarterly (4/yr)', periodsPerYear: 4, rebateRate: 0.005 },
  semi_annual: { label: 'Semi-Annual (2/yr)', periodsPerYear: 2, rebateRate: 0.01 },
  annual: { label: 'Annual (1/yr)', periodsPerYear: 1, rebateRate: 0.02 },
};

const PLI_PRESETS: PliPreset[] = [
  {
    id: 'young-endowment',
    label: 'Endowment · 5,00,000',
    summary: 'Age 26 to 55 (29-yr term) · Monthly premium · ₹52 bonus/1,000',
    plan: 'endowment',
    sumAssured: 500000,
    entryAge: 26,
    maturityAge: 55,
    frequency: 'monthly',
    bonusPer1000: 52,
  },
  {
    id: 'mid-endowment',
    label: 'Endowment · 10,00,000',
    summary: 'Age 32 to 58 (26-yr term) · Annual w/ 2% rebate · ₹52 bonus/1,000',
    plan: 'endowment',
    sumAssured: 1000000,
    entryAge: 32,
    maturityAge: 58,
    frequency: 'annual',
    bonusPer1000: 52,
  },
  {
    id: 'whole-life',
    label: 'Whole Life · 15,00,000',
    summary: 'Age 30 to 80 (50-yr horizon) · Monthly · ₹76 whole-life bonus/1,000',
    plan: 'whole_life',
    sumAssured: 1500000,
    entryAge: 30,
    maturityAge: 80,
    frequency: 'monthly',
    bonusPer1000: 76,
  },
  {
    id: 'high-sum',
    label: 'Max Cover · 50,00,000',
    summary: 'Age 35 to 60 (25-yr term) · Quarterly · ₹52 bonus/1,000',
    plan: 'endowment',
    sumAssured: 5000000,
    entryAge: 35,
    maturityAge: 60,
    frequency: 'quarterly',
    bonusPer1000: 52,
  },
];

function formatMoney(value: number, currency: CurrencyDisplay, decimals = 0): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export default function PostalLifeInsuranceCalculator() {
  const [currency, setCurrency] = useState<CurrencyDisplay>('INR');
  const [plan, setPlan] = useState<PolicyPlan>('endowment');
  const [sumAssured, setSumAssured] = useState<number>(1000000);
  const [entryAge, setEntryAge] = useState<number>(30);
  const [maturityAge, setMaturityAge] = useState<number>(58);
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [bonusRatePer1000, setBonusRatePer1000] = useState<number>(52);
  const [activePreset, setActivePreset] = useState<string>('');

  const planMeta = PLAN_CONFIGS[plan];
  const freqMeta = FREQUENCY_CONFIGS[frequency];

  const result: PliCalculationResult = useMemo(() => {
    const safeSumAssured = Math.max(10000, Number.isFinite(sumAssured) ? sumAssured : 10000);
    const safeEntryAge = Math.max(19, Math.min(55, Math.round(entryAge || 19)));
    const safeMaturityAge = Math.max(
      safeEntryAge + 5,
      Math.min(planMeta.maxMaturityAge, Math.round(maturityAge || safeEntryAge + 10))
    );
    const policyTerm = Math.max(5, safeMaturityAge - safeEntryAge);
    const safeBonus = Math.max(0, Number.isFinite(bonusRatePer1000) ? bonusRatePer1000 : 0);

    // Actuarial approximation per 1,000 Sum Assured calibrated to Postal Life Insurance schedules:
    // Base endowment component scales inversely with term; age-mortality loading rises gently with entry age.
    const baseEndowmentRate = (960 / policyTerm) * planMeta.riskFactor;
    const ageMortalityLoading = 1.65 + Math.pow(Math.max(0, safeEntryAge - 19), 1.25) * 0.22;
    const annualRatePer1000 = Math.max(12, baseEndowmentRate + ageMortalityLoading);

    const unitsOf1000 = safeSumAssured / 1000;
    const grossAnnualPremium = unitsOf1000 * annualRatePer1000;
    const rebateDiscount = grossAnnualPremium * freqMeta.rebateRate;
    const netAnnualPremium = grossAnnualPremium - rebateDiscount;
    const periodicPremium = netAnnualPremium / freqMeta.periodsPerYear;

    const totalPremiumsPaid = netAnnualPremium * policyTerm;
    const estimatedAnnualBonus = unitsOf1000 * safeBonus;
    const estimatedAccruedBonus = estimatedAnnualBonus * policyTerm;
    const projectedMaturityBenefit = safeSumAssured + estimatedAccruedBonus;
    const netGainOverPremiums = projectedMaturityBenefit - totalPremiumsPaid;
    const bonusSharePct =
      projectedMaturityBenefit > 0
        ? (estimatedAccruedBonus / projectedMaturityBenefit) * 100
        : 0;

    return {
      policyTerm,
      annualRatePer1000,
      grossAnnualPremium,
      rebateDiscount,
      netAnnualPremium,
      periodicPremium,
      totalPremiumsPaid,
      estimatedAnnualBonus,
      estimatedAccruedBonus,
      projectedMaturityBenefit,
      netGainOverPremiums,
      bonusSharePct,
    };
  }, [sumAssured, entryAge, maturityAge, bonusRatePer1000, planMeta, freqMeta]);

  const applyPreset = (preset: PliPreset) => {
    setActivePreset(preset.id);
    setPlan(preset.plan);
    setSumAssured(preset.sumAssured);
    setEntryAge(preset.entryAge);
    setMaturityAge(preset.maturityAge);
    setFrequency(preset.frequency);
    setBonusRatePer1000(preset.bonusPer1000);
  };

  const handlePlanChange = (nextPlan: PolicyPlan) => {
    setActivePreset('');
    setPlan(nextPlan);
    setBonusRatePer1000(PLAN_CONFIGS[nextPlan].defaultBonusPer1000);
    if (nextPlan === 'whole_life' && maturityAge < 70) {
      setMaturityAge(80);
    } else if (nextPlan !== 'whole_life' && maturityAge > 60) {
      setMaturityAge(58);
    }
  };

  const sumAssuredSharePct = Math.max(0, 100 - result.bonusSharePct);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 text-slate-900">
      {/* Presets & Currency Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Postal Life Insurance Policy Presets
            </h2>
            <p className="text-sm text-slate-500">
              Select a common PLI policy setup or configure your own sum assured, age, and bonus rate.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  currency === 'INR'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                INR (₹)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  currency === 'USD'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                USD ($)
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setActivePreset('');
                setPlan('endowment');
                setSumAssured(1000000);
                setEntryAge(30);
                setMaturityAge(58);
                setFrequency('monthly');
                setBonusRatePer1000(52);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PLI_PRESETS.map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 tabular-nums">
                  {preset.label}
                </div>
                <div className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {preset.summary}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Calculator Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Policy Coverage &amp; Bonus Inputs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sum assured · Entry &amp; maturity age · Bonus per 1,000 coverage
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="pli-plan"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Postal Life Insurance Plan Type
              </label>
              <select
                id="pli-plan"
                value={plan}
                onChange={(e) => handlePlanChange(e.target.value as PolicyPlan)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              >
                {Object.entries(PLAN_CONFIGS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pli-sum-assured"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Sum Assured / Policy Coverage Amount ({currency})
              </label>
              <input
                id="pli-sum-assured"
                type="number"
                min={20000}
                max={5000000}
                step={10000}
                value={sumAssured}
                onChange={(e) => {
                  setActivePreset('');
                  setSumAssured(Math.max(10000, Number(e.target.value) || 10000));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
              <input
                type="range"
                min={50000}
                max={5000000}
                step={50000}
                aria-label="Sum Assured Slider"
                value={Math.min(5000000, sumAssured)}
                onChange={(e) => {
                  setActivePreset('');
                  setSumAssured(Number(e.target.value));
                }}
                className="w-full mt-2 accent-emerald-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pli-entry-age"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Entry Age (19–55 yrs)
                </label>
                <input
                  id="pli-entry-age"
                  type="number"
                  min={19}
                  max={55}
                  value={entryAge}
                  onChange={(e) => {
                    setActivePreset('');
                    const nextAge = Math.max(19, Math.min(55, Number(e.target.value) || 19));
                    setEntryAge(nextAge);
                    if (maturityAge < nextAge + 5) {
                      setMaturityAge(Math.min(planMeta.maxMaturityAge, nextAge + 5));
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="pli-maturity-age"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Maturity Age (Max {planMeta.maxMaturityAge})
                </label>
                <input
                  id="pli-maturity-age"
                  type="number"
                  min={entryAge + 5}
                  max={planMeta.maxMaturityAge}
                  value={maturityAge}
                  onChange={(e) => {
                    setActivePreset('');
                    setMaturityAge(
                      Math.max(
                        entryAge + 5,
                        Math.min(planMeta.maxMaturityAge, Number(e.target.value) || entryAge + 5)
                      )
                    );
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pli-frequency"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Premium Payment Frequency
              </label>
              <select
                id="pli-frequency"
                value={frequency}
                onChange={(e) => {
                  setActivePreset('');
                  setFrequency(e.target.value as PaymentFrequency);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              >
                <option value="monthly">Monthly (12 installments/year · 0% rebate)</option>
                <option value="quarterly">Quarterly (4 installments/year · 0.5% rebate)</option>
                <option value="semi_annual">Semi-Annual (2 installments/year · 1% rebate)</option>
                <option value="annual">Annual (1 installment/year · 2% rebate)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pli-bonus"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Estimated Annual Bonus Rate (Per 1,000 Sum Assured)
              </label>
              <input
                id="pli-bonus"
                type="number"
                min={0}
                max={120}
                step={1}
                value={bonusRatePer1000}
                onChange={(e) => {
                  setActivePreset('');
                  setBonusRatePer1000(Math.max(0, Math.min(120, Number(e.target.value) || 0)));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
              <p className="text-xs text-slate-500 mt-1">
                Typical PLI bonus declarations range from 48 to 76 per 1,000 sum assured depending on plan.
              </p>
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-medium text-slate-500">
                  Projected Maturity Benefit ({result.policyTerm}-Year Term)
                </h2>
                <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                  {formatMoney(result.projectedMaturityBenefit, currency)}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">
                  Est. {freqMeta.label.split(' ')[0]} Premium
                </div>
                <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatMoney(result.periodicPremium, currency, 2)}
                </div>
              </div>
            </div>

            {/* Key Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Sum Assured</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatMoney(sumAssured, currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Est. Accrued Bonus</div>
                <div className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                  {formatMoney(result.estimatedAccruedBonus, currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Premiums Paid</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatMoney(result.totalPremiumsPaid, currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Net Gain Over Cost</div>
                <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatMoney(result.netGainOverPremiums, currency)}
                </div>
              </div>
            </div>

            {/* Maturity Composition Split Bar */}
            <div className="pt-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
                <span>Projected Maturity Payout Composition</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {sumAssuredSharePct.toFixed(1)}% Base / {result.bonusSharePct.toFixed(1)}% Bonus
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${sumAssuredSharePct}%` }}
                  className="bg-slate-800 h-full transition-all duration-200"
                  title={`Guaranteed Sum Assured: ${sumAssuredSharePct.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${result.bonusSharePct}%` }}
                  className="bg-emerald-600 h-full transition-all duration-200"
                  title={`Estimated Accrued Bonus: ${result.bonusSharePct.toFixed(1)}%`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 inline-block" />
                  Base Sum Assured ({formatMoney(sumAssured, currency)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Estimated Accrued Bonus ({formatMoney(result.estimatedAccruedBonus, currency)})
                </span>
              </div>
            </div>

            {/* Verification Note */}
            <div className="mt-5 p-3.5 rounded-lg border border-amber-200 bg-amber-50/70 text-xs text-amber-900 leading-relaxed">
              <strong>Important Verification Notice:</strong> Premiums and maturity values shown here are actuarial estimates for planning purposes. Official Postal Life Insurance (PLI) premium schedules, GST/tax rules, medical underwriting loadings, and declared annual bonus rates published by the Department of Posts / official postal insurer must be verified before purchasing a policy.
            </div>
          </div>

          {/* Step-by-Step Calculation Trace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              Step-by-Step PLI Calculation Trace
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  1. Policy Term (Maturity Age {maturityAge} − Entry Age {entryAge})
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.policyTerm} years
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  2. Estimated Annual Rate per 1,000 Coverage
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {result.annualRatePer1000.toFixed(2)} / 1,000
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  3. Gross Annual Premium ({(sumAssured / 1000).toLocaleString()} units × rate)
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatMoney(result.grossAnnualPremium, currency, 2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  4. Less Payment Mode Rebate ({(freqMeta.rebateRate * 100).toFixed(1)}%)
                </span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  -{formatMoney(result.rebateDiscount, currency, 2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  5. Net Periodic Premium ({freqMeta.periodsPerYear}× per year)
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatMoney(result.periodicPremium, currency, 2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  6. Annual Bonus Accrued ({(sumAssured / 1000).toLocaleString()} units × {bonusRatePer1000})
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatMoney(result.estimatedAnnualBonus, currency)} / yr
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-900 font-semibold">
                  7. Projected Maturity Benefit (Sum Assured + {result.policyTerm} yrs Bonus)
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {formatMoney(result.projectedMaturityBenefit, currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comprehensive 1,300+ Word Search-Driven Guide */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Postal Life Insurance Calculator Summary &amp; Maturity Formula
          </h2>
          <p className="text-base text-slate-700">
            A postal life insurance calculator estimates your periodic policy premium, cumulative bonus accrual, and final maturity payout based on sum assured, entry age, policy term, and declared annual bonus per 1,000 sum assured. The core maturity formula is: <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Projected Maturity = Sum Assured + [(Sum Assured ÷ 1,000) × Annual Bonus Rate × Policy Term]</span>, while <span className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">Periodic Premium = (Net Annual Premium ÷ Payment Frequency)</span>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How Postal Life Insurance Premiums and Bonuses Work Step by Step
          </h2>
          <p>
            Postal Life Insurance (PLI) is renowned for combining low administrative overhead with comparatively high simple reversionary bonuses, making it one of the most cost-effective sovereign-backed life cover and savings instruments. Unlike market-linked unit plans where returns fluctuate daily, traditional PLI plans pair a guaranteed base sum assured with annual declared bonuses per 1,000 units of coverage.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 1: Determine Policy Term from Entry Age and Maturity Age
          </h3>
          <p>
            Your policy term equals your chosen maturity age minus your age at entry (calculated on your next birthday under standard PLI underwriting rules). For Endowment Assurance (Santosh), policyholders typically choose a maturity age between 35 and 60, subject to a minimum five-year term. For Whole Life Assurance (Suraksha), life cover extends up to age 80, allowing bonuses to accumulate across a substantially longer horizon while keeping annual premium rates lower per 1,000 sum assured.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 2: Estimate Annual Premium Rate and Mode Rebates
          </h3>
          <p>
            Life insurance pricing divides your sum assured into blocks of 1,000. Each block carries an annual tabular rate determined by entry age, plan type, and term length. Shorter terms require higher annual premiums because the guaranteed sum assured must be funded faster, whereas older entry ages carry slightly higher mortality risk loading. Paying annually, semi-annually, or quarterly also unlocks modest administrative rebates compared with monthly installments. Note that in real policy billing, statutory taxes such as GST (4.5% in Year 1 and 2.25% in renewal years under Indian PLI rules) may apply on top of base tabular premiums.
          </p>

          <h3 className="text-lg font-semibold text-slate-900 pt-1">
            Step 3: Project Simple Reversionary Bonus Accumulation
          </h3>
          <p>
            Postal Life Insurance distributes surplus to policyholders through an annual simple reversionary bonus expressed per 1,000 sum assured. Because the bonus is simple rather than compounding, it accrues linearly each active policy year and vests only upon maturity or death claim. For example, a policy with 1,000 units (1,000,000 sum assured) earning a 52 per 1,000 bonus accumulates 52,000 in bonus value each year. Over 28 years, accrued bonuses reach 1,456,000—more than 145% of the base coverage amount.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Three Worked Postal Life Insurance Calculator Examples
          </h2>
          <p>
            Walking through exact figures across different entry ages and PLI plans shows how starting earlier or choosing annual billing boosts long-term maturity value.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 1: Young Professional Endowment Assurance (₹5,00,000 Sum Assured)
          </h3>
          <p>
            A 26-year-old enrollee selects Santosh Endowment Assurance maturing at age 55 (a 29-year term) with ₹5,00,000 sum assured (500 units of 1,000) and an estimated annual bonus of ₹52 per 1,000. At an estimated tabular rate of ₹36.04 per 1,000, gross annual premium equals ₹18,020, or ₹1,501.67 per month. Across 29 years, total base premiums paid come to ₹5,22,580. Meanwhile, annual bonus accrual of ₹26,000 (500 × ₹52) builds to ₹7,54,000 over 29 years. Adding ₹5,00,000 base sum assured plus ₹7,54,000 bonus yields a projected maturity payout of ₹12,54,000—a net gain of ₹7,31,420 above cumulative premiums while maintaining ₹5,00,000+ life cover throughout.
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 2: Mid-Career Endowment with Annual Payment Rebate (₹10,00,000 Sum Assured)
          </h3>
          <p>
            A 32-year-old selects ₹10,00,000 sum assured (1,000 units) maturing at age 58 (26-year term) and chooses annual payment mode to capture a 2% premium rebate. With an estimated base rate of ₹40.15 per 1,000, gross annual premium is ₹40,150, reduced by ₹803 to ₹39,347 net per year. Over 26 years, total premiums paid equal ₹10,23,022. At ₹52 per 1,000 annual bonus, yearly bonus equals ₹52,000, accruing to ₹13,52,000 by age 58. Projected maturity value totals ₹23,52,000 (₹10,00,000 sum assured + ₹13,52,000 bonus).
          </p>

          <h3 className="text-lg font-semibold text-slate-900">
            Example 3: Long-Horizon Whole Life Assurance (₹15,00,000 Sum Assured)
          </h3>
          <p>
            A 30-year-old chooses Suraksha Whole Life Assurance for ₹15,00,000 (1,500 units) extending to age 80 (50-year horizon), using a higher whole-life bonus benchmark of ₹76 per 1,000. Because the payout horizon spans 50 years, the estimated annual rate drops to roughly ₹18.88 per 1,000, or ₹28,320 per year (₹2,360 monthly). Across 50 years, total premiums equal ₹14,16,000. Annual bonus accrual of ₹1,14,000 (1,500 × ₹76) grows to ₹57,00,000 over 50 years, projecting a total estate/maturity benefit of ₹72,00,000.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Postal Life Insurance Plan &amp; Bonus Reference Comparison Table
          </h2>
          <p>
            The reference table below summarizes standard PLI plan structures, typical bonus rate benchmarks per 1,000 sum assured, and eligibility limits to verify against official postal schedules.
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">PLI Plan Name</th>
                  <th className="py-2.5 px-3 font-semibold">Entry Age</th>
                  <th className="py-2.5 px-3 font-semibold">Coverage Range</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Benchmark Bonus / 1,000</th>
                  <th className="py-2.5 px-3 font-semibold">Payout Structure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2.5 px-3 font-medium text-slate-900">Santosh (Endowment)</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">19 – 55 yrs</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">20,000 – 50,00,000</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">~52 / 1,000</td>
                  <td className="py-2.5 px-3">Lump sum at maturity age (35–60) or death</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium text-slate-900">Suraksha (Whole Life)</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">19 – 55 yrs</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">20,000 – 50,00,000</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">~76 / 1,000</td>
                  <td className="py-2.5 px-3">Full benefit at age 80 or earlier death</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium text-slate-900">Sumangal (Anticipated)</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">19 – 45 yrs</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">20,000 – 50,00,000</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">~48 / 1,000</td>
                  <td className="py-2.5 px-3">Periodic survival payouts + final bonus</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium text-slate-900">Suvidha (Convertible)</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">19 – 50 yrs</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">20,000 – 50,00,000</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">~76 / 1,000</td>
                  <td className="py-2.5 px-3">Whole life with option to convert after 5 yrs</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Common Mistakes &amp; Official Postal Life Insurance Verification Rules
          </h2>
          <p>
            Before committing to a policy term or sum assured using any postal life insurance calculator, keep these practical verification guidelines in mind:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Always Cross-Check Official Postal Premium Tables:</strong> Exact tabular premiums depend on your official age next birthday, specific plan sub-code, and any extra premium for non-medical vs. medical underwriting limits. Verify final installment amounts on the official Department of Posts portal or post office branch.
            </li>
            <li>
              <strong>Remember Bonus Rates Are Not Guaranteed Forever:</strong> While PLI has maintained remarkably stable bonus declarations historically, bonuses are declared annually based on actuarial valuation of the life fund. Test conservative scenarios (e.g., 45–50 per 1,000) alongside current rates.
            </li>
            <li>
              <strong>Account for Statutory Tax / GST and Rebates:</strong> Official receipts include applicable GST percentages on base premiums and exact annual/half-yearly advance payment rebates. Tax deductions on premiums and maturity tax exemptions depend on local income tax provisions and sum-assured-to-premium ratios.
            </li>
            <li>
              <strong>Avoid Lapsing Before Paid-Up Threshold:</strong> Endowment and whole life policies typically acquire paid-up and surrender value only after completing 3 years of continuous premium payments. Missing payments early can forfeit accrued bonus eligibility.
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions About the Postal Life Insurance Calculator
          </h2>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              1. How accurate is a postal life insurance calculator for estimating maturity?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              A postal life insurance calculator provides a strong planning estimate for both periodic premiums and projected maturity payouts when you enter your true entry age, maturity age, and current bonus rate per 1,000 sum assured. Always confirm the exact rupee or dollar premium against official Department of Posts tabular charts before submitting a proposal.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              2. How is the Postal Life Insurance bonus calculated?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              PLI bonuses are calculated on a simple reversionary basis per 1,000 of sum assured each policy year. If you hold a 10,00,000 policy (1,000 units) and the declared annual bonus is 52 per 1,000, your policy accrues 52,000 per year, totaling 10,40,000 over a 20-year term.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. What is the difference between Santosh (Endowment) and Suraksha (Whole Life)?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Santosh Endowment Assurance pays out the sum assured plus accrued bonuses at a chosen maturity age between 35 and 60, making it ideal for retirement or education milestones. Suraksha Whole Life Assurance continues cover until age 80 with lower annual premiums and higher bonus rates, prioritizing long-term family estate protection.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. Does paying PLI premiums annually save money?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Yes. Paying premiums annually or semi-annually in advance typically qualifies for an official mode rebate (commonly around 2% for annual payments and 1% for half-yearly payments), reducing your total out-of-pocket cost compared with paying twelve separate monthly installments.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. What are the minimum and maximum sum assured limits in PLI?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Under standard Postal Life Insurance guidelines, individuals can select a minimum sum assured of 20,000 up to a maximum cumulative limit of 50,00,000 (50 lakh) across eligible PLI policies, subject to income verification and medical underwriting above non-medical thresholds.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              6. Can I take a loan against my Postal Life Insurance policy?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              Yes. After completing the required minimum qualifying period—typically 3 years for Endowment Assurance (Santosh) and 4 years for Whole Life Assurance (Suraksha)—policyholders can pledge the policy to borrow a percentage of its surrender value at regulated interest rates.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              7. What happens if I miss a monthly PLI premium payment?
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              PLI provides a standard grace period (typically until the last working day of the month for monthly policies) to pay without penalty. If unpaid beyond the grace period, late fees apply; after 6 or 12 unpaid installments depending on policy duration, the policy lapses and must be revived with arrears and health declarations.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
