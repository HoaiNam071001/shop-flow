import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

import { AuthGate, AuthProvider } from '@/features/auth';
import { ThemeToggle } from '@/features/theme';

export function AppProviders({ children }: { children: ReactNode }): ReactNode {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AuthGate corner={<ThemeToggle />}>{children}</AuthGate>
      </AuthProvider>
    </QueryClientProvider>
  );
}
