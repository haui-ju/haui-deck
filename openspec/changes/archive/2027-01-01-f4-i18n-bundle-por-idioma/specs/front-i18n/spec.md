## ADDED Requirements

### Requirement: Un archivo por idioma
La skill SHALL escribir, por cada idioma de `locales` que no es `defaultLocale`, `<src>/i18n/bundles/<idioma>.bundle.ts` (cabecera "Generado por /deck-front-i18n. No modificar.", sin otros comentarios), que importa de forma estática el archivo de ese idioma de cada ámbito y lo exporta por defecto como `{ '<prefijo>': <diccionario>, … }`, con los ámbitos en el mismo orden determinista que `generated.ts`. `generated.ts` MUST cargar cada idioma no principal con `() => import('./bundles/<idioma>.bundle').then((module) => loadScopes(module.default))` (una sola petición) y MUST NOT importar directamente los archivos de ámbito de ese idioma. Un bundle ausente o distinto del texto esperado MUST contar como `generated: stale`, y un bundle de un idioma que salió de `locales` MUST borrarse.

#### Scenario: Un bundle por idioma no principal
- **WHEN** `locales` es `['es', 'en', 'it']`, `defaultLocale` es `es` y se ejecuta `generate`
- **THEN** existen `bundles/en.bundle.ts` y `bundles/it.bundle.ts` con todos los ámbitos y sus prefijos, no existe `bundles/es.bundle.ts` y `generated.ts` carga cada idioma desde su bundle sin importar sus ámbitos

#### Scenario: Un solo idioma
- **WHEN** `locales` solo tiene el idioma por defecto
- **THEN** no se crea `bundles/` y `loaders` solo contiene el idioma por defecto

#### Scenario: Bundle desfasado o ausente
- **WHEN** se edita a mano o se borra `bundles/en.bundle.ts`
- **THEN** `status` informa `generated: stale`, `check` termina con 1 y `generate` lo reescribe

#### Scenario: Salida determinista
- **WHEN** se ejecuta `generate` dos veces con el mismo estado
- **THEN** `generated.ts` y cada bundle quedan idénticos byte a byte y la segunda ejecución no escribe nada

## MODIFIED Requirements

### Requirement: Regenerado incremental
La skill SHALL traducir solo las claves nuevas o cambiadas del idioma por defecto (hash corto por clave e idioma en el lock del ámbito, dentro de `.haui-deck/i18n/`), eliminar las sobrantes y crear el archivo de cada idioma nuevo en cada ámbito, y escribir `src/i18n/generated.ts` con el diccionario por defecto estático, los demás idiomas cargados desde su bundle y el `Register` de tipos, además de un bundle por idioma no principal; cada ámbito lleva el prefijo de su carpeta dueña y `src/i18n-app/` el prefijo vacío.

#### Scenario: Una clave cambia
- **WHEN** solo cambia `title` en el idioma por defecto
- **THEN** `status` lista únicamente `title` para retraducir y `apply` no modifica las demás traducciones

#### Scenario: Prefijos
- **WHEN** existen `views/billing/invoices/i18n/es.locale.ts` y `src/i18n-app/es.locale.ts`
- **THEN** `generated.ts` y cada bundle los registran con los prefijos `billing.invoices` y `''` e importan por `@views/…` y `@i18n-app/…`

#### Scenario: generated.ts desactualizado
- **WHEN** se agrega un idioma al config
- **THEN** `status` informa `generated: stale` y `generate` reescribe `generated.ts` y crea el bundle del idioma nuevo

### Requirement: Idiomas huérfanos
`status` SHALL informar en `orphans` los archivos `*.locale.ts` de idiomas que ya no están en `locales`, sin borrarlos ni hacer fallar `check`; el `generated.ts` regenerado MUST dejar de cargarlos y `generate` MUST borrar el bundle del idioma quitado.

#### Scenario: Idioma quitado
- **WHEN** se quita `en` del config
- **THEN** `orphans` lista `en.locale.ts`, el `generated.ts` regenerado ya no carga `en` y `bundles/en.bundle.ts` se borra

### Requirement: Idiomas quitados con tidy
`tidy` SHALL, sin preguntar y exigiendo las rutas aprobadas, borrar los `*.locale.ts` de idiomas que ya no están en `locales` y el bundle de cada idioma quitado, quitar sus entradas del lock, regenerar `generated.ts` y los bundles, rehacer `.haui-deck/i18n/index.json` y borrar los locks de ámbitos que ya no existen. MUST terminar con error, sin escribir ni borrar nada, si el config es inválido (incluido un `defaultLocale` que no está en `locales`).

#### Scenario: Idioma quitado
- **WHEN** se quita `en` de `locales` y se ejecuta `tidy`
- **THEN** `en.locale.ts` de cada ámbito y `bundles/en.bundle.ts` se borran, el lock ya no lo menciona y `generated.ts` no lo carga

#### Scenario: defaultLocale inexistente
- **WHEN** `defaultLocale` no está en `locales`
- **THEN** `tidy` termina con 1, lista el error y no borra ni escribe nada
