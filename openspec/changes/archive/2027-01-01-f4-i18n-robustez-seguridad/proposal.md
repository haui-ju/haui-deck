## Why

F4.46 y F4.47. Auditoría de `@haui-ju/i18n` con experimentos reales (ver la conversación y `docs/pasos/trazo.md`). Problemas confirmados:

1. Una cookie del idioma mal codificada (`locale=%E0%A4%A`) hace que `decodeURIComponent` lance y `i18n.ready()` se rechace: en React la app no se pinta (pantalla en blanco) hasta que el usuario borre cookies.
2. Dos `setLocale` seguidos llaman a `save` para los dos y pueden terminar desordenados: el backend guarda `en` mientras la UI quedó en `es`.
3. `resolve` devolviendo `pt-BR` con `locales: ['es','pt']` cae a `defaultLocale` sin normalizar la región; igual una cookie con `EN`.
4. En Next, `Accept-Language` no descarta `q=0` (idioma explícitamente no aceptable) ni tolera `; q=0.8` con espacio.
5. La cookie del idioma no lleva `Secure` en https.
6. La plantilla `saveLocale` de `init` es una server action (endpoint público) que no valida el idioma que recibe; un cliente malicioso puede guardar cualquier texto en el backend del usuario.
7. Nada avisa que `t()` devuelve texto sin escapar (seguro en React, inseguro con `dangerouslySetInnerHTML`).

## What Changes

- `createPersist`: leer la cookie nunca lanza (valor malformado → `undefined`); escribirla agrega `Secure` cuando `location.protocol` es `https:`.
- `I18n.change`: si llegó otro cambio, el anterior no llama a `save`; los `save` se encadenan (uno empieza cuando terminó el anterior) y gana el último.
- `matchLocale` normaliza `resolve` y el storage en React y Next: idioma exacto (sin distinguir mayúsculas), luego por idioma base; lo que no coincida cae al respaldo.
- `Accept-Language`: ignora `q=0` y valores no numéricos, tolera espacios.
- `/deck-front-i18n init`: la plantilla de Next `saveLocale` valida el idioma contra los idiomas del proyecto (sin importar `config.ts`, que importa la action) y lanza si no es válido; el `TODO` pide autenticar al usuario.
- `i18n.md`: sección corta de seguridad (server action pública, texto sin escapar).
- `usage/nextjs`: su `saveLocale` igual que la plantilla.

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`

## Impact

`project/libs/packages/i18n` (persist, `lib/i18n/index.ts`, `next/loadI18n.ts`, `matchLocale`), `suit/front/deck-front-i18n/scripts/i18n.mjs`, `i18n.md`, `project/usage/nextjs/src/i18n/actions/saveLocale.ts`, pruebas, changeset.
