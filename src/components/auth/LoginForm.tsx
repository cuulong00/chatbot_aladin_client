'use client';

import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/providers/Auth';
import { AuthCredentials, RegisterData } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { Eye, EyeOff, LogIn, UserPlus, AlertCircle } from 'lucide-react';

/**
 * Login form props
 */
export interface LoginFormProps {
  onSuccess?: () => void;
  className?: string;
}

/**
 * Form mode enum
 */
enum FormMode {
  SIGN_IN = 'signin',
  SIGN_UP = 'signup',
}

/**
 * Form validation errors
 */
interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  general?: string;
}

/**
 * Production-grade login form component
 */
export function LoginForm({ onSuccess, className }: LoginFormProps): React.ReactElement {
  const { signIn, signUp, isLoading, error: authError, clearError } = useAuth();

  // Form state
  const [mode, setMode] = useState<FormMode>(FormMode.SIGN_IN);
  const [email, setEmail] = useState('demo@gmail.com');
  const [password, setPassword] = useState('demo');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUp = mode === FormMode.SIGN_UP;

  /**
   * Clears all form errors
   */
  const clearFormErrors = useCallback(() => {
    setErrors({});
    clearError();
  }, [clearError]);

  /**
   * Validates email format
   */
  const validateEmail = (email: string): string | undefined => {
    if (!email.trim()) {
      return 'Email is required';
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address';
    }
    
    return undefined;
  };

  /**
   * Validates password strength
   */
  const validatePassword = (password: string): string | undefined => {
    if (!password) {
      return 'Password is required';
    }
    
    if (isSignUp) {
      if (password.length < 8) {
        return 'Password must be at least 8 characters long';
      }
      
      if (!/[A-Z]/.test(password)) {
        return 'Password must contain at least one uppercase letter';
      }
      
      if (!/[a-z]/.test(password)) {
        return 'Password must contain at least one lowercase letter';
      }
      
      if (!/\d/.test(password)) {
        return 'Password must contain at least one number';
      }
    }
    
    return undefined;
  };

  /**
   * Validates confirm password
   */
  const validateConfirmPassword = (confirmPassword: string, password: string): string | undefined => {
    if (!confirmPassword) {
      return 'Please confirm your password';
    }
    
    if (confirmPassword !== password) {
      return 'Passwords do not match';
    }
    
    return undefined;
  };

  /**
   * Validates the entire form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    const emailError = validateEmail(email);
    if (emailError) newErrors.email = emailError;

    const passwordError = validatePassword(password);
    if (passwordError) newErrors.password = passwordError;

    if (isSignUp) {
      const confirmPasswordError = validateConfirmPassword(confirmPassword, password);
      if (confirmPasswordError) newErrors.confirmPassword = confirmPasswordError;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handles form submission
   */
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting || isLoading) return;

    logger.debug(`Form submission started: ${mode}`, {
      component: 'LoginForm',
      action: 'handleSubmit',
      mode,
      email: email.replace(/(.{2}).*(@.*)/, '$1***$2'),
    });

    clearFormErrors();

    if (!validateForm()) {
      logger.debug('Form validation failed', {
        component: 'LoginForm',
        action: 'handleSubmit',
        mode,
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const registerData: RegisterData = {
          email: email.trim().toLowerCase(),
          password,
          confirmPassword,
        };

        const result = await signUp(registerData);

        if (result.error) {
          logger.warn('Sign up failed in form', {
            component: 'LoginForm',
            action: 'handleSubmit',
            mode,
            errorType: result.error.type,
          });
          return;
        }

        if (!result.session) {
          // Email confirmation required
          setErrors({
            general: 'Please check your email and click the confirmation link to complete registration.',
          });
          logger.info('Sign up successful, email confirmation required', {
            component: 'LoginForm',
            action: 'handleSubmit',
            mode,
          });
          return;
        }

      } else {
        const credentials: AuthCredentials = {
          email: email.trim().toLowerCase(),
          password,
        };

        const result = await signIn(credentials);

        if (result.error) {
          logger.warn('Sign in failed in form', {
            component: 'LoginForm',
            action: 'handleSubmit',
            mode,
            errorType: result.error.type,
          });
          return;
        }
      }

      logger.info(`${mode} successful in form`, {
        component: 'LoginForm',
        action: 'handleSubmit',
        mode,
      });

      onSuccess?.();

    } catch (error) {
      logger.error(`Unexpected error during ${mode}`, {
        component: 'LoginForm',
        action: 'handleSubmit',
        mode,
      }, error as Error);

      setErrors({
        general: 'An unexpected error occurred. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    mode,
    email,
    password,
    confirmPassword,
    isSignUp,
    isSubmitting,
    isLoading,
    signIn,
    signUp,
    onSuccess,
    clearFormErrors,
    validateForm,
  ]);

  /**
   * Handles mode change
   */
  const handleModeChange = useCallback((newMode: FormMode) => {
    if (isSubmitting || isLoading) return;

    setMode(newMode);
    clearFormErrors();
    
    // Reset form fields when switching modes
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);

    logger.debug('Form mode changed', {
      component: 'LoginForm',
      action: 'handleModeChange',
      newMode,
    });
  }, [isSubmitting, isLoading, clearFormErrors]);

  /**
   * Handles input changes with real-time validation
   */
  const handleInputChange = useCallback((field: keyof FormErrors, value: string) => {
    // Clear field-specific error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
    
    // Clear auth error when user makes changes
    if (authError) {
      clearError();
    }

    switch (field) {
      case 'email':
        setEmail(value);
        break;
      case 'password':
        setPassword(value);
        break;
      case 'confirmPassword':
        setConfirmPassword(value);
        break;
    }
  }, [errors, authError, clearError]);

  const hasErrors = Boolean(Object.values(errors).some(Boolean) || authError);
  const displayError = authError || errors.general;

  return (
    <Card className={`w-full max-w-md mx-auto p-6 ${className || ''}`}>
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isSignUp ? 'Create Account' : 'Welcome Back'}
        </h1>
        <p className="text-gray-600 mt-2">
          {isSignUp 
            ? 'Sign up to start using Agent Chat' 
            : 'Sign in to your account'
          }
        </p>
      </div>

      {displayError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-red-800 text-sm">{displayError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="email" className="text-sm font-medium text-gray-700">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            placeholder="Enter your email"
            disabled={isSubmitting || isLoading}
            className={`mt-1 ${errors.email ? 'border-red-500 focus:border-red-500' : ''}`}
            autoComplete="email"
            required
          />
          {errors.email && (
            <p className="text-red-600 text-sm mt-1">{errors.email}</p>
          )}
        </div>

        <div>
          <Label htmlFor="password" className="text-sm font-medium text-gray-700">
            Password
          </Label>
          <div className="relative mt-1">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder={isSignUp ? 'Create a strong password' : 'Enter your password'}
              disabled={isSubmitting || isLoading}
              className={`pr-10 ${errors.password ? 'border-red-500 focus:border-red-500' : ''}`}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isSubmitting || isLoading}
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4 text-gray-400" />
              ) : (
                <Eye className="h-4 w-4 text-gray-400" />
              )}
            </Button>
          </div>
          {errors.password && (
            <p className="text-red-600 text-sm mt-1">{errors.password}</p>
          )}
        </div>

        {isSignUp && (
          <div>
            <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
              Confirm Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                placeholder="Confirm your password"
                disabled={isSubmitting || isLoading}
                className={`pr-10 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500' : ''}`}
                autoComplete="new-password"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isSubmitting || isLoading}
                tabIndex={-1}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4 text-gray-400" />
                ) : (
                  <Eye className="h-4 w-4 text-gray-400" />
                )}
              </Button>
            </div>
            {errors.confirmPassword && (
              <p className="text-red-600 text-sm mt-1">{errors.confirmPassword}</p>
            )}
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting || isLoading || hasErrors}
        >
          {isSubmitting || isLoading ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              {isSignUp ? 'Creating Account...' : 'Signing In...'}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {isSignUp ? (
                <UserPlus className="h-4 w-4" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {isSignUp ? 'Create Account' : 'Sign In'}
            </div>
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <Button
            variant="link"
            className="p-0 h-auto font-medium text-blue-600 hover:text-blue-800"
            onClick={() => handleModeChange(isSignUp ? FormMode.SIGN_IN : FormMode.SIGN_UP)}
            disabled={isSubmitting || isLoading}
          >
            {isSignUp ? 'Sign in' : 'Sign up'}
          </Button>
        </p>
      </div>
    </Card>
  );
}
