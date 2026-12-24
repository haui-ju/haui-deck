import type { FC } from 'react';
import Button from '@components/Button';
import { useGetUsersList, useRemoveUser } from '@core/users/v2';
import { useT } from '@hooks/useT';
import { useUsersView } from './hooks/useUsersView';
import { i18n } from './i18n';
import { useUsersViewStore } from './store/useUsersViewStore';

const PAGE_SIZE = 2;

/**
 * Lista paginada de usuarios con acción de eliminar.
 */
const MainContentUsers: FC = () => {
  useUsersView();
  const t = useT(i18n);
  const page = useUsersViewStore(state => state.page);
  const setPage = useUsersViewStore(state => state.setPage);
  const { data, isPending, isError } = useGetUsersList({ pnum: page, size: PAGE_SIZE });
  const removeUser = useRemoveUser();

  if (isPending) return <p>{t('loading')}</p>;
  if (isError) return <p role="alert">{t('loadError')}</p>;

  const lastPage = Math.ceil(data.total / PAGE_SIZE);

  return (
    <main>
      <p data-testid="total">{t('total', data.total)}</p>
      <p data-testid="shown">
        {t.rich(
          'shown',
          { count: data.items.length, total: data.total },
          { count: value => <strong>{value}</strong>, total: value => <strong>{value}</strong> }
        )}
      </p>
      <ul>
        {data.items.map(user => (
          <li key={user.id} data-testid="user-row">
            <span>{user.name}</span>
            {!user.active && <em>{t('inactive')}</em>}
            <Button loading={removeUser.isPending} onClick={() => removeUser.mutate(user.id)}>
              {t('remove', { name: user.name })}
            </Button>
          </li>
        ))}
      </ul>
      <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        {t('previous')}
      </Button>
      <span data-testid="page">{t('page', { page, last: lastPage })}</span>
      <Button disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
        {t('next')}
      </Button>
    </main>
  );
};

export default MainContentUsers;
