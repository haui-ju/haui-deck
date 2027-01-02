import { Broadcast } from '@haui-ju/web/broadcast-channel';

/** Carrito de la tienda, igual en todas las pestañas abiertas; vuelve a 0 al cerrarlas todas. */
export const cartState = Broadcast.in('shop').sharedState('cart', { items: 0 });

/** Suma un producto al carrito. */
export const addToCart = (): void => cartState.set(cart => ({ items: cart.items + 1 }));

/** Vacía el carrito en todas las pestañas. */
export const emptyCart = (): void => cartState.reset();
