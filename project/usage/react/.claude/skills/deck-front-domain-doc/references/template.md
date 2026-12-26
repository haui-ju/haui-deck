# Plantilla DOMAIN.md

Orden fijo. Una sección sin aplicación se deja como `_(no aplica)_`. Paths y símbolos tal como están en el repo.

## Vista

1. **Resumen**: 3–5 líneas: qué resuelve, para quién, ruta. «No confundir con…» si hay vista hermana.
2. **Modelo de negocio**: entidades y reglas que ve el usuario, con el path de la función que las aplica.
3. **Datos (API → pantalla)**: diagrama corto `endpoint → service → mapper → query → hook de orquestación → store → componentes`; tabla capa / archivo / rol; params y disparadores de cada query.
4. **Core referenciado**: carpeta / endpoint / doc (`docs/endpoints/…`) / hook.
5. **Montaje y árbol**: dónde se monta la vista, árbol resumido, estados loading / error / empty / ok.
6. **Store**: campo | escribe | lee | para qué | reset.
7. **Superficies UI**: por cada una (tabla, gráfico, KPIs, filtros, diálogo, formulario): qué ve el usuario, por qué existe, cómo se calcula (path), dónde tocar.
8. **Filtros, búsqueda y export**: reglas exactas leídas del código (AND/OR, debounce, servidor vs cliente).
9. **Diccionarios**: enums y su uso (`dictionary.ts`).
10. **Decisiones**: decisión | por qué | alternativa descartada | fuente.
11. **Estado frente al estándar y deuda**: con path.
12. **Preguntas abiertas**.
13. **Si me piden… → tocar**: tabla de pedidos típicos → archivos reales.
14. **Vecinos y no mezclar**.
15. **Historial**: cambios relevantes con fecha.
16. `Última revisión: deck-front-domain-doc (AAAA-MM-DD)`.

## Recurso de core

1. **Resumen**: qué parte del backend refleja y quién lo consume.
2. **Endpoints**: tabla acción / método+ruta / doc / hook / carpeta.
3. **Reglas de negocio del backend** que condicionan el uso (permisos, estados, límites), con fuente.
4. **Mappers y tipos**: qué campos se renombran/derivan y por qué.
5. **Keys e invalidación**: qué mutación invalida qué.
6. **Quién lo usa**: vistas por hook (`endpoint-find.mjs`).
7. **Decisiones**, **Preguntas abiertas**, **Si me piden… → tocar**, **Historial**, `Última revisión`.
