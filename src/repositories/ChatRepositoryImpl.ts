import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { ChatMessage, ChatRoom } from '../models';
import {
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  SubscriptionOptions,
  Unsubscribe,
} from '../types';
import { firebaseStorageService } from '../services/storage';
import { authRepository } from './AuthRepositoryImpl';
import { ChatRepository } from './ChatRepository';

type FirestoreTimestamp =
  | FirebaseFirestoreTypes.Timestamp
  | FirebaseFirestoreTypes.FieldValue
  | null
  | undefined;

interface FirestoreChatRoomDocument {
  id?: string;
  name?: string | null;
  sortOrder?: number | null;
  description?: string | null;
  lastMessageSenderName?: string | null;
  lastMessageText?: string | null;
  lastMessageAt?: FirestoreTimestamp;
  updatedAt?: FirestoreTimestamp;
}

interface FirestoreChatMessageDocument {
  id?: string;
  text?: string;
  imageUrl?: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  createdAt?: FirestoreTimestamp;
  updatedAt?: FirestoreTimestamp;
  type?: 'text' | 'image';
}

interface FirestoreReadReceiptDocument {
  lastReadAt?: FirestoreTimestamp;
}

interface LastMessageSummary {
  senderName?: string;
}

const CHAT_ROOMS_COLLECTION = 'chatRooms';
const MESSAGES_SUBCOLLECTION = 'messages';
const READ_RECEIPTS_SUBCOLLECTION = 'readReceipts';
const DEFAULT_MESSAGES_LIMIT = 50;

firestore().settings({
  ignoreUndefinedProperties: true,
});

function toErrorMessage(prefix: string, error: unknown): Error {
  if (error instanceof Error) {
    return new Error(`${prefix} ${error.message}`);
  }

  return new Error(prefix);
}

function toIsoDateString(
  value: FirestoreTimestamp,
  fallback: string,
): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate().toISOString();
  }

  return fallback;
}

function toOptionalTrimmedString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmedValue = value.trim();

  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

function toSortOrder(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : Number.MAX_SAFE_INTEGER;
}

function compareRoomsByLastMessage(leftRoom: ChatRoom, rightRoom: ChatRoom): number {
  const leftTimestamp = leftRoom.lastMessageAt ?? leftRoom.updatedAt;
  const rightTimestamp = rightRoom.lastMessageAt ?? rightRoom.updatedAt;
  const timestampDifference =
    new Date(rightTimestamp).getTime() - new Date(leftTimestamp).getTime();

  if (timestampDifference !== 0) {
    return timestampDifference;
  }

  return leftRoom.sortOrder - rightRoom.sortOrder;
}

function getPreferredSenderName(currentUser: {
  displayName?: string;
  email?: string;
}): string {
  const displayName = currentUser.displayName?.trim();

  if (displayName) {
    return displayName;
  }

  const email = currentUser.email?.trim();

  if (email) {
    return email;
  }

  return 'Unknown user';
}

function getImageStoragePath(roomId: string, messageId: string, imageUri: string): string {
  const sanitizedUri = imageUri.split('?')[0];
  const extensionMatch = sanitizedUri.match(/\.([a-zA-Z0-9]+)$/);
  const extension = extensionMatch?.[1]?.toLowerCase() ?? 'jpg';

  return `chatRooms/${roomId}/messages/${messageId}.${extension}`;
}

function mapChatRoomDocument(
  snapshot: FirebaseFirestoreTypes.DocumentSnapshot<FirestoreChatRoomDocument>,
): ChatRoom {
  const data = snapshot.data();
  const fallbackIso = new Date(0).toISOString();
  const updatedAt = toIsoDateString(data?.updatedAt, fallbackIso);
  const lastMessageSenderName = toOptionalTrimmedString(data?.lastMessageSenderName);
  const lastMessageText = toOptionalTrimmedString(data?.lastMessageText);
  const lastMessageAt =
    data?.lastMessageAt === null || data?.lastMessageAt === undefined
      ? undefined
      : toIsoDateString(data.lastMessageAt, updatedAt);

  return {
    id: snapshot.id,
    name: toOptionalTrimmedString(data?.name) ?? 'Unnamed room',
    sortOrder: toSortOrder(data?.sortOrder),
    unreadCount: 0,
    description: toOptionalTrimmedString(data?.description),
    createdAt: updatedAt,
    updatedAt,
    createdBy: {
      id: 'system',
      displayName: 'System',
      avatarUrl: undefined,
    },
    memberIds: [],
    lastMessageSenderName,
    lastMessageText,
    lastMessagePreview: lastMessageText,
    lastMessageAt,
  };
}

