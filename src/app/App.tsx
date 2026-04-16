import React from 'react';
import { AppProviders } from './AppProviders';
import { AppNavigation } from './AppNavigation';

function App(): React.JSX.Element {
  return (
    <AppProviders>
      <AppNavigation />
    </AppProviders>
  );
}

export default App;
