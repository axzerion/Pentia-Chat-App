import React from 'react';
import { AppProviders } from './AppProviders';
import { AppNavigation } from './AppNavigation';

// Thin app entrypoint that composes providers and navigation.
function App(): React.JSX.Element {
  return (
    <AppProviders>
      <AppNavigation />
    </AppProviders>
  );
}

export default App;
