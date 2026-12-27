import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export interface HttpInterceptor {
  request?: (
    config: InternalAxiosRequestConfig
  ) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;
  response?: (response: AxiosResponse) => AxiosResponse | Promise<AxiosResponse>;
  error?: (error: unknown, client: AxiosInstance) => unknown;
}

export type Retryable = InternalAxiosRequestConfig & { _retry?: boolean; _retryCount?: number };
