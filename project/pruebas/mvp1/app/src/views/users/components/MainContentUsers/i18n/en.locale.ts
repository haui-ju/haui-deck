// Generado por /deck-front-i18n. No modificar: las correcciones a mano se respetan.
import type { Translation } from '@lib/i18n';
import type es from './es.locale';

export default {
  loading: 'Loading users…',
  loadError: 'Could not load the list',
  inactive: ' (inactive)',
  remove: 'Delete {name}',
  previous: 'Previous',
  next: 'Next',
  page: 'Page {page} of {last}',
  shown: 'Showing {count} of {total} users',
  total: {
    '=0': 'No users',
    '=1': 'One user',
    '<=10': '{value} users',
    '>10': 'Many users ({value})',
  },
} as const satisfies Translation<typeof es>;
