// Declares the typed navigation params used by the app.
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  ChatRooms: undefined;
  ChatRoom: {
    roomId: string;
    messageId?: string;
  };
};

export type RootStackRouteName = keyof RootStackParamList;
