export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  ChatRooms: undefined;
  ChatRoom: {
    roomId: string;
  };
};

export type RootStackRouteName = keyof RootStackParamList;
