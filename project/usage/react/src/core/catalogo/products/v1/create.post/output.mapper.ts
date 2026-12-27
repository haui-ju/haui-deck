import { PRODUCT_STATUS_TO_API } from '../list.get/dictionary';
import type { CreateProductOutput, CreateProductOutputMapped } from './output.type';

/**
 * Arma el body del backend: el estado pasa a su valor del backend.
 *
 * @param output - `CreateProductOutput`. Los datos del producto en el front.
 *
 * @returns `CreateProductOutputMapped`. El body listo para el `POST`.
 *
 * @example
 * mapCreateProductOutput({ name: 'Mouse', price: 10, stock: 3, status: 'active' }); // status: 'ACTIVE'
 */
const mapCreateProductOutput = ({
  status,
  ...rest
}: CreateProductOutput): CreateProductOutputMapped => ({
  ...rest,
  status: status && PRODUCT_STATUS_TO_API[status],
});

export default mapCreateProductOutput;
