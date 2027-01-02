// Generado por /deck-front-i18n. No modificar: sync lo sobrescribe desde el idioma por defecto.
import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Prodotti',
  'header.create': 'Nuovo prodotto',
  'list.count': {
    '=0': 'Nessun prodotto',
    '=1': 'Un prodotto',
    other: '{value} prodotti',
  },
  'list.files': {
    '=0': 'Nessun file',
    one: '{value} file',
    many: '{value} di file',
    other: '{value} file',
  },
  'list.removeConfirm': 'Stai per eliminare {name}. L\'operazione non può essere annullata.',
  'cart.add': 'Aggiungi al carrello',
  'cart.empty': 'Svuota il carrello',
} as const satisfies Translation<typeof es>;
