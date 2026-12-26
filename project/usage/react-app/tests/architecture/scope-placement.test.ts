import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { importersByTarget, sourceFiles } from './support';
import type { SourceFile } from './support';

const SCOPED_FOLDERS = ['hooks', 'lib', 'store', 'common'];
const GROUPING = ['components', 'blocks', 'views', 'core'];

const unitOf = (relative: string) => {
  const segments = relative.split('/');
  if (segments.length === 1) return '.';
  const [head, second] = segments;
  if (head === 'components' && (second === 'app' || second === 'common'))
    return segments.slice(0, 3).join('/');
  return GROUPING.includes(head) ? segments.slice(0, 2).join('/') : head;
};

const withoutExtension = (relative: string) => relative.replace(/\.(ts|tsx)$/, '');

interface ScopedEntry {
  root: string;
  scope: string;
  folder: string;
  entry: string;
}

const scopedEntries = (files: SourceFile[]): ScopedEntry[] => {
  const found = new Map<string, ScopedEntry>();
  for (const source of files) {
    const parts = withoutExtension(source.relative).split('/');
    parts.forEach((part, index) => {
      if (!SCOPED_FOLDERS.includes(part) || index >= parts.length - 1) return;
      const entry = parts.slice(0, index + 2).join('/');
      found.set(`${source.root}|${entry}`, {
        root: source.root,
        scope: parts.slice(0, index).join('/'),
        folder: parts.slice(0, index + 1).join('/'),
        entry,
      });
    });
  }
  return [...found.values()];
};

describe('ámbito de las piezas', () => {
  const files = sourceFiles();
  const importers = importersByTarget(files);

  it('cada hook, lib, store o común vive en el ancestro común más bajo de quienes lo usan', () => {
    const violations: string[] = [];
    for (const { root, scope, folder, entry } of scopedEntries(files)) {
      const isInside = (relative: string) =>
        withoutExtension(relative) === entry || relative.startsWith(`${entry}/`);
      const users = files
        .filter(source => source.root === root && isInside(source.relative))
        .flatMap(source => importers.get(source.file) ?? [])
        .filter(user => user.root === root && !isInside(user.relative));
      if (!users.length) continue;

      if (scope && users.some(user => !user.relative.startsWith(`${scope}/`))) {
        violations.push(
          `${entry} lo usa código fuera de ${scope}: súbelo al ámbito de quienes lo usan`
        );
        continue;
      }
      const units = new Set(
        users.map(user =>
          user.relative.startsWith(`${folder}/`)
            ? '.'
            : unitOf(scope ? user.relative.slice(scope.length + 1) : user.relative)
        )
      );
      if (units.size === 1 && !units.has('.')) {
        const [unit] = [...units];
        violations.push(
          `${entry} solo lo usa ${unit}: muévelo a ${path.posix.join(scope, unit, path.posix.basename(folder))}/`
        );
      }
    }
    expect(violations).toEqual([]);
  });
});
