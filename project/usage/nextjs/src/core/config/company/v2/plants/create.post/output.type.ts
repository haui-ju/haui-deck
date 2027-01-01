import type { PlantStatusApi, PlantStatusKnown } from '../list.get/dictionary';

export interface CreatePlantOutput {
  companyId: number;
  name: string;
  location: string;
  status: PlantStatusKnown;
}

export interface CreatePlantOutputMapped {
  nombre: string;
  ubicacion: string;
  estado: PlantStatusApi;
}
