import type { PlantStatusApi, PlantStatusKnown } from '../list.get/dictionary';

export interface UpdatePlantOutput {
  companyId: number;
  plantId: number;
  name: string;
  location: string;
  status: PlantStatusKnown;
}

export interface UpdatePlantOutputMapped {
  nombre: string;
  ubicacion: string;
  estado: PlantStatusApi;
}
