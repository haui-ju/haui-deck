import { loadI18n, localeParams } from "@haui-ju/i18n/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Nav from "@components/app/Nav";
import I18nAppProvider from "@providers/I18nAppProvider";
import { i18nConfig } from "@i18n/config";

interface Props {
  children: ReactNode;
}

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:5193"),
};

export const generateStaticParams = () => localeParams(i18nConfig);

const RootLayout = async ({ children }: Props) => {
  const i18n = await loadI18n(i18nConfig);

  return (
    <html lang={i18n.locale} dir={i18n.dir}>
      <body>
        <I18nAppProvider {...i18n}>
          <Nav />
          {children}
        </I18nAppProvider>
      </body>
    </html>
  );
};

export default RootLayout;
