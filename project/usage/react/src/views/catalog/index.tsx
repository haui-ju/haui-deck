'use client';

import { useQueryFeedback } from '@haui-ju/query/react';
import type { FC } from 'react';
import { useCreateProduct, useGetProducts, useRemoveProduct } from '@core/catalogo/products/v1';

/**
 * Vista del catálogo: lista los productos del servicio `catalogo` (NestJS), crea uno y elimina el elegido.
 *
 * @example
 * <CatalogView />
 */
const CatalogView: FC = () => {
  const feedback = useQueryFeedback(useGetProducts({ pageSize: 50 }));
  const create = useCreateProduct();
  const remove = useRemoveProduct();

  if (feedback.phase === 'loading') return <p>Cargando catálogo…</p>;
  if (feedback.phase === 'retrying') return <p>Reintentando catálogo…</p>;
  if (feedback.phase === 'error')
    return (
      <button type="button" onClick={feedback.retry}>
        Reintentar catálogo
      </button>
    );

  return (
    <section aria-label="catalogo">
      <h2>Catálogo</h2>
      <button
        type="button"
        onClick={() =>
          create.mutate({ name: 'Producto nuevo', price: 10, stock: 1, status: 'active' })
        }
      >
        Crear producto
      </button>
      <ul>
        {feedback.data?.items.map(product => (
          <li key={product.id}>
            <span>{product.name}</span> <small>{product.status}</small>
            <button type="button" onClick={() => remove.mutate({ id: product.id })}>
              Eliminar {product.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default CatalogView;
