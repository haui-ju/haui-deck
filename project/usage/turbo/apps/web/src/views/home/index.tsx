import { getT } from '@haui-ju/i18n/next';
import type { FC } from 'react';
import CartActions from './components/CartActions';
import { i18nConfig } from '@i18n/config';

/**
 * Vista de inicio con el diccionario del ámbito `home`.
 */
const HomeView: FC = async () => {
  const t = await getT(i18nConfig, 'home');

  return (
    <main>
      <h1>{t('header.title')}</h1>
      <p>{t('header.description')}</p>
      <CartActions />
    </main>
  );
};

export default HomeView;
