import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';

export const reply = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = {}
): Promise<AxiosResponse> => {
  const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(
    new AxiosError(`status ${status}`, 'ERR_BAD_RESPONSE', config, null, response)
  );
};

export const adapterOf = (
  fn: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>
): AxiosAdapter => fn as AxiosAdapter;
