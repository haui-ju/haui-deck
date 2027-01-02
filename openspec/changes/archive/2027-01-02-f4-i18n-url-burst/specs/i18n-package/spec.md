## ADDED Requirements

### Requirement: Navegación del idioma en la URL de una en una
Con el idioma en la URL (`routing`), `NextI18nProvider` SHALL esperar 150 ms a la última elección y navegar con `router.replace` de una navegación en una: mientras una está en vuelo (aún no cambió el `locale` recibido) las nuevas elecciones MUST solo recordar el último idioma pedido, y al confirmarse la navegación SHALL navegar una sola vez al último si difiere del que se muestra. Una navegación que no se confirma en 5000 ms SHALL darse por perdida. Pedir el idioma que ya se muestra sin navegación en vuelo SHALL NOT navegar. El modo cookie no cambia.

#### Scenario: Ráfaga de cambios
- **WHEN** el usuario elige `en`, `es`, `en`, `es`, `en` sin esperar y la página muestra `es`
- **THEN** tras 150 ms `router.replace` se llama una vez (`/en/about`) y, al llegar `locale` `en`, no se vuelve a llamar

#### Scenario: La navegación en vuelo confirma otro idioma
- **WHEN** el usuario elige `en` y luego `es` sin esperar, y la primera navegación se confirma con `locale` `en`
- **THEN** se navega una segunda vez a `/es/about`, y la página termina en el último idioma elegido

#### Scenario: Navegación que no se confirma
- **WHEN** una navegación no se confirma en 5000 ms
- **THEN** la siguiente elección navega de nuevo en vez de quedar esperando
