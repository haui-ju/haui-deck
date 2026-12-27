import { createContext } from 'react';
import type { I18nInstance } from '@lib/i18n';

export const I18nContext = createContext<I18nInstance | null>(null);
