import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

type HttpErrorBody = {
  statusCode?: number;
  error?: string;
  message?: string | string[];
  details?: unknown;
};

@Injectable()
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message = 'Ocurrió un error inesperado.';
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        message = body;
        error = exception.name;
      } else {
        const httpBody = body as HttpErrorBody;
        error = httpBody.error ?? exception.name;
        if (Array.isArray(httpBody.message)) {
          message = 'La solicitud contiene datos inválidos.';
          details = httpBody.details ?? httpBody.message;
        } else {
          message = httpBody.message ?? exception.message;
          details = httpBody.details;
        }
      }
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002'
    ) {
      statusCode = HttpStatus.CONFLICT;
      error = 'Conflict';
      message = 'Ya existe un registro con uno de los valores indicados.';
      details = { code: exception.code, meta: exception.meta };
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2025'
    ) {
      statusCode = HttpStatus.NOT_FOUND;
      error = 'Not Found';
      message = 'No se encontró el registro solicitado.';
      details = { code: exception.code };
    } else if (exception instanceof Error) {
      error = exception.name || error;
      message = exception.message || message;
      details = exception.stack;
    } else if (exception !== undefined && exception !== null) {
      details = String(exception);
    }

    const safe = (value: unknown): unknown => {
      if (typeof value === 'string') {
        return this.redactSecrets(value, this.sensitiveValues(request));
      }
      if (Array.isArray(value)) return value.map(safe);
      if (value && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value).map(([key, item]) => [key, safe(item)]),
        );
      }
      return value;
    };

    response.status(statusCode).json({
      statusCode,
      error,
      message: safe(message),
      ...(details === undefined ? {} : { details: safe(details) }),
    });
  }

  private sensitiveValues(request: Request): string[] {
    const authorization = request.header('authorization') ?? '';
    const bearer = authorization.replace(/^Bearer\s+/i, '');
    const values = [
      request.header('x-jwt-secret'),
      request.query.password,
      request.body?.password,
      request.body?.token,
      bearer,
    ];

    return values.filter(
      (value): value is string =>
        typeof value === 'string' && value.length > 0,
    );
  }

  private redactSecrets(value: string, secrets: string[]): string {
    return secrets.reduce(
      (sanitized, secret) => sanitized.split(secret).join('[REDACTED]'),
      value,
    );
  }
}
