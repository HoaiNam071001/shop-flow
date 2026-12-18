import { Alert, Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { CenterCard } from './CenterCard';
import { ErrorDetails, type ErrorDetail } from './ErrorDetails';
import styles from './StatusPages.module.css';

type ErrorPageProps = {
  kind: 'forbidden' | 'notFound';
  /** Name of the permission the user lacks, for a forbidden page. */
  missing?: string;
  details?: readonly ErrorDetail[];
  homeHref: string;
  /** Offered on a forbidden page: sign in with an account that has the permission. */
  onSwitchAccount?: () => void;
  corner?: ReactNode;
};

/** C05: the page shown when the user may not open a screen, or the screen does not exist. */
export function ErrorPage(props: ErrorPageProps): ReactNode {
  const { kind, missing, details, homeHref, onSwitchAccount, corner } = props;
  const forbidden = kind === 'forbidden';
  return (
    <CenterCard
      title={t(forbidden ? 'error.forbidden.title' : 'error.notFound.title')}
      subtitle={t(forbidden ? 'error.forbidden.code' : 'error.notFound.code')}
      corner={corner}
    >
      <p className={styles.message}>
        {t(forbidden ? 'error.forbidden.message' : 'error.notFound.message')}
      </p>
      {missing ? (
        <Alert tone="danger" title={t('error.forbidden.missing')}>
          <strong>{missing}</strong>
        </Alert>
      ) : null}
      {details && details.length > 0 ? <ErrorDetails details={details} /> : null}
      <div className={styles.actions}>
        <Button
          variant="primary"
          block
          onClick={() => {
            window.location.assign(homeHref);
          }}
        >
          {t('error.home')}
        </Button>
        {onSwitchAccount ? (
          <Button block onClick={onSwitchAccount}>
            {t('error.switchAccount')}
          </Button>
        ) : null}
      </div>
    </CenterCard>
  );
}
