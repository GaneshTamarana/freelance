import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const request = context.switchToHttp().getRequest();
    const { method, url, body, ip, headers } = request;
    const userAgent = headers['user-agent'] || '';
    const now = Date.now();

    // Sanitize body to remove sensitive fields
    const sanitizedBody = this.sanitize(body);

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const delay = Date.now() - now;
          const statusCode = response.statusCode || 200;
          const logMsg = `[${method}] ${url} - ${statusCode} - ${delay}ms | IP: ${ip} | UA: ${userAgent} | Body: ${JSON.stringify(sanitizedBody)}`;

          if (delay > 2000) {
            this.logger.warn(`⚠️ SLOW API DETECTED: ${logMsg}`);
          } else {
            this.logger.log(logMsg);
          }
        },
        error: (err) => {
          const delay = Date.now() - now;
          this.logger.error(
            `[${method}] ${url} - ${err.status || err.statusCode || 500} - ${delay}ms | IP: ${ip} | Error: ${err.message}`,
          );
        },
      }),
    );
  }

  private sanitize(data: any): any {
    if (!data || typeof data !== 'object') return data;

    const sensitiveFields = [
      'password',
      'token',
      'otp',
      'secret',
      'creditCard',
      'cvv',
      'email',
      'phoneNumber',
      'address',
      'aadhaar',
      'pan',
      'magicLinkToken',
    ];

    if (Array.isArray(data)) {
      return data.map((item) => this.sanitize(item));
    }

    const sanitized = { ...data };
    for (const key in sanitized) {
      if (
        sensitiveFields.some((f) => key.toLowerCase().includes(f.toLowerCase()))
      ) {
        sanitized[key] = '********';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = this.sanitize(sanitized[key]);
      }
    }
    return sanitized;
  }
}
