// Generado por /deck-front-i18n. No modificar: sync lo sobrescribe desde el idioma por defecto.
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
  'list.files': {
    '=0': 'No files',
    one: '{value} file',
    other: '{value} files',
  },
  'list.removeConfirm': 'You are about to delete {name}. This cannot be undone.',
  'cart.add': 'Add to cart',
  'cart.empty': 'Empty cart',
} as const satisfies Translation<typeof es>;
