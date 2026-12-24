---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Arquitectura del frontend

## Layout

Proyecto de una app:

```
src/
  views/<feature>/     pantallas
  core/                reflejo del backend (services, queries, tipos, mappers)
  components/          genéricos: reciben props, no conocen stores ni core
  components/app/<X>/  de la app: se usan en más de una vista; pueden tener hooks, store y core
  hooks/               hooks reutilizables usados por 2 o más vistas
  lib/<nombre>/        cajas negras (clases estáticas)
  store/               estado global
```

Monorepo: la misma separación repartida en `apps/*` (views) y `packages/{common,ui,styles}` (`core`+`lib`+`store` en `common`, `components` en `ui`). Subpaths en `exports`; nada nuevo solo en el barrel raíz.

### Quién importa de quién

| Capa | Puede importar de |
| --- | --- |
| `lib` | `lib` y paquetes |
| `hooks` (globales) | `hooks`, `lib`, `store` |
| `components` (genéricos) | `components`, `lib` |
| `components/app` | `components/app`, `components`, `lib`, `store`, `core` |
| `store` | `store`, `lib` |
| `core` | `core`, `lib`, `store` |
| `views` | todo lo anterior y su propia carpeta |

`components` (genéricos) nunca importa de `components/app`.

Nadie importa por ruta relativa de otro paquete. Una `lib` se importa por su `index`, nunca un archivo interno.

## Tipos de componente

**Contrato general: todo componente es una caja negra.** El padre solo conoce sus props de entrada y lo que pinta o devuelve por callbacks. Que por dentro use hooks, queries o store es asunto del componente; el padre no depende de eso ni lo reproduce.

Lo que distingue un tipo de otro es **dónde se usa** y **qué puede conocer**:

| Tipo | Dónde vive | Se usa en | Puede conocer |
| --- | --- | --- | --- |
| **Genérico** | `components/<Nombre>/` | cualquier vista (o proyecto) | solo props: ni store ni `core` |
| **De app** | `components/app/<Nombre>/` | 2 o más vistas | store, `core`, hooks propios; agrupa genéricos |
| **Común** | `views/<feature>/components/common/<Nombre>/` | 2 o más secciones de una vista | solo props y callbacks: no el store ni los hooks de la vista |
| **De vista** | `views/<feature>/components/<Sección><View>/` (`Header*`, `MainContent*`, `Dialogs*`) | esa vista | store, hooks y `core` de la vista |
| **De sección** | dentro de la carpeta de su sección: `…/<Sección><View>/<Nombre>/` | una sola sección | lo mismo que la vista |

Un componente sube de tipo cuando cambia dónde se usa: de sección → **común** al usarlo 2 secciones → **de app** (si conoce la app) o **genérico** (si no) al usarlo 2 vistas. Si deja de cumplirlo, baja (regla de ámbito, abajo). El test de arquitectura comprueba el caso de app (≥2 vistas, directas o a través de otro componente de app).

Un componente de app **agrupa componentes genéricos** y añade lo propio de la app.

## Ámbito: dónde vive cada pieza

**Regla única:** una pieza —componente, bloque, hook, lib o store— vive en el **ancestro común más bajo** de quienes la usan. Un solo consumidor: dentro de él. Dos hermanos: en la carpeta del padre. Dos vistas: a nivel de proyecto. Nunca se acumula en una carpeta lejana «por si acaso»; así ninguna carpeta crece hasta tener cientos de archivos.

### Anatomía

| Pieza | Forma en disco | Puede contener |
| --- | --- | --- |
| **Componente** | carpeta con `index.tsx` | `components/` (recursivo), `blocks/`, `hooks/`, `lib/`, `store/` |
| **Bloque** | archivo `blocks/Stock.tsx`; carpeta `blocks/Price/index.tsx` solo si necesita lo suyo | `hooks/`, `lib/`, `store/`. **Nunca** `components/` ni `blocks/`: el bloque es la unidad mínima |

Un componente se arma con **componentes** (si es grande) y **bloques** (piezas de lego). Un bloque pertenece a **un solo componente**: si dos componentes hermanos lo necesitan, deja de ser bloque y sube como componente (común, de app o genérico, según los tipos).

### Escalera de ámbitos

| Ámbito | Dónde | Lo usan |
| --- | --- | --- |
| Proyecto | `src/hooks/`, `src/lib/`, `src/store/` | 2 o más vistas |
| Vista | `views/<feature>/{hooks,lib,store}/` | 2 o más secciones |
| Componente (sección o subcomponente) | `<Componente>/{hooks,lib,store}/` y `<Componente>/blocks/` | su propio `index.tsx` y 2 o más de sus partes |
| Bloque | `<Bloque>/{hooks,lib,store}/` | solo ese bloque |

