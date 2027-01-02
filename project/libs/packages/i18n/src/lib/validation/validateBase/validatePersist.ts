const KINDS = ['cookie', 'localStorage', 'sessionStorage'];

const shown = (value: unknown): string => {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

const fail = (detail: string, value: unknown): never => {
  throw new Error(`persist no es válido: ${detail} (recibido: ${shown(value)})`);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const checkKind = (value: unknown) => {
  if (typeof value !== 'string' || !KINDS.includes(value)) {
    fail(`el tipo debe ser ${KINDS.map(kind => `'${kind}'`).join(', ')}`, value);
  }
};

const checkSpec = (spec: Record<string, unknown>) => {
  checkKind(spec.type);
  if (spec.name !== undefined && (typeof spec.name !== 'string' || spec.name === '')) {
    fail('name debe ser un texto no vacío', spec.name);
  }
};

const checkStorage = (storage: unknown) => {
  if (typeof storage === 'string') return checkKind(storage);
  if (!isRecord(storage))
    return fail('storage debe ser un tipo o { type, name?, maxAge? }', storage);
  checkSpec(storage);
};

const checkObject = (persist: Record<string, unknown>) => {
  if (persist.type !== undefined) return checkSpec(persist);
  if (persist.storage === undefined && persist.save === undefined) {
    return fail('un objeto necesita type, storage o save', persist);
  }
  if (persist.storage !== undefined) checkStorage(persist.storage);
  if (persist.save !== undefined && typeof persist.save !== 'function') {
    fail('save debe ser una función', persist.save);
  }
};

/**
 * Valida la forma de la opción `persist` al crear la config: sin valor o `null`, un tipo de almacenamiento (`'cookie'`, `'localStorage'`, `'sessionStorage'`), una función `save`, `{ type, name? }` o `{ storage?, save? }` con al menos uno. Lanza un `Error` que dice qué está mal y el valor recibido.
 *
 * @param persist - `unknown`. La opción `persist` tal como la recibió el usuario.
 *
 * @example
 * validatePersist({ storage: 'cookie', save });
 */
export const validatePersist = (persist: unknown): void => {
  if (persist === undefined || persist === null || typeof persist === 'function') return;
  if (typeof persist === 'string') return checkKind(persist);
  if (!isRecord(persist)) return fail('debe ser un tipo, una función o un objeto', persist);
  checkObject(persist);
};
