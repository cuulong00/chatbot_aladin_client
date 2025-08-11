import { supabase } from './supabase';
import { logger } from './logger';
import { getApiKey } from './api-key';

// Store original fetch
const originalFetch = global.fetch;

// Create an authenticated fetch interceptor
export function setupFetchInterceptor(apiUrl: string) {
  if (global.fetch !== originalFetch) {
    // Already intercepted
    return;
  }

  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.toString();
    
    // Only intercept requests to our LangGraph API
    if (url.startsWith(apiUrl)) {
      try {
        // Get fresh session for each request
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          logger.error("Failed to get session for intercepted request", { 
            error, 
            url 
          });
          // Don't block the request, let it fail naturally
        } else if (session?.access_token) {
          const headers = new Headers(init?.headers);
          
          // Add Supabase JWT to Authorization header
          headers.set('Authorization', `Bearer ${session.access_token}`);
          
          // Add API key if available
          const apiKey = getApiKey();
          if (apiKey) {
            headers.set('X-Api-Key', apiKey);
          }

          // Add content type if not set
          if (!headers.has('Content-Type') && init?.method !== 'GET') {
            headers.set('Content-Type', 'application/json');
          }

          logger.debug("Intercepted and authenticated request", {
            url,
            hasAuthHeader: headers.has('Authorization'),
            hasApiKey: headers.has('X-Api-Key'),
            method: init?.method || 'GET',
            userId: session.user?.id
          });

          // Override init with new headers
          init = {
            ...init,
            headers,
          };
        } else {
          logger.warn("No valid session for intercepted request", { url });
        }
      } catch (error) {
        logger.error("Error in fetch interceptor", { error, url });
        // Don't block the request, let it proceed
      }
    }
    
    // Call original fetch with possibly modified init
    return originalFetch(input, init);
  };

  logger.info("Fetch interceptor setup complete", { apiUrl });
}

// Function to restore original fetch (for cleanup)
export function restoreFetch() {
  global.fetch = originalFetch;
  logger.info("Fetch interceptor removed");
}
