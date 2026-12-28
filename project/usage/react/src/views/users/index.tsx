import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const UsersView: FC = () => {
  const t = useT('users');

  return (
    <section>
      <h2>{t('header.title')}</h2>
      <p>{t('header.welcome', { name: 'Fer' })}</p>
    </section>
  );
};

export default UsersView;
