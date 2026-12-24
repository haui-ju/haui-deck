import { useState } from 'react';
import type { FC } from 'react';
import Button from './components/Button';
import UsersView from './views/users';

const App: FC = () => {
  const [visible, setVisible] = useState(true);

  return (
    <>
      <Button onClick={() => setVisible(!visible)}>Alternar vista</Button>
      {visible && <UsersView />}
    </>
  );
};

export default App;
