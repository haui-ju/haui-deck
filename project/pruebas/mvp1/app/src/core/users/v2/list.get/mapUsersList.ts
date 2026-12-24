import type { UsersListMapped, UsersListOutput } from './list.type';

const mapUsersList = (output: UsersListOutput): UsersListMapped => ({
  items: output.data.map(({ usuarioId, nombre, email, estado }) => ({
    id: usuarioId,
    name: nombre,
    email,
    active: estado === 'activo',
  })),
  total: output.totalCount,
});

export default mapUsersList;
