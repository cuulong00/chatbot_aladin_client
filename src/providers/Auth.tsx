'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { authService, AuthCredentials, RegisterData, AuthResult } from '@/lib/auth';
import { logger } from '@/lib/logger';

/**
 * Authentication context state interface
 */
export interface AuthContextState {
  // User state
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Auth actions
  signIn: (credentials: AuthCredentials) => Promise<AuthResult>;
  signUp: (data: RegisterData) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;

  // Error state
  error: string | null;
  clearError: () => void;
}

/**
 * Auth context provider props
 */
export interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * Authentication context
 */
const AuthContext = createContext<AuthContextState | null>(null);

/**
 * Custom hook to use auth context
 */
export function useAuth(): AuthContextState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Authentication provider component
 */
export function AuthProvider({ children }: AuthProviderProps): React.ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = Boolean(user && session);

  /**
   * Clears any existing error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Updates auth state
   */
  const updateAuthState = useCallback((newUser: User | null, newSession: Session | null) => {
    setUser(newUser);
    setSession(newSession);
    
    logger.debug('Auth state updated', {
      component: 'AuthProvider',
      action: 'updateAuthState',
      hasUser: Boolean(newUser),
      hasSession: Boolean(newSession),
      userId: newUser?.id,
    });
  }, []);

  /**
   * Handles auth state changes from Supabase
   */
  const handleAuthChange = useCallback((event: AuthChangeEvent, newSession: Session | null) => {
    logger.info('Auth state change detected', {
      component: 'AuthProvider',
      action: 'handleAuthChange',
      event,
      hasSession: Boolean(newSession),
      userId: newSession?.user?.id,
    });

    updateAuthState(newSession?.user ?? null, newSession);

    // Clear any existing errors on successful auth changes
    if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
      clearError();
    }

    setIsLoading(false);
  }, [updateAuthState, clearError]);

  /**
   * Initializes auth state on mount
   */
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        logger.debug('Initializing auth state', {
          component: 'AuthProvider',
          action: 'initializeAuth',
        });

        // Get initial session
        const { session: initialSession, error: sessionError } = await authService.getCurrentSession();

        if (!mounted) return;

        if (sessionError) {
          logger.error('Failed to get initial session', {
            component: 'AuthProvider',
            action: 'initializeAuth',
          }, sessionError);
          setError('Failed to initialize authentication. Please refresh the page.');
          setIsLoading(false);
          return;
        }

        updateAuthState(initialSession?.user ?? null, initialSession);

        logger.info('Auth state initialized', {
          component: 'AuthProvider',
          action: 'initializeAuth',
          hasSession: Boolean(initialSession),
          userId: initialSession?.user?.id,
        });

      } catch (error) {
        if (!mounted) return;

        logger.error('Unexpected error during auth initialization', {
          component: 'AuthProvider',
          action: 'initializeAuth',
        }, error as Error);

        setError('An unexpected error occurred during initialization.');
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(handleAuthChange);

    // Initialize auth state
    initializeAuth();

    // Cleanup function
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [handleAuthChange, updateAuthState]);

  /**
   * Sign in handler
   */
  const signIn = useCallback(async (credentials: AuthCredentials): Promise<AuthResult> => {
    try {
      clearError();
      setIsLoading(true);

      const result = await authService.signIn(credentials);

      if (result.error) {
        setError(result.error.message);
        logger.warn('Sign in failed', {
          component: 'AuthProvider',
          action: 'signIn',
          errorType: result.error.type,
        });
      } else {
        logger.info('Sign in successful from provider', {
          component: 'AuthProvider',
          action: 'signIn',
          userId: result.user?.id,
        });
      }

      return result;

    } catch (error) {
      const errorMessage = 'An unexpected error occurred during sign in.';
      setError(errorMessage);
      
      logger.error('Unexpected sign in error', {
        component: 'AuthProvider',
        action: 'signIn',
      }, error as Error);

      return {
        user: null,
        session: null,
        error: new Error(errorMessage) as any,
      };
    } finally {
      setIsLoading(false);
    }
  }, [clearError]);

  /**
   * Sign up handler
   */
  const signUp = useCallback(async (data: RegisterData): Promise<AuthResult> => {
    try {
      clearError();
      setIsLoading(true);

      const result = await authService.signUp(data);

      if (result.error) {
        setError(result.error.message);
        logger.warn('Sign up failed', {
          component: 'AuthProvider',
          action: 'signUp',
          errorType: result.error.type,
        });
      } else {
        logger.info('Sign up successful from provider', {
          component: 'AuthProvider',
          action: 'signUp',
          userId: result.user?.id,
          needsConfirmation: !result.session,
        });
      }

      return result;

    } catch (error) {
      const errorMessage = 'An unexpected error occurred during sign up.';
      setError(errorMessage);
      
      logger.error('Unexpected sign up error', {
        component: 'AuthProvider',
        action: 'signUp',
      }, error as Error);

      return {
        user: null,
        session: null,
        error: new Error(errorMessage) as any,
      };
    } finally {
      setIsLoading(false);
    }
  }, [clearError]);

  /**
   * Sign out handler
   */
  const signOut = useCallback(async (): Promise<void> => {
    try {
      clearError();
      setIsLoading(true);

      const { error: signOutError } = await authService.signOut();

      if (signOutError) {
        setError(signOutError.message);
        logger.error('Sign out failed', {
          component: 'AuthProvider',
          action: 'signOut',
        }, signOutError);
      } else {
        // State will be updated by the auth change listener
        logger.info('Sign out successful from provider', {
          component: 'AuthProvider',
          action: 'signOut',
        });
      }

    } catch (error) {
      setError('An unexpected error occurred during sign out.');
      logger.error('Unexpected sign out error', {
        component: 'AuthProvider',
        action: 'signOut',
      }, error as Error);
    } finally {
      setIsLoading(false);
    }
  }, [clearError]);

  /**
   * Refresh session handler
   */
  const refreshSession = useCallback(async (): Promise<void> => {
    try {
      clearError();

      const { session: newSession, error: refreshError } = await authService.refreshSession();

      if (refreshError) {
        setError(refreshError.message);
        logger.error('Session refresh failed', {
          component: 'AuthProvider',
          action: 'refreshSession',
        }, refreshError);
      } else {
        // State will be updated by the auth change listener
        logger.info('Session refresh successful', {
          component: 'AuthProvider',
          action: 'refreshSession',
          userId: newSession?.user?.id,
        });
      }

    } catch (error) {
      setError('Failed to refresh session.');
      logger.error('Unexpected session refresh error', {
        component: 'AuthProvider',
        action: 'refreshSession',
      }, error as Error);
    }
  }, [clearError]);

  const contextValue: AuthContextState = {
    user,
    session,
    isLoading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    refreshSession,
    error,
    clearError,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
