import { alternates, getT } from '@haui-ju/i18n/next';
import type { Metadata } from 'next';
import { i18nConfig } from '@i18n/config';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getT(i18nConfig, 'about');
  return { title: t('header.title'), alternates: await alternates(i18nConfig, '/about') };
};

const Page = async () => {
  const t = await getT(i18nConfig, 'about');

  return (
    <main>
      <h1>{t('header.title')}</h1>
      <p>{t('header.description')}</p>
    </main>
  );
};

export default Page;
