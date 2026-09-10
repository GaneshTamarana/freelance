import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      this.logger.error(
        `Non-HTTP Exception caught: ${exception instanceof Error ? exception.message : JSON.stringify(exception)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
      return;
    }

    // In certain situations `httpAdapter` might not be available in the
    // constructor method, thus we should resolve it here.
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();
    const request = ctx.getRequest();

    const httpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? (exception.getResponse() as any).message || exception.message
        : 'Internal server error';

    if (exception instanceof HttpException) {
      console.log('HttpException Response:', exception.getResponse());
    }


    const error =
      exception instanceof HttpException
        ? (exception.getResponse() as any).error || exception.name
        : 'InternalServerError';

    const traceId =
      request.headers['x-trace-id'] ||
      Math.random().toString(36).substring(2, 15);

    const responseBody = {
      success: false,
      statusCode: httpStatus,
      message: Array.isArray(message) ? message[0] : message,
      error: error,
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request),
      traceId,
    };

    // Log the error (excluding 404s to avoid log spam)
    if (httpStatus !== HttpStatus.NOT_FOUND) {
      this.logger.error(
        `Http Status: ${httpStatus}, Error: ${JSON.stringify(responseBody)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
  }
}
