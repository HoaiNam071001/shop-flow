import { ATTRIBUTE_DATA_TYPES, type AttributeDataType } from '@shopflow/contracts';
import { TextField, type DropdownOption } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import { PreviewChoice } from './PreviewChoice';

type PreviewProps = { label: string; required: boolean; options: DropdownOption[] };
type AttributeType = {
  label: MessageKey;
  hasOptions: boolean;
  filterable: boolean;
  preview: (props: PreviewProps) => ReactNode;
};

const SHORT_TEXT_MAX = 500;

export const ATTRIBUTE_TYPES: Record<AttributeDataType, AttributeType> = {
  string: {
    label: 'productTypes.string',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => (
      <TextField label={label} required={required} maxLength={SHORT_TEXT_MAX} />
    ),
  },
  number: {
    label: 'productTypes.number',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => (
      <TextField label={label} required={required} type="number" step="any" />
    ),
  },
  boolean: {
    label: 'productTypes.boolean',
    hasOptions: false,
    filterable: true,
    preview: ({ label }) => (
      <PreviewChoice
        label={label}
        options={[
          { value: 'true', label: t('productTypes.yes') },
          { value: 'false', label: t('productTypes.no') },
        ]}
      />
    ),
  },
  enum: {
    label: 'productTypes.enum',
    hasOptions: true,
    filterable: true,
    preview: ({ label, options }) => <PreviewChoice label={label} options={options} />,
  },
  date: {
    label: 'productTypes.date',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => <TextField label={label} required={required} type="date" />,
  },
};

export const DATA_TYPE_OPTIONS = ATTRIBUTE_DATA_TYPES.map((value) => ({
  value,
  label: t(ATTRIBUTE_TYPES[value].label),
}));
