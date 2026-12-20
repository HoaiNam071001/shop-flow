import { zodResolver } from '@hookform/resolvers/zod';
import type { PriceVariant } from '@shopflow/contracts';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { PricePickerResults } from './PricePickerResults';
import { PriceSimulationFields } from './PriceSimulationFields';
import { PriceSimulationResults } from './PriceSimulationResults';
import { branchOptions, type PriceBookAccess } from './price-book-access';
import styles from './price-books.module.css';
import { usePriceSimulation } from './price-queries';
import {
  defaultSimulation,
  simulationForm,
  simulationRequest,
  type SimulationFields,
  type SimulationRequest,
} from './simulation-form';
import { useSimulationVariants } from './use-simulation-variants';

export const SIMULATION_FORM_ID = 'price-simulation-form';
type Props = {
  access: PriceBookAccess;
  initial?: PriceVariant;
};
export function PriceSimulationForm({ access, initial }: Props): ReactNode {
  const variants = useSimulationVariants(access);
  const branches = branchOptions(access, 'read');
  const branchId =
    branches.find(({ value }) => value === access.currentBranch)?.value ?? branches[0]?.value ?? '';
  const [defaults] = useState(() => defaultSimulation(branchId, initial?.variantId ?? ''));
  const form = useForm<SimulationFields, unknown, z.output<typeof simulationForm>>({
    resolver: zodResolver(simulationForm),
    defaultValues: defaults,
  });
  const [input, setInput] = useState<SimulationRequest | undefined>(() => {
    const parsed = simulationForm.safeParse(defaults);
    return parsed.success ? simulationRequest(parsed.data) : undefined;
  });
  const result = usePriceSimulation(access, input);
  const submit = form.handleSubmit((fields) => {
    setInput(simulationRequest(fields));
  });
  return (
    <form
      className={styles.fields}
      id={SIMULATION_FORM_ID}
      noValidate
      onChange={(event) => {
        if (event.target instanceof HTMLInputElement && event.target.type === 'datetime-local') {
          setInput(undefined);
        }
      }}
      onSubmit={(event) => {
        if (!result.isFetching) {
          void submit(event);
        } else {
          event.preventDefault();
        }
      }}
    >
      <PriceSimulationFields
        access={access}
        form={form}
        variants={variants}
        initial={initial}
        clear={() => {
          setInput(undefined);
        }}
      />
      <PricePickerResults query={variants.query} count={variants.rows.length} />
      <PriceSimulationResults result={result} />
    </form>
  );
}
