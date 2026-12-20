import { DEFAULT_ORDER_FLOW, DEFAULT_SHIFTS_ENABLED, type BranchDetail } from '@shopflow/contracts';
import { Alert } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { BranchFlowSwitch } from '@/features/branches/BranchFlowSwitch';
import { OrderFlowPreview } from '@/features/branches/OrderFlowPreview';
import { type BranchFormInput } from '@/features/branches/branch-form';
import styles from '@/features/branches/branches.module.css';
import { flowFromSwitches, orderFlowSwitches } from '@/features/branches/order-flow-form';
import { t } from '@/i18n';

export function OrderFlowFields({ branch }: { branch?: BranchDetail }): ReactNode {
  const { control } = useFormContext<BranchFormInput>();
  const { field: orderFlow } = useController({ control, name: 'orderFlow' });
  const { field: shifts } = useController({ control, name: 'shiftsEnabled' });
  const flow = orderFlow.value ?? DEFAULT_ORDER_FLOW;
  const switches = orderFlowSwitches(flow);
  const warnKitchen =
    branch &&
    !switches.kitchen &&
    orderFlowSwitches(branch.orderFlow ?? DEFAULT_ORDER_FLOW).kitchen;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('branches.flow.title')}</legend>
      <BranchFlowSwitch
        label={t('branches.flow.kitchen')}
        hint={t('branches.flow.kitchenHint')}
        checked={switches.kitchen}
        onChange={(kitchen) => {
          orderFlow.onChange(flowFromSwitches({ ...switches, kitchen }));
        }}
        onBlur={orderFlow.onBlur}
      />
      <BranchFlowSwitch
        label={t('branches.flow.serving')}
        hint={t('branches.flow.servingHint')}
        checked={switches.serving}
        onChange={(serving) => {
          orderFlow.onChange(flowFromSwitches({ ...switches, serving }));
        }}
        onBlur={orderFlow.onBlur}
      />
      <OrderFlowPreview flow={flow} />
      {warnKitchen ? <Alert tone="warning">{t('branches.flow.kitchenWarning')}</Alert> : null}
      <BranchFlowSwitch
        label={t('branches.flow.shifts')}
        hint={t('branches.flow.shiftsHint')}
        checked={shifts.value ?? DEFAULT_SHIFTS_ENABLED}
        onChange={shifts.onChange}
        onBlur={shifts.onBlur}
      />
    </fieldset>
  );
}
