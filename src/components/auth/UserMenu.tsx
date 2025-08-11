'use client';

import React, { useState, useRef, useEffect } from 'react';
import { User, LogOut, Settings, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { useAuth } from '@/providers/Auth';
import { logger } from '@/lib/logger';

/**
 * User menu props
 */
export interface UserMenuProps {
  className?: string;
}

/**
 * User menu component for authenticated users
 */
export function UserMenu({ className }: UserMenuProps): React.ReactElement | null {
  const { user, signOut, isLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  /**
   * Handles clicking outside the menu
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  /**
   * Handles sign out
   */
  const handleSignOut = async () => {
    if (isSigningOut || isLoading || !user) return;

    setIsSigningOut(true);
    setIsOpen(false);

    try {
      logger.info('User initiated sign out', {
        component: 'UserMenu',
        action: 'handleSignOut',
        userId: user.id,
      });

      await signOut();

    } catch (error) {
      logger.error('Sign out failed in user menu', {
        component: 'UserMenu',
        action: 'handleSignOut',
        userId: user.id,
      }, error as Error);
    } finally {
      setIsSigningOut(false);
    }
  };

  /**
   * Gets user display name
   */
  const getDisplayName = (): string => {
    if (!user) return 'Guest';
    
    if (user.user_metadata?.full_name) {
      return user.user_metadata.full_name;
    }
    if (user.user_metadata?.name) {
      return user.user_metadata.name;
    }
    if (user.email) {
      return user.email.split('@')[0];
    }
    return 'User';
  };

  /**
   * Gets user avatar text
   */
  const getAvatarText = (): string => {
    const displayName = getDisplayName();
    return displayName.charAt(0).toUpperCase();
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 animate-pulse rounded-full bg-gray-200" />
        <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
      </div>
    );
  }

  // Don't render if no user
  if (!user) {
    return null;
  }

  return (
    <div className={`relative ${className || ''}`} ref={menuRef}>
      {/* User Menu Button */}
      <Button
        variant="ghost"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100"
        disabled={isSigningOut}
      >
        <Avatar className="h-8 w-8">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
            {getAvatarText()}
          </div>
        </Avatar>
        <span className="hidden text-sm font-medium md:block">
          {getDisplayName()}
        </span>
        <ChevronDown 
          className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
        />
      </Button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-md border bg-white shadow-lg">
          <div className="p-4 border-b">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
                  {getAvatarText()}
                </div>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {getDisplayName()}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user.email}
                </p>
              </div>
            </div>
          </div>

          <div className="p-2">
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 px-3 py-2 text-sm"
              onClick={() => {
                setIsOpen(false);
                // TODO: Implement profile navigation
                logger.info('Profile menu clicked', { userId: user.id });
              }}
            >
              <User className="h-4 w-4" />
              Profile
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start gap-2 px-3 py-2 text-sm"
              onClick={() => {
                setIsOpen(false);
                // TODO: Implement settings navigation
                logger.info('Settings menu clicked', { userId: user.id });
              }}
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>

            <div className="my-1 border-t" />

            <Button
              variant="ghost"
              className="w-full justify-start gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={handleSignOut}
              disabled={isSigningOut}
            >
              <LogOut className="h-4 w-4" />
              {isSigningOut ? 'Signing out...' : 'Sign out'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
