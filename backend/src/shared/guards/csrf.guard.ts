import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    // Skip CSRF validation for WebSocket or microservices contexts
    if (context.getType() !== 'http') {
      return true;
    }
    const request = context.switchToHttp().getRequest<FastifyRequest>();

    // 1. Skip CSRF check for safe methods (GET, HEAD, OPTIONS) or in non-production environments
    if (
      ['GET', 'HEAD', 'OPTIONS'].includes(request.method) ||
      process.env.NODE_ENV !== 'production'
    ) {
      return true;
    }

    // 2. Extract CSRF token from common headers
    const headerToken =
      request.headers['x-csrf-token'] ||
      request.headers['csrf-token'] ||
      request.headers['xsrf-token'];

    // 3. Extract CSRF token from cookies
    // Fastify-cookie or manual parsing
    const cookies = (request.headers.cookie || '').split(';').reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split('=');
        if (key) acc[key] = value;
        return acc;
      },
      {} as Record<string, string>,
    );

    const cookieToken = cookies['csrfToken'] || cookies['XSRF-TOKEN'];

    // 4. Validate presence
    if (!headerToken || !cookieToken) {
      throw new ForbiddenException('CSRF token missing');
    }

    // 5. Strict comparison (Double Submit Cookie pattern)
    // Note: In production, we should ideally use signed/encrypted tokens,
    // but strict equality between a non-httponly cookie and a header is the standard pattern.
    if (headerToken !== cookieToken) {
      throw new ForbiddenException('CSRF token mismatch');
    }

    return true;
  }
}
