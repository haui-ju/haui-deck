// Generado por /deck-front-i18n. No modificar.
import { loadScopes } from '@haui-ju/i18n';
import es_app from '@i18n-app/es.locale';
import es_about from '@views/about/i18n/es.locale';
import es_home from '@views/home/i18n/es.locale';

const es = {
  '': es_app,
  about: es_about,
  home: es_home,
};

export const loaders = {
  es,
  en: () => import('./bundles/en.bundle').then((module) => loadScopes(module.default)),
};

declare module '@haui-ju/i18n' {
  interface Register {
    scopes: typeof es;
    locale: 'es' | 'en';
  }
}
