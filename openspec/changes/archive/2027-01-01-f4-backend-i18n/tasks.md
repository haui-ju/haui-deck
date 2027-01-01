## 1. Especificación

- [x] 1.1 `specs/usage-backend/spec.md` (ADDED con escenarios para cada endpoint y escenario de control)

## 2. Implementación

- [x] 2.1 Módulo `me` (controller, service con el `Map` por sesión, DTO con la lista de idiomas) y `control`; `/v1/slow` y `/v1/fail`
- [x] 2.2 CORS y cabecera `x-session` en `main.ts`; Swagger con los endpoints nuevos
- [x] 2.3 Pruebas: si el proyecto ya tiene pruebas, agregar; si no, un script de humo (`node` o `curl` documentado) que levante el build y verifique cada endpoint y escenario, incluido el 400 de un idioma inválido y el corte de `slow` al abortar

## 3. Cierre

- [x] 3.1 README con tabla de endpoints y escenarios; `pnpm -C project/usage/nestjs build`; `openspec validate f4-backend-i18n`
