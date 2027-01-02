## 1. Especificación

- [x] 1.1 Deltas (MODIFIED completos con todos sus escenarios; ADDED para plurales, `!=`, `localePath` en Next)

## 2. Librería

- [x] 2.1 `Translate`: `!=`, categorías de plural con `Intl.PluralRules` (caché por idioma) y el idioma activo disponible en la resolución; tipos
- [x] 2.2 `localePath` en `@haui-ju/i18n/next`; `directionOf` exportado
- [x] 2.3 Pruebas: ruso 1/2/5/11/21/22/25/111, árabe 0/1/2/3/11/100, español con `=0` y `one`, `!=12`, selección por texto con clave `one`, orden de reglas

## 3. Skill y regla

- [x] 3.1 `status`/`apply`: categorías por idioma (pending y rechazo); pruebas con es → ru
- [x] 3.2 Plantillas: `locale.map.ts` con `lang` y `dir`; `config.ts` con `dev`
- [x] 3.3 `i18n.md`: plurales, `!=`, patrones de `redirect` y `generateStaticParams`, selector accesible

## 4. Usage y cierre

- [x] 4.1 `locale.map.ts` y `LocaleSwitch` accesible en las cinco apps; una entrada con plural en una vista de ejemplo
- [x] 4.2 Changeset (minor, se suma al major pendiente), reinstalar skills, `pnpm -C project/libs check`, `pnpm test`, typecheck de las apps, e2e de i18n, `openspec validate f4-i18n-pulido`
