## ADDED Requirements

### Requirement: escrituras sin seguir enlaces simbólicos
El script SHALL resolver los enlaces simbólicos antes de escribir y MUST rechazar con un error JSON (`ok: false`, `nota`) toda escritura cuyo destino, o su ancestro existente, salga de la app (o del proyecto en un Turborepo). `apply` y `tidy` MUST comprobarlo antes de tocar ningún archivo.

#### Scenario: diccionario enlazado hacia fuera
- **WHEN** `src/views/products/i18n/en.locale.ts` es un enlace simbólico a un archivo fuera del proyecto y se ejecuta `apply`
- **THEN** sale 1 con un error que menciona el enlace simbólico y el archivo de fuera no cambia

#### Scenario: lock o respaldos enlazados hacia fuera
- **WHEN** `.haui-deck/i18n` o `.haui-deck/i18n/removed` apuntan fuera y se ejecuta `apply` o `tidy`
- **THEN** sale 1, no se escribe nada fuera y `tidy` no borra el `<idioma>.locale.ts` huérfano

### Requirement: lectura de config.ts
`locales`, `defaultLocale` y `routing` SHALL leerse solo del primer nivel del objeto de configuración (`createI18n({…})`, `createI18nProxy({…})` o `i18nConfig`), sobre código sin comentarios ni contenido de textos. El enmascarado MUST seguir plantillas anidadas.

#### Scenario: señuelo antes de createI18n
- **WHEN** `src/i18n/config.ts` tiene antes un objeto con `locales: ['fr', 'de']`
- **THEN** `check` informa los idiomas del `createI18n` y `generate` no crea bundles de `fr`

#### Scenario: plantilla anidada en add-broadcast-channel
- **WHEN** el `createI18n` contiene ``label: `a${ `}` }b` ``
- **THEN** `broadcast: Broadcast,` queda dentro del objeto, el archivo queda balanceado y, si no puede leerse con seguridad, se rechaza con las ediciones a mano

#### Scenario: routing anidado
- **WHEN** `persist: { routing: 'x' }` está anidado en el `createI18n`
- **THEN** el modo sigue siendo `vite` (no `url`)

### Requirement: claves, prefijos y profundidad
Las claves `constructor`, `toString`, `valueOf` y `hasOwnProperty` SHALL tratarse como claves normales (`pending`). Una clave `__proto__` en un diccionario MUST dar un error con archivo y línea; una carpeta de ámbito `__proto__` MUST generar `['__proto__']:`. Dos carpetas con el mismo prefijo MUST detener `check`, `status`, `generate` y `apply` con un error que nombra ambas. Un diccionario anidado a más de 200 niveles MUST dar un error con archivo y línea.

#### Scenario: prefijos repetidos
- **WHEN** existen `src/components/Home/i18n` y `src/views/home/i18n`
- **THEN** `check` sale 1 con un error que nombra las dos carpetas y `generated.ts` no se escribe

### Requirement: satisfies, CRLF y claves Unicode
Tras `satisfies` el script SHALL leer la expresión de tipo (`<>`, `{}`, `()`, `[]`, textos, `|`, `&`) y exigir solo espacios, comentarios o `;` después. `add-broadcast-channel` MUST conservar CRLF. Las claves sin comillas SHALL aceptar identificadores Unicode; getters, setters, métodos y propiedades abreviadas MUST rechazarse con un mensaje que lo diga.

#### Scenario: satisfies sin punto y coma
- **WHEN** `es.locale.ts` termina en ``satisfies Foo`` seguido de `console.log(1)`
- **THEN** el script falla con `hay código después del diccionario` y la línea
