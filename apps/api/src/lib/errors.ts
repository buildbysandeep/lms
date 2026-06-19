export class HttpError extends Error {
  constructor(public readonly statusCode: number, message: string, public readonly code?: string) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message: string, code?: string) => new HttpError(400, message, code);
export const unauthorized = (message = "Unauthorized") => new HttpError(401, message, "UNAUTHORIZED");
export const forbidden = (message = "Forbidden") => new HttpError(403, message, "FORBIDDEN");
export const notFound = (message = "Not found") => new HttpError(404, message, "NOT_FOUND");
export const conflict = (message = "Conflict") => new HttpError(409, message, "CONFLICT");
export const tooManyRequests = (message = "Too many requests") =>
  new HttpError(429, message, "RATE_LIMIT");
export const serviceUnavailable = (message: string, code = "SERVICE_UNAVAILABLE") =>
  new HttpError(503, message, code);
