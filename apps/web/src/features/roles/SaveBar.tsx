import { Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './roles.module.css';
import { saveErrorText, unsavedText } from './use-roles-screen';

type SaveBarProps = {
  names: readonly string[];
  saving: boolean;
  failed: boolean;
  onDiscard: () => void;
  onSave: () => void;
};

/** Appears while permission edits are unsaved. */
export function SaveBar({ names, saving, failed, onDiscard, onSave }: SaveBarProps): ReactNode {
  return (
    <div className={styles.savebar} role="status">
      <span>{failed ? saveErrorText() : unsavedText(names)}</span>
      <span className={styles.spacer} />
      <Button size="sm" variant="secondary" disabled={saving} onClick={onDiscard}>
        {t('roles.discard')}
      </Button>
      <Button size="sm" loading={saving} disabled={saving} onClick={onSave}>
        {t('roles.saveChanges')}
      </Button>
    </div>
  );
}
