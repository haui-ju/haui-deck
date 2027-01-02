import { getT } from '@haui-ju/i18n/next';
import CartCount from '@components/app/CartCount';
import LocaleSwitch from '@components/app/LocaleSwitch';
import { i18nConfig } from '@i18n/config';
import HomeView from '@views/home';

const Page = async () => {
  const t = await getT(i18nConfig);

  return (
    <>
      <nav>
        <LocaleSwitch />
        <CartCount />
        <p data-testid="server-text">{t('nav.language')}</p>
      </nav>
      <HomeView />
    </>
  );
};

export default Page;
