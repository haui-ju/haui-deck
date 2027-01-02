import type { FC } from 'react';
import CartActions from './components/CartActions';
import HeaderProducts from './components/HeaderProducts';
import MainContentProducts from './components/MainContentProducts';

const ProductsView: FC = () => (
  <section>
    <HeaderProducts />
    <CartActions />
    <MainContentProducts />
  </section>
);

export default ProductsView;
