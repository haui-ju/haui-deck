import { createContext } from 'react';
import type { I18n } from '@lib/i18n';

export const I18nContext = createContext<I18n | null>(null);
