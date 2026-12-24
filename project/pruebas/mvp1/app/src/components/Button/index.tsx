import type { ButtonHTMLAttributes, FC } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

/**
 * Botón genérico.
 *
 * @param loading - `boolean`. Si es true, deshabilita el botón y muestra «Cargando…».
 */
const Button: FC<Props> = ({ loading, disabled, children, ...props }) => (
  <button type="button" disabled={disabled || loading} {...props}>
    {loading && 'Cargando…'}
    {!loading && children}
  </button>
);

export default Button;
