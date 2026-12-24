import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveImport, sourceFiles } from './support';

const appUnit = (relative: string) => relative.match(/^components\/app\/[^/]+/)?.[0] ?? null;
const viewFeature = (relative: string) => relative.match(/^views\/[^/]+/)?.[0] ?? null;

describe('componentes de app', () => {
  it('cada componente de components/app lo alcanzan al menos 2 vistas', () => {
    const files = sourceFiles();
    const importers = new Map<string, Set<string>>();
    for (const source of files) {
      const appOwn = appUnit(source.relative);
      if (appOwn && !importers.has(appOwn)) importers.set(appOwn, new Set());
    }

    for (const source of files) {
      const from = viewFeature(source.relative) ?? appUnit(source.relative);
      if (!from) continue;
      for (const item of source.imports) {
        const target = resolveImport(source, item.specifier);
        if (!target || !target.startsWith(source.root)) continue;
        const to = appUnit(path.relative(source.root, target).split(path.sep).join('/'));
        if (to && to !== from) importers.get(to)?.add(from);
      }
    }

    const viewsReaching = (unit: string, seen = new Set<string>()): Set<string> => {
      if (seen.has(unit)) return new Set();
      seen.add(unit);
      const views = new Set<string>();
      for (const importer of importers.get(unit) ?? []) {
        if (importer.startsWith('views/')) views.add(importer);
        else viewsReaching(importer, seen).forEach(view => views.add(view));
      }
      return views;
    };

    const violations = [...importers.keys()]
      .map(unit => ({ unit, views: viewsReaching(unit) }))
      .filter(({ views }) => views.size < 2)
      .map(
        ({ unit, views }) =>
          `${unit} lo alcanzan ${views.size} vista(s); con menos de 2 pertenece a views/<feature>/components/`
      );
    expect(violations).toEqual([]);
  });
});
