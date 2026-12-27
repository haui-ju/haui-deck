export const PLANTS_KEYS = {
  all: ['plants'] as const,
  byCompany: (companyId?: number) => [...PLANTS_KEYS.all, 'byCompany', companyId] as const,
};
