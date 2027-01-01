/**
 * Hace que escribir `document.cookie` lance un `SecurityError` (cookies bloqueadas o iframe sin acceso); devuelve cómo restaurarlo.
 */
export const blockCookies = (): (() => void) => {
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => '',
    set: () => {
      throw new DOMException('denied', 'SecurityError');
    },
  });
  return () => {
    Reflect.deleteProperty(document, 'cookie');
  };
};
