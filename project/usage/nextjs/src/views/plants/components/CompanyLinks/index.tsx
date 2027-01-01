'use client';

import { useT } from '@haui-ju/i18n/react';
import Link from 'next/link';
import type { FC } from 'react';

interface Props {
  current: number;
}

const COMPANIES = [1, 404, 500, 503, 1000] as const;

/**
 * Enlaces a `/plants` con otra empresa: cada uno vuelve a renderizar la página en el servidor, así se prueba la precarga con un backend que falla (un id igual a un código HTTP falla con ese código).
 *
 * @param current - `number`. La empresa que se está viendo.
 *
 * @example
 * <CompanyLinks current={1} />
 */
const CompanyLinks: FC<Props> = ({ current }) => {
  const t = useT('plants');

  return (
    <nav aria-label={t('company.title')}>
      {COMPANIES.map(id => (
        <Link
          key={id}
          href={`/plants?companyId=${id}`}
          aria-current={id === current && 'page'}
          style={{ marginRight: 8 }}
        >
          {t('company.link', { id })}
        </Link>
      ))}
      <p>{t('company.hint')}</p>
    </nav>
  );
};

export default CompanyLinks;
