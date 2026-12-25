import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

const ALLOWED = [
  /^lib\/i18n\/index\.ts$/,
  /^i18n\/index\.ts$/,
  /^views\/(?:(?!components\/)[^/]+\/){1,2}i18n\/index\.ts$/,
  /^components\/app\/[^/]+\/i18n\/index\.ts$/,
  /^views\/.*\/components\/common\/[^/]+\/i18n\/index\.ts$/,
];

const enabled = (): boolean => {
  const file = path.resolve(process.cwd(), '.haui-deck', 'config.json');
  return fs.existsSync(file) && Boolean(JSON.parse(fs.readFileSync(file, 'utf8')).libs?.i18n);
};

describe.skipIf(!enabled())('ubicación de los diccionarios i18n', () => {
  it('i18n/ solo en src/, una vista, un componente de app o un componente común', () => {
    const violations = sourceFiles()
      .filter(source => /(^|\/)i18n\/index\.ts$/.test(source.relative))
      .filter(source => !ALLOWED.some(pattern => pattern.test(source.relative)))
      .map(
        source =>
          `${source.relative}: el diccionario va en la vista (views/<feature>/i18n/) o en el componente reutilizable; las secciones usan el de su vista`
      );
    expect(violations).toEqual([]);
  });
});
