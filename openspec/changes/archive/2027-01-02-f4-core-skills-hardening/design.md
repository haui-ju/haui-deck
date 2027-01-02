## Decisiones

| Tema | Opciones | Decisión (2027-01-02, fase de ruptura F4.77) |
| --- | --- | --- |
| Aprobación en tooling y rules | (a) seguir escribiendo sin aprobar; (b) exigir `paths.approved` (`packages.approved` en Turborepo) con la guía fija | (b): `requireApproved` en `haui-config.mjs`, como ya hacen las demás skills que escriben |
| Lock de `--no-install` | (a) no registrar la librería; (b) registrarla con `"installed": false` | (b): los archivos copiados siguen protegidos por hash y se sabe que faltan dependencias; `--install` lo limpia |
| `set packages.*` | (a) aprobar el bloque al confirmar la ruta; (b) nunca aprobar | (b): la aprobación es de `approve` o del usuario |
| Notas del catálogo | (a) texto fijo; (b) texto u objeto `{ text, unlessExists?, unlessSkill? }` | (b): los textos simples siguen funcionando |
| Error de escritura en rules | (a) abortar en el primer error; (b) seguir, escribir el manifiesto con lo escrito y fallar al final con `written` | (b) |
