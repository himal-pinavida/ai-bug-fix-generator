/**
 * Stable machine-readable error codes emitted in `ErrorResponse.code` (see docs/api/openapi.yaml).
 */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'PAYLOAD_TOO_LARGE'
  | 'INVALID_JSON'
  | 'INTERNAL_SERVER_ERROR'
  | 'AI_PROVIDER_UNAVAILABLE';

/** One field-level validation problem. */
export interface ErrorDetail {
  /** Request field the problem refers to, e.g. `code_snippet`. */
  field: string;
  /** Human-readable description of the problem. */
  message: string;
}

/** The single public error envelope emitted for every non-2xx response. */
export interface ErrorResponse {
  /** HTTP status code, repeated in the body. */
  statusCode: number;
  /** HTTP reason phrase, e.g. `"Bad Request"`. */
  error: string;
  /** Stable error code; one of {@link ErrorCode} for the current API. */
  code: string;
  /** Safe, human-readable message. Never contains internals or provider output. */
  message: string;
  /** Equal to the `X-Correlation-Id` response header. */
  correlationId: string;
  /** Field-level details; present only for validation failures. */
  details?: ErrorDetail[];
}
