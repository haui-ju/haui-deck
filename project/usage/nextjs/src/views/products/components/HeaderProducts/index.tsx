'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const HeaderProducts: FC = () => {
  const t = useT();

  return (
    <header>
      <h2>{t('products.header.title')}</h2>
      <button type="button">{t('products.header.create')}</button>
    </header>
  );
};

export default HeaderProducts;
