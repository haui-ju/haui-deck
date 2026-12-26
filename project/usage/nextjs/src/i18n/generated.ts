// Generado por /deck-front-i18n. No modificar.
import { loadScopes } from '@haui-ju/i18n';
import es_app from '@i18n-app/es.locale';
import es_products from '@views/products/i18n/es.locale';

const es = {
  '': es_app,
  products: es_products,
};

export const loaders = {
  es,
  en: () =>
    loadScopes({
      '': () => import('@i18n-app/en.locale'),
      products: () => import('@views/products/i18n/en.locale'),
    }),
};

declare module '@haui-ju/i18n' {
  interface Register {
    scopes: typeof es;
    locale: 'es' | 'en';
  }
}
