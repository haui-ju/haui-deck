## Decisiones

- Un paquete por librería (dependencias propias y versiones independientes); el scope es el dueño del repo porque GitHub Packages lo exige.
- El token nunca se escribe: el `.npmrc` referencia `${GITHUB_TOKEN}` y la skill solo informa si la variable existe.
- Las librerías de copia se quedan como están hasta migrarlas (`api`, luego `i18n` con `I18n.configure`).
- Nada se publica desde esta sesión: el piloto se verificó instalando el `.tgz` en `project/example`.
