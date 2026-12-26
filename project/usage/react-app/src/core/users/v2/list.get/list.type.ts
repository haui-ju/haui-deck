export interface UsersListInput {
  pnum: number;
  size: number;
}

export interface UsersListOutput {
  data: Array<{
    usuarioId: number;
    nombre: string;
    email: string | null;
    estado: 'activo' | 'baja';
  }>;
  totalCount: number;
}

export interface UsersListMapped {
  items: Array<{ id: number; name: string; email: string | null; active: boolean }>;
  total: number;
}
