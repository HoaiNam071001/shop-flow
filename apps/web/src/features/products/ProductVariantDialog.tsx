import { zodResolver } from '@hookform/resolvers/zod';
import type { OptionGroup } from '@shopflow/contracts';
import { Checkbox, Modal, TextField } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { ProductDialogActions } from './ProductDialogActions';
import dialogStyles from './product-dialog.module.css';
import styles from './product-editor.module.css';
import { fieldError } from './product-field-errors';
import {
  draftVariantSchema,
  variantIssues,
  type DraftVariant,
  type ValidVariant,
} from './product-form';
import { productLinks } from './product-links';

type Props = {
  value: DraftVariant;
  peers: DraftVariant[];
  groups: OptionGroup[];
  saved?: DraftVariant;
  adding: boolean;
  onClose: () => void;
  onApply: (value: DraftVariant) => void;
};

function registerIssues(
  issues: ReturnType<typeof variantIssues>,
  form: UseFormReturn<DraftVariant, unknown, ValidVariant>,
): boolean {
  if (issues.sku) {
    form.setError('sku', { type: 'custom', message: issues.sku }, { shouldFocus: true });
  }
  if (issues.barcode) {
    form.setError(
      'barcode',
      { type: 'custom', message: issues.barcode },
      { shouldFocus: !issues.sku },
    );
  }
  if (issues.optionValues) {
    form.setError('optionValues', { type: 'custom', message: issues.optionValues });
  }
  return Object.keys(issues).length > 0;
}

function variantTextFields(
  form: UseFormReturn<DraftVariant, unknown, ValidVariant>,
  locked: boolean,
): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <TextField
        label={t('sku')}
        {...register('sku')}
        readOnly={locked}
        required
        error={fieldError(errors.sku, 'products.skuInvalid')}
      />
      <TextField
        label={t('products.barcode')}
        {...register('barcode')}
        error={fieldError(errors.barcode, 'products.barcodeInvalid')}
      />
      <TextField
        label={t('products.price')}
        type="number"
        min={0}
        step={1}
        required
        {...register('basePrice')}
        error={errors.basePrice ? t('products.priceInvalid') : undefined}
      />
    </>
  );
}

function variantChoices(
  form: UseFormReturn<DraftVariant, unknown, ValidVariant>,
  groups: OptionGroup[],
  saved: DraftVariant | undefined,
  value: DraftVariant,
): ReactNode {
  const {
    control,
    formState: { errors },
  } = form;
  return (
    <>
      {groups.map((group) => (
        <FormDropdown
          key={group.id}
          name={`optionValues.${group.id}`}
          control={control}
          label={group.name}
          manage={productLinks.options}
          placeholder={t('products.choose')}
          options={group.values
            .filter(
              ({ id: optionId, deprecated }) =>
                !deprecated || optionId === saved?.optionValues[group.id],
            )
            .map((option) => ({ value: option.id, label: option.label }))}
          disabled={Boolean(saved?.optionValues[group.id] && value.optionValues[group.id])}
          error={errors.optionValues?.[group.id] ? t('products.variantOptionsRequired') : undefined}
        />
      ))}
      {typeof errors.optionValues?.message === 'string' ? (
        <span className="sf-error" role="alert">
          {errors.optionValues.message}
        </span>
      ) : null}
    </>
  );
}

export function ProductVariantDialog(props: Props): ReactNode {
  const { value, peers, groups, saved, adding, onClose, onApply } = props;
  const id = useId();
  const form = useForm<DraftVariant, unknown, ValidVariant>({
    resolver: zodResolver(draftVariantSchema),
    defaultValues: value,
    mode: 'onBlur',
  });
  const apply = form.handleSubmit((candidate) => {
    const issues = variantIssues(
      candidate,
      peers,
      groups.map(({ id: groupId }) => groupId),
    );
    if (!registerIssues(issues, form)) {
      onApply(form.getValues());
    }
  });
  return createPortal(
    <Modal
      open
      className={dialogStyles.dialog}
      title={t(adding ? 'products.addVariant' : 'products.editVariant')}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <ProductDialogActions formId={id} onClose={onClose} submitLabel={t('products.apply')} />
      }
    >
      <form
        id={id}
        noValidate
        className={styles.fields}
        onSubmit={(event) => {
          event.stopPropagation();
          void apply(event);
        }}
      >
        {variantTextFields(form, Boolean(saved))}
        {variantChoices(form, groups, saved, value)}
        <Checkbox label={t('products.variantActive')} {...form.register('isActive')} />
      </form>
    </Modal>,
    document.body,
  );
}
