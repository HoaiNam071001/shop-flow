import type { ReactNode } from 'react';

export type CoverProps = {
  title: ReactNode;
  tagline: string;
  alt: string;
};

export function Cover({ title, tagline, alt }: CoverProps): ReactNode {
  return (
    <div className="sf-cover">
      <div className="sf-cover-words">
        <h1>{title}</h1>
        <p>{tagline}</p>
      </div>
      <svg className="sf-cover-art" viewBox="0 0 480 288" role="img" aria-label={alt}>
        <rect fill="var(--accent)" x="24" y="24" width="204" height="96" />
        <rect fill="var(--cat-orange)" x="240" y="24" width="96" height="96" />
        <rect fill="var(--text)" x="348" y="24" width="96" height="204" />
        <rect className="sf-cover-card" x="456" y="24" width="96" height="96" />
        <rect fill="var(--cat-green)" x="24" y="132" width="96" height="96" />
        <rect className="sf-cover-card" x="132" y="132" width="96" height="96" />
        <rect fill="var(--accent-subtle)" x="240" y="132" width="96" height="96" />
        <rect fill="var(--cat-gold)" x="456" y="132" width="96" height="96" />
        <rect className="sf-cover-card" x="24" y="240" width="96" height="96" />
        <rect fill="var(--cat-teal)" x="132" y="240" width="96" height="96" />
        <rect fill="var(--accent)" x="240" y="240" width="204" height="96" />
        <g className="sf-cover-chips">
          <rect fill="var(--on-accent)" x="36" y="36" width="36" height="36" />
          <rect fill="var(--cat-orange-tint)" x="252" y="36" width="36" height="36" />
          <rect fill="var(--cat-green-tint)" x="36" y="144" width="36" height="36" />
          <rect fill="var(--accent-subtle)" x="144" y="144" width="36" height="36" />
          <rect fill="var(--on-accent)" x="252" y="252" width="36" height="36" />
        </g>
      </svg>
    </div>
  );
}
