import { type Branch, type Role } from '@shopflow/contracts';
import { Button, Dropdown, Icon, IconButton } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { useFieldArray, useFormContext, type UseFieldArrayReturn } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { ORG_WIDE, type StaffFormInput } from './staff-form';
import styles from './staff.module.css';

type Option = { value: string; label: string };
type Rows = UseFieldArrayReturn<StaffFormInput, 'grants'>;

type GrantRowProps = {
  index: number;
  grant: StaffFormInput['grants'][number];
  roleOptions: readonly Option[];
  scopeOptions: readonly Option[];
  rows: Rows;
};

function GrantRow({ index, grant, roleOptions, scopeOptions, rows }: GrantRowProps): ReactNode {
  const number = index + 1;
  return (
    <div className={styles.grant}>
      <Dropdown
        label={tf('staff.grantRole', { index: number })}
        hideLabel
        options={roleOptions}
        value={grant.roleId}
        onChange={(roleId) => {
          rows.update(index, { ...grant, roleId });
        }}
      />
      <Dropdown
        label={tf('staff.grantScope', { index: number })}
        hideLabel
        options={scopeOptions}
        value={grant.branchId}
        onChange={(branchId) => {
          rows.update(index, { ...grant, branchId });
        }}
      />
      <IconButton
        label={tf('staff.grantRemove', { index: number })}
        icon="close"
        onClick={() => {
          rows.remove(index);
        }}
      />
    </div>
  );
}

type GrantRowsProps = {
  roles: readonly Role[];
  branches: readonly Branch[];
  /** Set when two rows give the same role in the same scope. */
  duplicate: boolean;
};

/** The role and scope rows of a staff member. */
export function GrantRows({ roles, branches, duplicate }: GrantRowsProps): ReactNode {
  const { control, watch } = useFormContext<StaffFormInput>();
  const rows = useFieldArray({ control, name: 'grants' });
  const values = watch('grants');
  const roleOptions = roles.map((role) => ({ value: role.id, label: role.name }));
  const scopeOptions = [
    { value: ORG_WIDE, label: t('staff.chain') },
    ...branches.map((branch) => ({ value: branch.id, label: branch.name })),
  ];
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('staff.section.grants')}</legend>
      {rows.fields.length === 0 ? (
        <p className={styles.viewOnly}>{t('staff.grantsEmpty')}</p>
      ) : null}
      {rows.fields.map((field, index) => (
        <GrantRow
          key={field.id}
          index={index}
          grant={values[index] ?? field}
          roleOptions={roleOptions}
          scopeOptions={scopeOptions}
          rows={rows}
        />
      ))}
      {duplicate ? (
        <span className={styles.error} role="alert">
          {t('staff.grantsDuplicate')}
        </span>
      ) : null}
      <div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          icon={<Icon name="plus" />}
          disabled={roleOptions.length === 0}
          onClick={() => {
            rows.append({ roleId: roleOptions[0]?.value ?? '', branchId: ORG_WIDE });
          }}
        >
          {t('staff.grantAdd')}
        </Button>
      </div>
      <span className={styles.hint}>{t('staff.grantsHint')}</span>
    </fieldset>
  );
}
