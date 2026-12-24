import { useRef, useState } from 'react';
import type { FC } from 'react';
import Button from '@components/Button';
import { useT } from '@hooks/useT';
import { useCreateUser } from '@core/users/v2';
import NameField from './blocks/NameField';
import { i18n } from './i18n';

/**
 * Cabecera de usuarios con el formulario para crear uno.
 */
const HeaderUsers: FC = () => {
  const t = useT(i18n);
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
      <h1>{t('title')}</h1>
      <NameField label={t('name')} value={name} onChange={setName} />
      <Button loading={createUser.isPending} disabled={!name} onClick={submit}>
        {t('create')}
      </Button>
      {createUser.isError && <p role="alert">{t('createError')}</p>}
    </header>
  );
};

export default HeaderUsers;
