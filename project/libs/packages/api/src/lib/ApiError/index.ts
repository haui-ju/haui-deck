import { isAxiosError, isCancel, type AxiosError } from 'axios';
import retryAfterOf from '@lib/retryAfterOf';

interface ApiErrorInit {
  message: string;
  status: number;
  body?: unknown;
  code?: string;
  method?: string;
  url?: string;
  isTimeout?: boolean;
  isNetwork?: boolean;
  isCanceled?: boolean;
  requestId?: string;
  retryAfter?: number;
  cause?: unknown;
}

/**
 * Error de una petición HTTP, igual para toda la app: `status` (0 si no hubo respuesta), el `body` que mandó el backend y banderas de qué pasó; `requestId` es el id de la petición (`createRequestId`) y `retryAfter` los milisegundos que pidió esperar el backend con `Retry-After`, si lo mandó.
 *
 * El mensaje es el del backend (`body.message`) si lo hay; el mensaje que ve el usuario lo decide la vista.
 *
 * @param init - `ApiErrorInit`. `message`, `status` y, si los hay, `body`, `code`, `method`, `url` y las banderas de qué pasó.
 *
 * @example
 * if (isApiError(error) && error.isClientError) showForm(error.body);
 */
export class ApiError<B = unknown> extends Error {
  readonly status: number;

  readonly body: B | undefined;

  readonly code: string | undefined;

  readonly method: string | undefined;

  readonly url: string | undefined;

  readonly isTimeout: boolean;

  readonly isNetwork: boolean;

  readonly isCanceled: boolean;

  readonly requestId: string | undefined;

  readonly retryAfter: number | undefined;

  constructor(init: ApiErrorInit) {
    super(init.message, { cause: init.cause });
    this.name = 'ApiError';
    this.status = init.status;
    this.body = init.body as B | undefined;
    this.code = init.code;
    this.method = init.method;
    this.url = init.url;
    this.isTimeout = init.isTimeout ?? false;
    this.isNetwork = init.isNetwork ?? false;
    this.isCanceled = init.isCanceled ?? false;
    this.requestId = init.requestId;
    this.retryAfter = init.retryAfter;
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

const messageOf = (body: unknown, fallback: string): string => {
  if (typeof body !== 'object' || body === null) return fallback;
  const { message } = body as { message?: unknown };
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.join(', ');
  return fallback;
};

const requestIdOf = (error: AxiosError): string | undefined => {
  const id = error.config?.headers?.get?.('X-Request-Id');
  if (typeof id === 'string') return id;
  return undefined;
};

/**
 * Convierte cualquier error (de axios o no) en un `ApiError`; si ya lo es, lo devuelve igual.
 *
 * @param error - `unknown`. Lo que lanzó la petición.
 *
 * @returns `ApiError`. El mismo error si ya lo era, o uno nuevo con `status`, `body` y banderas.
 *
 * @example
 * const apiError = toApiError(new Error('boom')); // apiError.status === 0
 */
export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;
  if (isCancel(error)) {
    return new ApiError({
      message: 'Petición cancelada',
      status: 0,
      isCanceled: true,
      cause: error,
    });
  }
  if (!isAxiosError(error)) {
    return new ApiError({ message: String(error), status: 0, cause: error });
  }
  const status = error.response?.status ?? 0;
  const body = error.response?.data;
  return new ApiError({
    message: messageOf(body, error.message),
    status,
    body,
    code: error.code,
    method: error.config?.method?.toUpperCase(),
    url: `${error.config?.baseURL ?? ''}${error.config?.url ?? ''}`,
    isTimeout: error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT',
    isNetwork: !error.response && error.code === 'ERR_NETWORK',
    isCanceled: error.code === 'ERR_CANCELED',
    requestId: requestIdOf(error),
    retryAfter: retryAfterOf(error.response?.headers?.['retry-after']) ?? undefined,
    cause: error,
  });
};
