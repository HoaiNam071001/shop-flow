import { IMAGE_URL_MAX_LENGTH, attributeImageSchema } from '@shopflow/contracts';
import { useState, type ReactNode } from 'react';

import { ImagePreviewField } from '@/components/ImagePreviewField';
import { t } from '@/i18n';

type Props = { label: string; required: boolean };

export function PreviewImage({ label, required }: Props): ReactNode {
  const [value, setValue] = useState('');
  return (
    <ImagePreviewField
      label={label}
      required={required}
      hint={t('catalog.attributeImageHint')}
      maxLength={IMAGE_URL_MAX_LENGTH}
      value={value}
      previewSrc={attributeImageSchema.safeParse(value).data}
      onChange={(event) => {
        setValue(event.currentTarget.value);
      }}
    />
  );
}
