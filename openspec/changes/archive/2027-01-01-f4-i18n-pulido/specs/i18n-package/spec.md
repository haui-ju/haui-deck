## MODIFIED Requirements

### Requirement: Traducción
La traducción SHALL insertar valores en `{nombre}`, elegir por valor exacto con `other` de respaldo, aplicar reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`) de arriba hacia abajo con `{value}`, y devolver la clave si no existe. Una variable ausente, `undefined` o `null` MUST pintarse como texto vacío (sin dejar `{nombre}`); `0` y el texto vacío SHALL pintarse.

#### Scenario: Variable ausente
- **WHEN** el texto es `Vas a eliminar {name}.` y no llega `name`
- **THEN** el resultado es `Vas a eliminar .`

#### Scenario: Valor cero
- **WHEN** el texto es `{count} cosas` y `count` es `0`
- **THEN** el resultado es `0 cosas`

#### Scenario: Reglas numéricas
- **WHEN** las reglas son `=0`, `=1`, `<=10` y `>10` y el valor es 7
- **THEN** se elige la regla `<=10` y `{value}` vale 7

#### Scenario: Regla distinta de
- **WHEN** las reglas son `!=12` y `other` y el valor es 3
- **THEN** se elige la regla `!=12`; con el valor 12 se elige `other`

### Requirement: Entradas del paquete
`@haui-ju/i18n` SHALL exponer la entrada `.` (`createI18n`, `loadScopes`, `directionOf` y los tipos, sin importar `react` ni `next`), `/react` (`I18nProvider`, `useT`, `useLocale`), `/next` (`loadI18n`, `getT`, `localeParams`, `alternates`, `localePath`), `/next/client` (`I18nProvider`, `Link`, `useLocalePath`) y `/next/proxy` (`createI18nProxy`, `i18nMatcher`), con `next` como peer opcional, y `dist/react.mjs` y `dist/next-client.mjs` MUST empezar con `'use client'`.

#### Scenario: Núcleo sin React
- **WHEN** se compila la entrada `.`
- **THEN** `dist/index.mjs` no importa `react` ni `next`

#### Scenario: Entrada de cliente
- **WHEN** se ejecuta `pnpm build` en `project/libs/packages/i18n`
- **THEN** la primera línea de `dist/react.mjs` y de `dist/next-client.mjs` es `'use client'`

#### Scenario: Entrada de servidor
- **WHEN** se compila la entrada `/next`
- **THEN** `dist/next.mjs` no empieza con `'use client'` e importa `next/headers`

#### Scenario: Entrada del proxy
- **WHEN** se compila la entrada `/next/proxy`
- **THEN** `dist/next-proxy.mjs` no empieza con `'use client'`, importa `next/server` y no importa `next/headers`

#### Scenario: localePath en servidor
- **WHEN** se importa `localePath` de `@haui-ju/i18n/next`
- **THEN** `localePath('en', '/about?tab=1')` devuelve `/en/about?tab=1`

## ADDED Requirements

### Requirement: Categorías de plural
Con un número como argumento, una entrada de selección SHALL resolverse en este orden: las reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`) y las claves exactas, en el orden escrito; luego la categoría de `Intl.PluralRules(idioma activo).select(valor)` (`zero`, `one`, `two`, `few`, `many`) si la entrada tiene esa clave; por último `other`. Con un argumento que no es número SHALL NOT usarse categorías: una clave `one` de una selección por texto sigue siendo exacta. `Intl.PluralRules` SHALL crearse una vez por idioma; un idioma inválido o sin idioma activo MUST NOT lanzar y SHALL usar `other`. Los tipos SHALL aceptar esas claves con un selector numérico. El idioma activo SHALL llegar a la traducción desde `useT`, `getT` y la instancia.

#### Scenario: Ruso
- **WHEN** la entrada tiene `one`, `few`, `many` y `other` y el idioma es `ru`
- **THEN** 1, 21 y 101 eligen `one`; 2, 22 y 24 `few`; 5, 11, 25 y 111 `many`, igual que `Intl.PluralRules`

#### Scenario: Árabe
- **WHEN** la entrada tiene las seis categorías y el idioma es `ar`
- **THEN** 0 elige `zero`, 1 `one`, 2 `two`, 3 y 10 `few`, 11 `many` y 100 `other`

#### Scenario: Una regla exacta manda
- **WHEN** la entrada tiene `=0`, `one` y `other`, el idioma es `es` y el valor es 0
- **THEN** se elige `=0`; con 1 se elige `one` y con 7 `other`

#### Scenario: Selección por texto
- **WHEN** la entrada tiene `book`, `one` y `other` y el argumento es el texto `one`
- **THEN** se elige la clave exacta `one`, sin consultar categorías
