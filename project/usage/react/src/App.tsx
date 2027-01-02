import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import CartCount from '@components/app/CartCount';
import LocaleSwitch from '@components/app/LocaleSwitch';
import InvoicesView from '@views/billing/invoices';
import CatalogView from '@views/catalog';
import ProductsView from '@views/products';
import PlantsView from '@views/plants';
import UsersView from '@views/users';

const App: FC = () => {
  const t = useT();

  return (
    <>
      <nav>
        <LocaleSwitch />
        <CartCount />
        <button type="button">{t('nav.logout')}</button>
      </nav>
      <ProductsView />
      <UsersView />
      <InvoicesView />
      <PlantsView companyId={1} />
      <CatalogView />
    </>
  );
};

export default App;
