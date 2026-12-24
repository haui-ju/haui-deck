import { useRef, useState } from 'react';
import type { FC } from 'react';
import Button from '../../../../components/Button';
import { useCreateUser } from '../../../../core/users/v2';
import NameField from './blocks/NameField';

/**
 * Cabecera de usuarios con el formulario para crear uno.
 */
const HeaderUsers: FC = () => {
  const [name, setName] = useState('');
  const createUser = useCreateUser();
  const locked = useRef(false);

  const submit = () => {
    if (locked.current) return;
    locked.current = true;
    createUser.mutate(
      { nombre: name },
      {
        onSuccess: () => setName(''),
        onSettled: () => {
          locked.current = false;
        },
      }
    );
  };

  return (
    <header>
      <h1>Usuarios</h1>
      <NameField value={name} onChange={setName} />
      <Button loading={createUser.isPending} disabled={!name} onClick={submit}>
        Crear usuario
      </Button>
      {createUser.isError && <p role="alert">No se pudo crear el usuario</p>}
    </header>
  );
};

export default HeaderUsers;
