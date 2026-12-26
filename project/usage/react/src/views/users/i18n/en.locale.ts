import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Users',
  'header.welcome': 'Hello, {name}',
} as const satisfies Translation<typeof es>;
