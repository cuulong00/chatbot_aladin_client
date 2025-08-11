'use client';

import React from 'react';
import { useAuth } from '@/providers/Auth';
import { LoginForm } from './LoginForm';
import { logger } from '@/lib/logger';

/**
 * Protected route props
 */
export interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
  className?: string;
}

/**
 * Loading component for auth state
 */
function AuthLoading(): React.ReactElement {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

/**
 * Default unauthorized component
 */
function DefaultUnauthorized(): React.ReactElement {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <LoginForm onSuccess={() => {
          logger.info('User authenticated through protected route', {
            component: 'ProtectedRoute',
            action: 'onLoginSuccess',
          });
        }} />
      </div>
    </div>
  );
}

/**
 * Protected route component that requires authentication
 */
export function ProtectedRoute({
  children,
  fallback,
  requireAuth = true,
  className,
}: ProtectedRouteProps): React.ReactElement {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return <AuthLoading />;
  }

  // If authentication is not required, always show children
  if (!requireAuth) {
    return <div className={className}>{children}</div>;
  }

  // Check if user is authenticated
  if (!isAuthenticated || !user) {
    logger.debug('Access denied - user not authenticated', {
      component: 'ProtectedRoute',
      action: 'accessCheck',
      isAuthenticated,
      hasUser: Boolean(user),
    });

    return fallback ? <>{fallback}</> : <DefaultUnauthorized />;
  }

  logger.debug('Access granted - user authenticated', {
    component: 'ProtectedRoute',
    action: 'accessCheck',
    userId: user.id,
  });

  return <div className={className}>{children}</div>;
}

/**
 * HOC for protecting components
 */
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: Omit<ProtectedRouteProps, 'children'>
) {
  return function ProtectedComponent(props: P) {
    return (
      <ProtectedRoute {...options}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
}
