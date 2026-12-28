import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const InvoicesView: FC = () => {
  const t = useT('billing.invoices');

  return (
    <section>
      <h2>{t('header.title')}</h2>
      <p>{t('status', 'paid')}</p>
      <p>{t('status', 'pending')}</p>
    </section>
  );
};

export default InvoicesView;
