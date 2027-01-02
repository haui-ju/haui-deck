## MODIFIED Requirements

### Requirement: Refrescos del idioma en cookie de uno en uno
Con el idioma en cookie (sin `routing`), `NextI18nProvider` SHALL llamar a `router.refresh()` de uno en uno: el primer cambio refresca enseguida y mientras ese refresco está en vuelo (aún no cambió el `locale` recibido) las nuevas elecciones MUST solo recordar el último idioma pedido; al confirmarse SHALL refrescar una sola vez más si el último pedido difiere del que se muestra. Una elección que llega a menos de 100 ms de la anterior, o la persecución al confirmarse un refresco, MUST esperar 100 ms de calma desde la última elección antes de refrescar, para no pintar un idioma intermedio leído de la cookie durante una ráfaga. Un refresco que no cambia el `locale` en 1500 ms SHALL darse por terminado y repetirse (hasta 2 veces) si el último pedido difiere del mostrado. El guardado (`save`) y el pendiente no cambian.

#### Scenario: Ráfaga que termina en el idioma mostrado tras el primer refresco
- **WHEN** el usuario elige `en`, `es`, `en`, `es`, `en` sin esperar y la página muestra `es`
- **THEN** `router.refresh` se llama una vez y, al llegar `locale` `en`, no se vuelve a llamar

#### Scenario: El refresco en vuelo confirma otro idioma
- **WHEN** el usuario elige `en`, `es`, `en`, `es` sin esperar y el primer refresco se confirma con `locale` `en`
- **THEN** tras 100 ms sin nuevas elecciones se refresca una segunda vez y la página termina en `es`

#### Scenario: Elección pegada a la anterior sin nada en vuelo
- **WHEN** el primer refresco ya se confirmó y, a menos de 100 ms de la elección anterior, el usuario elige `es` y enseguida `en`
- **THEN** no se refresca con `es` y la página no pasa por ese idioma intermedio

#### Scenario: Refresco que no cambia el idioma mostrado
- **WHEN** un refresco no cambia el `locale` recibido en 1500 ms y el último idioma pedido difiere del mostrado
- **THEN** se vuelve a refrescar, hasta 2 veces por elección
