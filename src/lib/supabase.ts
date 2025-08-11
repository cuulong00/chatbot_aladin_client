import { createClient } from '@supabase/supabase-js';

/**
 * Environment variables validation
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL environment variable. Please check your .env.local file.'
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable. Please check your .env.local file.'
  );
}

/**
 * Supabase client instance with production configuration
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Authentication error types for proper error handling
 */
export enum AuthErrorType {
  INVALID_CREDENTIALS = 'invalid_credentials',
  EMAIL_NOT_CONFIRMED = 'email_not_confirmed',
  SIGNUP_DISABLED = 'signup_disabled',
  WEAK_PASSWORD = 'weak_password',
  EMAIL_ALREADY_EXISTS = 'email_address_already_exists',
  RATE_LIMIT_EXCEEDED = 'rate_limit_exceeded',
  NETWORK_ERROR = 'network_error',
  UNKNOWN_ERROR = 'unknown_error',
}

/**
 * Custom error class for authentication errors
 */
export class AuthError extends Error {
  public readonly type: AuthErrorType;
  public readonly originalError?: unknown;

  constructor(type: AuthErrorType, message: string, originalError?: unknown) {
    super(message);
    this.name = 'AuthError';
    this.type = type;
    this.originalError = originalError;
  }
}

/**
 * Maps Supabase auth errors to our custom error types
 */
export function mapSupabaseAuthError(error: unknown): AuthError {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const errorMessage = (error as { message: string }).message.toLowerCase();
    
    if (errorMessage.includes('invalid credentials') || errorMessage.includes('invalid login')) {
      return new AuthError(
        AuthErrorType.INVALID_CREDENTIALS,
        'Invalid email or password. Please check your credentials and try again.',
        error
      );
    }
    
    if (errorMessage.includes('email not confirmed')) {
      return new AuthError(
        AuthErrorType.EMAIL_NOT_CONFIRMED,
        'Please check your email and click the confirmation link to activate your account.',
        error
      );
    }
    
    if (errorMessage.includes('signup is disabled')) {
      return new AuthError(
        AuthErrorType.SIGNUP_DISABLED,
        'Account registration is currently disabled. Please contact support.',
        error
      );
    }
    
    if (errorMessage.includes('password') && errorMessage.includes('weak')) {
      return new AuthError(
        AuthErrorType.WEAK_PASSWORD,
        'Password is too weak. Please use at least 8 characters with a mix of letters, numbers, and symbols.',
        error
      );
    }
    
    if (errorMessage.includes('already registered') || errorMessage.includes('already exists')) {
      return new AuthError(
        AuthErrorType.EMAIL_ALREADY_EXISTS,
        'An account with this email already exists. Please sign in instead.',
        error
      );
    }
    
    if (errorMessage.includes('rate limit') || errorMessage.includes('too many requests')) {
      return new AuthError(
        AuthErrorType.RATE_LIMIT_EXCEEDED,
        'Too many attempts. Please wait a few minutes before trying again.',
        error
      );
    }
    
    if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      return new AuthError(
        AuthErrorType.NETWORK_ERROR,
        'Network connection error. Please check your internet connection and try again.',
        error
      );
    }
  }
  
  return new AuthError(
    AuthErrorType.UNKNOWN_ERROR,
    'An unexpected error occurred. Please try again or contact support if the problem persists.',
    error
  );
}
