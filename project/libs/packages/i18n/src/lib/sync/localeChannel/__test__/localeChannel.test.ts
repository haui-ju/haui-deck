import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FakeBroadcastChannel,
  installFakeChannel,
} from '../../../../__test__/fakeBroadcastChannel';
import { openLocaleChannel } from '../index';

describe('openLocaleChannel', () => {
  let restore: () => void;

  beforeEach(() => {
    restore = installFakeChannel();
  });

  afterEach(() => restore());

  it('usa el canal haui-i18n:<nombre> y entrega los idiomas de otras pestañas', () => {
    const received = vi.fn();
    const first = openLocaleChannel('locale', received);
    const second = openLocaleChannel('locale', vi.fn());
    expect(FakeBroadcastChannel.instances[0].name).toBe('haui-i18n:locale');
    second.post('en');
    expect(received).toHaveBeenCalledWith('en');
    first.close();
  });

  it('no recibe lo que publica y no mezcla nombres distintos', () => {
    const received = vi.fn();
    const mine = openLocaleChannel('locale', received);
    const other = openLocaleChannel('idioma', vi.fn());
    mine.post('en');
    other.post('es');
    expect(received).not.toHaveBeenCalled();
  });

  it('ignora mensajes que no son texto y deja de recibir al cerrar', () => {
    const received = vi.fn();
    const channel = openLocaleChannel('locale', received);
    const peer = FakeBroadcastChannel.instances[0];
    peer.onmessage?.({ data: { locale: 'en' } });
    expect(received).not.toHaveBeenCalled();
    channel.close();
    expect(peer.closed).toBe(true);
  });

  it('sin BroadcastChannel devuelve un canal que no hace nada', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const channel = openLocaleChannel('locale', vi.fn());
    expect(() => {
      channel.post('en');
      channel.close();
    }).not.toThrow();
  });

  it('si el constructor o postMessage lanzan no rompe nada', () => {
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        constructor() {
          throw new Error('no');
        }
      }
    );
    expect(() => openLocaleChannel('locale', vi.fn()).post('en')).not.toThrow();
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        postMessage() {
          throw new Error('cerrado');
        }
        close() {
          return undefined;
        }
      }
    );
    expect(() => openLocaleChannel('locale', vi.fn()).post('en')).not.toThrow();
  });
});
