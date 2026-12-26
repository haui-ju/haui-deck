import { I18n } from '@haui-ju/i18n';
import es from './es.locale';

export const i18n = I18n.define(es, {
  en: () => import('./en.locale'),
});
