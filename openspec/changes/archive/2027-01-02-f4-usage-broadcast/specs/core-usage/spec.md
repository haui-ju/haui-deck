## ADDED Requirements

### Requirement: Sincronía entre pestañas en las apps de uso
Las apps `react`, `nextjs`, `nextjs-url` y `turbo` SHALL depender de `@haui-ju/web` (`link:`), montar `src/providers/I18nAppProvider.tsx` en `src/main.tsx` o en el layout raíz, declarar los alias `@providers/*`, `@web/*` y `@broadcast-state/*` en `tsconfig.json`, y tener `src/web/broadcast-channel/{channels.type,config}.ts` cargado desde `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next). Las apps con idioma en cookie MUST pasar `broadcast` a i18n; las de idioma en URL MUST NOT cambiar por eso.

#### Scenario: App de cookie
- **WHEN** se abren dos pestañas de `react` en `http://localhost:5199` y se elige `en` en una
- **THEN** la otra pasa a inglés sin recargar, y una pestaña nueva abre ya en inglés

#### Scenario: App de URL
- **WHEN** se elige `en` en una pestaña de `nextjs-url` (`http://localhost:5196/es`)
- **THEN** la URL de las demás pestañas sigue en `/es`

### Requirement: Carrito compartido de ejemplo
`react`, `nextjs`, `nextjs-url` y `turbo/apps/web` SHALL tener un `sharedState` `shop/cart` en `src/broadcast-state/cartState.ts` declarado en `src/web/broadcast-channel/channels.type.ts`, un contador en la navegación (`useSharedState`, `data-testid="cart-count"`) y botones `cart-add` y `cart-empty`, con sus textos en todos los idiomas de la app.

#### Scenario: Agregar y vaciar
- **WHEN** se agrega dos veces en la pestaña A con B abierta, y luego se vacía en B
- **THEN** A y B muestran 2 y después 0, y una pestaña C abierta después de agregar muestra el valor actual

#### Scenario: Hidratación en Next
- **WHEN** se abre una pestaña nueva de una app Next con el carrito en 3
- **THEN** el HTML del servidor trae 0, no hay error de hidratación en la consola y la pestaña acaba mostrando 3

### Requirement: Pruebas de navegador de la sincronía
`project/usage/e2e/tests/broadcast.spec.ts` (`playwright.broadcast.config.ts`) SHALL cubrir el carrito, la hidratación en Next, el idioma por broadcast, el modo URL y el regreso a una pestaña (`pageshow`).

#### Scenario: Corrida completa
- **WHEN** se ejecuta `npx playwright test -c playwright.broadcast.config.ts --repeat-each 3` con las apps levantadas
- **THEN** pasan todos los casos que aplican a cada app
