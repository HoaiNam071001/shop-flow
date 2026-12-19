import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { tf, type MessageKey } from '@/i18n';
import { cx } from '@/lib/cx';

import { AttributeDataFields } from './AttributeDataFields';
import { AttributeOrder, type MoveControls } from './AttributeOrder';
import { AttributeRetry, type Retry } from './AttributeRetry';
import { TypeTextField } from './TypeTextField';
import styles from './product-types.module.css';
import { attributeLabel, formIndex, type TypeForm } from './type-form';

type Props = {
  index: number;
  saved: boolean;
  move?: MoveControls;
  remove: () => void;
  locked: boolean;
  retry?: Retry;
};

function actionLabel(saved: boolean, deprecated: boolean): MessageKey {
  if (!saved) {
    return 'productTypes.removeAttribute';
  }
  return deprecated ? 'productTypes.resume' : 'productTypes.off';
}

export function AttributeCard({ index, saved, move, remove, locked, retry }: Props): ReactNode {
  const { control, setValue } = useFormContext<TypeForm>();
  const path = `attributes.${formIndex(index)}` as const;
  const { key, label, deprecated } = useWatch({ control, name: path });
  const title = attributeLabel(label);
  const toggle = (): void => {
    setValue(`${path}.deprecated`, !deprecated);
  };
  const action = { label: actionLabel(saved, deprecated), run: saved ? toggle : remove };
  const keyLocked = saved || (locked && !retry?.editKey);
  return (
    <section className={cx(styles.attribute, deprecated && styles.retired)} aria-label={title}>
      {deprecated ? (
        <strong>{tf('productTypes.retired', { name: title })}</strong>
      ) : (
        <>
          <div className={styles.pair}>
            <TypeTextField
              name={`${path}.label`}
              label="productTypes.attributeName"
              readOnly={locked}
            />
            <TypeTextField
              name={`${path}.key`}
              label="productTypes.attributeKey"
              kind="key"
              readOnly={keyLocked}
            />
          </div>
          <AttributeDataFields index={index} locked={locked} immutable={saved || locked} />
        </>
      )}
      {move ? <AttributeOrder name={title} move={move} action={action} /> : null}
      {retry ? <AttributeRetry label={title} attributeKey={key} retry={retry} /> : null}
    </section>
  );
}
