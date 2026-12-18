"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiConnectionNotice } from "@/components/api-connection-notice";
import { apiRetryDelay, retryApiQuery } from "@/lib/query-result";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 5 * 60_000,
            retry: retryApiQuery,
            retryDelay: apiRetryDelay,
            refetchOnReconnect: true,
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={client}>
      <ApiConnectionNotice />
      {children}
    </QueryClientProvider>
  );
}
