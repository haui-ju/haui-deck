import { I18n } from '@haui-ju/i18n';
import { createRoot } from 'react-dom/client';
import App from './App';

I18n.configure({ locales: ['es', 'en'], main: 'es', detect: true, htmlLang: true });

void I18n.ready().then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(<App />)
);
