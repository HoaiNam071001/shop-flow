import {
  ATTRIBUTE_STRING_MAX_LENGTH,
  ATTRIBUTE_TEXT_MAX_LENGTH,
  ATTRIBUTE_URL_MAX_LENGTH,
  IMAGE_URL_MAX_LENGTH,
  attributeImageSchema,
} from '@shopflow/contracts';
import { Textarea, TextField, type TextFieldProps } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { ControllerRenderProps } from 'react-hook-form';

import { ImagePreviewField } from '@/components/ImagePreviewField';
import { t } from '@/i18n';

import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';

type Props = Omit<ControllerRenderProps<Attributes>, 'value'> &
  Pick<TextFieldProps, 'label' | 'hint' | 'error' | 'required' | 'readOnly'> & {
    kind: Exclude<AttributeFieldDescriptor['control'], 'checkbox' | 'checkbox-group' | 'select'>;
    value: string | number;
  };

const inputLimits: Partial<Record<Props['kind'], number>> = {
  text: ATTRIBUTE_STRING_MAX_LENGTH,
  url: ATTRIBUTE_URL_MAX_LENGTH,
};

export function ScalarAttribute({ kind, ...props }: Props): ReactNode {
  if (kind === 'textarea') {
    return <Textarea {...props} maxLength={ATTRIBUTE_TEXT_MAX_LENGTH} />;
  }
  if (kind === 'money') {
    return (
      <TextField
        {...props}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        suffix={t('catalog.vnd')}
      />
    );
  }
  if (kind === 'image') {
    return (
      <ImagePreviewField
        {...props}
        maxLength={IMAGE_URL_MAX_LENGTH}
        hint={props.hint ?? t('catalog.attributeImageHint')}
        previewSrc={attributeImageSchema.safeParse(props.value).data}
      />
    );
  }
  return <TextField {...props} type={kind} maxLength={inputLimits[kind]} />;
}
