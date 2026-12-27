import { PRODUCT_STATUS, PRODUCT_STATUS_BY_API } from './dictionary';
import type { Product, ProductApi, ProductsInput, ProductsInputMapped } from './input.type';

/**
 * Traduce un producto del backend: el `status` pasa a clave del diccionario (`unknown` si no lo conocemos) y `createdAt` a `Date`.
 *
 * @param product - `ProductApi`. El producto con los nombres del backend.
 *
 * @returns `Product`. El producto del front.
 *
 * @example
 * mapProduct(raw); // { id: '…', status: 'active', createdAt: Date }
 */
export const mapProduct = (product: ProductApi): Product => ({
  ...product,
  status: PRODUCT_STATUS_BY_API[product.status] ?? PRODUCT_STATUS.unknown,
  createdAt: new Date(product.createdAt),
});

/**
 * Traduce la página de productos del backend.
 *
 * @param input - `ProductsInput`. Los productos y la paginación.
 *
 * @returns `ProductsInputMapped`. La misma página con los productos del front.
 *
 * @example
 * mapProductsInput(raw).items[0].status; // 'active'
 */
const mapProductsInput = ({ items, meta }: ProductsInput): ProductsInputMapped => ({
  items: items.map(mapProduct),
  meta,
});

export default mapProductsInput;
