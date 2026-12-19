import { TextField, type TextFieldProps } from '@shopflow/ui';
import type { ReactNode } from 'react';

import styles from './ImagePreviewField.module.css';

type Props = TextFieldProps & { previewSrc?: string };

export function ImagePreviewField({ previewSrc, ...field }: Props): ReactNode {
  return (
    <div className="sf-field">
      <TextField {...field} />
      {previewSrc ? <img className={styles.thumbnail} src={previewSrc} alt={field.label} /> : null}
    </div>
  );
}
