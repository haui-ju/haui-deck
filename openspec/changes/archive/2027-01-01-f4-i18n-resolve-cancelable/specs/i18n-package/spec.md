## ADDED Requirements

### Requirement: resolve cancelable
`Config.resolve` y `NextConfig.resolve` SHALL recibir `{ signal: AbortSignal }`; al vencer `resolveTimeout` el paquete SHALL abortar ese signal. `resolve()` sin parámetros SHALL seguir siendo válido y un rechazo causado por el aborto NO SHALL informarse a `onError` (el timeout ya se informó).

#### Scenario: El timeout aborta el signal
- **WHEN** `resolve` tarda más de `resolveTimeout` milisegundos
- **THEN** el `signal` recibido queda abortado y `onError` se llama una sola vez, con el error del timeout

#### Scenario: resolve sin parámetros
- **WHEN** `resolve` es `async () => 'en'`
- **THEN** el idioma inicial es `en`

### Requirement: Parámetros propios en las plantillas
`Translate` SHALL usar solo parámetros propios del objeto recibido (`Object.hasOwn`); un `{nombre}` que no sea propio SHALL rendirse vacío, tanto al rellenar como en las partes.

#### Scenario: Nombres del prototipo
- **WHEN** el texto es `{constructor}|{toString}|{__proto__}|{name}` y se pasa `{ name: 'Ana' }`
- **THEN** el resultado es `|||Ana`
