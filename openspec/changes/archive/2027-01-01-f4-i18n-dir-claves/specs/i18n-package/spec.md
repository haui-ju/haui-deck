## ADDED Requirements

### Requirement: Dirección del texto
El paquete SHALL exponer `directionOf(locale)`, que devuelve `'rtl'` para los idiomas base `ar`, `he`, `fa`, `ur`, `ps`, `sd`, `ug`, `yi`, `dv` y `ckb` y `'ltr'` para los demás; si la etiqueta trae una subetiqueta de escritura, SHALL mandar la escritura (`Arab`, `Hebr`, `Thaa`, `Syrc` y `Nkoo` son `'rtl'`). Con `htmlLang` en `true`, el paquete SHALL mantener `document.documentElement.dir` igual a la dirección del idioma activo; con `false` MUST NOT tocarlo. `useLocale()` SHALL devolver `dir` y `loadI18n` SHALL incluir `dir` en su resultado.

#### Scenario: Idiomas de derecha a izquierda
- **WHEN** se llama a `directionOf` con `ar`, `he`, `fa` o `ur`
- **THEN** devuelve `'rtl'`

#### Scenario: Idiomas de izquierda a derecha
- **WHEN** se llama a `directionOf` con `es`, `en`, `ja` o `zh`
- **THEN** devuelve `'ltr'`

#### Scenario: Subetiqueta de escritura
- **WHEN** se llama a `directionOf('ku-Arab')`
- **THEN** devuelve `'rtl'`

#### Scenario: `<html dir>` sigue al idioma
- **WHEN** `htmlLang` es `true` y se llama a `setLocale('ar')`
- **THEN** `document.documentElement.dir` es `rtl`

#### Scenario: `htmlLang` en false no toca dir
- **WHEN** `htmlLang` es `false` y se cambia de idioma
- **THEN** `document.documentElement.dir` no cambia

#### Scenario: dir en React y en Next
- **WHEN** el idioma activo cambia de `es` a `ar`
- **THEN** `useLocale().dir` pasa de `ltr` a `rtl`, y `loadI18n` devuelve `dir` igual a `directionOf` del idioma de la petición

### Requirement: Claves faltantes
`Config` y `NextConfig` SHALL aceptar `onMissingKey?: (key, locale) => void`. Cuando una traducción pide una clave que no existe, el paquete SHALL devolver la clave sin cambios y avisar una sola vez por clave e idioma: con `console.warn` en desarrollo (`NODE_ENV` distinto de `production`) y, si `onMissingKey` existe, llamándolo siempre (también en producción). Aplica a `useT`, `I18n.translator()`, `I18n.parts()` y `getT`. Un `onMissingKey` que lanza MUST NOT romper la traducción. El traductor compartido de `useT` SHALL seguir siendo el mismo para el mismo diccionario, ámbito e instancia.

#### Scenario: Aviso único
- **WHEN** se llama cinco veces a `t('clave.que.no.existe')` en desarrollo
- **THEN** devuelve la clave las cinco veces y `console.warn` se llama una vez

#### Scenario: Otro idioma vuelve a avisar
- **WHEN** la misma clave falta en `es` y luego en `en`
- **THEN** se avisa una vez por cada idioma

#### Scenario: Callback en producción
- **WHEN** `NODE_ENV` es `production` y falta una clave con `onMissingKey` configurado
- **THEN** se llama `onMissingKey(key, locale)` una vez y no se llama a `console.warn`

#### Scenario: Clave existente
- **WHEN** se pide una clave que existe
- **THEN** no se avisa ni se llama a `onMissingKey`

#### Scenario: Server components
- **WHEN** `getT(config)` traduce una clave inexistente
- **THEN** avisa una vez por clave e idioma y llama a `config.onMissingKey(key, locale)`
