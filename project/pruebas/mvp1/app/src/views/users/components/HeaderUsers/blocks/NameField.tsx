import type { FC } from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Campo de texto del nombre del usuario nuevo.
 *
 * @param value - `string`. Texto actual.
 * @param onChange - `(value: string) => void`. Se llama con cada cambio.
 */
const NameField: FC<Props> = ({ value, onChange }) => (
  <input aria-label="Nombre" value={value} onChange={event => onChange(event.target.value)} />
);

export default NameField;
