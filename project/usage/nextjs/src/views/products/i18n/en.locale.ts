import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Products',
  'header.create': 'New product',
  'list.count': {
    '=0': 'No products',
    '=1': 'One product',
    other: '{value} products',
  },
  'list.removeConfirm': 'You are about to delete {name}. This cannot be undone.',
} as const satisfies Translation<typeof es>;
