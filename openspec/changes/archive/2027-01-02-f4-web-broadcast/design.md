## Decisiones

**Carpetas.** Dos opciones: (1) una carpeta por pieza con `index.ts`, (2) jerarquía por ámbito de `architecture-base.md` (elegida): `broadcast-channel/index.ts` es la clase, `react/index.ts` el hook, y `lib/` solo tiene lo que usa la clase (`scope` con `sharedState` como pieza hija, `channelPool`, `envelope`, `config`, `isBrowser.ts`). Coste: ninguno; beneficio: sin carpetas intermedias que solo usaría la entrada.

**Un canal real por nombre y cierre diferido.** Todos los que escuchan un nombre comparten un `BroadcastChannel`; al quedar sin escuchas se cierra en el siguiente microtask, así el modo estricto de React (montar, desmontar, montar) no lo cierra ni lo reabre.

**Sobre interno.** Todo viaja como `{ kind, id, from, data }` (`message`, `ask`, `answer`, `count`, `counted`, `control`). Lo que no lo trae se descarta y se avisa a `onSubscribeError`; lo que envió la misma pestaña (`from`) se ignora.

**Mensajes de control.** `reset` de un namespace o global y `unsubscribeAllTabs` viajan en un solo canal interno `::control` (los nombres de usuario no pueden llevar `:` ni estar vacíos, así que no chocan). Cada ámbito lo escucha mientras tiene suscripciones o estados y aplica solo lo suyo; por eso un estado que solo existe en otra pestaña también se reinicia.

**Estado compartido.** Viaja por `<namespace>:<canal>:state`, separado de `send`, `answer`, `ask` y `subscribe` de `<canal>`. Pregunta al crearse en el navegador, en `pageshow` (persisted) y en `resume`; toma la primera respuesta, salvo que ya haya cambiado localmente o recibido un cambio. Una pestaña responde solo si su valor ya no es el de partida (si no, una pestaña nueva podría dejar a otra en el inicial). Uno por canal: el segundo `initial` se ignora.

**Servidor.** `isBrowser()` exige `window`; Node tiene `BroadcastChannel` global pero no se usa. La validación de nombres (`:` o vacío) lanza también sin navegador.

**Tipos.** `Channels` y `Namespaces` se declaran con `export interface` en `broadcast-channel/index.ts` (no en el archivo de tipos) y los miembros estáticos de `Broadcast` llevan su tipo escrito (`Scope<ChannelMap>['send']`): con los tipos en un archivo compartido, o con el tipo inferido por `tsc`, el `declare module` del proyecto no completaba las interfaces en el `.d.ts` publicado. `/react` declara su propio `ReadableSharedState` por la misma razón (su `.d.ts` no comparte archivo con el de `broadcast-channel`). `Namespaces` trae `root?: never`: declarar `root` no compila.

Decidido por el coordinador (2027-01-02) en `docs/usage/web/broadcast-channel.usage.md`.
