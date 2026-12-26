// Generado por /deck-front-i18n. No modificar: las correcciones a mano se respetan.
import type { Translation } from '@lib/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Users',
  'header.name': 'Name',
  'header.create': 'Create user',
  'header.createError': 'Could not create the user',
  'list.loading': 'Loading users…',
  'list.loadError': 'Could not load the list',
  'list.inactive': ' (inactive)',
  'list.remove': 'Delete {name}',
  'list.previous': 'Previous',
  'list.next': 'Next',
  'list.page': 'Page {page} of {last}',
  'list.shown': 'Showing {count} of {total} users',
  'list.total': {
    '=0': 'No users',
    '=1': 'One user',
    '<=10': '{value} users',
    '>10': 'Many users ({value})',
  },
} as const satisfies Translation<typeof es>;
