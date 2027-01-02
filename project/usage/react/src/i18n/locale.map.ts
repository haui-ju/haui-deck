import { directionOf } from '@haui-ju/i18n';
import type { Direction, Locale } from '@haui-ju/i18n';

export const LOCALE_MAP: Record<Locale, { label: string; lang: string; dir: Direction }> = {
  es: { label: 'Español', lang: 'es', dir: directionOf('es') },
  en: { label: 'English', lang: 'en', dir: directionOf('en') },
  it: { label: 'Italiano', lang: 'it', dir: directionOf('it') },
  ja: { label: '日本語', lang: 'ja', dir: directionOf('ja') },
};
