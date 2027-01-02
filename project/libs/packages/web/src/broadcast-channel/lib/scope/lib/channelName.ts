/**
 * Canal interno de los mensajes de control (`reset` y `unsubscribeAllTabs`). Empieza con `::`, algo que ningún `<namespace>:<canal>` puede tener.
 */
export const CONTROL_CHANNEL = '::control';

const assertName = (value: unknown, label: string): void => {
  if (typeof value !== 'string') {
    throw new Error(`El ${label} debe ser un string, recibió ${typeof value}`);
  }
  if (value === '') throw new Error(`El ${label} no puede estar vacío`);
  if (value.includes(':')) throw new Error(`El ${label} '${value}' no puede llevar ':'`);
};

/**
 * Valida un nombre de namespace.
 *
 * @param namespace - `unknown`. Nombre a validar.
 * @throws `Error`. Si no es un `string`, está vacío o lleva `:`.
 *
 * @example
 * assertNamespace('shop');
 */
export const assertNamespace = (namespace: unknown): void => assertName(namespace, 'namespace');

/**
 * Arma el nombre real del canal: `<namespace>:<canal>`, o `<namespace>:<canal>:state` para un `sharedState`.
 *
 * @param namespace - `string`. Namespace (`root` para los globales).
 * @param channel - `string`. Nombre del canal declarado por el proyecto.
 * @param suffix - `'state'`. Sufijo del canal propio de un `sharedState`.
 * @returns `string`. Nombre real del `BroadcastChannel`.
 * @throws `Error`. Si el canal no es un `string`, está vacío o lleva `:`.
 *
 * @example
 * channelName('shop', 'cart'); // 'shop:cart'
 * channelName('shop', 'cart', 'state'); // 'shop:cart:state'
 */
export const channelName = (namespace: string, channel: string, suffix?: 'state'): string => {
  assertName(channel, 'canal');
  const name = `${namespace}:${channel}`;
  if (suffix) return `${name}:${suffix}`;
  return name;
};
