import type { ButtonHTMLAttributes, FC } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

/**
 * Botón genérico.
 *
 * @param loading - `boolean`. Si es true, deshabilita el botón y lo marca como ocupado (`aria-busy`).
 */
const Button: FC<Props> = ({ loading, disabled, children, ...props }) => (
  <button type="button" disabled={disabled || loading} aria-busy={loading} {...props}>
    {children}
  </button>
);

export default Button;
