import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import type { Request, Response } from "express";

import { ApiProblem } from "./api-problem";

const commonCodes: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: "BAD_REQUEST",
  [HttpStatus.UNAUTHORIZED]: "UNAUTHORIZED",
  [HttpStatus.FORBIDDEN]: "FORBIDDEN",
  [HttpStatus.NOT_FOUND]: "NOT_FOUND",
  [HttpStatus.INTERNAL_SERVER_ERROR]: "INTERNAL_ERROR",
};

@Catch()
export class ProblemDetailsFilter extends BaseExceptionFilter<unknown> {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  override catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();

    if (response.headersSent) {
      response.end();
      return;
    }

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : this.isHttpError(exception)
          ? exception.statusCode
          : HttpStatus.INTERNAL_SERVER_ERROR;
    const problem = exception instanceof ApiProblem ? exception : undefined;
    const code = problem?.code ?? commonCodes[status] ?? `HTTP_${status}`;
    const requestId = randomUUID();
    const request = http.getRequest<Request>();
    this.logger[status >= 500 ? "error" : "warn"]({
      requestId,
      status,
      code,
      method: request.method,
    });

    response
      .status(status)
      .type("application/problem+json")
      .json({
        type: problem?.type ?? "about:blank",
        title: problem?.message ?? STATUS_CODES[status] ?? "Request failed",
        status,
        code,
        requestId,
        ...(problem?.errors && { errors: problem.errors }),
      });
  }
}
