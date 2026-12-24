import type { FC } from 'react';
import Button from '../../../../components/Button';
import { useGetUsersList, useRemoveUser } from '../../../../core/users/v2';
import { useUsersView } from '../../hooks/useUsersView';
import { useUsersViewStore } from '../../store/useUsersViewStore';

const PAGE_SIZE = 2;

/**
 * Lista paginada de usuarios con acción de eliminar.
 */
const MainContentUsers: FC = () => {
  useUsersView();
  const page = useUsersViewStore(state => state.page);
  const setPage = useUsersViewStore(state => state.setPage);
  const { data, isPending, isError } = useGetUsersList({ pnum: page, size: PAGE_SIZE });
  const removeUser = useRemoveUser();

  if (isPending) return <p>Cargando usuarios…</p>;
  if (isError) return <p role="alert">No se pudo cargar la lista</p>;

  const lastPage = Math.ceil(data.total / PAGE_SIZE);

  return (
    <main>
      <ul>
        {data.items.map(user => (
          <li key={user.id} data-testid="user-row">
            <span>{user.name}</span>
            {!user.active && <em> (baja)</em>}
            <Button loading={removeUser.isPending} onClick={() => removeUser.mutate(user.id)}>
              Eliminar {user.name}
            </Button>
          </li>
        ))}
      </ul>
      <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Anterior
      </Button>
      <span data-testid="page">
        Página {page} de {lastPage}
      </span>
      <Button disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
        Siguiente
      </Button>
    </main>
  );
};

export default MainContentUsers;
