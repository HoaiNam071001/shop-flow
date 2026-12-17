import type { ReactNode } from 'react';

import { Badge, type Tone } from '@/components/Badge/Badge';
import { Card } from '@/components/Card/Card';

export type StatTrend = 'up' | 'down' | 'flat';

const trendTones: Record<StatTrend, Tone> = { up: 'success', down: 'danger', flat: 'neutral' };

export type StatCardProps = {
  label: string;
  value: ReactNode;
  /** Formatted change, e.g. "+12%". Its colour comes from `trend`, never from parsing this text. */
  delta?: string;
  trend?: StatTrend;
  deltaLabel?: string;
};

export function StatCard({
  label,
  value,
  delta,
  trend = 'flat',
  deltaLabel,
}: StatCardProps): ReactNode {
  return (
    <Card className="sf-stat" role="group" aria-label={label}>
      <span className="sf-stat-label">{label}</span>
      <span className="sf-stat-value sf-num">{value}</span>
      {delta ? (
        <span className="sf-stat-change">
          <Badge tone={trendTones[trend]}>{delta}</Badge>
          {deltaLabel ? <span className="sf-hint">{deltaLabel}</span> : null}
        </span>
      ) : null}
    </Card>
  );
}
