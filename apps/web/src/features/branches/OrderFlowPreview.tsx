import { isOrderStatusEnabled, ORDER_FLOW_SEQUENCE, type OrderFlow } from '@shopflow/contracts';
import { Fragment, type ReactNode } from 'react';

import styles from '@/features/branches/branches.module.css';
import { t } from '@/i18n';

export function OrderFlowPreview({ flow }: { flow: OrderFlow }): ReactNode {
  return (
    <div className={styles.flow} aria-live="polite" aria-atomic="true">
      {ORDER_FLOW_SEQUENCE.map((step, index) => {
        const label = t(step);
        const enabled = isOrderStatusEnabled(flow, step);
        return (
          <Fragment key={step}>
            {index > 0 ? (
              <span className={styles.muted} aria-hidden="true">
                →
              </span>
            ) : null}
            {enabled ? (
              <span className={styles.flowStep}>{label}</span>
            ) : (
              <>
                <s className={styles.flowStep} title={t('branches.flow.disabledStep')}>
                  {label}
                </s>
                <span className="sf-visually-hidden">{t('branches.flow.disabledStep')}</span>
              </>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
