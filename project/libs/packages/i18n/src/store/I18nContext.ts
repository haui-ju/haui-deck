import { createContext } from 'react';
import type { I18nInstance } from '@typings/i18n.type';

export const I18nContext = createContext<I18nInstance | null>(null);
