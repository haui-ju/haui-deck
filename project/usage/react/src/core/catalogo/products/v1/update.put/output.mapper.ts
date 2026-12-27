import mapCreateProductOutput from '../create.post/output.mapper';
import type { UpdateProductOutput, UpdateProductOutputMapped } from './output.type';

/**
 * Arma el body del backend (sin el `id`, que va en el path).
 *
 * @param output - `UpdateProductOutput`. El producto completo en el front.
 *
 * @returns `UpdateProductOutputMapped`. El body listo para el `PUT`.
 *
 * @example
 * mapUpdateProductOutput({ id, name: 'Mouse', price: 10, stock: 3 }); // sin id
 */
const mapUpdateProductOutput = ({
  id: _id,
  ...rest
}: UpdateProductOutput): UpdateProductOutputMapped => mapCreateProductOutput(rest);

export default mapUpdateProductOutput;
