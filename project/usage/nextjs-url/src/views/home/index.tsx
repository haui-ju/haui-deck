import { getT } from '@haui-ju/i18n/next';
import type { FC } from 'react';
import { i18nConfig } from '@i18n/config';
import CartActions from './components/CartActions';

/**
 * Vista de inicio con el diccionario del ámbito `home` y los botones del carrito.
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