function mapChatMessageDocument(
  roomId: string,
  snapshot: FirebaseFirestoreTypes.DocumentSnapshot<FirestoreChatMessageDocument>,
): ChatMessage {
  const data = snapshot.data();
  const fallbackIso = new Date(0).toISOString();
  const createdAt = toIsoDateString(data?.createdAt, fallbackIso);
  const updatedAt = toIsoDateString(data?.updatedAt ?? data?.createdAt, createdAt);
  const text = data?.text?.trim() || undefined;
  const type = data?.type ?? 'text';
  const imageUrl = toOptionalTrimmedString(data?.imageUrl);

  return {
    id: snapshot.id,
    roomId,
    type,
    text,
    imageUrl,
    createdAt,
    updatedAt,
    sender: {
      id: data?.senderId?.trim() || 'unknown',
      displayName: data?.senderName?.trim() || 'Unknown user',
      avatarUrl: data?.senderAvatar?.trim() || undefined,
    },
  };
}

export class ChatRepositoryImpl implements ChatRepository {
  private readonly db = firestore();

  private async hydrateLastMessageSenderName(room: ChatRoom): Promise<ChatRoom> {
    if (room.lastMessageSenderName || !room.lastMessageAt) {
      return room;
    }

    try {
      const latestMessageSnapshot = await this.getMessagesCollection(room.id)
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();

      const latestMessage = latestMessageSnapshot.docs[0]?.data() as
        | LastMessageSummary
        | undefined;
      const senderName = toOptionalTrimmedString(latestMessage?.senderName);

      return senderName
        ? {
            ...room,
            lastMessageSenderName: senderName,
          }
        : room;
    } catch {
      return room;
    }
  }

  async getChatRooms(): Promise<ChatRoom[]> {
    try {
      const snapshot = await this.getChatRoomsCollection()
        .orderBy('lastMessageAt', 'desc')
        .get();

      return snapshot.docs
        .map(documentSnapshot => mapChatRoomDocument(documentSnapshot))
        .sort(compareRoomsByLastMessage);
    } catch (error) {
      throw toErrorMessage('Unable to load chat rooms.', error);
    }
  }

  async getChatRoomsWithUnreadCounts(userId: string): Promise<ChatRoom[]> {
    try {
      const rooms = await Promise.all(
        (await this.getChatRooms()).map(room => this.hydrateLastMessageSenderName(room)),
      );

      return Promise.all(
        rooms.map(async room => {
          const unreadCount = await this.getUnreadCount(userId, room.id);

          return {
            ...room,
            unreadCount,
          };
        }),
      );
    } catch (error) {
      throw toErrorMessage('Unable to load chat rooms with unread counts.', error);
    }
  }

  async getRoomReadState(
    userId: string,
    roomId: string,
  ): Promise<string | undefined> {
    try {
      const snapshot = await this.getRoomStateDocument(userId, roomId).get();

      if (!snapshot.exists()) {
        return undefined;
      }

      const lastReadAt = snapshot.get('lastReadAt') as FirestoreTimestamp;

      if (lastReadAt === undefined || lastReadAt === null) {
        return undefined;
      }

      return toIsoDateString(lastReadAt, new Date(0).toISOString());
    } catch (error) {
      throw toErrorMessage('Unable to load room read state.', error);
    }
  }

