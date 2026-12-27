---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Arquitectura del frontend

## Estructura de ejemplo

Un proyecto de una app. Cada línea tiene el motivo al lado; las secciones de abajo desarrollan cada regla.

```
.haui-deck/config.yaml             configuración del deck (design, product, paths aprobados y claves de cada suit)
docs/endpoints/<servicio>/<versión>/…   contratos de los endpoints (OpenAPI → .md); fuente de los tipos de core
e2e/                               flujos de pantalla con Playwright
tests/architecture/                test de arquitectura: hace cumplir estas reglas (i18n-literals e i18n-scope: pendientes)
src/
  main.tsx                         entrada: monta providers y la app (con i18n, dentro de I18nProvider)
  i18n/                            infraestructura del i18n (su existencia activa i18n) → i18n.md
    config.ts                      createI18n({ locales, defaultLocale, loaders, resolve, persist }): lo escribe el usuario
    generated.ts                   generado por /deck-front-i18n: cargadores y tipos
    locale.map.ts                  presentación de los idiomas (label…)
    actions/saveLocale.ts          solo en Next: server action que guarda el idioma
  i18n-app/                        textos del componente raíz (App)
    es.locale.ts                   idioma por defecto: lo escribe el usuario
    en.locale.ts                   idioma generado por /deck-front-i18n; no se modifica a mano
  styles/
    globals.css                    Tailwind (@theme con los tokens --st-*), base y animaciones: el único css general
    variants/periodo.css           variantes visuales: cambian los tokens (data-theme)
  hooks/
    useDebounce.ts                 hook usado por 2+ vistas        → Ámbito (proyecto)
  lib/
    api/
      index.ts                     caja negra: clase estática con código (el index NO es solo un barrel)
      __test__/Api.test.ts         pruebas de la lib, en el __test__/ de su carpeta
    format/index.ts
  store/useSessionStore.ts         estado global                   → state-and-data.md
  core/                            espejo del backend              → core.md
    config/                        servicio (alias de services:)
      users/v1/
        list.get/                  un endpoint = una carpeta
          input.type.ts  input.mapper.ts  output.type.ts  output.mapper.ts
          dictionary.ts  service.ts  options.ts  query.ts  invalidate.ts
          __test__/input.mapper.test.ts   un __test__/ por carpeta, no un .test por archivo
        create.post/ …
        shared/keys.ts             query keys del recurso
        queries.yml                traza (generado)
        index.ts                   API pública (hooks, options, tipos): único barrel permitido
  components/
    Button/index.tsx               genérico: solo props, no conoce store ni core
    form/Input/index.tsx           genéricos agrupados por tema al pasar de 20
    app/ProductCard/               de app: lo usan 2+ vistas, conoce la app
      index.tsx
      i18n/                        sus textos: los componentes reutilizables viajan con su diccionario
      hooks/useProductPrice.ts     privado de ProductCard
      blocks/
        Stock.tsx                  bloque simple: archivo
        Price/                     bloque con lo suyo: carpeta
          index.tsx
          hooks/useDiscount.ts
  views/
    products/                      vista plana (por defecto)
      index.tsx                    solo compone las secciones de primer nivel
      DOMAIN.md                    negocio y decisiones; se lee antes de editar
      i18n/                        textos de TODA la vista: es.locale.ts y en.locale.ts; claves por sección (header.title) y prefijo = su carpeta (products.header.title)
      dictionary.ts                etiquetas e iconos de enums
      hooks/ lib/ store/           de la vista: los usan 2+ secciones
      components/
        HeaderProducts/            sección de primer nivel
        MainContentProducts/
          index.tsx
          hooks/ store/ lib/       solo de esta sección
          components/              recursivo: subcomponentes
            ProductFilters/
              index.tsx
              blocks/PriceRange.tsx
        common/                    componentes usados por 2+ secciones de la vista
    billing/                       dominio (sin index.tsx): solo cuando agrupa 2+ vistas
      invoices/                    cada vista con la misma estructura de arriba
        detail/                    vista hija (hasta 4 niveles en total bajo views/)
      payments/
```

