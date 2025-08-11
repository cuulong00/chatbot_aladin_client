import { supabase } from './supabase';
import { logger } from './logger';

/**
 * HTTP response interface
 */
export interface HttpResponse<T = unknown> {
  data: T | null;
  error: Error | null;
  status: number;
}

/**
 * HTTP request options interface
 */
export interface HttpRequestOptions extends RequestInit {
  timeout?: number;
  skipAuth?: boolean;
}

/**
 * Network error class
 */
export class NetworkError extends Error {
  public readonly status: number;
  public readonly response?: Response;

  constructor(message: string, status: number, response?: Response) {
    super(message);
    this.name = 'NetworkError';
    this.status = status;
    this.response = response;
  }
}

/**
 * HTTP timeout error class
 */
export class TimeoutError extends Error {
  constructor(timeout: number) {
    super(`Request timed out after ${timeout}ms`);
    this.name = 'TimeoutError';
  }
}

/**
 * Production-grade HTTP client with automatic auth headers
 */
class HttpClient {
  private readonly baseURL: string;
  private readonly defaultTimeout: number = 30000; // 30 seconds

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || '';
    
    if (!this.baseURL) {
      logger.warn('NEXT_PUBLIC_API_URL not configured', { 
        component: 'httpClient',
        action: 'constructor' 
      });
    }
  }

  /**
   * Gets the current session and auth headers
   */
  private async getAuthHeaders(): Promise<Record<string, string>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.access_token) {
        return {
          'Authorization': `Bearer ${session.access_token}`,
        };
      }
      
      return {};
    } catch (error) {
      logger.error('Failed to get auth headers', { 
        component: 'httpClient',
        action: 'getAuthHeaders' 
      }, error as Error);
      return {};
    }
  }

  /**
   * Creates a request with timeout
   */
  private createRequestWithTimeout(
    input: RequestInfo | URL,
    options: HttpRequestOptions
  ): Promise<Response> {
    const timeout = options.timeout || this.defaultTimeout;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const requestOptions: RequestInit = {
      ...options,
      signal: controller.signal,
    };

    return fetch(input, requestOptions).finally(() => {
      clearTimeout(timeoutId);
    });
  }

  /**
   * Makes an HTTP request with automatic auth headers and error handling
   */
  private async makeRequest<T>(
    endpoint: string,
    options: HttpRequestOptions = {}
  ): Promise<HttpResponse<T>> {
    const startTime = Date.now();
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
    const method = options.method || 'GET';

    try {
      logger.debug(`HTTP ${method} request started`, { 
        component: 'httpClient',
        action: 'makeRequest',
        method,
        url: endpoint, // Log endpoint, not full URL to avoid exposing sensitive data
      });

      // Prepare headers
      const defaultHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };

      // Add auth headers if not skipped
      if (!options.skipAuth) {
        const authHeaders = await this.getAuthHeaders();
        Object.assign(defaultHeaders, authHeaders);
      }

      const headers = {
        ...defaultHeaders,
        ...options.headers,
      };

      // Make request with timeout
      const response = await this.createRequestWithTimeout(url, {
        ...options,
        headers,
      });

      const duration = Date.now() - startTime;

      // Log request completion
      logger.networkRequest(method, endpoint, response.status);

      // Handle non-ok responses
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        const error = new NetworkError(
          `HTTP ${response.status}: ${errorText}`,
          response.status,
          response
        );

        logger.error(`HTTP ${method} request failed`, {
          component: 'httpClient',
          action: 'makeRequest',
          method,
          url: endpoint,
          status: response.status,
          duration,
        }, error);

        return { data: null, error, status: response.status };
      }

      // Parse response
      let data: T | null = null;
      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        try {
          data = await response.json();
        } catch (parseError) {
          logger.error('Failed to parse JSON response', {
            component: 'httpClient',
            action: 'makeRequest',
            method,
            url: endpoint,
            duration,
          }, parseError as Error);

          return {
            data: null,
            error: new Error('Invalid JSON response'),
            status: response.status,
          };
        }
      } else if (contentType?.includes('text/')) {
        data = (await response.text()) as T;
      }

      logger.debug(`HTTP ${method} request completed successfully`, {
        component: 'httpClient',
        action: 'makeRequest',
        method,
        url: endpoint,
        status: response.status,
        duration,
      });

      return { data, error: null, status: response.status };

    } catch (error) {
      const duration = Date.now() - startTime;

      if (error instanceof Error && error.name === 'AbortError') {
        const timeoutError = new TimeoutError(options.timeout || this.defaultTimeout);
        logger.error(`HTTP ${method} request timed out`, {
          component: 'httpClient',
          action: 'makeRequest',
          method,
          url: endpoint,
          timeout: options.timeout || this.defaultTimeout,
          duration,
        }, timeoutError);

        return { data: null, error: timeoutError, status: 0 };
      }

      logger.error(`HTTP ${method} request failed with unexpected error`, {
        component: 'httpClient',
        action: 'makeRequest',
        method,
        url: endpoint,
        duration,
      }, error as Error);

      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error'),
        status: 0,
      };
    }
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<HttpResponse<T>> {
    return this.makeRequest<T>(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T>(
    endpoint: string,
    data?: unknown,
    options?: Omit<HttpRequestOptions, 'method'>
  ): Promise<HttpResponse<T>> {
    return this.makeRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PUT request
   */
  async put<T>(
    endpoint: string,
    data?: unknown,
    options?: Omit<HttpRequestOptions, 'method'>
  ): Promise<HttpResponse<T>> {
    return this.makeRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * DELETE request
   */
  async delete<T>(endpoint: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<HttpResponse<T>> {
    return this.makeRequest<T>(endpoint, { ...options, method: 'DELETE' });
  }

  /**
   * PATCH request
   */
  async patch<T>(
    endpoint: string,
    data?: unknown,
    options?: Omit<HttpRequestOptions, 'method'>
  ): Promise<HttpResponse<T>> {
    return this.makeRequest<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}

export const httpClient = new HttpClient();
