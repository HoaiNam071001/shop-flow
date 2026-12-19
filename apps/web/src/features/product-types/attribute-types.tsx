import {
  ATTRIBUTE_DATA_TYPES,
  ATTRIBUTE_STRING_MAX_LENGTH,
  ATTRIBUTE_TEXT_MAX_LENGTH,
  ATTRIBUTE_URL_MAX_LENGTH,
  type AttributeDataType,
} from '@shopflow/contracts';
import { Textarea, TextField, type DropdownOption } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import { PreviewCheckboxGroup } from './PreviewCheckboxGroup';
import { PreviewChoice } from './PreviewChoice';
import { PreviewImage } from './PreviewImage';

type PreviewProps = { label: string; required: boolean; options: DropdownOption[] };
type AttributeType = {
  label: MessageKey;
  hasOptions: boolean;
  filterable: boolean;
  preview: (props: PreviewProps) => ReactNode;
};

export const ATTRIBUTE_TYPES: Record<AttributeDataType, AttributeType> = {
  string: {
    label: 'productTypes.string',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => (
      <TextField label={label} required={required} maxLength={ATTRIBUTE_STRING_MAX_LENGTH} />
    ),
  },
  text: {
    label: 'productTypes.text',
    hasOptions: false,
    filterable: false,
    preview: ({ label, required }) => (
      <Textarea label={label} required={required} maxLength={ATTRIBUTE_TEXT_MAX_LENGTH} />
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
  money: {
    label: 'productTypes.money',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => (
      <TextField
        label={label}
        required={required}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        suffix={t('catalog.vnd')}
      />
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
  multiselect: {
    label: 'productTypes.multiselect',
    hasOptions: true,
    filterable: true,
    preview: ({ label, options }) => <PreviewCheckboxGroup label={label} options={options} />,
  },
  date: {
    label: 'productTypes.date',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => <TextField label={label} required={required} type="date" />,
  },
  url: {
    label: 'productTypes.url',
    hasOptions: false,
    filterable: true,
    preview: ({ label, required }) => (
      <TextField
        label={label}
        required={required}
        type="url"
        maxLength={ATTRIBUTE_URL_MAX_LENGTH}
      />
    ),
  },
  image: {
    label: 'productTypes.image',
    hasOptions: false,
    filterable: false,
    preview: ({ label, required }) => <PreviewImage label={label} required={required} />,
  },
};

export const DATA_TYPE_OPTIONS = ATTRIBUTE_DATA_TYPES.map((value) => ({
  value,
  label: t(ATTRIBUTE_TYPES[value].label),
}));
