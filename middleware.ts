import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { logger } from '@/lib/logger';

export async function middleware(req: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });
  
  const pathname = req.nextUrl.pathname;

  // Skip middleware for static files, API routes, and auth callback
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/logo.svg') ||
    pathname === '/auth/callback'
  ) {
    return response;
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      logger.error('Missing Supabase configuration in middleware', {
        hasUrl: !!supabaseUrl,
        hasAnonKey: !!supabaseAnonKey,
      });
      return response;
    }

    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          get(name: string) {
            return req.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            req.cookies.set({
              name,
              value,
              ...options,
            });
            response = NextResponse.next({
              request: {
                headers: req.headers,
              },
            });
            response.cookies.set({
              name,
              value,
              ...options,
            });
          },
          remove(name: string, options: CookieOptions) {
            req.cookies.set({
              name,
              value: '',
              ...options,
            });
            response = NextResponse.next({
              request: {
                headers: req.headers,
              },
            });
            response.cookies.set({
              name,
              value: '',
              ...options,
            });
          },
        },
      }
    );
    
    // Get current session
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      logger.error('Session validation error in middleware', {
        error: sessionError,
        pathname,
        userAgent: req.headers.get('user-agent'),
      });
    }

    // Log authentication status
    logger.debug('Middleware session check', {
      pathname,
      hasSession: !!session,
      userId: session?.user?.id,
      userAgent: req.headers.get('user-agent'),
    });

    // If no session and not on root page, redirect to home (which will show login)
    if (!session && pathname !== '/') {
      logger.info('Redirecting unauthenticated user', {
        from: pathname,
        to: '/',
        userAgent: req.headers.get('user-agent'),
      });
      
      return NextResponse.redirect(new URL('/', req.url));
    }

    return response;
  } catch (error) {
    logger.error('Middleware error', {
      error,
      pathname,
      message: error instanceof Error ? error.message : 'Unknown error',
      userAgent: req.headers.get('user-agent'),
    });

    // On error, allow the request to continue
    // The ProtectedRoute component will handle auth at the component level
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|logo.svg|public/).*)',
  ],
};
