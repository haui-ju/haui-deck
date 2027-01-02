## Decisiones

- `init` nunca edita `next.config.ts` sin `--write-next-config`; la skill lo pide al usuario mostrando el cambio.
- La sincronía de `locale.map.ts` conserva cualquier `label` editado a mano (solo agrega y quita idiomas).
- Una prueba inestable se arregla esperando una condición observable; nunca se debilita la expectativa.
