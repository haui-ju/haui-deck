import type { HttpInterceptor } from './interceptor.type';

/**
 * Agrega la cabecera que salta la página de advertencia de ngrok cuando la URL base es de ngrok.
 *
 * @example
 * axiosFactory(ENDPOINT_CONFIG, { interceptors: [ngrokSkipBrowserWarning] });
 */
const ngrokSkipBrowserWarning: HttpInterceptor = {
  request: config => {
    if (config.baseURL?.includes('ngrok')) config.headers['ngrok-skip-browser-warning'] = 'true';
    return config;
  },
};

export default ngrokSkipBrowserWarning;
