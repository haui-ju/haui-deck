import { useState } from 'react';
import type { FC } from 'react';
import Button from '@components/Button';
import { useT } from '@hooks/useT';
import { I18n, LOCALES } from '@lib/i18n';
import UsersView from '@views/users';
import { i18n } from './i18n';

const App: FC = () => {
  const t = useT(i18n);
  const [visible, setVisible] = useState(true);

  return (
    <>
      {LOCALES.map(locale => (
        <Button key={locale} onClick={() => I18n.setLocale(locale)}>
          {locale.toUpperCase()}
        </Button>
      ))}
      <Button onClick={() => setVisible(!visible)}>{t('toggleView')}</Button>
      {visible && <UsersView />}
    </>
  );
};

export default App;
