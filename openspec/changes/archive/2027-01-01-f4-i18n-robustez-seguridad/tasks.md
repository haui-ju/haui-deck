## 1. Especificación

- [x] 1.1 Deltas en `specs/i18n-package/spec.md` (ADDED: lectura de cookie que no lanza, `Secure` en https, guardado ordenado con ganador el último, normalización de idioma, `Accept-Language` con `q`; MODIFIED solo donde un requisito existente lo contradiga: copiar completo con todos sus escenarios) y `specs/front-i18n/spec.md` (MODIFIED "Plantillas iniciales con init": `saveLocale` valida)

## 2. Paquete

- [x] 2.1 `createPersist.ts`: `read()` de cookie y de storage nunca lanza; `write()` de cookie con `Secure` si `globalThis.location?.protocol === 'https:'`
- [x] 2.2 `lib/i18n/index.ts`: `change()` no llama a `save` si ya hay un cambio más nuevo; `save` encadenados; `resolve`/storage normalizados con `matchLocale` en `decide()`/`fallback()`
- [x] 2.3 `next/loadI18n.ts`: `acceptedTags` ignora `q=0` y `q` no numérico, tolera espacios; `resolve` y cookie normalizados con `matchLocale`
- [x] 2.4 Pruebas: cookie malformada → `ready()` resuelve y pinta el idioma por defecto; dos `setLocale` con `save` desordenados → solo el último se guarda y la UI queda igual; `resolve` 'pt-BR' con `['es','pt']` → 'pt'; cookie 'EN' → 'en'; `Accept-Language: en;q=0, es;q=0.8` → 'es'; `es; q=0.5` con espacio; `Secure` solo con https (jsdom: cambiar `location`)

## 3. Skill, regla y usage

- [x] 3.1 `i18n.mjs`: plantilla `saveLocale` de Next con la validación, sin ciclo de imports; prueba en `tests/front-rules/i18n.test.mjs` (el archivo generado contiene la validación y no importa `../config`)
- [x] 3.2 `i18n.md`: sección "Seguridad" (server action pública: validar el idioma y autenticar; `t()` devuelve texto sin escapar: nunca a `dangerouslySetInnerHTML`)
- [x] 3.3 `project/usage/nextjs/src/i18n/actions/saveLocale.ts` con la validación (conserva el resto del archivo)

## 4. Cierre

- [x] 4.1 Changeset (minor de `@haui-ju/i18n`), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-robustez-seguridad`
