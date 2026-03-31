import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Request, Response } from "express";

export type ErrorResponse = {
  success: false;
  error: string;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  public catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const error = this.resolveErrorMessage(exception);
    this.logger.error(`[${request.method}] ${request.url} -> ${status}: ${error}`);
    const body: ErrorResponse = { success: false, error };
    response.status(status).json(body);
  }

  private resolveErrorMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();

      if (typeof response === "string") {
        return response;
      }

      if (typeof response === "object" && response !== null) {
        const asRecord = response as Record<string, unknown>;
        if (Array.isArray(asRecord["message"])) {
          return (asRecord["message"] as string[]).join(", ");
        }
        if (typeof asRecord["message"] === "string") {
          return asRecord["message"];
        }
      }
    }

    if (exception instanceof Error) {
      return exception.message;
    }

    return "Internal server error";
  }
}
