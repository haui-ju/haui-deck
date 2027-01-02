## Context

Reglas: `architecture-base.md` (ámbito, capas, `index` con código, tamaño de carpeta) y `architecture.md` del front. Este change solo reubica; el grafo de imports (sin pruebas) sale de `src/`.

## Decisiones del usuario (2027-01-02)

- `NextI18nProvider`, `Link` y `useLocalePath` se quedan en `components/` y `hooks/`; lo que solo usan va dentro de ellos.
- `preferredLocale` (+ `acceptedTags` como archivo) bajo `next/`; `validatePersist` archivo de `validateBase`; `createPersist` sube a `lib/`; `i18n.type.ts` a `src/types/`.
- Grupos temáticos en `lib/` solo si tras colocar por ámbito sigue habiendo más de 20; el mínimo necesario.
- Se borra la caché de vitest `lib/i18n/__test__/node_modules/` (ya ignorada).

## Grafo y ámbito

| Pieza | Consumidores (sin pruebas) | Ámbito resultante |
| --- | --- | --- |
| `createNextInstance` | `NextI18nProvider` | `components/NextI18nProvider/lib/` |
| `nextSync` | `NextI18nProvider` | ídem |
| `latestNavigation`, `notFoundPage` | `NextI18nProvider` | ídem |
| `swapLocale` | `NextI18nProvider` | ídem |
| `preferredLocale`, `acceptedTags` | `next/loadI18n`, `next/proxy/createI18nProxy` (LCA `next/`); `acceptedTags` solo `preferredLocale` | `next/lib/preferredLocale/` (+ `acceptedTags.ts`) |
| `validatePersist` | `validateBase` | archivo `validateBase/validatePersist.ts` |
| `createLocaleStore` | `I18n` | archivo `lib/i18n/createLocaleStore.ts` (antes `store/` de un solo archivo) |
| `isPlainObject` | `loadLocale`, `loadScopes` (`lib/`), `translate` (`translation/`), `validateConfig` (`validation/`): 3 grupos distintos | `lib/isPlainObject.ts` (archivo, sin partes propias; ancestro común más bajo = `lib/`) |
| `createPersist` | `I18n`, `loadI18n`, `createI18nProxy`, `NextI18nProvider`, `createNextInstance`, `nextSync`, `pendingSave`, `validateBase`, `next.type` | `lib/createPersist/` |
| `localeChannel`, `queryResolve`, `retryResolve`, `watchVisibility`, `pendingSave`, `saveQueue` | `I18n` y `nextSync` (`pendingSave`, `saveQueue` también `createNextInstance`) | `lib/` (2 ramas) |
| `withTimeout`, `matchLocale`, `defaults`, `direction`, `localePath`, `stripLocale`, `loadLocale`, `loadScopes`, `missingKey`, `translate`, `richTranslator`, `scopedTranslator`, `validateBase`, `validateConfig` | 2+ ramas | `lib/` |
| `i18n.type.ts` | todo el paquete | `src/types/` |
| `next.type.ts` | `next/*` y `NextI18nProvider/lib/*` (LCA `src/`) | `src/types/` (corrige la capa: `createNextInstance` y `nextSync` ya no importan de `next/`) |
| `blockCookies` (pruebas) | pruebas de `lib/i18n`, `createPersist`, `createNextInstance`, `NextI18nProvider` | `src/__test__/` junto a `fakeBroadcastChannel` |

## Agrupación de `lib/` (comparación)

Tras colocar por ámbito quedan 23 elementos en `lib/`: aún falla (límite 20).

| Opción | Resultado |
| --- | --- |
| A. Un solo grupo grande (p. ej. `sync/` con 8) | 16 elementos: pasa el fallo, sigue en aviso (10) y el grupo se parece a un cajón |
| B. Cuatro grupos por tema (elegida) | `lib/` con 10 elementos (umbral de aviso, no fallo); cada grupo es de un mismo tipo de pieza |
| C. Un grupo por tipo de pieza (`classes/`, `functions/`) | El nombre dice el tipo, no el tema: se descarta |

Grupos de B (cada uno con nombre claro y miembros del mismo tipo):

- `locale/`: `matchLocale`, `localePath`, `stripLocale`, `direction`. Funciones puras sobre etiquetas de idioma y rutas.
- `translation/`: `translate`, `richTranslator`, `scopedTranslator`, `missingKey`. Todo lo que convierte una clave en texto.
- `sync/`: `localeChannel`, `pendingSave`, `saveQueue`, `queryResolve`, `retryResolve`, `watchVisibility`, `withTimeout`. Guardar, consultar y propagar el idioma (colas, reintentos, tiempos, canal entre pestañas); `withTimeout` es la base de todos.
- `validation/`: `validateBase`, `validateConfig`. Comprobaciones de forma de la config.

En `lib/` quedan `i18n`, `createPersist`, `defaults`, `isPlainObject.ts`, `loadLocale`, `loadScopes` (6) más los 4 grupos = 10: justo el umbral de aviso (10), no el de fallo (20). No se crearon más grupos.

## Imports

- Alias existentes al cruzar ámbitos: `@lib/<grupo>/<pieza>`, `@hooks`, `@store`, `@components`; `./` dentro de la misma pieza (`./validatePersist`, `./acceptedTags`, `./createLocaleStore`).
- Alias nuevo `@typings/*` para `src/types/*`. `@types/*` no sirve: TypeScript lo reserva para declaraciones (error TS6137). Decidido y aprobado por el usuario.
- Piezas anidadas sin alias: `next/lib/preferredLocale` se importa con `./lib/preferredLocale` (desde `next/`) y `../lib/preferredLocale` (desde `next/proxy/`); las de `NextI18nProvider/lib` con `./lib/x` desde el componente y `../createNextInstance` entre hermanas (`nextSync`). No se añaden alias por pieza (no crecen con cada `lib/` anidada); una pieza así se mueve como carpeta autónoma.
- `src/index.ts` (entrada pública) importa por rutas relativas hacia abajo.

## Riesgos

- Los `.d.mts` cambian de chunk interno (la clase `I18n` ya no comparte chunk con los tipos); las declaraciones públicas deben ser las mismas (se comprueba con diff).
