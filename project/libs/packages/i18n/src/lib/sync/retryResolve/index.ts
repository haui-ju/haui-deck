import type { Outcome } from '@lib/sync/withTimeout';

interface Options {
  first?: Promise<Outcome>;
  query: () => Promise<Outcome>;
  delays: readonly number[];
  alive: () => boolean;
  onAnswer: (value: unknown) => void | Promise<void>;
  onFailure: (error: unknown) => void;
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const startOf = (first: Promise<Outcome> | undefined): number => {
  if (first) return -1;
  return 0;
};

const failureOf = (outcome: Outcome): unknown => {
  if (outcome.kind === 'error') return outcome.error;
  return new Error('resolve no respondió a tiempo');
};

/**
 * Reintenta `resolve` en el cliente con esperas crecientes hasta que responde: con `first` (una consulta ya en curso) espera primero su resultado y, si falló, reintenta tras cada espera de `delays`; sin `first` empieza esperando. Se detiene en cuanto responde (aunque sea sin idioma) o `alive` devuelve `false` (el usuario eligió otro idioma o hay un guardado pendiente).
 *
 * @param options - `Options`. `first?`: consulta ya iniciada (su fallo no se avisa a `onFailure`, ya se informó). `query`: hace una consulta nueva. `delays`: esperas en milisegundos antes de cada reintento. `alive`: si sigue valiendo la pena seguir. `onAnswer(value)`: recibe la respuesta. `onFailure(error)`: se llama por cada reintento que falla.
 *
 * @example
 * await retryResolve({ first, query, delays: [1_000, 3_000], alive: () => true, onAnswer, onFailure });
 */
export const retryResolve = async (options: Options): Promise<void> => {
  const { first, query, delays, alive, onAnswer, onFailure } = options;
  let attempt = first;
  for (let index = startOf(first); index < delays.length; index += 1) {
    if (index >= 0) await wait(delays[index]);
    if (!alive()) return;
    const outcome = await (attempt ?? query());
    attempt = undefined;
    if (!alive()) return;
    if (outcome.kind === 'value') return onAnswer(outcome.value);
    if (index >= 0) onFailure(failureOf(outcome));
  }
};
