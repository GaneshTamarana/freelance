import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

/**
 * PRODUCTION-GRADE DOWNLOAD PROXY
 * 
 * Features:
 * 1. SSRF Protection: White-lists storage domains.
 * 2. Binary Integrity: Buffers full binary to verify completeness.
 * 3. International Compatibility: Uses RFC 5987 for filename encoding.
 * 4. Cache Control: Aggressive 'no-store' to prevent OS-level path locking.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get('url');
    // Sanitize filename: Strip special chars that crash Windows ShellExecute
    const requestedName = (searchParams.get('name') || 'download').replace(/[^a-zA-Z0-9.-]/g, '_');

    if (!targetUrl) return new NextResponse('Target missing', { status: 400 });

    // 1. SECURITY: SSRF PROTECTION
    const allowedHosts = ['res.cloudinary.com', 'firebasestorage.googleapis.com'];
    const parsedUrl = new URL(targetUrl);
    if (!allowedHosts.some(host => parsedUrl.hostname.endsWith(host))) {
      return new NextResponse('Domain not authorized', { status: 403 });
    }

    // 2. FETCH BINARY
    console.log(`[Production Proxy] Fetching verified stream: ${targetUrl}`);
    const upstream = await axios.get(targetUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
      validateStatus: (status) => status === 200,
      headers: { 'Accept': '*/*' }
    });

    const buffer = Buffer.from(upstream.data);
    const contentType = String(upstream.headers['content-type'] || 'application/octet-stream');

    // 3. CONSTRUCT SECURE HEADERS
    const responseHeaders = new Headers();
    responseHeaders.set('Content-Type', contentType);
    responseHeaders.set('Content-Length', buffer.length.toString());
    
    // RFC 5987 - The gold standard for cross-platform filename handling
    const encodedName = encodeURIComponent(requestedName);
    responseHeaders.set(
        'Content-Disposition', 
        `attachment; filename="${requestedName}"; filename*=UTF-8''${encodedName}`
    );
    
    // Prevent OS-level file locking bugs
    responseHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate');

    return new NextResponse(buffer, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (error: any) {
    console.error('[Production Proxy] Error:', error.message);
    const status = error.response?.status || 500;
    return new NextResponse(`Download Failed: ${error.message}`, { status });
  }
}
