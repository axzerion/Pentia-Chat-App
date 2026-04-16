import { ChatMessage } from './ChatMessage';

export type Unsubscribe = () => void;

// Defines small shared contracts such as pagination and unsubscribe helpers.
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
