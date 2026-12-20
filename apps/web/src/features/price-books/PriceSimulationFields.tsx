import type { PriceVariant } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { PriceVariantSearch } from './PriceVariantSearch';
import { branchOptions, priceLinks, type PriceBookAccess } from './price-book-access';
import styles from './price-books.module.css';
import { variantLabel } from './price-lines';
import { type simulationForm, type SimulationFields } from './simulation-form';
import type { useSimulationVariants } from './use-simulation-variants';

type Props = {
  access: PriceBookAccess;
  form: UseFormReturn<SimulationFields, unknown, z.output<typeof simulationForm>>;
  variants: ReturnType<typeof useSimulationVariants>;
  initial?: PriceVariant;
  clear: () => void;
};

function simulationOptions(variants: Props['variants'], current: string, initial?: PriceVariant) {
  const { rows } = variants;
  const chosen = variants.find(current) ?? initial;
  const available =
    chosen && !rows.some(({ variantId }) => variantId === chosen.variantId)
      ? [chosen, ...rows]
      : rows;
  return available.map((row) => ({ value: row.variantId, label: variantLabel(row) }));
}

export function PriceSimulationFields({
  access,
  form,
  variants,
  initial,
  clear,
}: Props): ReactNode {
  const {
    control,
    register,
    formState: { errors },
    getValues,
  } = form;
  const { search, setSearch } = variants;
  const options = simulationOptions(variants, getValues('variantId'), initial);
  return (
    <div className={styles.grid}>
      <FormDropdown
        control={control}
        name="branchId"
        label={t('prices.branch')}
        manage={priceLinks.branches}
        options={branchOptions(access, 'read')}
        onValueChange={clear}
      />
      <TextField
        label={t('prices.at')}
        type="datetime-local"
        required
        error={errors.at ? t('prices.atError') : undefined}
        {...register('at')}
      />
      <PriceVariantSearch search={search} setSearch={setSearch} />
      <FormDropdown
        control={control}
        name="variantId"
        label={t('prices.variant')}
        manage={priceLinks.products}
        options={options}
        onValueChange={(id) => {
          variants.remember(id);
          clear();
        }}
        error={errors.variantId ? t('prices.pickEmpty') : undefined}
      />
    </div>
  );
}
