import { Dropdown } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';
import { useBranches } from '@/lib/branches';

import { Floor } from './Floor';
import { Serve } from './Serve';
import { type Access } from './data';

type BranchViewProps = {
  access: Access;
  serving: boolean;
  /** The branch picked on the workspace screen, shown first. */
  branchId?: string;
};

export function BranchView({ access, serving, branchId }: BranchViewProps): ReactNode {
  const View = serving ? Serve : Floor;
  const [selected, pick] = useState(branchId ?? '');
  const branches = useBranches(access);
  if (branches.isPending) {
    return t('loading');
  }
  if (branches.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  const list = branches.data;
  const branch = list.find((b) => b.id === selected) ?? list[0];
  if (!branch) {
    return <p>{t('noBranch')}</p>;
  }
  return (
    <>
      <div className="pos-row">
        <h2>{t(serving ? 'serve' : 'tables')}</h2>
        {list.length > 1 && (
          <Dropdown
            label={t('branch')}
            hideLabel
            value={branch.id}
            onChange={pick}
            options={list.map((b) => ({ value: b.id, label: b.name }))}
          />
        )}
      </div>
      <View key={branch.id} branchId={branch.id} access={access} />
    </>
  );
}
