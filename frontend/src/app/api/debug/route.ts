import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/debug
 * Production diagnostic endpoint — shows effective environment variables
 * and tests backend connectivity. Remove after debugging is complete.
 */
export async function GET(request: NextRequest) {
    const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:4000';
    const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || '(not set)';
    const NEXTAUTH_URL = process.env.NEXTAUTH_URL || '(not set)';
    const NODE_ENV = process.env.NODE_ENV || '(not set)';

    // Try to ping backend (using AbortController for Node.js < 17.3 compatibility)
    let backendStatus = 'unreachable';
    let backendError = '';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetch(`${BACKEND_URL}/api/courses?page=1&limit=1`, {
            signal: controller.signal,
        });
        backendStatus = `HTTP ${res.status} ${res.statusText}`;
    } catch (e: any) {
        backendError = e.message;
        backendStatus = `FAILED: ${e.message}`;
    } finally {
        clearTimeout(timeoutId);
    }

    return NextResponse.json({
        env: {
            NODE_ENV,
            BACKEND_URL,
            NEXT_PUBLIC_API_URL,
            NEXTAUTH_URL,
        },
        backendConnectivity: {
            url: `${BACKEND_URL}/api/courses`,
            status: backendStatus,
            error: backendError || null,
        },
        timestamp: new Date().toISOString(),
    });
}
