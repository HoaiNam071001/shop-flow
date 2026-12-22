import { zodResolver } from '@hookform/resolvers/zod';
import { KITCHEN_SETUP_CONFLICTS, type KitchenSetup, type Station } from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t, tf, type MessageKey } from '@/i18n';

import { conflictReason, writeErrorKey } from './setup-errors';
import {
  hasNoRule,
  stationDefaults,
  stationFormSchema,
  stationInput,
  type StationForm,
} from './station-form';
import type { SetupWrite } from './stations-api';
import { useSetupWrite } from './use-setup';
import type { StationsScreenState } from './use-stations-screen';

export type StationDialogProps = {
  state: StationsScreenState;
  setup: KitchenSetup;
  station?: Station;
  manage: boolean;
};

export type StationDialogState = {
  form: UseFormReturn<StationForm>;
  busy: boolean;
  message?: MessageKey;
  submit: (values: StationForm) => void;
  close: () => void;
  /** Forget the "no rule" warning once the routes change. */
  routesChanged: () => void;
};

function saveRequest(values: StationForm, station?: Station): SetupWrite {
  const input = stationInput(values);
  return station
    ? { kind: 'updateStation', id: station.id, input }
    : { kind: 'createStation', input };
}

/** A taken name goes next to the field; any other failure is a form message. */
function failure(error: unknown, form: UseFormReturn<StationForm>): MessageKey | undefined {
  if (conflictReason(error) === KITCHEN_SETUP_CONFLICTS.nameTaken) {
    form.setError('name', { message: t('stations.nameTaken') });
    return undefined;
  }
  return writeErrorKey(error);
}

function useStationForm(station?: Station): UseFormReturn<StationForm> {
  return useForm<StationForm>({
    resolver: zodResolver(stationFormSchema),
    mode: 'onBlur',
    defaultValues: stationDefaults(station),
  });
}

export function useStationDialog({
  state,
  setup,
  station,
  manage,
}: StationDialogProps): StationDialogState {
  const form = useStationForm(station);
  const write = useSetupWrite(state.caller);
  const [message, setMessage] = useState<MessageKey>();
  function close(): void {
    if (!write.isPending) {
      state.setStationDialog(undefined);
    }
  }
  function submit(values: StationForm): void {
    if (!manage || write.isPending) {
      return;
    }
    if (
      hasNoRule(values, station?.id === setup.defaultStationId) &&
      message !== 'stations.noRule'
    ) {
      setMessage('stations.noRule');
      return;
    }
    setMessage(undefined);
    write.mutate(saveRequest(values, station), {
      onSuccess: () => {
        state.say(tf('stations.saved', { name: values.name }));
        state.setStationDialog(undefined);
      },
      onError: (error) => {
        setMessage(failure(error, form));
      },
    });
  }
  return {
    form,
    busy: write.isPending,
    message,
    submit,
    close,
    routesChanged: () => {
      if (message === 'stations.noRule') {
        setMessage(undefined);
      }
    },
  };
}
