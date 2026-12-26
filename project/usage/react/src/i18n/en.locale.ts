import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  title: 'i18n example',
  greeting: 'Hello, {name}',
} as const satisfies Translation<typeof es>;
