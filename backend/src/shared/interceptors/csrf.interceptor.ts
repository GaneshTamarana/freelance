import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes } from 'crypto';

@Injectable()
export class CsrfInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const http = context.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const response = http.getResponse<FastifyReply>();

    // Only set CSRF cookie on safe methods (GET) if it doesn't exist
    if (request.method === 'GET') {
      const cookies = (request.headers.cookie || '').split(';').reduce(
        (acc, cookie) => {
          const [key, value] = cookie.trim().split('=');
          if (key) acc[key] = value || '';
          return acc;
        },
        {} as Record<string, string>,
      );

      if (!cookies['csrfToken']) {
        const newToken = randomBytes(32).toString('hex');
        const isProd = process.env.NODE_ENV === 'production';

        // Set cookie with strict attributes
        // Path=/ ensures it's available everywhere
        // SameSite=Lax for the token cookie (so it can be read by the frontend)
        // Secure=true in production
        let cookieString = `csrfToken=${newToken}; Path=/; SameSite=Lax; Max-Age=86400`;
        if (isProd) {
          cookieString += '; Secure';
        }

        response.header('Set-Cookie', cookieString);
      }
    }

    return next.handle();
  }
}
