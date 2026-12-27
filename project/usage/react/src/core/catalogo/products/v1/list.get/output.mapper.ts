import { PRODUCT_STATUS_TO_API } from './dictionary';
import type { ProductsOutput, ProductsOutputMapped } from './output.type';

/**
 * Arma los parámetros de consulta del backend: el estado pasa a su valor del backend.
 *
 * @param output - `ProductsOutput`. Página, tamaño y estado del front.
 *
 * @returns `ProductsOutputMapped`. Los parámetros listos para la query.
 *
 * @example
 * mapProductsOutput({ status: 'active' }); // { status: 'ACTIVE' }
 */
const mapProductsOutput = ({ page, pageSize, status }: ProductsOutput): ProductsOutputMapped => ({
  page,
  pageSize,
  status: status && PRODUCT_STATUS_TO_API[status],
});

export default mapProductsOutput;
