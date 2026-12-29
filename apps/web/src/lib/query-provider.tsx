'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ApiRequestError } from './api-client';

const MAX_RETRIES = 2;

const isTemporary = (error: Error): boolean =>
  !(error instanceof ApiRequestError) || error.code === 'UNREACHABLE';

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => failures < MAX_RETRIES && isTemporary(error),
      },
    },
  });

export function QueryProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [client] = useState(createClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
