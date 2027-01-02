import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const NAMES = ['Café', 'Té'];

const MainContentProducts: FC = () => {
  const t = useT('products');

  return (
    <main>
      <p>{t('list.count', NAMES.length)}</p>
      <p data-testid="plural-files">{t('list.files', NAMES.length)}</p>
      <p>
        {t.rich(
          'list.removeConfirm',
          { name: NAMES[0] },
          { name: value => <strong>{value}</strong> }
        )}
      </p>
    </main>
  );
};

export default MainContentProducts;
