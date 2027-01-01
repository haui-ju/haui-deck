import { loadI18n } from '@haui-ju/i18n/next';
import { I18nProvider } from '@haui-ju/i18n/next/client';
import { QueryProvider } from '@haui-ju/query/react';
import type { ReactNode } from 'react';
import SessionId from '@components/app/SessionId';
import { i18nConfig } from '@i18n/config';

interface Props {
  children: ReactNode;
}

const RootLayout = async ({ children }: Props) => {
  const i18n = await loadI18n(i18nConfig);

  return (
    <html lang={i18n.locale} dir={i18n.dir} suppressHydrationWarning>
      <body>
        <I18nProvider {...i18n}>
          <SessionId />
          <QueryProvider>{children}</QueryProvider>
        </I18nProvider>
      </body>
    </html>
  );
};

export default RootLayout;
