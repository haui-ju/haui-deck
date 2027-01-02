import type { FC, ReactNode } from 'react';
import type { I18nInstance } from '@typings/i18n.type';
import { I18nContext } from '@store/I18nContext';

interface Props {
  i18n: I18nInstance;
  children: ReactNode;
}

/**
 * Reparte la instancia de i18n a los `useT` y `useLocale` de su árbol.
 *
 * @param i18n - `I18nInstance`. La instancia creada con `createI18n`.
 */
const I18nProvider: FC<Props> = ({ i18n, children }) => (
  <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>
);

export default I18nProvider;
