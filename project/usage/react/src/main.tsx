import { I18nProvider } from '@haui-ju/i18n/react';
import { QueryProvider } from '@haui-ju/query/react';
import { createRoot } from 'react-dom/client';
import { i18n } from '@i18n/config';
import App from './App';

void i18n.ready().then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <I18nProvider i18n={i18n}>
      <QueryProvider>
        <App />
      </QueryProvider>
    </I18nProvider>
  )
);
