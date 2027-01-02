import { alternates, getT } from '@haui-ju/i18n/next';
import type { Metadata } from 'next';
import { i18nConfig } from '@i18n/config';
import HomeView from '@views/home';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getT(i18nConfig, 'home');
  return { title: t('header.title'), alternates: await alternates(i18nConfig, '/') };
};

const Page = () => <HomeView />;

export default Page;
