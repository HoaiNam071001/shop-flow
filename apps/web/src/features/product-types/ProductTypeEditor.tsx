import { ATTRIBUTES_PER_TYPE_MAX } from '@shopflow/contracts';
import { Alert, Button, Icon } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useFieldArray, useFormContext, type UseFieldArrayReturn } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { AttributeCard } from './AttributeCard';
import { BehaviorSwitches } from './BehaviorSwitches';
import { FormPreview } from './FormPreview';
import { TypeTextField } from './TypeTextField';
import styles from './product-types.module.css';
import { formIndex, KEY_HINT, NEW_ATTRIBUTE, type TypeForm } from './type-form';
import type { DialogProps, DialogState } from './use-product-type-dialog';

type Props = { original: DialogProps['type']; dialog: DialogState; formId: string };

function TypeFields({ saved, locked }: { saved: boolean; locked: boolean }): ReactNode {
  return (
    <div className={styles.pair}>
      <TypeTextField name="name" label="productTypes.name" readOnly={locked} />
      <TypeTextField
        name="key"
        label="productTypes.key"
        kind="key"
        readOnly={saved}
        hint={saved ? t('productTypes.keyLocked') : KEY_HINT}
      />
    </div>
  );
}

type Rows = UseFieldArrayReturn<TypeForm, 'attributes'>;

function heading(count: number, locked: boolean, append: Rows['append']): ReactNode {
  return (
    <>
      <div className={styles.line}>
        <strong>
          {tf('productTypes.attributeCount', { count, max: ATTRIBUTES_PER_TYPE_MAX })}
        </strong>
        <span className={styles.spacer} />
        <Button
          size="sm"
          variant="secondary"
          icon={<Icon name="plus" />}
          disabled={locked || count >= ATTRIBUTES_PER_TYPE_MAX}
          onClick={() => {
            append(NEW_ATTRIBUTE, { focusName: `attributes.${formIndex(count)}.label` });
          }}
        >
          {t('productTypes.addAttribute')}
        </Button>
      </div>
      <span className={styles.hint}>{t('productTypes.attributeHint')}</span>
    </>
  );
}

function renderAttributes(
  { fields, move, remove }: Rows,
  dialog: DialogState,
  original: Props['original'],
): ReactNode {
  const partial = dialog.failures.length > 0;
  const savedKeys = new Set(original?.attributes.map(({ key }) => key));
  return fields.map(({ id, key }, index) => {
    const failure = dialog.failures.find((item) => item.index === index);
    const order = {
      up:
        index > 0
          ? () => {
              move(index, index - 1);
            }
          : undefined,
      down:
        index < fields.length - 1
          ? () => {
              move(index, index + 1);
            }
          : undefined,
    };
    const retry = failure
      ? {
          run: () => {
            dialog.retry(failure);
          },
          editKey: failure.conflict,
          pending: dialog.pending,
          focus: dialog.failures[0] === failure,
        }
      : undefined;
    return (
      <AttributeCard
        key={id}
        index={index}
        saved={savedKeys.has(key) || Boolean(failure?.saved)}
        locked={partial}
        move={partial ? undefined : order}
        remove={() => {
          remove(index);
        }}
        retry={retry}
      />
    );
  });
}

export function ProductTypeEditor({ original, dialog, formId }: Props): ReactNode {
  const { control } = useFormContext<TypeForm>();
  const rows = useFieldArray({ control, name: 'attributes' });
  const partial = dialog.failures.length > 0;
  return (
    <div className={styles.editor}>
      <form
        id={formId}
        className={styles.stack}
        onSubmit={dialog.submit}
        noValidate
        inert={dialog.writing}
        aria-busy={dialog.writing}
      >
        {dialog.error ? <Alert tone="danger">{dialog.error}</Alert> : null}
        <TypeFields saved={Boolean(dialog.current)} locked={partial} />
        <BehaviorSwitches locked={partial} />
        {heading(rows.fields.length, partial, rows.append)}
        {renderAttributes(rows, dialog, original)}
      </form>
      <FormPreview rows={rows.fields.map(({ id }, index) => ({ id, index }))} />
    </div>
  );
}
