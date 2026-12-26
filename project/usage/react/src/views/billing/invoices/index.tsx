import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

const InvoicesView: FC = () => {
  const t = useT();

  return (
    <section>
      <h2>{t('billing.invoices.header.title')}</h2>
      <p>{t('billing.invoices.status', 'paid')}</p>
      <p>{t('billing.invoices.status', 'pending')}</p>
    </section>
  );
};

export default InvoicesView;
