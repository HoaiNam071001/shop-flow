import { Alert } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { cx } from '@/lib/cx';
import type { RouteLeave } from '@/lib/use-route-leave';

import { PriceConfirm } from './PriceConfirm';
import { PRICE_BOOK_FORM, PriceEditorActions } from './PriceEditorActions';
import { PriceGeneralFields } from './PriceGeneralFields';
import { PriceLineDialogs } from './PriceLineDialogs';
import { PriceLineSection } from './PriceLineSection';
import { PriceLoadState } from './PriceLoadState';
import type { PriceBookFrame } from './price-book-access';
import styles from './price-books.module.css';
import { usePriceEditor, type EditorProps } from './use-price-editor';

function leaveConfirmation(leave: RouteLeave): ReactNode {
  const { destination, setDestination, leave: discard } = leave;
  if (destination === undefined) {
    return null;
  }
  return (
    <PriceConfirm
      title={t('prices.leave')}
      description={t('prices.leaveText')}
      action={t('prices.discard')}
      close={() => {
        setDestination();
      }}
      confirm={() => {
        discard(destination);
      }}
    />
  );
}

function readOnlyNotice({ access, book }: EditorProps): string {
  return t(access.manage && book?.branchId === null ? 'prices.commonReadOnly' : 'prices.readOnly');
}

export function PriceBookEditor({
  frame,
  ...props
}: EditorProps & { frame: PriceBookFrame }): ReactNode {
  const state = usePriceEditor(props);
  const { writable, busy, dialog } = state;
  const locked = !writable || busy;
  const title = props.book?.name ?? t('prices.add');
  return frame(
    <PriceEditorActions state={state} />,
    <div className={cx(styles.page, styles.editor)}>
      {!writable && <Alert tone="warning">{readOnlyNotice(props)}</Alert>}
      {state.failed && <PriceLoadState error="prices.saveError" />}
      <form id={PRICE_BOOK_FORM} className={styles.page} noValidate onSubmit={state.submit}>
        <PriceGeneralFields form={state.form} access={props.access} disabled={locked} />
        <PriceLineSection
          state={state.lines}
          readonly={!writable}
          disabled={locked}
          open={state.setDialog}
          failedLine={state.failedLine}
        />
      </form>
      {dialog && (
        <PriceLineDialogs
          type={dialog}
          access={props.access}
          state={state.lines}
          done={state.done}
        />
      )}
      {leaveConfirmation(state.leave)}
    </div>,
    {
      title,
      crumb: (
        <>
          {t('nav.catalog')} / <a href={ROUTES.priceBooks}>{t('nav.priceBooks')}</a> /{' '}
          {t(props.book ? 'prices.detail' : 'prices.new')}
        </>
      ),
    },
  );
}
