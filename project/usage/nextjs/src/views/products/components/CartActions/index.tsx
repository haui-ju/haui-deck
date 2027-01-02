'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import { addToCart, emptyCart } from '@broadcast-state/cartState';

/**
 * Botones para agregar un producto al carrito y para vaciarlo.
 */
const CartActions: FC = () => {
  const t = useT('products');

  return (
    <div>
      <button type="button" data-testid="cart-add" onClick={addToCart}>
        {t('cart.add')}
      </button>
      <button type="button" data-testid="cart-empty" onClick={emptyCart}>
        {t('cart.empty')}
      </button>
    </div>
  );
};

export default CartActions;
