import type { PlantStatus, PlantStatusApi } from './dictionary';

export interface PlantsInput {
  success: boolean;
  message: string;
  statusCode: number;
  data: Array<{ plantaId: number; nombre: string; ubicacion: string; estado: PlantStatusApi }>;
}

export interface Plant {
  id: number;
  name: string;
  location: string;
  status: PlantStatus;
}

export type PlantsInputMapped = Plant[];
