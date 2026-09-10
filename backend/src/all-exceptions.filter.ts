import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    try {
      const ctx = host.switchToHttp();
      const response = ctx.getResponse();
      const request = ctx.getRequest();

      const status =
        exception instanceof HttpException
          ? exception.getStatus()
          : HttpStatus.INTERNAL_SERVER_ERROR;

      const responseObj = exception instanceof HttpException ? exception.getResponse() : null;
      const message =
        responseObj && typeof responseObj === 'object' && (responseObj as any).message
          ? (responseObj as any).message
          : exception instanceof Error
          ? exception.message
          : 'Internal server error';

      console.error(`\n=== 🚨 EXCEPTION CAUGHT (${status}) 🚨 ===`);
      console.error(`URL: ${request?.url}`);
      console.error(`Method: ${request?.method}`);
      if (exception instanceof Error) {
        console.error(`Message: ${exception.message}`);
        console.error(`Stack: ${exception.stack}`);
      } else {
        console.error(`Exception Payload:`, exception);
      }
      console.error(`=====================================\n`);

      const responseBody = {
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request?.url || '',
        message: Array.isArray(message) ? message[0] : message,
      };

      if (response && typeof response.status === 'function') {
        response.status(status).send(responseBody);
      } else if (response && typeof response.code === 'function') {
        response.code(status).send(responseBody);
      }
    } catch (err) {
      console.error('CRITICAL: Error inside AllExceptionsFilter:', err);
    }
  }
}
