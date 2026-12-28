'use client';

import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useState, type ComponentProps, type FC } from 'react';
import createQueryClient, { type CreateQueryClientConfig } from '@lib/createQueryClient';

type Props = Omit<ComponentProps<typeof QueryClientProvider>, 'client'> & {
  /** Cliente ya creado (Vite, con el cliente único del proyecto). Si se pasa, `config` se ignora. */
  client?: QueryClient;
  /** Opciones para el cliente que se crea cuando no hay `client`. */
  config?: CreateQueryClientConfig;
};

/**
 * `QueryClientProvider` del proyecto. Acepta sus mismas props.
 *
 * Con `client` usa ese; sin él crea uno por navegador con `config` (nunca uno global: en el servidor se compartiría entre peticiones). Las devtools no van aquí: se instalan aparte y se pasan como hijo.
 *
 * @param client - `QueryClient`. Cliente ya creado; si se pasa, `config` se ignora.
 * @param config - `CreateQueryClientConfig`. Opciones del cliente que se crea cuando no hay `client`.
 * @param children - `ReactNode`. La app. Las demás props son las de `QueryClientProvider`.
 *
 * @example
 * <QueryProvider config={{ onError: reportError }}>
 *   {children}
 *   <ReactQueryDevtools />
 * </QueryProvider>
 */
const QueryProvider: FC<Props> = ({ client, config, children, ...rest }) => {
  const [created] = useState(() => createQueryClient(config));
  return (
    <QueryClientProvider client={client ?? created} {...rest}>
      {children}
    </QueryClientProvider>
  );
};

export default QueryProvider;
