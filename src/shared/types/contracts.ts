import { ChatMessage } from './ChatMessage';

export type Unsubscribe = () => void;

export interface MessagePage {
  messages: ChatMessage[];
  nextCursor?: string;
}

export interface SubscriptionOptions {
  onError?: (error: Error) => void;
}

export interface SendTextMessageInput {
  roomId: string;
  text: string;
}

export interface SendImageMessageInput {
  roomId: string;
  imageUri: string;
  text?: string;
}

export interface SaveDeviceTokenInput {
  deviceId: string;
  token: string;
  appVersion?: string;
}
