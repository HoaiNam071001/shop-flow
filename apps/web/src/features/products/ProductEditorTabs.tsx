import type {
  Branch,
  Category,
  ModifierGroup,
  OptionGroup,
  ProductType,
} from '@shopflow/contracts';
import { Tabs, type TabsProps } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t } from '@/i18n';

import { ProductAttributes } from './ProductAttributes';
import { ProductGeneral } from './ProductGeneral';
import { ProductGroups } from './ProductGroups';
import { ProductNotice } from './ProductNotice';
import { ProductVariants } from './ProductVariants';
import { ScopeUI } from './ScopeUI';
import { mayEditScope, type ProductAccess } from './product-access';
import styles from './product-editor.module.css';
import { productLinks } from './product-links';
import { hasGeneralError, productTabs } from './product-tabs';
import { scopeIssue } from './scope-labels';
import type { ProductEditorState } from './use-product-editor';

type Editor = ProductEditorState;
type Data = { types: ProductType[]; categories: Category[]; branches: Branch[] };
type Groups = { options: OptionGroup[]; modifiers: ModifierGroup[]; notice?: ReactNode };
type Props = { editor: Editor; access: ProductAccess; data: Data; groups: Groups };
type Items = TabsProps['items'];

function mark(invalid: unknown): string | undefined {
  return invalid ? t('products.tabError') : undefined;
}

function generalTab({ editor, access, data }: Omit<Props, 'groups'>): Items[number] {
  const { form, values, saved, storedRows } = editor;
  const errors = form.formState.errors;
  return {
    id: 'general',
    label: t('products.general'),
    error: mark(hasGeneralError(errors)),
    content: (
      <fieldset className={styles.fieldset} disabled={!access.manage}>
        <ProductGeneral
          form={form}
          product={saved}
          definition={editor.definition}
          references={data}
          skuLocked={storedRows.some((row) => row.key === values.variants[0]?.key)}
          onTypeChange={editor.typeChanged}
        />
      </fieldset>
    ),
  };
}

function mainTabs({ editor, access, data, groups }: Props): Items {
  const { form, attributes, values, storedRows } = editor;
  const errors = form.formState.errors;
  const options = (values.optionGroupIds ?? []).flatMap((id) =>
    groups.options.filter((group) => group.id === id),
  );
  return [
    generalTab({ editor, access, data }),
    {
      id: 'attributes',
      label: t('products.attribute'),
      error: mark(Object.keys(attributes.formState.errors).length),
      content: (
        <fieldset className={styles.fieldset} disabled={!access.manage}>
          <ProductAttributes
            typeName={editor.definition?.name}
            definitions={editor.rules}
            initial={editor.initialAttributes}
            control={attributes.control}
          />
        </fieldset>
      ),
    },
    {
      id: 'variants',
      label: t('products.variantPrice'),
      error: mark(errors.variants),
      content:
        groups.notice && options.length !== values.optionGroupIds?.length ? (
          groups.notice
        ) : (
          <ProductVariants
            rows={values.variants}
            saved={storedRows}
            groups={options}
            canEdit={access.manage}
            hasOptions={editor.hasOptions}
            hasError={Boolean(errors.variants)}
            onChange={(rows) => {
              form.setValue('variants', rows, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              });
            }}
          />
        ),
    },
  ];
}

function optionsTab({ editor, access, groups }: Props): Items[number] {
  const { form, values } = editor;
  return {
    id: 'options',
    label: t('products.options'),
    error: mark(editor.groupError ?? form.formState.errors.modifierGroupIds),
    content: groups.notice ?? (
      <ProductGroups
        groups={groups}
        value={{ options: values.optionGroupIds ?? [], modifiers: values.modifierGroupIds }}
        canEdit={access.manage}
        groupError={editor.groupError}
        update={{
          options: editor.optionsChanged,
          modifiers: (ids) => {
            form.setValue('modifierGroupIds', ids, { shouldDirty: true });
          },
        }}
      />
    ),
  };
}

function scopeTab({ editor, access, data }: Props): Items[number] {
  const { form, values, saved } = editor;
  const scope = values.scope;
  const locked = saved !== undefined && !mayEditScope(access, saved.scope);
  const server = form.formState.errors.scope?.message;
  return {
    id: 'scope',
    label: t('products.scope'),
    error: mark(scopeIssue(scope) ?? form.formState.errors.scope),
    content: (
      <section className={styles.surface}>
        <h2>{t('products.scope')}</h2>
        {locked && access.manage ? <p className="sf-hint">{t('products.scopeReadOnly')}</p> : null}
        {server ? <ProductNotice error={server} /> : null}
        <ScopeUI
          value={scope}
          branches={data.branches}
          allowedBranches={access.scopeBranches}
          disabled={locked || !access.manage}
          onChange={(value) => {
            form.clearErrors('scope');
            form.setValue('scope', value, { shouldDirty: true });
          }}
        />
        <p className={styles.priceInfo}>
          {t('products.prices')} <SettingsLink link={productLinks.prices} />
        </p>
      </section>
    ),
  };
}

export function ProductEditorTabs(props: Props): ReactNode {
  const { editor } = props;
  const items = [
    ...mainTabs(props),
    ...(editor.hasOptions ? [optionsTab(props)] : []),
    scopeTab(props),
  ];
  return (
    <div className={styles.tabs}>
      <Tabs
        label={t('products.tabs')}
        items={items}
        value={editor.tab}
        onChange={(value) => {
          const tab = productTabs.find((item) => item === value);
          if (tab) {
            editor.setTab(tab);
          }
        }}
      />
    </div>
  );
}
