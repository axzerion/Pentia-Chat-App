import { ChatMessage, ChatRoom } from '../models';
import {
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  Unsubscribe,
} from '../types';

import { authRepository } from './AuthRepositoryImpl';
import { ChatRepository } from './ChatRepository';

type RoomMessagesListener = (messages: ChatMessage[]) => void;

const systemUser = {
  id: 'system-user',
  displayName: 'Pentia Team',
  avatarUrl: 'https://example.com/avatars/pentia-team.png',
};

const annaUser = {
  id: 'anna-user',
  displayName: 'Anna',
  avatarUrl: 'https://example.com/avatars/anna.png',
};

const marcusUser = {
  id: 'marcus-user',
  displayName: 'Marcus',
  avatarUrl: 'https://example.com/avatars/marcus.png',
};

function createSeedMessages(
  roomId: string,
  count: number,
  senderPool: Array<{
    id: string;
    displayName: string;
    avatarUrl: string;
  }>,
  startAt: string,
  textPrefix: string,
): ChatMessage[] {
  const startTimestamp = new Date(startAt).getTime();

  return Array.from({ length: count }, (_, index) => {
    const sender = senderPool[index % senderPool.length];
    const createdAt = new Date(startTimestamp + index * 60000).toISOString();
    const messageNumber = index + 1;

    return {
      id: `msg-${roomId}-${messageNumber}`,
      roomId,
      text: `${textPrefix} ${messageNumber}`,
      createdAt,
      updatedAt: createdAt,
      sender,
    };
  });
}

const generalRoomMessages = createSeedMessages(
  'room-1',
  60,
  [systemUser, annaUser, marcusUser],
  '2026-04-08T07:09:00.000Z',
  'General room update',
);

const seededRooms: ChatRoom[] = [
  {
    id: 'room-1',
    name: 'General',
    description: 'Daily team coordination and announcements.',
    imageUrl: 'https://example.com/rooms/general.png',
    createdAt: '2026-04-01T08:00:00.000Z',
    updatedAt: generalRoomMessages[generalRoomMessages.length - 1].updatedAt,
    createdBy: systemUser,
    memberIds: [systemUser.id, annaUser.id, marcusUser.id],
    lastMessageId: generalRoomMessages[generalRoomMessages.length - 1].id,
    lastMessagePreview: generalRoomMessages[generalRoomMessages.length - 1].text,
    lastMessageAt: generalRoomMessages[generalRoomMessages.length - 1].createdAt,
  },
  {
    id: 'room-2',
    name: 'Product',
    description: 'Feature discussions and planning.',
    imageUrl: 'https://example.com/rooms/product.png',
    createdAt: '2026-04-02T09:00:00.000Z',
    updatedAt: '2026-04-08T07:55:00.000Z',
    createdBy: annaUser,
    memberIds: [systemUser.id, annaUser.id, marcusUser.id],
    lastMessageId: 'msg-room-2-3',
    lastMessagePreview: 'Let us lock scope before lunch.',
    lastMessageAt: '2026-04-08T07:55:00.000Z',
  },
  {
    id: 'room-3',
    name: 'Support',
    description: 'Customer-facing issues and follow-up.',
    imageUrl: 'https://example.com/rooms/support.png',
    createdAt: '2026-04-03T10:00:00.000Z',
    updatedAt: '2026-04-08T07:40:00.000Z',
    createdBy: marcusUser,
    memberIds: [systemUser.id, annaUser.id, marcusUser.id],
    lastMessageId: 'msg-room-3-2',
    lastMessagePreview: 'Issue reproduced. I am preparing the fix notes.',
    lastMessageAt: '2026-04-08T07:40:00.000Z',
  },
];

const seededMessagesByRoom: Record<string, ChatMessage[]> = {
  'room-1': generalRoomMessages,
  'room-2': [
    {
      id: 'msg-room-2-1',
      roomId: 'room-2',
      text: 'We should prioritize the auth flow cleanup this sprint.',
      createdAt: '2026-04-08T07:20:00.000Z',
      updatedAt: '2026-04-08T07:20:00.000Z',
      sender: annaUser,
    },
    {
      id: 'msg-room-2-2',
      roomId: 'room-2',
      text: 'Agreed. It will also simplify the Firebase handoff later.',
      createdAt: '2026-04-08T07:31:00.000Z',
      updatedAt: '2026-04-08T07:31:00.000Z',
      sender: systemUser,
    },
    {
      id: 'msg-room-2-3',
      roomId: 'room-2',
      text: 'Let us lock scope before lunch.',
      createdAt: '2026-04-08T07:55:00.000Z',
      updatedAt: '2026-04-08T07:55:00.000Z',
      sender: annaUser,
    },
  ],
  'room-3': [
    {
      id: 'msg-room-3-1',
      roomId: 'room-3',
      text: 'A customer reported missing notifications on Android.',
      createdAt: '2026-04-08T07:10:00.000Z',
      updatedAt: '2026-04-08T07:10:00.000Z',
      sender: systemUser,
    },
    {
      id: 'msg-room-3-2',
      roomId: 'room-3',
      text: 'Issue reproduced. I am preparing the fix notes.',
      createdAt: '2026-04-08T07:40:00.000Z',
      updatedAt: '2026-04-08T07:40:00.000Z',
      sender: marcusUser,
    },
  ],
};

