import type { ProductType } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import styles from './product-types.module.css';

type Props = { type: ProductType; onOpen: (type: ProductType) => void };

export function ProductTypeNameCell({ type, onOpen }: Props): ReactNode {
  return (
    <>
      <button
        type="button"
        className={styles.name}
        onClick={() => {
          onOpen(type);
        }}
      >
        {type.name}
      </button>
      <span className={styles.key}>{type.key}</span>
    </>
  );
}
