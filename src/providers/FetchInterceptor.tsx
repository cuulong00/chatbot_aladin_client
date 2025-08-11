'use client';

import { useEffect } from 'react';
import { setupFetchInterceptor } from '@/lib/fetch-interceptor';
import { logger } from '@/lib/logger';

export function FetchInterceptorProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:2024';
    
    try {
      setupFetchInterceptor(apiUrl);
      logger.info('Fetch interceptor initialized', { apiUrl });
    } catch (error) {
      logger.error('Failed to setup fetch interceptor', { error, apiUrl });
    }
  }, []);

  return <>{children}</>;
}
