import React, { useCallback, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Calculator, type CalculatorState } from './Calculator';
import { SeoContent } from './SeoContent';
import {
  DEFAULT_GAS_PRICE_USD,
  GAL_TO_LITRES,
  TRUCK_PRESETS,
} from '../../data/moving-trucks';

const INITIAL_PRESET =
  TRUCK_PRESETS.find((truck) => truck.id === 'uhaul-15') ?? TRUCK_PRESETS[0];

const createInitialState = (): CalculatorState => ({
  unitSystem: 'imperial',
  metricCurrencyCode: 'USD',
  presetId: INITIAL_PRESET.id,
  distanceStr: '500',
  isRoundTrip: false,
  efficiencyStr: String(INITIAL_PRESET.mpg),
  fuelPriceStr: DEFAULT_GAS_PRICE_USD.toFixed(2),
  tankSizeStr: String(INITIAL_PRESET.tankGallons),
  isHeavyLoad: false,
});

export default function MovingTruckExperience() {
  const [calcState, setCalcState] = useState<CalculatorState>(createInitialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedRecently, setCopiedRecently] = useState(false);
  const distanceInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  const handleCopySummary = useCallback(
    async (summaryText: string) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(summaryText);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = summaryText;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        setCopiedRecently(true);
        showToast('Trip fuel estimate copied to clipboard.');
        window.setTimeout(() => setCopiedRecently(false), 2200);
      } catch {
        showToast('Could not copy automatically. Please copy manually.');
      }
    },
    [showToast]
  );

  const handleReset = useCallback(() => {
    setCalcState(createInitialState());
    setCopiedRecently(false);
    showToast('Calculator reset to 15 ft U-Haul defaults.');
  }, [showToast]);

  const handleSelectTruckFromTable = useCallback((presetId: string) => {
    const preset = TRUCK_PRESETS.find((truck) => truck.id === presetId);
    if (!preset) return;

    setCalcState((previous) => ({
      ...previous,
      presetId: preset.id,
      efficiencyStr:
        previous.unitSystem === 'imperial'
          ? String(preset.mpg)
          : String(preset.lPer100km),
      tankSizeStr:
        previous.unitSystem === 'imperial'
          ? String(preset.tankGallons)
          : String(Math.round(preset.tankGallons * GAL_TO_LITRES)),
    }));

    document
      .getElementById('calculator')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="space-y-12">
      <Calculator
        state={calcState}
        onChange={setCalcState}
        onCopySummary={handleCopySummary}
        copiedRecently={copiedRecently}
        onReset={handleReset}
        distanceInputRef={distanceInputRef}
      />
      <SeoContent onSelectTruckFromTable={handleSelectTruckFromTable} />
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-400"
            aria-hidden="true"
          />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
