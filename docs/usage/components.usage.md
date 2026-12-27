# Componentes: una vista, una fase por archivo

Cómo se organiza una vista (o un componente) que lee datos. Parte de `useQueryFeedback` ([`core.usage.md`](core.usage.md), sección 5): el hook dice en qué fase está la consulta y la vista pinta cada fase con su propio componente.

Estado: **propuesta**. Lo decidido está en la tabla de la sección 5 (la estructura de archivos por fase ya se usa en `project/usage/react` y `nextjs`); lo que dice "Propuesto" falta confirmarlo.

## 1. La estructura

Cada fase es un archivo, junto al `index.tsx` de la vista:

```
views/plants/
  index.tsx        la vista: usa el hook y elige qué fase pinta
  loading.tsx      esqueleto de carga, idéntico a la vista ya cargada
  retrying.tsx     reintentando (usa el componente estándar)
  error.tsx        falló y se agotaron los reintentos (usa el componente estándar)
  empty.tsx        la misma UI de la vista, pero vacía
  DOMAIN.md
  dictionary.tsx
  i18n/ components/ hooks/ …
```

Un componente que no es una vista pero también lee datos (`components/app/ProductCard/`) sigue la misma regla en su propia carpeta.

Los cuatro nombres son fijos, igual que `service.ts` o `options.ts` en el core: el nombre del archivo dice la fase, no el del símbolo.

## 2. `index.tsx`: elige la fase

```tsx
import { useQueryFeedback } from '@haui-ju/query/react';
import { useGetPlants } from '@core/config/company/v2/plants';
import PlantsEmpty from './empty';
import PlantsError from './error';
import PlantsLoading from './loading';
import PlantsRetrying from './retrying';

const PlantsView: FC<Props> = ({ companyId }) => {
  const feedback = useQueryFeedback(useGetPlants({ companyId }));

  if (feedback.phase === 'loading') return <PlantsLoading />;
  if (feedback.phase === 'retrying') return <PlantsRetrying attempt={feedback.attempt} maxAttempts={feedback.maxAttempts} />;
  if (feedback.phase === 'error') return <PlantsError onRetry={feedback.retry} />;
  if (feedback.phase === 'empty') return <PlantsEmpty />;
  return <PlantsList rows={feedback.data} />;
};

export default PlantsView;
```

- El `index.tsx` no pinta fases: las delega. Con `feedback.phase === 'ready'` es donde está la vista de verdad.
- Los componentes de fase llevan el nombre de la vista (`PlantsLoading`, no `Loading`), y `PlantsError` no `Error`, que taparía el global.

## 3. Qué es cada archivo

| Archivo | Qué es | Regla |
| --- | --- | --- |
| `loading.tsx` | El esqueleto de carga de esta vista | **Idéntico** a la vista cargada: mismas alturas, columnas y márgenes, para que al llegar los datos no salte nada |
| `retrying.tsx` | Aviso de que sigue intentando | Usa el componente estándar de "reintentando" |
| `error.tsx` | Falló y se agotaron los reintentos | Usa el componente estándar de error, con el botón de reintentar (`feedback.retry`) |
| `empty.tsx` | No hay datos | La **misma UI** de la vista, pero vacía: cabecera y filtros siguen allí |

Los dos que no son estándar son de la vista (`loading` y `empty`), porque dependen de su diseño. Los dos estándar (`retrying` y `error`) se parecen en toda la app.

## 4. Componentes estándar

Todo proyecto debe tener un componente estándar para cada uno de estos dos. La librería no los exporta (ver `core.usage.md`, fila 47): los escribe el proyecto, con su sistema de diseño.

| Componente | Props | Lo usan |
| --- | --- | --- |
| `QueryRetrying` | `attempt`, `maxAttempts` | todos los `retrying.tsx` |
| `QueryError` | `onRetry`, `error?` | todos los `error.tsx` |

Vivirían en `components/feedback/` (Propuesto). Un ejemplo básico, que cada proyecto reemplaza por el suyo:

```tsx
// components/feedback/QueryError/index.tsx
const QueryError: FC<Props> = ({ onRetry }) => (
  <div role="alert">
    <p>No se pudo cargar.</p>
    <button type="button" onClick={onRetry}>Reintentar</button>
  </div>
);

export default QueryError;
```

```tsx
// views/plants/error.tsx
import QueryError from '@components/feedback/QueryError';

const PlantsError: FC<Props> = ({ onRetry }) => <QueryError onRetry={onRetry} />;

export default PlantsError;
```

Por qué la vista envuelve al estándar en vez de usarlo directo en el `index.tsx`: el archivo `error.tsx` existe siempre, y si una vista necesita un error distinto (un mensaje propio, otro botón) cambia solo ese archivo.

## 5. Para decidir

| # | Tema | Propuesta | Estado |
| --- | --- | --- | --- |
| 1 | Una fase por archivo (`loading`, `retrying`, `error`, `empty`) junto al `index.tsx` de la vista o del componente | Sí | Decidido |
| 2 | `loading.tsx` es un esqueleto idéntico a la vista cargada, sin saltos de interfaz | Sí | Decidido |
| 3 | `empty.tsx` es la misma UI de la vista, vacía | Sí | Decidido |
| 4 | Existen componentes estándar para `error` y para `retrying` | Sí | Decidido |
| 5 | Nombres y carpeta de los estándar: `QueryRetrying` y `QueryError` en `components/feedback/` | Propuesto | Pendiente |
| 6 | Los cuatro archivos existen siempre en una vista que usa `useQueryFeedback`, aunque alguno solo envuelva al estándar | Propuesto | Pendiente |
| 7 | Test de arquitectura: una carpeta que importa `useQueryFeedback` debe tener los cuatro archivos | Propuesto | Pendiente |
| 8 | Nombres de archivo fijos (la excepción a "el archivo se llama como su símbolo"), a escribir en `code-quality.md` | Propuesto | Pendiente |
| 9 | Vista con varias consultas a la vez: cómo se combinan las fases (hoy `useQueryFeedback` recibe una sola) | Sin diseñar | Abierto |
| 10 | Textos de los estándar: fijos o por i18n según el proyecto (no todos usan i18n) | Cada proyecto | Abierto |

## 6. Cambios de OpenSpec que saldrían

| Change | Contenido |
| --- | --- |
| `f4-components-usage` | Cerrar esta tabla y dejar este doc como referencia; ejemplo en `project/usage` |
| `f4-core-reglas` / reglas de componentes | `architecture.md` con los cuatro archivos de fase, y la excepción de nombres fijos en `code-quality.md` |
| `f4-view-skills` | Una skill de vistas que genere los cuatro archivos de fase al crear una vista |
