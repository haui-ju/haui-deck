'use client';

import { useT } from '@haui-ju/i18n/react';
import { useSharedState } from '@haui-ju/web/broadcast-channel/react';
import type { FC } from 'react';
import { cartState } from '@broadcast-state/cartState';

/**
 * Cantidad de productos del carrito, la misma en todas las pestañas.
 */
const CartCount: FC = () => {
  const t = useT();
  const cart = useSharedState(cartState);

  return (
    <p>
      {t('nav.cart')}: <output data-testid="cart-count">{cart.items}</output>
    </p>
  );
};

export default CartCount;
