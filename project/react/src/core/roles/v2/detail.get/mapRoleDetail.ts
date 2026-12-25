import type { RoleDetailMapped, RoleDetailOutput } from './detail.type';

const mapRoleDetail = ({ rolId, companyId, nombre }: RoleDetailOutput): RoleDetailMapped => ({
  id: rolId,
  companyId,
  name: nombre,
});

export default mapRoleDetail;