```
src/
  hooks/useDebounce.ts                 usado por 2+ vistas
  lib/format/                          clase estática global
  store/useSessionStore.ts             estado global
  components/
    Button/                            genérico
    app/ProductCard/                   de app (2+ vistas)
      index.tsx
      hooks/useProductPrice.ts         solo lo usa ProductCard
      blocks/
        Stock.tsx                      bloque simple (archivo)
        Price/                         bloque con lo suyo (carpeta)
          index.tsx
          hooks/useDiscount.ts
  views/products/
    index.tsx
    hooks/ lib/ store/                 solo de esta vista, usados por 2+ secciones
    components/
      MainContentProducts/
        index.tsx
        hooks/ store/ lib/             solo de esta sección
        components/                    recursivo
          ProductFilters/
            index.tsx
            blocks/PriceRange.tsx
            blocks/BrandPicker.tsx
```

- Una pieza **sube** cuando la usa un consumidor de otra rama, y **baja** si ya solo la usa una. No se deja arriba lo que se usa abajo.
- Un store que no es global se reinicia al desmontar su componente (`state-and-data.md`).
- **Máximo 10 elementos directos por carpeta** de código (archivos y carpetas; no cuentan `index`, tests, `*.type.ts`, `*.keys.ts` ni `core/`). Pasarse es la señal de que hay piezas de ámbitos distintos mezcladas: se agrupan por tema o se mueven a su ámbito.

## `core/` — espejo del backend

Una carpeta por endpoint bajo `core/<recurso>/<versión>/<acción>.<método>/`. El detalle (estructura, service, query, mapper, keys) está en `core.md`; se carga al editar `core/`.

## `views/<feature>/`

```
views/<feature>/
  index.tsx          solo compone secciones de primer nivel
  DOMAIN.md          opcional: negocio, flujo de datos, decisiones
  dictionary.ts      etiquetas/iconos de enums
  hooks/ lib/ store/ types/
  components/
    Header<View>/ MainContent<View>/ Dialogs<View>/ common/
```

| Pregunta | Sí → |
| --- | --- |
| ¿Sale en el `index.tsx` de la vista? | Solo secciones de primer nivel (`Header*`, `MainContent*`, `Dialogs*` si hay modales) |
| ¿Carpeta con `index.tsx`? | Unidad de UI distinta (sidebar, panel, modal, sección de tabla) |
| ¿Dónde van sus `blocks/`, `hooks/`, `lib/`, `store/`? | Según la regla de ámbito |
| ¿`components/common/Name`? | Lo usan 2 o más secciones y pasa la prueba de `common/` |
| Ayuda de un solo uso | Se queda en el único archivo que la usa |

Si existe `DOMAIN.md` de la vista, se lee completo antes de planear o cambiar algo, y no se deshace una decisión registrada ahí sin avisar.

### Prueba de `common/`

Se promueve a `common/` solo si: lo usan 2 o más secciones de la vista; su contrato es solo props y callbacks (no lee el store ni los hooks de la vista); no tiene copy fijo de pantalla; su alcance es atómico. Si lee el store o las queries de la vista es un componente **de sección** o **de vista**, aunque use hooks globales.

## Componentes

Todo componente sigue una de estas tres formas, nunca una ad hoc. `FC` + `export default`, un componente por archivo, con su JSDoc en español sobre el componente (las props se documentan ahí con `@param`, no en la `interface`).

**1. Con props propias**

```tsx
import type { FC } from 'react';

interface Props {
  title: string;
  onClose: () => void;
}

const Banner: FC<Props> = ({ title, onClose }) => { … };

export default Banner;
```

**2. Sin props**

```tsx
import type { FC } from 'react';

const Footer: FC = () => { … };

export default Footer;
```

**3. Envuelve una etiqueta nativa**: extiende su `*HTMLAttributes` en vez de redefinir props (`InputHTMLAttributes<HTMLInputElement>`, `AnchorHTMLAttributes<HTMLAnchorElement>`, …) y solo declara lo adicional.

```tsx
import type { ButtonHTMLAttributes, FC } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

const MyButton: FC<Props> = ({ loading, ...props }) => { … };

export default MyButton;
```

- `interface` para las props; `type` solo para uniones, alias y mapped types.
- `forwardRef` solo cuando se necesita un ref (excepción aceptada a `FC`).
- Un componente compuesto expone sus piezas como estáticos (`Card.Header`) desde su carpeta.
