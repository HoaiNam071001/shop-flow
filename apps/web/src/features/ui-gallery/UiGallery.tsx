import { type ReactNode } from 'react';

import { FeedbackSection } from './FeedbackSection';
import { NavigationSection } from './NavigationSection';

/** Dev-only preview of @shopflow/ui components. Open #/ui. */
export function UiGallery(): ReactNode {
  return (
    <div style={{ padding: 'var(--space-6)', maxWidth: 960, margin: '0 auto' }}>
      <NavigationSection />
      <FeedbackSection />
    </div>
  );
}
