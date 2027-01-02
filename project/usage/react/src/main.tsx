import '@web/broadcast-channel/config';
import { QueryProvider } from '@haui-ju/query/react';
import { createRoot } from 'react-dom/client';
import I18nAppProvider from '@providers/I18nAppProvider';
import { i18n } from '@i18n/config';
import App from './App';

void i18n.ready().then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <I18nAppProvider>
      <QueryProvider>
        <App />
      </QueryProvider>
    </I18nAppProvider>
  )
);
