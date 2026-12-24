// Fout met een HTTP-statuscode die de API-laag rechtstreeks kan teruggeven.
export class HttpError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
