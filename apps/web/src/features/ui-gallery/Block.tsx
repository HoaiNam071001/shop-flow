import { type ReactNode } from 'react';

export function Block({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <section style={{ display: 'grid', gap: 'var(--space-3)', marginBottom: 'var(--space-8)' }}>
      <h2 className="sf-hint" style={{ margin: 0 }}>
        {title}
      </h2>
      {children}
    </section>
  );
}
