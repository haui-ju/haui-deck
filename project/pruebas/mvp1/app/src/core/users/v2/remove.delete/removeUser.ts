import { Api } from '../../../../lib/api';

/**
 * Elimina un usuario.
 *
 * @param id - `number`. Identificador del usuario.
 */
export const removeUser = (id: number) => Api.delete<void>(`/v2/users/${id}`);
