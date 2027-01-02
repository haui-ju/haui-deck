interface Entry {
  key: string;
  stale: () => boolean;
  turn: Promise<boolean>;
  open: boolean;
}

const ignore = () => undefined;

/**
 * Cola de guardados del idioma: los guardados corren de uno en uno y en orden, así gana el último que eligió el usuario. Un guardado que espera turno se descarta si `stale` dice que ya hay una elección más nueva, y pedir el mismo guardado que ya está esperando o corriendo (la elección y su reintento) no lo repite.
 *
 * @example
 * const queue = new SaveQueue();
 * await queue.run('en', () => save('en'), () => mark !== current());
 */
export class SaveQueue {
  private tail: Promise<unknown> = Promise.resolve();

  private last?: Entry;

  run(key: string, task: () => Promise<void>, stale: () => boolean): Promise<boolean> {
    const { last } = this;
    if (last?.open && last.key === key) {
      last.stale = stale;
      return last.turn;
    }
    const entry: Entry = { key, stale, open: true, turn: Promise.resolve(false) };
    entry.turn = this.tail.then(() => this.execute(entry, task));
    this.tail = entry.turn.then(ignore, ignore);
    this.last = entry;
    return entry.turn;
  }

  private async execute(entry: Entry, task: () => Promise<void>): Promise<boolean> {
    try {
      if (entry.stale()) return false;
      await task();
      return true;
    } finally {
      entry.open = false;
    }
  }
}
