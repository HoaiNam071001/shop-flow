import { Alert, Button } from '@shopflow/ui';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { FloorEditorSession } from './FloorEditorSession';
import { FloorToolbar } from './FloorToolbar';
import { floorQueryKey, getFloor, type FloorCaller } from './floor-editor-api';
import type { FloorFrame, FloorNavigation } from './floor-editor-frame';

type Props = FloorCaller & { manage: boolean; frame: FloorFrame; navigation: FloorNavigation };

export function FloorEditorScreen({ manage, frame, navigation, ...caller }: Props): ReactNode {
  const floor = useQuery({
    queryKey: floorQueryKey(caller),
    queryFn: ({ signal }) => getFloor(caller, signal),
    retry: false,
  });
  if (floor.isPending) {
    return frame(<FloorToolbar disabled />, <p role="status">{t('loading')}</p>);
  }
  if (!floor.data) {
    return frame(
      <FloorToolbar disabled />,
      <Alert tone="danger">
        {t('floor.loadError')}
        <Button
          size="sm"
          variant="secondary"
          disabled={floor.isFetching}
          onClick={() => {
            void floor.refetch();
          }}
        >
          {t('error.retry')}
        </Button>
      </Alert>,
    );
  }
  return (
    <FloorEditorSession
      key={caller.branchId}
      {...{ caller, frame, navigation, manage }}
      view={floor.data}
      reload={async () => {
        const result = await floor.refetch();
        return result.isSuccess ? result.data : undefined;
      }}
    />
  );
}
