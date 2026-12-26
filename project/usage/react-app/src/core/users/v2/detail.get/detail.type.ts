export interface UserDetailOutput {
  usuarioId: number;
  nombre: string;
  email: string | null;
  estado: 'activo' | 'baja';
}

export interface UserDetailMapped {
  id: number;
  name: string;
  email: string | null;
  active: boolean;
}
