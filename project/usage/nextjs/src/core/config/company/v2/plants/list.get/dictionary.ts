const DEFINITIONS = {
  active: 1,
  inactive: 2,
  maintenance: 3,
} as const;

export type PlantStatusKnown = keyof typeof DEFINITIONS;

export type PlantStatus = PlantStatusKnown | 'unknown';

export type PlantStatusApi = (typeof DEFINITIONS)[PlantStatusKnown];

export const PLANT_STATUS = {
  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {
    [K in PlantStatusKnown]: K;
  }),
  unknown: 'unknown',
} as const;

export const PLANT_STATUS_BY_API = Object.fromEntries(
  Object.entries(DEFINITIONS).map(([key, value]) => [value, key])
) as Record<PlantStatusApi, PlantStatusKnown>;

export const PLANT_STATUS_TO_API: Record<PlantStatusKnown, PlantStatusApi> = DEFINITIONS;