Monorepo: la misma separación repartida en `apps/*` (views) y `packages/{common,ui,styles}` (`core`+`lib`+`store` en `common`, `components` en `ui`). Subpaths en `exports`; nada nuevo solo en el barrel raíz.

## Quién importa de quién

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

**El `index` lleva el código, no es solo un barrel:** `index.tsx` es el componente, `index.ts` de una lib es su clase. Solo hay `index` que reexporta (barrel) en cada carpeta de `core/` con endpoints (API pública de cada carpeta con endpoints) y en colecciones de piezas independientes (por ejemplo los validadores) y en el `src/index.ts` de un paquete publicado (su API pública, sin lógica).

### Imports

`./` solo para lo que vive dentro de la misma carpeta de componente (o el mismo archivo hermano); al cruzar ámbitos se usa el **alias de su ámbito**. Nunca `../`.

Son 8 alias fijos, uno por carpeta de primer nivel de `src/`: `@core/*`, `@store/*`, `@lib/*`, `@hooks/*`, `@components/*`, `@views/*` y, con i18n, `@i18n/*` y `@i18n-app/*`. No hay un alias por vista: no crecen con el número de vistas.

```tsx
// dentro de ProductCard/
import Price from './blocks/Price';
import { useProductPrice } from './hooks/useProductPrice';

// cruzando ámbitos
import { Api } from '@lib/api';
import { useGetUsers } from '@core/config/users/v1';
import Button from '@components/Button';
import { useShared } from '@views/products/hooks/useShared';   // entre secciones de una misma vista
```

Así un componente se mueve como una carpeta autónoma y los imports que cruzan ámbitos no se rompen. Los alias se definen en `tsconfig.json` (`"paths": { "@core/*": ["./src/core/*"], … }`, con el `./`), en el bundler y en vitest.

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

Ejemplo completo en «Estructura de ejemplo», arriba.

- Una pieza **sube** cuando la usa un consumidor de otra rama, y **baja** si ya solo la usa una. No se deja arriba lo que se usa abajo.
- Un store que no es global se reinicia al desmontar su componente (`state-and-data.md`).
- **Tamaño de carpeta:** aviso a los 10 elementos directos y fallo a los 20 (archivos y carpetas de código; no cuentan `index`, tests, `*.type.ts`, `*.keys.ts` ni `core/`). Pasarse es la señal de que hay piezas de ámbitos distintos mezcladas: se mueven a su ámbito, o se agrupan por tema si son del mismo tipo (por ejemplo `components/form/Input`, `components/feedback/Toast` al pasar de 20 genéricos). Un proyecto grande crece en profundidad (`views/<dominio>/<feature>/`), no en anchura.

## `core/` — espejo del backend

Una carpeta por endpoint bajo `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/`. El detalle (estructura, service, query, mapper, keys) está en `core.md`; se carga al editar `core/`.

## `views/`

Una **vista** es una carpeta de `views/` con `index.tsx` (una pantalla). Una carpeta sin `index.tsx` solo agrupa (un dominio) y no tiene código propio. **Plano por defecto** (`views/<feature>/`); se agrupa por **dominio** (`views/<dominio>/<feature>/`) solo cuando 2 o más vistas pertenecen al mismo dominio.

Una vista puede tener **vistas hijas** (el detalle por id, una subpantalla), cada una una carpeta con su propio `index.tsx` y la misma estructura que cualquier vista. **Máximo 4 niveles** bajo `views/`:

| Ruta | Qué es |
| --- | --- |
| `views/products/` | Vista |
| `views/products/detail/` | Vista hija (por ejemplo el detalle por id) |
| `views/billing/invoices/` | Vista dentro de un dominio |
| `views/billing/invoices/detail/lines/` | Vista nieta dentro de un dominio (4.º nivel, el máximo) |

Lo que comparten una vista y sus hijas vive en la vista padre (regla de ámbito); lo que usa solo una hija, en la hija. Cada vista cuenta como una sola a efectos de la regla de los componentes de app (2 o más vistas).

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
