// Generado por /deck-front-i18n. No modificar: sync lo sobrescribe desde el idioma por defecto.
import type { Translation } from '@haui-ju/i18n';
import type es from './es.locale';

export default {
  'header.title': '製品',
  'header.create': '新しい製品',
  'list.count': {
    '=0': '製品がありません',
    '=1': '製品 1 件',
    other: '製品 {value} 件',
  },
  'list.files': {
    '=0': 'ファイルなし',
    other: '{value} 個のファイル',
  },
  'list.removeConfirm': '{name} を削除しようとしています。この操作は元に戻せません。',
  'cart.add': 'カートに追加',
  'cart.empty': 'カートを空にする',
} as const satisfies Translation<typeof es>;
