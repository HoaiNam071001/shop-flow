import type { ReactNode } from 'react';

export type FloorNavigation = {
  changeBranch: (id: string) => void;
  signOut: () => void;
};

export type FloorFrame = (
  actions: ReactNode,
  content: ReactNode,
  navigation?: FloorNavigation,
) => ReactNode;
