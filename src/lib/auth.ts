import { User, Session, AuthResponse, AuthError as SupabaseAuthError } from '@supabase/supabase-js';
import { supabase, AuthError, AuthErrorType, mapSupabaseAuthError } from './supabase';
import { logger } from './logger';

/**
 * Authentication credentials interface
 */
export interface AuthCredentials {
  email: string;
  password: string;
}

/**
 * Registration data interface
 */
export interface RegisterData extends AuthCredentials {
  confirmPassword: string;
}

/**
 * Authentication result interface
 */
export interface AuthResult {
  user: User | null;
  session: Session | null;
  error: AuthError | null;
}

/**
 * Password validation rules
 */
const PASSWORD_RULES = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: false,
};

/**
 * Production-grade authentication service
 */
class AuthService {
  /**
   * Validates email format
   */
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validates password strength
   */
  private validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < PASSWORD_RULES.minLength) {
      errors.push(`Password must be at least ${PASSWORD_RULES.minLength} characters long`);
    }

    if (PASSWORD_RULES.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (PASSWORD_RULES.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (PASSWORD_RULES.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (PASSWORD_RULES.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates authentication credentials
   */
  private validateCredentials(credentials: AuthCredentials): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!credentials.email?.trim()) {
      errors.push('Email is required');
    } else if (!this.validateEmail(credentials.email)) {
      errors.push('Please enter a valid email address');
    }

    if (!credentials.password?.trim()) {
      errors.push('Password is required');
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates registration data
   */
  private validateRegistration(data: RegisterData): { isValid: boolean; errors: string[] } {
    const credentialValidation = this.validateCredentials(data);
    const errors = [...credentialValidation.errors];

    if (data.password && data.password !== data.confirmPassword) {
      errors.push('Passwords do not match');
    }

    if (data.password) {
      const passwordValidation = this.validatePassword(data.password);
      if (!passwordValidation.isValid) {
        errors.push(...passwordValidation.errors);
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Signs in a user with email and password
   */
  async signIn(credentials: AuthCredentials): Promise<AuthResult> {
    const startTime = Date.now();
    
    try {
      logger.debug('Sign in attempt started', { 
        component: 'auth', 
        action: 'signIn',
        email: credentials.email.replace(/(.{2}).*(@.*)/, '$1***$2')
      });

      // Validate credentials
      const validation = this.validateCredentials(credentials);
      if (!validation.isValid) {
        const error = new AuthError(
          AuthErrorType.INVALID_CREDENTIALS,
          validation.errors.join('. ')
        );
        
        logger.authAttempt('signIn', credentials.email, false, error);
        return { user: null, session: null, error };
      }

      // Attempt sign in
      const { data, error: supabaseError }: AuthResponse = await supabase.auth.signInWithPassword({
        email: credentials.email.trim().toLowerCase(),
        password: credentials.password,
      });

      const duration = Date.now() - startTime;

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.authAttempt('signIn', credentials.email, false, authError);
        logger.error('Sign in failed', { 
          component: 'auth', 
          action: 'signIn',
          duration,
          errorType: authError.type 
        }, authError);
        
        return { user: null, session: null, error: authError };
      }

      logger.authAttempt('signIn', credentials.email, true);
      logger.info('Sign in successful', { 
        component: 'auth', 
        action: 'signIn',
        userId: data.user?.id,
        duration 
      });

      return { user: data.user, session: data.session, error: null };

    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.authAttempt('signIn', credentials.email, false, authError);
      logger.error('Sign in unexpected error', { 
        component: 'auth', 
        action: 'signIn',
        duration: Date.now() - startTime 
      }, authError);
      
      return { user: null, session: null, error: authError };
    }
  }

  /**
   * Signs up a new user
   */
  async signUp(data: RegisterData): Promise<AuthResult> {
    const startTime = Date.now();
    
    try {
      logger.debug('Sign up attempt started', { 
        component: 'auth', 
        action: 'signUp',
        email: data.email.replace(/(.{2}).*(@.*)/, '$1***$2')
      });

      // Validate registration data
      const validation = this.validateRegistration(data);
      if (!validation.isValid) {
        const error = new AuthError(
          AuthErrorType.INVALID_CREDENTIALS,
          validation.errors.join('. ')
        );
        
        logger.authAttempt('signUp', data.email, false, error);
        return { user: null, session: null, error };
      }

      // Attempt sign up
      const { data: authData, error: supabaseError }: AuthResponse = await supabase.auth.signUp({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });

      const duration = Date.now() - startTime;

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.authAttempt('signUp', data.email, false, authError);
        logger.error('Sign up failed', { 
          component: 'auth', 
          action: 'signUp',
          duration,
          errorType: authError.type 
        }, authError);
        
        return { user: null, session: null, error: authError };
      }

      logger.authAttempt('signUp', data.email, true);
      logger.info('Sign up successful', { 
        component: 'auth', 
        action: 'signUp',
        userId: authData.user?.id,
        needsConfirmation: !authData.session,
        duration 
      });

      return { user: authData.user, session: authData.session, error: null };

    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.authAttempt('signUp', data.email, false, authError);
      logger.error('Sign up unexpected error', { 
        component: 'auth', 
        action: 'signUp',
        duration: Date.now() - startTime 
      }, authError);
      
      return { user: null, session: null, error: authError };
    }
  }

  /**
   * Signs out the current user
   */
  async signOut(): Promise<{ error: AuthError | null }> {
    const startTime = Date.now();
    
    try {
      logger.debug('Sign out attempt started', { component: 'auth', action: 'signOut' });

      const { error: supabaseError } = await supabase.auth.signOut();

      const duration = Date.now() - startTime;

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.error('Sign out failed', { 
          component: 'auth', 
          action: 'signOut',
          duration 
        }, authError);
        
        return { error: authError };
      }

      logger.info('Sign out successful', { 
        component: 'auth', 
        action: 'signOut',
        duration 
      });

      return { error: null };

    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.error('Sign out unexpected error', { 
        component: 'auth', 
        action: 'signOut',
        duration: Date.now() - startTime 
      }, authError);
      
      return { error: authError };
    }
  }

  /**
   * Gets the current session
   */
  async getCurrentSession(): Promise<{ session: Session | null; error: AuthError | null }> {
    try {
      const { data: { session }, error: supabaseError } = await supabase.auth.getSession();

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.error('Get session failed', { component: 'auth', action: 'getSession' }, authError);
        return { session: null, error: authError };
      }

      return { session, error: null };
    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.error('Get session unexpected error', { component: 'auth', action: 'getSession' }, authError);
      return { session: null, error: authError };
    }
  }

  /**
   * Gets the current user
   */
  async getCurrentUser(): Promise<{ user: User | null; error: AuthError | null }> {
    try {
      const { data: { user }, error: supabaseError } = await supabase.auth.getUser();

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.error('Get user failed', { component: 'auth', action: 'getUser' }, authError);
        return { user: null, error: authError };
      }

      return { user, error: null };
    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.error('Get user unexpected error', { component: 'auth', action: 'getUser' }, authError);
      return { user: null, error: authError };
    }
  }

  /**
   * Refreshes the current session
   */
  async refreshSession(): Promise<{ session: Session | null; error: AuthError | null }> {
    try {
      const { data: { session }, error: supabaseError } = await supabase.auth.refreshSession();

      if (supabaseError) {
        const authError = mapSupabaseAuthError(supabaseError);
        logger.error('Refresh session failed', { component: 'auth', action: 'refreshSession' }, authError);
        return { session: null, error: authError };
      }

      logger.info('Session refreshed successfully', { 
        component: 'auth', 
        action: 'refreshSession',
        userId: session?.user?.id 
      });

      return { session, error: null };
    } catch (error) {
      const authError = mapSupabaseAuthError(error);
      logger.error('Refresh session unexpected error', { component: 'auth', action: 'refreshSession' }, authError);
      return { session: null, error: authError };
    }
  }
}

export const authService = new AuthService();
