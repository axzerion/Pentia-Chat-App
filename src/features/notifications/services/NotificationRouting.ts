import { APP_DEEP_LINK_PREFIX } from '../../../shared/constants';

export interface ChatNotificationPayload {
  type?: string;
  roomId?: string;
  messageId?: string;
  senderId?: string;
  deepLink?: string;
}

// Builds chat-room deep links from notification payload data.
export function buildChatRoomDeepLink(
  roomId: string,
  messageId?: string,
): string {
  const encodedRoomId = encodeURIComponent(roomId);

  if (!messageId) {
    return `${APP_DEEP_LINK_PREFIX}room/${encodedRoomId}`;
  }

  return `${APP_DEEP_LINK_PREFIX}room/${encodedRoomId}?messageId=${encodeURIComponent(messageId)}`;
}

export function getDeepLinkFromNotificationData(
  data?: ChatNotificationPayload | Record<string, string>,
): string | null {
  if (!data) {
    return null;
  }

  if (typeof data.deepLink === 'string' && data.deepLink.length > 0) {
    return data.deepLink;
  }

  if (data.type !== 'chat_message' || typeof data.roomId !== 'string') {
    return null;
  }

  return buildChatRoomDeepLink(data.roomId, data.messageId);
}
