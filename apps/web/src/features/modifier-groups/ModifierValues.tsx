import { MODIFIERS_PER_GROUP_MAX } from '@shopflow/contracts';
import { Button, Icon } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ModifierValueRow } from './ModifierValueRow';
import { blankValue, valuePath } from './modifier-group-form';
import styles from './modifier-groups.module.css';
import type { useModifierGroupDialog } from './use-modifier-group-dialog';

type Props = { dialog: ReturnType<typeof useModifierGroupDialog>; editable: boolean };

function addValue({ rows, busy }: Props['dialog']): ReactNode {
  const count = rows.fields.length;
  return (
    <Button
      size="sm"
      variant="secondary"
      icon={<Icon name="plus" />}
      disabled={busy || count >= MODIFIERS_PER_GROUP_MAX}
      onClick={() => {
        rows.append(blankValue(), { focusName: `${valuePath(count)}.name` });
      }}
    >
      {t('modifierGroups.addValue')}
    </Button>
  );
}

export function ModifierValues({ dialog, editable }: Props): ReactNode {
  const { rows, form, failures } = dialog;
  const count = rows.fields.length;
  const limit = MODIFIERS_PER_GROUP_MAX;
  const error = form.formState.errors.values?.root?.message;
  return (
    <fieldset className={styles.values}>
      <legend>{t('modifierGroups.values')}</legend>
      <div
        className={styles.valueScroll}
        data-editable={editable}
        role="region"
        aria-label={t('modifierGroups.values')}
        tabIndex={0}
      >
        <div className={styles.valueHeader} aria-hidden="true">
          <span>{t('modifierGroups.valueName')}</span>
          <span>{t('modifierGroups.valuePrice')}</span>
          {editable ? <span>{t('modifierGroups.actions')}</span> : null}
        </div>
        {rows.fields.map(({ id }, index) => (
          <ModifierValueRow
            key={id}
            index={index}
            editable={editable}
            dialog={dialog}
            failure={failures?.get(id)}
          />
        ))}
      </div>
      <div className={styles.line}>
        {editable ? addValue(dialog) : null}
        <span className={styles.hint} role="status">
          {tf('modifierGroups.valueCount', { count, max: limit })}
        </span>
      </div>
      {error ? (
        <span className={styles.rowError} role="alert">
          {error}
        </span>
      ) : null}
      {editable ? <span className={styles.hint}>{t('modifierGroups.valueHint')}</span> : null}
    </fieldset>
  );
}
