import React, { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export function AppProviders({
  children,
}: PropsWithChildren): React.JSX.Element {
  return <SafeAreaProvider>{children}</SafeAreaProvider>;
}
