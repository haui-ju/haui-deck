import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'nav.logout': 'Log out',
  'nav.language': 'Language',
} as const satisfies Translation<typeof es>;
