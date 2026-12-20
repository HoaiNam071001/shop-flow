import type { ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { branchOptions, priceLinks, type PriceBookAccess } from './price-book-access';
import type { BookFields, BookFormOutput } from './price-book-form';

type Props = {
  form: UseFormReturn<BookFields, unknown, BookFormOutput>;
  access: PriceBookAccess;
  disabled: boolean;
};
const COMMON_OPTION = { value: '', label: t('prices.commonScope') };

export function PriceBookScopeField({ form, access, disabled }: Props): ReactNode {
  const { control } = form;
  const branchId = useWatch({ control, name: 'branchId' });
  const branch = access.branches.find(({ id }) => id === branchId);
  const options = branchOptions(access, disabled ? 'read' : 'write');
  const common = access.writeBranches === undefined || branchId === null ? [COMMON_OPTION] : [];
  const hint = branchId === null ? t('prices.commonAddress') : (branch?.address ?? undefined);
  return (
    <FormDropdown
      name="branchId"
      control={control}
      label={t('prices.scope')}
      manage={priceLinks.branches}
      options={[...common, ...options]}
      hint={hint}
      disabled={disabled}
      nullable
    />
  );
}
