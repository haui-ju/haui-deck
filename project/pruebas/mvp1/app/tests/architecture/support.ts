import fs from 'node:fs';
import path from 'node:path';
import { parseSync } from 'oxc-parser';

export const LAYERS = ['views', 'core', 'app', 'components', 'hooks', 'lib', 'store'] as const;
export type Layer = (typeof LAYERS)[number];

export const ALLOWED_IMPORTS: Record<Layer, readonly Layer[]> = {
  lib: ['lib'],
  hooks: ['hooks', 'lib', 'store'],
  components: ['components', 'hooks', 'lib'],
  app: ['app', 'components', 'hooks', 'lib', 'store', 'core'],
  store: ['store', 'lib'],
  core: ['core', 'lib', 'store'],
  views: ['views', 'core', 'app', 'components', 'hooks', 'lib', 'store'],
};

const IGNORED_FILES =
  /(\.test\.|\.spec\.|\.d\.ts$|\.locale\.ts$|\.stories\.|\/__test__\/|\/__tests__\/)/;
const SOURCE_FILES = /\.(ts|tsx)$/;
const ENTRY_FILES = /^(main|index|vite-env)\.(ts|tsx)$/;

interface Node {
  type: string;
  start: number;
  end: number;
  [key: string]: any;
}

export interface Comment {
  text: string;
  block: boolean;
  start: number;
  end: number;
  line: number;
}

export interface SourceFile {
  file: string;
  root: string;
  relative: string;
  text: string;
  body: Node[];
  comments: Comment[];
  imports: Array<{ specifier: string; names: string[]; line: number }>;
}

export const srcRoots = () =>
  (process.env.ARCH_SRC ?? 'src')
    .split(',')
    .map(entry => path.resolve(process.cwd(), entry.trim()))
    .filter(root => fs.existsSync(root));

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const lineAt = (text: string, pos: number) => text.slice(0, pos).split('\n').length;

const IMPORT_NAME: Record<string, (name: string | null) => string> = {
  Default: () => 'default',
  NamespaceObject: () => '*',
  AllButDefault: () => '*',
  All: () => '*',
  Name: name => name ?? '*',
};

function parseFile(root: string, file: string): SourceFile {
  const text = fs.readFileSync(file, 'utf8');
  const result = parseSync(file, text, { lang: file.endsWith('x') ? 'tsx' : 'ts' });
  const imports = [
    ...result.module.staticImports.map(item => ({
      specifier: item.moduleRequest.value,
      names: item.entries.length
        ? item.entries.map(entry => IMPORT_NAME[entry.importName.kind](entry.importName.name))
        : ['*'],
      line: lineAt(text, item.start),
    })),
    ...result.module.staticExports.flatMap(item =>
      item.entries
        .filter(entry => entry.moduleRequest)
        .map(entry => ({
          specifier: entry.moduleRequest!.value,
          names: [IMPORT_NAME[entry.importName.kind](entry.importName.name)],
          line: lineAt(text, item.start),
        }))
    ),
    ...result.module.dynamicImports.map(item => ({
      specifier: text.slice(item.moduleRequest.start + 1, item.moduleRequest.end - 1),
      names: ['*'],
      line: lineAt(text, item.start),
    })),
  ];
  return {
    file,
    root,
    relative: path.relative(root, file).split(path.sep).join('/'),
    text,
    body: result.program.body as unknown as Node[],
    comments: result.comments.map(comment => ({
      text: text.slice(comment.start, comment.end),
      block: comment.type === 'Block',
      start: comment.start,
      end: comment.end,
      line: lineAt(text, comment.start),
    })),
    imports,
  };
}

export const sourceFiles = (): SourceFile[] =>
  srcRoots().flatMap(root =>
    walk(root)
      .filter(
        file => SOURCE_FILES.test(file) && !IGNORED_FILES.test(file.split(path.sep).join('/'))
      )
      .map(file => parseFile(root, file))
  );

