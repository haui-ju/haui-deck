import { Api } from '../../../../lib/api';
import type { UserCreateInput } from './create.type';

/**
 * Crea un usuario.
 *
 * @param body - `UserCreateInput`. Datos del usuario.
 */
export const createUser = (body: UserCreateInput) => Api.post<void>('/v2/users', { body });