export class ChatRepositoryImpl implements ChatRepository {
  private readonly rooms: ChatRoom[] = seededRooms.map(room => ({ ...room }));

  private readonly messagesByRoom: Record<string, ChatMessage[]> = Object.fromEntries(
    Object.entries(seededMessagesByRoom).map(([roomId, messages]) => [
      roomId,
      messages.map(message => ({ ...message })),
    ]),
  );

  private readonly roomListeners = new Map<string, RoomMessagesListener[]>();

  async getRooms(): Promise<ChatRoom[]> {
    return this.rooms.map(room => ({ ...room }));
  }

  async openRoom(roomId: string): Promise<ChatRoom | null> {
    const room = this.rooms.find(item => item.id === roomId);

    return room ? { ...room } : null;
  }

  async getRecentMessages(
    roomId: string,
    limit: number = 50,
  ): Promise<MessagePage> {
    const messages = this.messagesByRoom[roomId] ?? [];
    const recentMessages = messages.slice(-limit).map(message => ({ ...message }));

    return {
      messages: recentMessages,
    };
  }

  async getOlderMessages(
    roomId: string,
    cursor: string,
    limit: number = 50,
  ): Promise<MessagePage> {
    const messages = this.messagesByRoom[roomId] ?? [];
    const cursorIndex = messages.findIndex(message => message.id === cursor);

    if (cursorIndex <= 0) {
      return {
        messages: [],
      };
    }

    const startIndex = Math.max(0, cursorIndex - limit);
    const olderMessages = messages
      .slice(startIndex, cursorIndex)
      .map(message => ({ ...message }));
    const nextCursor = startIndex > 0 ? messages[startIndex].id : undefined;

    return {
      messages: olderMessages,
      nextCursor,
    };
  }

  async sendTextMessage(input: SendTextMessageInput): Promise<ChatMessage> {
    const currentUser = await authRepository.getCurrentUser();

    if (currentUser === null) {
      throw new Error('Cannot send a message without a signed-in user.');
    }

    const room = this.rooms.find(item => item.id === input.roomId);

    if (room === undefined) {
      throw new Error(`Cannot send a message to unknown room "${input.roomId}".`);
    }

    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: `msg-${input.roomId}-${Date.now()}`,
      roomId: input.roomId,
      text: input.text,
      createdAt: now,
      updatedAt: now,
      sender: {
        id: currentUser.id,
        displayName: currentUser.displayName,
        avatarUrl: currentUser.avatarUrl,
      },
    };

    const roomMessages = this.messagesByRoom[input.roomId] ?? [];
    roomMessages.push(message);
    this.messagesByRoom[input.roomId] = roomMessages;

    room.updatedAt = now;
    room.lastMessageId = message.id;
    room.lastMessagePreview = input.text;
    room.lastMessageAt = now;

    this.notifyRoomListeners(input.roomId);

    return { ...message };
  }

  async sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage> {
    const currentUser = await authRepository.getCurrentUser();

    if (currentUser === null) {
      throw new Error('Cannot send an image message without a signed-in user.');
    }

    const room = this.rooms.find(item => item.id === input.roomId);

    if (room === undefined) {
      throw new Error(
        `Cannot send an image message to unknown room "${input.roomId}".`,
      );
    }

    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: `img-${input.roomId}-${Date.now()}`,
      roomId: input.roomId,
      text: input.text,
      imageUrl: input.imageUri,
      createdAt: now,
      updatedAt: now,
      sender: {
        id: currentUser.id,
        displayName: currentUser.displayName,
        avatarUrl: currentUser.avatarUrl,
      },
    };

    const roomMessages = this.messagesByRoom[input.roomId] ?? [];
    roomMessages.push(message);
    this.messagesByRoom[input.roomId] = roomMessages;

    room.updatedAt = now;
    room.lastMessageId = message.id;
    room.lastMessagePreview = input.text ?? 'Image';
    room.lastMessageAt = now;

    this.notifyRoomListeners(input.roomId);

    return { ...message };
  }

  subscribeToRoomMessages(
    roomId: string,
    listener: RoomMessagesListener,
  ): Unsubscribe {
    const listeners = this.roomListeners.get(roomId) ?? [];
    listeners.push(listener);
    this.roomListeners.set(roomId, listeners);

    listener(this.getClonedMessages(roomId));

    return () => {
      const currentListeners = this.roomListeners.get(roomId) ?? [];
      const nextListeners = currentListeners.filter(item => item !== listener);

      if (nextListeners.length === 0) {
        this.roomListeners.delete(roomId);
        return;
      }

      this.roomListeners.set(roomId, nextListeners);
    };
  }

  async isSubscribedToRoomNotifications(roomId: string): Promise<boolean> {
    return this.rooms.some(room => room.id === roomId);
  }

  private notifyRoomListeners(roomId: string): void {
    const listeners = this.roomListeners.get(roomId) ?? [];
    const messages = this.getClonedMessages(roomId);

    listeners.forEach(listener => {
      listener(messages);
    });
  }

  private getClonedMessages(roomId: string): ChatMessage[] {
    return (this.messagesByRoom[roomId] ?? []).map(message => ({ ...message }));
  }
}

export const chatRepository = new ChatRepositoryImpl();
