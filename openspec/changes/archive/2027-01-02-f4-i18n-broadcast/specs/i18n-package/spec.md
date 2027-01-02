## MODIFIED Requirements

### Requirement: Sincronía entre dispositivos y pestañas
Al volver a la pestaña (`visibilitychange` con la página visible) el paquete SHALL volver a consultar `resolve`, como mucho una vez por `revalidate.minInterval` (60000 ms por defecto, contados desde la carga; `revalidate: false` lo desactiva) y MUST NOT consultarla con un guardado pendiente, sin `resolve` o (en Next) con el idioma en la URL; aplica el idioma nuevo salvo que el usuario haya elegido otro mientras tanto. Las pestañas del mismo navegador SHALL sincronizarse solo con la opción `broadcast` (la clase `Broadcast` de `@haui-ju/web/broadcast-channel`, un tipo estructural `BroadcastLike`: i18n MUST NOT depender de `@haui-ju/web`) y, sin ella, cada pestaña va por su cuenta (no hay ningún `BroadcastChannel` interno). Con `broadcast` usan el namespace `i18n` y el canal `locale-<nombre de la cookie codificado>` (sin `:`): la pestaña que recibe un idioma de `locales` distinto del suyo lo aplica sin llamar a `save` ni volver a avisar, y lo cuenta como elección del usuario; si recibe el suyo, solo vuelve a leer el guardado pendiente. Al elegir un idioma y al terminar un guardado pendiente SHALL avisar a las demás. Una pestaña nueva SHALL preguntar el idioma actual con `ask` y responder con el suyo a las que preguntan; aplica una respuesta de `locales` solo si el backend no respondió (`resolve` no devolvió un idioma), el usuario no eligió nada mientras esperaba y no hay un guardado pendiente. Un mensaje repetido del mismo idioma no se vuelve a aplicar. Un mensaje o respuesta que no es un idioma válido MUST ignorarse y un `broadcast` que lanza MUST NOT romper nada. Con el idioma en la URL (`routing`) no hay sincronía. No hay websockets ni consultas periódicas.

#### Scenario: Volver a la pestaña
- **WHEN** pasa un minuto, el backend ya tiene `en` y la pestaña vuelve a estar visible
- **THEN** se llama a `resolve` una vez y el idioma pasa a `en`; una segunda vuelta inmediata no la llama

#### Scenario: Revalidación desactivada o con otro intervalo
- **WHEN** `revalidate` es `false`, o `{ minInterval: 5000 }` y pasan 5 s
- **THEN** en el primer caso nunca se consulta al volver; en el segundo se consulta

#### Scenario: Con pendiente no se consulta
- **WHEN** hay un guardado pendiente y la pestaña vuelve a estar visible
- **THEN** no se llama a `resolve`

#### Scenario: Elección durante la consulta
- **WHEN** la consulta de `resolve` está en curso, el usuario elige `en` y luego responde `it`
- **THEN** el idioma sigue siendo `en`

#### Scenario: Otra pestaña elige
- **WHEN** otra pestaña publica `en` por el canal
- **THEN** esta pestaña pasa a `en` sin llamar a `save` y sin publicar de vuelta, y una respuesta tardía de `resolve` posterior no la pisa

#### Scenario: Mensajes hostiles
- **WHEN** el canal recibe `xx`, un número, un objeto o el idioma actual
- **THEN** no cambia nada y no lanza

#### Scenario: Sin BroadcastChannel
- **WHEN** no se pasa `broadcast` y otra pestaña publica `en`
- **THEN** esta pestaña no cambia, no abre ningún canal y `setLocale` funciona

#### Scenario: Pestaña nueva
- **WHEN** otra pestaña responde `en` a la pregunta y esta abre con `es`, sin backend ni guardado pendiente
- **THEN** pasa a `en`; con un `resolve` que devolvió un idioma, un guardado pendiente o una elección durante la espera, no se pregunta o no se aplica

#### Scenario: Canal por cookie
- **WHEN** dos instancias usan cookies distintas (`uno`, `dos`)
- **THEN** sus canales son `locale-uno` y `locale-dos` del namespace `i18n` y no se mezclan

#### Scenario: Tipo de la clase real
- **WHEN** se pasa `Broadcast` de `@haui-ju/web` a `createI18n` y al `I18nProvider` de Next, sin canales declarados o con `Channels` y `Namespaces` declarados
- **THEN** compila

#### Scenario: Mensaje repetido
- **WHEN** el canal entrega dos veces `en` a una pestaña de Next
- **THEN** se aplica una sola vez

### Requirement: Liberar recursos
La instancia de `createI18n` SHALL exponer `dispose()`, que deja de escuchar y de responder en `broadcast`, quita los listeners de `visibilitychange` y `online` y detiene los reintentos del guardado pendiente y de `resolve`. Llamarlo antes de que `ready()` termine MUST NOT dejar listeners.

#### Scenario: Muchas instancias
- **WHEN** se crean 50 instancias y se llama a `dispose()` en cada una
- **THEN** se quitaron los 50 listeners de `visibilitychange` y las 100 suscripciones y respuestas de `broadcast` quedaron cerradas

#### Scenario: Reintentos detenidos
- **WHEN** hay un guardado pendiente y se llama a `dispose()`
- **THEN** no hay más llamadas a `save`

## ADDED Requirements

### Requirement: Opción broadcast
`Config` y el `I18nProvider` de `/next/client` SHALL aceptar `broadcast?: BroadcastLike`, donde `BroadcastLike` es `{ in(namespace: string): BroadcastScope }` y `BroadcastScope` declara como métodos `subscribe`, `send`, `ask` y `answer` (comparación bivariante) para que la clase `Broadcast` real de `@haui-ju/web` se pueda pasar aunque el proyecto declare `Channels` o `Namespaces`. `NextConfig` MUST NOT aceptarla (una clase no viaja del servidor al cliente). `validateConfig` SHALL lanzar un `Error` que nombra `broadcast` si no es un objeto o función con un método `in`.

#### Scenario: Valor inválido
- **WHEN** `createI18n` recibe `broadcast: { in: 'x' }`
- **THEN** lanza un error que empieza por `broadcast debe ser la clase Broadcast`

#### Scenario: Una declaración con propiedades de función no sirve
- **WHEN** un tipo declara `in` y `ask` como propiedades de función y el proyecto declara `Namespaces`
- **THEN** la clase real no es asignable, por eso los tipos de i18n son métodos
