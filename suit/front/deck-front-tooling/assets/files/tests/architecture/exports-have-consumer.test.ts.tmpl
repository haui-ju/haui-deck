import { describe, expect, it } from 'vitest';
import { exportsOf, importedWorkspaceRoots, isEntry, resolveImport, sourceFiles } from './support';

describe('exports con consumidor', () => {
  const files = sourceFiles();

  it('cada export lo importa otro archivo', () => {
    const consumed = new Map<string, Set<string>>();
    for (const source of files) {
      for (const item of source.imports) {
        const target = resolveImport(source, item.specifier);
        if (!target || target === source.file) continue;
        const names = consumed.get(target) ?? new Set<string>();
        item.names.forEach(name => names.add(name));
        consumed.set(target, names);
      }
    }

    const sharedPackages = importedWorkspaceRoots(files);
    const violations: string[] = [];
    for (const source of files) {
      if (isEntry(source.relative) || sharedPackages.has(source.root)) continue;
      const names = consumed.get(source.file) ?? new Set<string>();
      if (names.has('*')) continue;
      for (const item of exportsOf(source)) {
        const exportedAs = item.name.startsWith('default:') ? 'default' : item.name;
        if (!names.has(exportedAs))
          violations.push(`${source.relative}: "${exportedAs}" no lo importa ningún archivo`);
      }
    }
    expect(violations).toEqual([]);
  });
});
