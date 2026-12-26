import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const UsersView: FC = () => {
  const t = useT();

  return (
    <section>
      <h2>{t('users.header.title')}</h2>
      <p>{t('users.header.welcome', { name: 'Fer' })}</p>
    </section>
  );
};

export default UsersView;
