## Decisiones

| Tema | Opciones | Decisión (2027-01-02, aprobada por el usuario) |
| --- | --- | --- |
| Guía de dependencias | (a) la skill falla con un error genérico; (b) imprime los pasos que faltan con el comando exacto | (b): la guía es un texto fijo del script; regla de autoría en `CLAUDE.md` y en la rúbrica |
| Textos fijos | (a) el agente los redacta; (b) los escribe el script y `SKILL.md` dice mostrarlos tal cual | (b): no cambian entre ejecuciones |
| Carga de la config | (a) la skill solo lo indica; (b) la skill agrega el import | (b): primera línea de `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next), idempotente |
| Reglas | (a) todo en `architecture.md`; (b) carpetas en `architecture.md` y lo de programar con broadcast en `web.md` | (b); el detalle de la API sigue solo en `docs/usage/web/broadcast-channel.usage.md` |
