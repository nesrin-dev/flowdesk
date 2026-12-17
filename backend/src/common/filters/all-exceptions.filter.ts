import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'TOO_MANY_REQUESTS',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const body = typeof raw === 'string' ? { message: raw } : (raw as Record<string, unknown>);

      const message =
        typeof body.message === 'string'
          ? body.message
          : Array.isArray(body.message)
            ? body.message.join('; ')
            : exception.message;

      response.status(status).json({
        statusCode: status,
        code: typeof body.code === 'string' ? body.code : (DEFAULT_CODES[status] ?? 'ERROR'),
        message,
        ...(Array.isArray(body.errors) ? { errors: body.errors } : {}),
      });
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      const name = exception instanceof Error ? exception.name : 'UnknownError';
      const code = (exception as { code?: unknown } | null)?.code;
      this.logger.error(`Unhandled ${name}${typeof code === 'string' ? ` (${code})` : ''}`);
    } else {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong',
    });
  }
}