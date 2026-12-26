'use client';

import { SWRConfig } from 'swr';

export default function SWRProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        // Keep data visible while refreshing in background (instant navigation)
        keepPreviousData: true,
        // Avoid aggressive refetch storms every time a user alt-tabs
        revalidateOnFocus: true,
        focusThrottleInterval: 60000,
        // Re-fetch when browser reconnects to internet
        revalidateOnReconnect: true,
        // Deduplicate identical requests within 30 seconds
        dedupingInterval: 30000,
        // Fail fast instead of endlessly retrying a slow endpoint
        errorRetryCount: 2,
        errorRetryInterval: 3000,
      }}
    >
      {children}
    </SWRConfig>
  );
}
