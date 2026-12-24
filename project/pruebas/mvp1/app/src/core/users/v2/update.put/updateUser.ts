import { Api } from '../../../../lib/api';
import type { UserUpdateInput } from './update.type';

/**
 * Actualiza un usuario.
 *
 * @param id - `number`. Identificador del usuario.
 * @param body - `UserUpdateInput`. Datos nuevos.
 */
export const updateUser = (id: number, body: UserUpdateInput) =>
  Api.put<void>(`/v2/users/${id}`, { body });
