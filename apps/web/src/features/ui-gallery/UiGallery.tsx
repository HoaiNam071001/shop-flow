import { type ReactNode } from 'react';

import { DisplaySection } from './DisplaySection';
import { FeedbackSection } from './FeedbackSection';
import { NavigationSection } from './NavigationSection';
import { PosSection } from './PosSection';

/** Dev-only preview of @shopflow/ui components. Open #/ui. */
export function UiGallery(): ReactNode {
  return (
    <div style={{ padding: 'var(--space-6)', maxWidth: 960, margin: '0 auto' }}>
      <NavigationSection />
      <FeedbackSection />
      <PosSection />
      <DisplaySection />
    </div>
  );
}
