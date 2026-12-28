## Context

Decisión de Fer el 2026-12-27, tras comparar tres formas: `useT('ámbito')`, un hook por vista y un ámbito por contexto.

## Decisions

- **`useT('ámbito')` por archivo.** Alternativas: un hook por vista (un archivo más por vista) y ámbito por contexto (pierde el tipado de las claves). Se eligió por ser más simple y más controlable.
- **El `t` con ámbito antepone el prefijo y delega en el traductor completo.** Alternativa: copiar el diccionario quitando el prefijo. Se descartó: el diccionario ya está plano y pierde los límites de ámbito, así que el ámbito raíz `''` (con claves como `nav.logout`) sería ambiguo.
- **Tipado desde `Register['scopes']`**, que ya está agrupado por ámbito: no hace falta manipular texto con tipos.
- **Sin `Register` los tipos se relajan** (`string` y `Dictionary`), como hoy con `useT()`.
- **`useT()` sin ámbito se conserva**: los casos que cruzan ámbitos y la migración gradual.

## Risks

- Las sobrecargas de `useT` no deben romper `useT<typeof es>()` (usado en las pruebas y en proyectos sin `Register`).
- El texto del ámbito es un literal que el renombrado del IDE no actualiza; el compilador lo marca.
