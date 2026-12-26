import type { FC } from 'react';
import HeaderProducts from './components/HeaderProducts';
import MainContentProducts from './components/MainContentProducts';

const ProductsView: FC = () => (
  <section>
    <HeaderProducts />
    <MainContentProducts />
  </section>
);

export default ProductsView;