export const layerOf = (relative: string): Layer | null => {
  if (relative.startsWith('components/app/')) return 'app';
  const first = relative.split('/')[0] as Layer;
  return LAYERS.includes(first) ? first : null;
};

export const packageNameOf = (root: string): string | null => {
  const file = path.join(root, '..', 'package.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).name ?? null;
  } catch {
    return null;
  }
};

export const importedWorkspaceRoots = (files: SourceFile[]): Set<string> => {
  const names = new Map(srcRoots().map(root => [packageNameOf(root), root] as const));
  const imported = new Set<string>();
  for (const source of files) {
    for (const item of source.imports) {
      for (const [name, root] of names) {
        if (name && (item.specifier === name || item.specifier.startsWith(`${name}/`)))
          imported.add(root);
      }
    }
  }
  return imported;
};

const VIEW_RESERVED = new Set(['components', 'hooks', 'store', 'lib', 'i18n', 'types', 'blocks']);

export const viewChain = (relative: string): string[] => {
  const segments = relative.split('/');
  if (segments[0] !== 'views') return [];
  const chain: string[] = [];
  for (const segment of segments.slice(1, -1)) {
    if (VIEW_RESERVED.has(segment)) break;
    chain.push(segment);
  }
  return chain;
};

export const viewOf = (relative: string, known: ReadonlySet<string>): string | null => {
  const chain = viewChain(relative);
  for (let length = chain.length; length > 0; length -= 1) {
    const prefix = `views/${chain.slice(0, length).join('/')}`;
    if (known.has(`${prefix}/index.tsx`)) return prefix;
  }
  return null;
};

export const isEntry = (relative: string) => ENTRY_FILES.test(relative);

const ALIAS = /^@(core|store|lib|hooks|components|views)\/(.+)$/;

export function resolveImport(from: SourceFile, specifier: string): string | null {
  const alias = specifier.match(ALIAS);
  const base = alias
    ? path.join(from.root, alias[1], alias[2])
    : specifier.startsWith('.')
      ? path.resolve(path.dirname(from.file), specifier)
      : null;
  if (!base) return null;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ];
  return (
    candidates.find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ??
    null
  );
}

const isUpperSnake = (name: string) => /^[A-Z][A-Z0-9_]*$/.test(name);
const TYPE_DECLARATIONS = new Set([
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
  'TSEnumDeclaration',
]);

export const isTypeOnlyStatement = (statement: Node) => {
  const target = statement.declaration ?? statement;
  return target.type === 'TSInterfaceDeclaration' || target.type === 'TSTypeAliasDeclaration';
};

export interface ExportInfo {
  name: string;
  main: boolean;
}

export function exportsOf(source: SourceFile): ExportInfo[] {
  const result: ExportInfo[] = [];
  for (const statement of source.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      const declaration = statement.declaration;
      const name = declaration.id?.name ?? declaration.name ?? '<anonymous>';
      result.push({ name: `default:${name}`, main: true });
      continue;
    }
    if (statement.type !== 'ExportNamedDeclaration' || statement.source) continue;
    const declaration = statement.declaration;
    if (!declaration) {
      statement.specifiers.forEach((spec: Node) =>
        result.push({ name: spec.exported.name ?? spec.exported.value, main: false })
      );
      continue;
    }
    if (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') {
      result.push({ name: declaration.id.name, main: true });
      continue;
    }
    if (declaration.type === 'VariableDeclaration') {
      declaration.declarations.forEach((item: Node) => {
        if (item.id.type === 'Identifier')
          result.push({ name: item.id.name, main: !isUpperSnake(item.id.name) });
      });
      continue;
    }
    if (TYPE_DECLARATIONS.has(declaration.type))
      result.push({ name: declaration.id.name, main: false });
  }
  return result;
}

export const importersByTarget = (files: SourceFile[]) => {
  const map = new Map<string, SourceFile[]>();
  for (const source of files) {
    for (const item of source.imports) {
      const target = resolveImport(source, item.specifier);
      if (!target || target === source.file) continue;
      map.set(target, [...(map.get(target) ?? []), source]);
    }
  }
  return map;
};
