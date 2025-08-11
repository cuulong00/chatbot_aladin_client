'use client';

import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, WifiOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { logger } from '@/lib/logger';
import { useAuth } from '@/providers/Auth';
import { supabase } from '@/lib/supabase';

interface ConnectionStatusProps {
  apiUrl: string;
  apiKey?: string;
  className?: string;
  compact?: boolean;
}

type ConnectionStatus = 'checking' | 'connected' | 'disconnected' | 'error';

export function ConnectionStatus({ apiUrl, apiKey, className, compact = false }: ConnectionStatusProps) {
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const checkConnection = async () => {
      setStatus('checking');
      
      try {
        logger.debug('Checking connection status', { apiUrl, userId: user?.id });
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        // Create headers with authentication
        const headers = new Headers();
        
        // Add Supabase JWT if user is authenticated
        if (user) {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (session?.access_token && !error) {
            headers.set('Authorization', `Bearer ${session.access_token}`);
          }
        }
        
        // Add API key if provided
        if (apiKey) {
          headers.set('X-Api-Key', apiKey);
        }
        
        const response = await fetch(`${apiUrl}/info`, {
          signal: controller.signal,
          method: 'GET',
          headers,
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          setStatus('connected');
          logger.debug('Connection check successful', { apiUrl, userId: user?.id });
        } else {
          setStatus('error');
          logger.warn('Connection check failed', { 
            apiUrl, 
            status: response.status,
            userId: user?.id
          });
        }
      } catch (error) {
        setStatus('disconnected');
        logger.warn('Connection check failed', { 
          apiUrl, 
          userId: user?.id,
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      } finally {
        setLastChecked(new Date());
        
        // Schedule next check in 30 seconds
        timeoutId = setTimeout(checkConnection, 30000);
      }
    };

    // Initial check
    checkConnection();

    // Cleanup timeout on unmount
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [apiUrl, apiKey, user?.id]);

  const getStatusConfig = () => {
    switch (status) {
      case 'connected':
        return {
          icon: CheckCircle,
          variant: 'default' as const,
          title: 'Connected',
          message: 'LangGraph server is online',
          color: 'text-green-600',
        };
      case 'disconnected':
        return {
          icon: WifiOff,
          variant: 'destructive' as const,
          title: 'Disconnected',
          message: 'Cannot connect to LangGraph server. Please check if the server is running.',
          color: 'text-red-600',
        };
      case 'error':
        return {
          icon: AlertCircle,
          variant: 'destructive' as const,
          title: 'Connection Error',
          message: 'Server responded with an error. Please check server logs.',
          color: 'text-red-600',
        };
      case 'checking':
      default:
        return {
          icon: AlertCircle,
          variant: 'default' as const,
          title: 'Checking...',
          message: 'Checking connection to LangGraph server...',
          color: 'text-gray-600',
        };
    }
  };

  const statusConfig = getStatusConfig();
  const Icon = statusConfig.icon;

  return (
    <Alert variant={statusConfig.variant} className={`${className} ${compact ? 'p-2' : ''}`}>
      <Icon className={`h-4 w-4 ${statusConfig.color}`} />
      <AlertDescription>
        {compact ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{statusConfig.title}</span>
            {lastChecked && (
              <span className="text-xs text-gray-500">
                {lastChecked.toLocaleTimeString()}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-medium">{statusConfig.title}</span>
              {lastChecked && (
                <span className="text-xs text-gray-500">
                  Last checked: {lastChecked.toLocaleTimeString()}
                </span>
              )}
            </div>
            <p className="text-sm">{statusConfig.message}</p>
            {apiUrl && (
              <p className="text-xs text-gray-500">
                Server: <code className="bg-gray-100 px-1 rounded">{apiUrl}</code>
              </p>
            )}
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
}
