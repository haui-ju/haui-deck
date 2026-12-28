// Generado por /deck-front-i18n. No modificar.
import { loadScopes } from '@haui-ju/i18n';
import es_app from '@i18n-app/es.locale';
import es_billing_invoices from '@views/billing/invoices/i18n/es.locale';
import es_products from '@views/products/i18n/es.locale';
import es_users from '@views/users/i18n/es.locale';

const es = {
  '': es_app,
  'billing.invoices': es_billing_invoices,
  products: es_products,
  users: es_users,
};

export const loaders = {
  es,
  en: () =>
    loadScopes({
      '': () => import('@i18n-app/en.locale'),
      'billing.invoices': () => import('@views/billing/invoices/i18n/en.locale'),
      products: () => import('@views/products/i18n/en.locale'),
      users: () => import('@views/users/i18n/en.locale'),
    }),
  it: () =>
    loadScopes({
      '': () => import('@i18n-app/it.locale'),
      'billing.invoices': () => import('@views/billing/invoices/i18n/it.locale'),
      products: () => import('@views/products/i18n/it.locale'),
      users: () => import('@views/users/i18n/it.locale'),
    }),
  ja: () =>
    loadScopes({
      '': () => import('@i18n-app/ja.locale'),
      'billing.invoices': () => import('@views/billing/invoices/i18n/ja.locale'),
      products: () => import('@views/products/i18n/ja.locale'),
      users: () => import('@views/users/i18n/ja.locale'),
    }),
};

declare module '@haui-ju/i18n' {
  interface Register {
    scopes: typeof es;
    locale: 'es' | 'en' | 'it' | 'ja';
  }
}
