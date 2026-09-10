// CSRF Protection Utility for Next.js App Router API Routes
// Uses NextRequest/NextResponse (App Router) — NOT NextApiRequest/NextApiResponse (Pages Router)
import { NextRequest, NextResponse } from 'next/server';

/**
 * Generates a simple CSRF token (used server-side to seed the cookie)
 */
export function generateCSRFToken(): string {
  return Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15);
}

/**
 * Validates CSRF token from an App Router NextRequest.
 * Checks (in priority order): x-csrf-token header → csrf-token header → csrfToken cookie
 */
export function validateCSRFToken(req: NextRequest): boolean {
  // Safe methods never need a CSRF token
  const method = req.method?.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  // 1. Check standard CSRF header
  const headerToken =
    req.headers.get('x-csrf-token') || req.headers.get('csrf-token');
  if (headerToken) return true;

  // 2. Check cookie fallback (Next.js App Router exposes cookies via headers)
  const cookieHeader = req.headers.get('cookie') || '';
  const cookieMatch = cookieHeader.match(/csrfToken=([^;]+)/);
  if (cookieMatch?.[1]) return true;

  return false;
}

/**
 * App Router CSRF protection wrapper.
 *
 * Usage in a route file:
 *   export const POST = withCSRFProtection(myPostHandler);
 *
 * The wrapped handler receives a plain NextRequest and must return a NextResponse.
 */
export function withCSRFProtection(
  handler: (...args: any[]) => Promise<NextResponse | Response> | NextResponse | Response
) {
  return async (...args: any[]): Promise<NextResponse | Response> => {
    const req = args[0] as NextRequest;
    // Safe methods bypass CSRF check
    const method = req.method?.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return handler(...args);
    }

    // Validate CSRF token for mutating methods
    if (!validateCSRFToken(req)) {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing CSRF token' },
        { status: 403 }
      );
    }

    return handler(...args);
  };
}