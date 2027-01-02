import { createStore } from 'zustand/vanilla';
import type { Locale } from '@typings/i18n.type';

/**
 * Store vanilla de zustand con el idioma activo de una instancia de `I18n`.
 *
 * @param initial - `Locale`. El idioma con el que arranca, antes de que `ready()` decida el definitivo.
 */
export const createLocaleStore = (initial: Locale) =>
  createStore<{ locale: Locale }>()(() => ({ locale: initial }));
