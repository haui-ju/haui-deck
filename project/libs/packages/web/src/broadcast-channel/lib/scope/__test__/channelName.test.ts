import { describe, expect, it } from 'vitest';
import { assertNamespace, channelName, CONTROL_CHANNEL } from '../lib/channelName';

describe('channelName', () => {
  it('arma <namespace>:<canal>', () => {
    expect(channelName('root', 'session')).toBe('root:session');
    expect(channelName('shop', 'cart')).toBe('shop:cart');
  });

  it('arma el canal propio del estado con :state', () => {
    expect(channelName('shop', 'cart', 'state')).toBe('shop:cart:state');
    expect(channelName('root', 'player', 'state')).toBe('root:player:state');
  });

  it('un ":" en el canal o en el namespace lanza', () => {
    expect(() => channelName('shop', 'a:b')).toThrow(/':'/);
    expect(() => assertNamespace('a:b')).toThrow(/':'/);
  });

  it('un nombre vacío lanza', () => {
    expect(() => channelName('shop', '')).toThrow();
    expect(() => assertNamespace('')).toThrow();
  });

  it('el canal de control no choca con ningún canal de usuario', () => {
    expect(CONTROL_CHANNEL.startsWith('::')).toBe(true);
  });
});
