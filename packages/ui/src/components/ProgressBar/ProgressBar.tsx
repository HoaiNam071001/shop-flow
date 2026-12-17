import { type ReactNode, useId } from 'react';

import type { Tone } from '@/components/Badge/Badge';

const minimum = 0;
const maximum = 100;

export type ProgressBarProps = {
  label: string;
  value: number;
  tone?: Tone;
};

export function ProgressBar({ label, value, tone = 'info' }: ProgressBarProps): ReactNode {
  const labelId = useId();
  const progress = Number.isNaN(value) ? minimum : Math.max(minimum, Math.min(maximum, value));
  const shown = `${String(Math.round(progress))}%`;
  return (
    <div className="sf-field">
      <div className="sf-progress-label">
        <span id={labelId}>{label}</span>
        <span className="sf-hint sf-num" aria-hidden="true">
          {shown}
        </span>
      </div>
      <div
        role="progressbar"
        className="sf-progress"
        aria-labelledby={labelId}
        aria-valuenow={progress}
        aria-valuetext={shown}
        aria-valuemin={minimum}
        aria-valuemax={maximum}
      >
        <span className={`sf-fill-${tone}`} style={{ width: `${String(progress)}%` }} />
      </div>
    </div>
  );
}
