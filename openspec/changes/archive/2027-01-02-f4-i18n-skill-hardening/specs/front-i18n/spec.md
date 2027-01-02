## ADDED Requirements

### Requirement: apply solo escribe en ámbitos reales
`apply` SHALL aceptar únicamente los ámbitos que el script descubre (carpetas de diccionarios bajo `<src>/`) y MUST rechazar cualquier otro con un error JSON sin escribir nada. Antes de escribir MUST validar toda la entrada (estructura, ámbitos, idiomas, claves y formas).

#### Scenario: ámbito fuera del proyecto
- **WHEN** el JSON trae `{"../outside": { "en": {…} }}`
- **THEN** sale con 1, `ok` es false y no se crea `../outside/en.locale.ts`

#### Scenario: estructura inválida
- **WHEN** el JSON es `{"src/views/products/i18n": {"en": null}}`, `"x"` o `null`
- **THEN** sale con 1 con un error JSON y `en.locale.ts` no cambia

### Requirement: apply informa los fallos de escritura
Si una escritura falla, `apply` SHALL salir con 1 informando `written` y `errors`, y MUST dejar en el lock los archivos ya escritos.

#### Scenario: carpeta de solo lectura
- **WHEN** la segunda carpeta de ámbito no se puede escribir
- **THEN** `written` contiene el primer `en.locale.ts` y `status` solo deja pendiente el segundo ámbito

### Requirement: diccionarios leídos sin ejecutar código
El script SHALL leer `*.locale.ts` con un lector de literales (objetos, listas, textos con `'`, `"` o `` ` `` sin `${}`, números, booleanos, `null`, comas finales, comentarios, `export default … as const` y `satisfies …`) y MUST NOT ejecutar código. Lo demás MUST fallar con JSON que nombra el archivo y la línea.

#### Scenario: código en un diccionario
- **WHEN** `src/views/products/i18n/es.locale.ts` contiene una llamada a función
- **THEN** `status` sale con 1, el error nombra `es.locale.ts:<línea>` y no se ejecuta nada

### Requirement: comentarios ignorados en config.ts
`add-broadcast-channel`, `init` y el modo SHALL ignorar comentarios y el contenido de textos al buscar `createI18n({`, `routing:` y el import de `Broadcast`.

#### Scenario: createI18n en un comentario
- **WHEN** `src/i18n/config.ts` solo tiene `createI18n({` dentro de un comentario
- **THEN** `add-broadcast-channel` sale con 1 con las ediciones a mano y no modifica el archivo

### Requirement: tidy respalda antes de borrar
`tidy` SHALL copiar cada `<idioma>.locale.ts` de un idioma que salió de `config.ts` a `.haui-deck/i18n/removed/<fecha>/<misma ruta>` antes de borrarlo e informarlo en `backedUp`. En un Turborepo la carpeta es `.haui-deck/i18n/<app>/removed/<fecha>/`.

#### Scenario: idioma que sale
- **WHEN** `en` sale de `locales` y `src/views/products/i18n/en.locale.ts` tenía ediciones
- **THEN** la copia existe bajo `.haui-deck/i18n/removed/` con el mismo contenido y `backedUp` la lista

### Requirement: guías con --app
En un Turborepo, todo comando de los textos fijos (`/deck-core-add …`, `/deck-front-web init broadcast-channel …`, `/deck-front-i18n add-broadcast-channel …`) SHALL llevar `--app <nombre>`; `npx skills add` no cambia. `init` MUST incluir `app` en su salida.

#### Scenario: falta la config de broadcast
- **WHEN** se ejecuta `add-broadcast-channel --app web` en un Turborepo sin `src/web/broadcast-channel/config.ts`
- **THEN** la guía trae `/deck-front-web init broadcast-channel --app web`

### Requirement: generated.ts seguro
`generated.ts` y los bundles SHALL usar identificadores únicos (sufijo `_2`, `_3`…) y escapar los import; una carpeta con espacios, comillas, comillas invertidas o barras invertidas MUST rechazarse con un error JSON sin escribir `generated.ts`.

#### Scenario: foo-bar y foo_bar
- **WHEN** hay ámbitos `src/views/foo-bar/i18n` y `src/views/foo_bar/i18n`
- **THEN** `generated.ts` importa `es_foo_bar` y `es_foo_bar_2`

### Requirement: notas según el estado real
`init` SHALL pedir instalar `@haui-ju/i18n` solo si falta en el `package.json` de la app y con el comando `/deck-core-add i18n`; `check` y `status` SHALL incluir `warnings` con ese comando si falta. `check` y `status` MUST informar el error real de las rutas del config en lugar de pedir `init`.

#### Scenario: paquete instalado
- **WHEN** el `package.json` declara `@haui-ju/i18n`
- **THEN** `next` de `init` no pide instalarlo y `check` no trae `warnings`

### Requirement: argumentos y errores en JSON
El script SHALL validar los argumentos (valor faltante, opción desconocida, comando desconocido, `package.json` que no es un objeto) y MUST emitir todo fallo como JSON con `ok: false`, `errors` y `nota` (y `uso` en errores de argumentos).

#### Scenario: opción desconocida
- **WHEN** se ejecuta `init --bogus`
- **THEN** sale con 1 con JSON que trae `errors` y `uso`
