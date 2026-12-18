import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { ChoiceCards, type Choice } from './ChoiceCards';
import styles from './workspace.module.css';

type SpaceFieldsetProps = {
  spaces: readonly Choice[];
  value: string | undefined;
  onChange: (space: string) => void;
};

/** C02 workspace cards for the chosen branch, or a note when the branch opens none. */
export function SpaceFieldset({ spaces, value, onChange }: SpaceFieldsetProps): ReactNode {
  if (spaces.length === 0) {
    return (
      <p className={styles.empty} role="status">
        {t('workspace.noSpace')}
      </p>
    );
  }
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('workspace.space')}</legend>
      <ChoiceCards name="space" choices={spaces} value={value} onChange={onChange} tall />
    </fieldset>
  );
}
