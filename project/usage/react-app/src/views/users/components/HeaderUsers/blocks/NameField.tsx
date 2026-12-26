import type { FC } from 'react';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Campo de texto del nombre del usuario nuevo.
 *
 * @param label - `string`. Etiqueta accesible del campo.
 * @param value - `string`. Texto actual.
 * @param onChange - `(value: string) => void`. Se llama con cada cambio.
 */
const NameField: FC<Props> = ({ label, value, onChange }) => (
  <input aria-label={label} value={value} onChange={event => onChange(event.target.value)} />
);

export default NameField;
