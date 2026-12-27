const DEFINITIONS = {
  active: 'ACTIVE',
  draft: 'DRAFT',
  archived: 'ARCHIVED',
} as const;

export type ProductStatusKnown = keyof typeof DEFINITIONS;

export type ProductStatus = ProductStatusKnown | 'unknown';

export type ProductStatusApi = (typeof DEFINITIONS)[ProductStatusKnown];

export const PRODUCT_STATUS = {
  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {
    [K in ProductStatusKnown]: K;
  }),
  unknown: 'unknown',
} as const;

export const PRODUCT_STATUS_BY_API = Object.fromEntries(
  Object.entries(DEFINITIONS).map(([key, value]) => [value, key])
) as Record<ProductStatusApi, ProductStatusKnown>;

export const PRODUCT_STATUS_TO_API: Record<ProductStatusKnown, ProductStatusApi> = DEFINITIONS;
