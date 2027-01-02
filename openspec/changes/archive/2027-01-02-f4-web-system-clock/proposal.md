## Why

F4.85. La tercera ronda de ruptura de `@haui-ju/web` encontró que el reloj `performance.timeOrigin + performance.now()` no sigue al reloj del sistema tras un salto o una suspensión (pestañas abiertas antes y después divergen más de 60 s y se rechazan entre sí), que `state.reset()` con un `validate` que rechaza el valor inicial hace divergir a los pares, que la pestaña (`tab`) no tenía tope de largo, y que un valor aleatorio generado al evaluar el módulo rompe `next build` con `cacheComponents`.

## What Changes

- La hora física es `Date.now()` (lo comparten todas las pestañas de la máquina); el reloj híbrido mantiene la monotonía por pestaña con `max(hora vista, Date.now())`.
- La cota de lo recibido es relativa: `hora <= max(Date.now(), mayor hora aceptada) + 60 s`. Tras un salto del sistema hacia atrás las pestañas siguen aceptándose; un forjado solo adelanta la cota 60 s por mensaje aceptado.
- Un reinicio (`state.reset()`, de namespace o global) viaja versionado como reinicio y cada pestaña lo aplica con su propio valor inicial, sin validar ni usar el valor enviado.
- La pestaña de una versión recibida tiene tope de 64 caracteres; una más larga se rechaza y se avisa.
- El id de pestaña se crea perezosamente en el primer uso en el navegador, nunca al evaluar el módulo ni al renderizar.
- `docs/usage/web/broadcast-channel.usage.md` documenta el contrato y los riesgos aceptados.

## Capabilities

### Modified Capabilities
- `web-package`

## Impact

`project/libs/packages/web`, `docs/usage/web/broadcast-channel.usage.md` (F4.85). Fuera de alcance: `@haui-ju/i18n`, las apps de `project/usage`, `docs/ROADMAP.md` y autenticar mensajes entre pestañas.
