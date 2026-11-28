import React from 'react';
import { CalculatorWorkbench } from './CalculatorWorkbench';
import { SeoContentSections } from './SeoContentSections';
import { useCalculatorState } from '../hooks/useCalculatorState';

const SemiTruckCalculator: React.FC = () => {
  const calc = useCalculatorState();

  return (
    <>
      <CalculatorWorkbench calc={calc} />
      <SeoContentSections onLoadPresetFromTable={calc.handlePresetSelect} />
    </>
  );
};

export default SemiTruckCalculator;