  async markRoomAsRead(userId: string, roomId: string): Promise<void> {
    try {
      await this.getRoomStateDocument(userId, roomId).set(
        {
          lastReadAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    } catch (error) {
      throw toErrorMessage('Unable to mark room as read.', error);
    }
  }

  async getUnreadCount(userId: string, roomId: string): Promise<number> {
    try {
      const lastReadAt = await this.getRoomReadState(userId, roomId);
      const messagesCollection = this.getMessagesCollection(roomId);

      if (lastReadAt === undefined) {
        const snapshot = await messagesCollection.get();

        return snapshot.size;
      }

      const unreadSnapshot = await messagesCollection
        .where(
          'createdAt',
          '>',
          firestore.Timestamp.fromDate(new Date(lastReadAt)),
        )
        .get();

      return unreadSnapshot.size;
    } catch (error) {
      throw toErrorMessage('Unable to load unread count.', error);
    }
  }

  subscribeToChatRooms(
    listener: (rooms: ChatRoom[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe {
    return this.getChatRoomsCollection()
      .orderBy('lastMessageAt', 'desc')
      .onSnapshot(
        snapshot => {
          const rooms = snapshot.docs
            .map(documentSnapshot => mapChatRoomDocument(documentSnapshot))
            .sort(compareRoomsByLastMessage);

          listener(rooms);
        },
        error => {
          options?.onError?.(toErrorMessage('Unable to subscribe to chat rooms.', error));
        },
      );
  }

  async getRooms(): Promise<ChatRoom[]> {
    return this.getChatRooms();
  }

  async openRoom(roomId: string): Promise<ChatRoom | null> {
    try {
      const snapshot = await this.getChatRoomsCollection().doc(roomId).get();

      return snapshot.exists() ? mapChatRoomDocument(snapshot) : null;
    } catch (error) {
      throw toErrorMessage('Unable to open chat room.', error);
    }
  }

  async getRoomById(roomId: string): Promise<ChatRoom | null> {
    return this.openRoom(roomId);
  }

  async getRecentMessages(
    roomId: string,
    limit: number = DEFAULT_MESSAGES_LIMIT,
  ): Promise<MessagePage> {
    try {
      const snapshot = await this.getMessagesCollection(roomId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
      const messages = snapshot.docs.map(documentSnapshot =>
        mapChatMessageDocument(roomId, documentSnapshot),
      );
      const nextCursor =
        snapshot.docs.length === limit
          ? snapshot.docs[snapshot.docs.length - 1]?.id
          : undefined;

      return {
        messages,
        nextCursor,
      };
    } catch (error) {
      throw toErrorMessage('Unable to load recent messages.', error);
    }
  }

  async getOlderMessages(
    roomId: string,
    cursor: string,
    limit: number = DEFAULT_MESSAGES_LIMIT,
  ): Promise<MessagePage> {
    try {
      const cursorSnapshot = await this.getMessagesCollection(roomId).doc(cursor).get();

      if (!cursorSnapshot.exists()) {
        return {
          messages: [],
        };
      }

      const createdAt = cursorSnapshot.get('createdAt') as FirestoreTimestamp;

      if (createdAt === undefined || createdAt === null) {
        return {
          messages: [],
        };
      }

      const querySnapshot = await this.getMessagesCollection(roomId)
        .orderBy('createdAt', 'desc')
        .startAfter(createdAt)
        .limit(limit)
        .get();

      const messages = querySnapshot.docs.map(documentSnapshot =>
        mapChatMessageDocument(roomId, documentSnapshot),
      );
      const nextCursor =
        querySnapshot.docs.length === limit
          ? querySnapshot.docs[querySnapshot.docs.length - 1]?.id
          : undefined;

      return {
        messages,
        nextCursor,
      };
    } catch (error) {
      throw toErrorMessage('Unable to load older messages.', error);
    }
  }

  async sendMessage(input: SendTextMessageInput): Promise<ChatMessage> {
    const currentUser = await authRepository.getCurrentUser();

    if (currentUser === null) {
      throw new Error('Cannot send a message without a signed-in user.');
    }

    const roomReference = this.db
      .collection(CHAT_ROOMS_COLLECTION)
      .doc(input.roomId) as FirebaseFirestoreTypes.DocumentReference<FirestoreChatRoomDocument>;
    const roomSnapshot = await roomReference.get();

    if (!roomSnapshot.exists()) {
      throw new Error(`Cannot send a message to unknown room "${input.roomId}".`);
    }

    const trimmedText = input.text.trim();

    if (trimmedText.length === 0) {
      throw new Error('Message text cannot be empty.');
    }

    const messagesCollection = this.getMessagesCollection(input.roomId);
    const messageReference = messagesCollection.doc();
    const now = new Date().toISOString();
    const serverTimestamp = firestore.FieldValue.serverTimestamp();
    const senderName = getPreferredSenderName(currentUser);
    const messageDocument: FirestoreChatMessageDocument = {
      id: messageReference.id,
      text: trimmedText,
      senderId: currentUser.id,
      senderName,
      senderAvatar: currentUser.avatarUrl,
      createdAt: serverTimestamp,
      updatedAt: serverTimestamp,
      type: 'text',
    };

    try {
      const batch = this.db.batch();

      batch.set(messageReference, messageDocument);
      batch.set(
        roomReference,
        {
          id: input.roomId,
          lastMessageSenderName: senderName,
          lastMessageText: trimmedText,
          lastMessageAt: serverTimestamp,
          updatedAt: serverTimestamp,
        },
        { merge: true },
      );

      await batch.commit();

      const savedMessageSnapshot = await messageReference.get();

      if (!savedMessageSnapshot.exists()) {
        return {
          id: messageReference.id,
          roomId: input.roomId,
          type: 'text',
          text: trimmedText,
          createdAt: now,
          updatedAt: now,
          sender: {
            id: currentUser.id,
            displayName: senderName,
            avatarUrl: currentUser.avatarUrl,
          },
        };
      }

      return mapChatMessageDocument(input.roomId, savedMessageSnapshot);
    } catch (error) {
      throw toErrorMessage('Unable to send message.', error);
    }
  }

  async sendTextMessage(input: SendTextMessageInput): Promise<ChatMessage> {
    return this.sendMessage(input);
  }

  async hasUserSentMessageInRoom(userId: string, roomId: string): Promise<boolean> {
    try {
      const snapshot = await this.getMessagesCollection(roomId)
        .where('senderId', '==', userId)
        .limit(1)
        .get();

      return !snapshot.empty;
    } catch (error) {
      throw toErrorMessage(
        'Unable to determine room notification prompt state.',
        error,
      );
    }
  }

  async sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage> {
    const currentUser = await authRepository.getCurrentUser();

    if (currentUser === null) {
      throw new Error('Cannot send an image without a signed-in user.');
    }

    const roomReference = this.db
      .collection(CHAT_ROOMS_COLLECTION)
      .doc(input.roomId) as FirebaseFirestoreTypes.DocumentReference<FirestoreChatRoomDocument>;
    const roomSnapshot = await roomReference.get();

    if (!roomSnapshot.exists()) {
      throw new Error(`Cannot send an image to unknown room "${input.roomId}".`);
    }

    const imageUri = input.imageUri.trim();
    const trimmedText = input.text?.trim();

    if (imageUri.length === 0) {
      throw new Error('Image URI is required.');
    }

    const messagesCollection = this.getMessagesCollection(input.roomId);
    const messageReference = messagesCollection.doc();
    const now = new Date().toISOString();
    const serverTimestamp = firestore.FieldValue.serverTimestamp();
    const senderName = getPreferredSenderName(currentUser);
    const storagePath = getImageStoragePath(input.roomId, messageReference.id, imageUri);

    try {
      const imageUrl = await firebaseStorageService.uploadImage(imageUri, storagePath);
      const messageDocument: FirestoreChatMessageDocument = {
        id: messageReference.id,
        imageUrl,
        senderId: currentUser.id,
        senderName,
        createdAt: serverTimestamp,
        updatedAt: serverTimestamp,
        type: 'image',
      };

      if (trimmedText && trimmedText.length > 0) {
        messageDocument.text = trimmedText;
      }

      if (currentUser.avatarUrl && currentUser.avatarUrl.length > 0) {
        messageDocument.senderAvatar = currentUser.avatarUrl;
      }

      console.log(
        'FINAL MESSAGE DOCUMENT',
        JSON.stringify(messageDocument, null, 2),
      );

      const batch = this.db.batch();

      batch.set(messageReference, messageDocument);
      batch.set(
        roomReference,
        {
          id: input.roomId,
          lastMessageSenderName: senderName,
          lastMessageText:
            trimmedText && trimmedText.length > 0 ? trimmedText : 'Sent a photo',
          lastMessageAt: serverTimestamp,
          updatedAt: serverTimestamp,
        },
        { merge: true },
      );

      await batch.commit();

      const savedMessageSnapshot = await messageReference.get();

      if (!savedMessageSnapshot.exists()) {
        return {
          id: messageReference.id,
          roomId: input.roomId,
          type: 'image',
          text: trimmedText,
          imageUrl,
          createdAt: now,
          updatedAt: now,
          sender: {
            id: currentUser.id,
            displayName: senderName,
            avatarUrl: currentUser.avatarUrl,
          },
        };
      }

      return mapChatMessageDocument(input.roomId, savedMessageSnapshot);
    } catch (error) {
      throw toErrorMessage('Unable to send image message.', error);
    }
  }

  subscribeToMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe {
    return this.getMessagesCollection(roomId)
      .orderBy('createdAt', 'desc')
      .limit(DEFAULT_MESSAGES_LIMIT)
      .onSnapshot(
        snapshot => {
          listener(
            snapshot.docs.map(documentSnapshot =>
              mapChatMessageDocument(roomId, documentSnapshot),
            ),
          );
        },
        error => {
          options?.onError?.(toErrorMessage('Unable to subscribe to messages.', error));
        },
      );
  }

  subscribeToRoomMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe {
    return this.subscribeToMessages(roomId, listener, options);
  }

  async isSubscribedToRoomNotifications(roomId: string): Promise<boolean> {
    const room = await this.openRoom(roomId);

    return room !== null;
  }

  private getChatRoomsCollection() {
    return this.db.collection(
      CHAT_ROOMS_COLLECTION,
    ) as FirebaseFirestoreTypes.CollectionReference<FirestoreChatRoomDocument>;
  }

  private getMessagesCollection(roomId: string) {
    return this.getChatRoomsCollection()
      .doc(roomId)
      .collection(
        MESSAGES_SUBCOLLECTION,
      ) as FirebaseFirestoreTypes.CollectionReference<FirestoreChatMessageDocument>;
  }

  private getRoomStateDocument(userId: string, roomId: string) {
    return this.getChatRoomsCollection()
      .doc(roomId)
      .collection(
        READ_RECEIPTS_SUBCOLLECTION,
      )
      .doc(userId) as FirebaseFirestoreTypes.DocumentReference<FirestoreReadReceiptDocument>;
  }
}

export const chatRepository = new ChatRepositoryImpl();
