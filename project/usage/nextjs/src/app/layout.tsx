import { loadI18n } from '@haui-ju/i18n/next';
import { QueryProvider } from '@haui-ju/query/react';
import type { ReactNode } from 'react';
import I18nAppProvider from '@providers/I18nAppProvider';
import { i18nConfig } from '@i18n/config';

interface Props {
  children: ReactNode;
}

const RootLayout = async ({ children }: Props) => {
  const i18n = await loadI18n(i18nConfig);

  return (
    <html lang={i18n.locale} dir={i18n.dir} suppressHydrationWarning>
      <body>
        <I18nAppProvider {...i18n}>
          <QueryProvider>{children}</QueryProvider>
        </I18nAppProvider>
      </body>
    </html>
  );
};

export default RootLayout;
