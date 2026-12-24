import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Api } from '@lib/api';
import { I18n } from '@lib/i18n';

Api.configure({ baseUrl: 'http://localhost:8199' });

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

void I18n.ready().then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  )
);
