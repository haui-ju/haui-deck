import { I18n, useT } from '@haui-ju/i18n';
import type { FC } from 'react';
import Button from '@components/Button';
import { i18n } from './i18n';

const LOCALES = ['es', 'en'];

const App: FC = () => {
  const t = useT(i18n);

  return (
    <>
      <h1>{t('title')}</h1>
      <p>{t.rich('greeting', { name: 'Fer' }, { name: value => <strong>{value}</strong> })}</p>
      {LOCALES.map(locale => (
        <Button key={locale} onClick={() => I18n.setLocale(locale)}>
          {locale.toUpperCase()}
        </Button>
      ))}
    </>
  );
};

export default App;
