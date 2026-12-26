const PREFIX = 'roles';

export const ROLES_KEYS = {
  all: [PREFIX] as const,
  detail: (companyId: number, roleId: number) => [PREFIX, 'detail', companyId, roleId] as const,
};
