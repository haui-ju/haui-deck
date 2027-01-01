import { getT } from '@haui-ju/i18n/next';
import { Link } from '@haui-ju/i18n/next/client';
import type { FC } from 'react';
import LocaleSwitch from '@components/app/LocaleSwitch';
import { i18nConfig } from '@i18n/config';

/**
 * Navegación principal: enlaces con el idioma activo y selector de idioma.
 */
const Nav: FC = async () => {
  const t = await getT(i18nConfig);

  return (
    <nav>
      <Link href="/">{t('nav.home')}</Link> <Link href="/about">{t('nav.about')}</Link>{' '}
      <LocaleSwitch />
      <p data-testid="server-text">{t('nav.language')}</p>
    </nav>
  );
};

export default Nav;
