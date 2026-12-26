import type { FC } from 'react';
import HeaderUsers from './components/HeaderUsers';
import MainContentUsers from './components/MainContentUsers';

const UsersView: FC = () => (
  <section>
    <HeaderUsers />
    <MainContentUsers />
  </section>
);

export default UsersView;
