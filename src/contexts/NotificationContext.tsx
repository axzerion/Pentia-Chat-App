import React, { PropsWithChildren, createContext, useContext } from 'react';

interface NotificationContextValue {
  shouldPromptForRoomNotifications(roomId: string): Promise<boolean>;
  setRoomNotificationsEnabled(roomId: string, enabled: boolean): Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

export function NotificationProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const shouldPromptForRoomNotifications = async (
    _roomId: string,
  ): Promise<boolean> => {
    return false;
  };

  const setRoomNotificationsEnabled = async (
    _roomId: string,
    _enabled: boolean,
  ): Promise<void> => {
    // TODO: Restore notification preference handling when push notifications are re-enabled.
  };

  return (
    <NotificationContext.Provider
      value={{
        shouldPromptForRoomNotifications,
        setRoomNotificationsEnabled,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (context === undefined) {
    throw new Error(
      'useNotifications must be used within a NotificationProvider',
    );
  }

  return context;
}
