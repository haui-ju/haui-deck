import type { UserDetailMapped, UserDetailOutput } from './detail.type';

const mapUserDetail = ({
  usuarioId,
  nombre,
  email,
  estado,
}: UserDetailOutput): UserDetailMapped => ({
  id: usuarioId,
  name: nombre,
  email,
  active: estado === 'activo',
});

export default mapUserDetail;
