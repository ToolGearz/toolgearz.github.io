import type { ComponentType } from 'react';

const toolComponents = import.meta.glob<{ default: ComponentType }>(
  './tools/*.tsx',
  { eager: true },
);

interface ToolComponentRendererProps {
  component: string;
}

export default function ToolComponentRenderer({ component }: ToolComponentRendererProps) {
  const ToolComponent = toolComponents[`./tools/${component}.tsx`]?.default;

  if (!ToolComponent) {
    throw new Error(`Missing React tool component: ${component}`);
  }

  return <ToolComponent />;
}
