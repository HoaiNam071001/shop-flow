import { Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import type { CategoriesCaller } from '@/lib/categories-query';

import { CategoryDialog } from './CategoryDialog';
import { CategoryList } from './CategoryList';
import styles from './categories.module.css';
import { useCategoriesScreen } from './use-categories-screen';

type Props = CategoriesCaller & {
  manage: boolean;
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function actions(state: ReturnType<typeof useCategoriesScreen>, manage: boolean): ReactNode {
  const { list, view } = state;
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        disabled={view.filtered || !view.hasBranches || list.isError}
        onClick={view.toggleAll}
      >
        {t(view.allOpen && view.hasBranches ? 'categories.collapse' : 'categories.expand')}
      </Button>
      {manage ? (
        <Button
          size="sm"
          icon={<Icon name="plus" />}
          disabled={list.isPending || list.isError || state.busy}
          onClick={() => {
            state.setEditing({});
          }}
        >
          {t('categories.add')}
        </Button>
      ) : null}
    </>
  );
}

export function CategoriesScreen({ frame, manage, ...caller }: Props): ReactNode {
  const state = useCategoriesScreen(caller, manage);
  return frame(
    actions(state, manage),
    <div className={styles.page}>
      <CategoryList state={state} manage={manage} />
      {state.editing ? (
        <CategoryDialog
          caller={caller}
          row={state.editing.row}
          manage={manage}
          tree={state.tree}
          onClose={() => {
            state.setEditing(undefined);
          }}
          onSaved={state.saved}
        />
      ) : null}
      <ToastRegion label={t('categories.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            title={state.notice.text}
            tone={state.notice.tone}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
