import { Alert, Button, Modal } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { useWatch } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { StationFields } from './StationFields';
import { StationRoutes } from './StationRoutes';
import { StationSwitches } from './StationSwitches';
import { ownerOf } from './station-routes';
import styles from './stations.module.css';
import {
  useStationDialog,
  type StationDialogProps,
  type StationDialogState,
} from './use-station-dialog';

function title({ station, manage }: StationDialogProps): string {
  if (!station) {
    return t('stations.dialog.create');
  }
  return tf(manage ? 'stations.dialog.edit' : 'stations.dialog.view', { name: station.name });
}

function MoveNote({
  props,
  dialog,
}: {
  props: StationDialogProps;
  dialog: StationDialogState;
}): ReactNode {
  const [types, categories] = useWatch({
    control: dialog.form.control,
    name: ['productTypeIds', 'categoryIds'],
  });
  const id = props.station?.id;
  const moved =
    types.filter((target) => ownerOf(props.setup, 'productTypeIds', target, id)).length +
    categories.filter((target) => ownerOf(props.setup, 'categoryIds', target, id)).length;
  return moved > 0 ? (
    <Alert tone="warning">{tf('stations.moveNote', { count: moved })}</Alert>
  ) : null;
}

function footer(manage: boolean, formId: string, dialog: StationDialogState): ReactNode {
  return (
    <div className={styles.footer}>
      <Button size="lg" variant="secondary" disabled={dialog.busy} onClick={dialog.close}>
        {t(manage ? 'stations.cancel' : 'close')}
      </Button>
      {manage ? (
        <Button type="submit" variant="primary" size="lg" form={formId} loading={dialog.busy}>
          {t('stations.save')}
        </Button>
      ) : null}
    </div>
  );
}

export function StationDialog(props: StationDialogProps): ReactNode {
  const dialog = useStationDialog(props);
  const formId = useId();
  const { manage, setup } = props;
  const disabled = !manage || dialog.busy;
  const context = { setup, editingId: props.station?.id, disabled, changed: dialog.routesChanged };
  return (
    <Modal
      open
      size="lg"
      title={title(props)}
      closeLabel={t('close')}
      onClose={dialog.close}
      footer={footer(manage, formId, dialog)}
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          void dialog.form.handleSubmit(dialog.submit)(event);
        }}
      >
        <StationFields form={dialog.form} setup={setup} disabled={disabled} />
        <StationRoutes {...props} form={dialog.form} context={context} />
        <MoveNote props={props} dialog={dialog} />
        <StationSwitches form={dialog.form} disabled={disabled} />
        {dialog.message ? (
          <Alert tone={dialog.message === 'stations.noRule' ? 'warning' : 'danger'}>
            {t(dialog.message)}
          </Alert>
        ) : null}
      </form>
    </Modal>
  );
}
