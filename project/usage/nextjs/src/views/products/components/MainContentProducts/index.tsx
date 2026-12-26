'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const NAMES = ['Café', 'Té'];

const MainContentProducts: FC = () => {
  const t = useT();

  return (
    <main>
      <p>{t('products.list.count', NAMES.length)}</p>
      <p>
        {t.rich(
          'products.list.removeConfirm',
          { name: NAMES[0] },
          { name: value => <strong>{value}</strong> }
        )}
      </p>
    </main>
  );
};

export default MainContentProducts;
