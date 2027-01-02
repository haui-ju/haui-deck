import { createI18n } from '../../src';

const loaders = { es: { '': { title: 'Productos' } }, en: { '': { title: 'Products' } } };

export const i18n = createI18n({
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  broadcast: { in: 'no es una función' },
});
