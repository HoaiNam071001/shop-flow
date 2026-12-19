import { PRODUCT_NAME_MAX_LENGTH } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useWatch } from 'react-hook-form';

import { t, tf, type MessageKey } from '@/i18n';

import { ModifierField } from './ModifierField';
import { OrderButtons } from './OrderButtons';
import { valuePath, type ModifierFormValue } from './modifier-group-form';
import styles from './modifier-groups.module.css';
import type { useModifierGroupDialog } from './use-modifier-group-dialog';

type Props = {
  index: number;
  editable: boolean;
  dialog: ReturnType<typeof useModifierGroupDialog>;
  failure?: string;
};

function action(saved: boolean, active: boolean): MessageKey {
  if (!saved) {
    return 'modifierGroups.remove';
  }
  return active ? 'modifierGroups.stop' : 'modifierGroups.resume';
}

function valueReadOnly(editable: boolean, busy: boolean, active: boolean): boolean {
  return !editable || busy || !active;
}

function valueActions(index: number, dialog: Props['dialog'], value: ModifierFormValue): ReactNode {
  const { form, rows, busy } = dialog;
  const path = valuePath(index);
  const saved = value.serverId !== undefined;
  const position = index + 1;
  function changeStatus(): void {
    if (saved) {
      form.setValue(`${path}.isActive`, !value.isActive, {
        shouldValidate: form.formState.isSubmitted,
      });
    } else {
      rows.remove(index);
    }
  }
  return (
    <div className={styles.valueActions}>
      <OrderButtons
        name={value.name.trim() || tf('modifierGroups.rowFallback', { position })}
        index={index}
        length={rows.fields.length}
        busy={busy}
        move={(offset, button) => {
          rows.swap(index, index + offset);
          requestAnimationFrame(() => {
            if (document.activeElement === document.body) {
              button.focus();
            }
          });
        }}
      />
      <Button
        className={styles.valueAction}
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={changeStatus}
      >
        {t(action(saved, value.isActive))}
      </Button>
    </div>
  );
}

export function ModifierValueRow({ index, editable, dialog, failure }: Props): ReactNode {
  const { form, busy } = dialog;
  const path = valuePath(index);
  const value = useWatch({ control: form.control, name: path });
  const pricePath = `${path}.priceDelta` as const;
  const position = index + 1;
  const errors = form.formState.errors.values?.[index];
  const readOnly = valueReadOnly(editable, busy, value.isActive);
  return (
    <div className={styles.valueRow} data-inactive={!value.isActive}>
      <ModifierField
        {...form.register(`${path}.name`)}
        label={tf('modifierGroups.rowName', { position })}
        error={errors?.name?.message}
        maxLength={PRODUCT_NAME_MAX_LENGTH}
        required
        readOnly={readOnly}
      />
      <ModifierField
        {...form.register(pricePath, { valueAsNumber: true })}
        label={tf('modifierGroups.rowPrice', { position })}
        error={errors?.priceDelta?.message}
        className={styles.price}
        type="number"
        min={0}
        step={1}
        required
        readOnly={readOnly}
      />
      {editable ? valueActions(index, dialog, value) : null}
      {failure ? (
        <span className={styles.rowError} role="alert">
          {failure}
        </span>
      ) : null}
    </div>
  );
}
