## Contexto

`code-quality.md` §9 promete oxlint + test de arquitectura + prettier. Nada lo instala. La regla no se cumple sola.

## Decisión 1: dónde viven las plantillas

| Opción | A favor | En contra |
| --- | --- | --- |
| A. Skill nueva `deck-front-tooling` con `assets/` | Un trabajo por skill; se puede instalar solo el tooling; `deck-front-rules` sigue siendo solo Markdown | Una skill más que recordar |
| B. Meter las plantillas en `deck-front-rules/assets/` | Un solo comando | `apply-rules.mjs` copia a `.claude/rules/`; habría que distinguir destinos y mezclaría código con reglas |

**Recomendada: A.** (Pendiente de confirmación del usuario.)

## Decisión 2: cómo se copia

Mismo manifiesto de hashes que `apply-rules.mjs`: no pisar archivos editados. Destinos: `.oxlintrc.json` y `.prettierrc` en la raíz; el test en `tests/architecture/`.

## Riesgos

- Una regla del test puede dar falsos positivos en un proyecto con convenciones distintas. Mitigación: cada regla del test es un archivo independiente, desactivable.
- oxlint no cubre «sin comentarios»; lo cubre el test de arquitectura.
