import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sourceFiles, viewOf } from './support';

const ALLOWED = [
  /^lib\/i18n\/index\.ts$/,
  /^i18n\/index\.ts$/,
  /^components\/app\/[^/]+\/i18n\/index\.ts$/,
  /^views\/.*\/components\/common\/[^/]+\/i18n\/index\.ts$/,
];

const enabled = (): boolean => {
  const file = path.resolve(process.cwd(), '.haui-deck', 'config.json');
  return fs.existsSync(file) && Boolean(JSON.parse(fs.readFileSync(file, 'utf8')).libs?.i18n);
};

describe.skipIf(!enabled())('ubicación de los diccionarios i18n', () => {
  it('i18n/ solo en src/, en una vista (carpeta con index.tsx), un componente de app o uno común', () => {
    const files = sourceFiles();
    const known = new Set(files.map(source => source.relative));
    const isViewDictionary = (relative: string) =>
      viewOf(relative, known) === relative.replace(/\/i18n\/index\.ts$/, '');
    const violations = files
      .filter(source => /(^|\/)i18n\/index\.ts$/.test(source.relative))
      .filter(
        source => !ALLOWED.some(pattern => pattern.test(source.relative)) && !isViewDictionary(source.relative)
      )
      .map(
        source =>
          `${source.relative}: el diccionario va en la vista (carpeta con index.tsx) o en el componente reutilizable; las secciones usan el de su vista`
      );
    expect(violations).toEqual([]);
  });
});
