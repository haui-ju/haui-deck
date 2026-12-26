# Git y commits

- **Claude nunca hace commit, push, rama ni otra operación que modifique git si el usuario no lo pide explícitamente.**
- Todo commit sigue [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) con un emoji de [gitmoji](https://gitmoji.dev).

```
<tipo>(<alcance>)!: <emoji> <descripción>

<cuerpo opcional>

<pies opcionales>
```

- `tipo` en minúsculas (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `style`, `build`, `ci`); `alcance` opcional; `!` solo si rompe compatibilidad.
- `descripción` en español, imperativo («agrega», no «agregado»), minúscula, sin punto final; primera línea ≤72 caracteres.
- `cuerpo` separado por una línea en blanco y explica el porqué; `pies` como `Refs: #12`.
