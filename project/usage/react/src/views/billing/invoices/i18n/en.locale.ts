import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Invoices',
  status: { paid: 'Paid', pending: 'Pending', other: 'Unknown' },
} as const satisfies Translation<typeof es>;
