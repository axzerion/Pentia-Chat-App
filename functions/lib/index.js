"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notifyRoomParticipants = void 0;
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const messaging_1 = require("firebase-admin/messaging");
const firebase_functions_1 = require("firebase-functions");
const firestore_2 = require("firebase-functions/v2/firestore");
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
const messaging = (0, messaging_1.getMessaging)();
const USER_DEVICES_SUBCOLLECTION = 'devices';
const ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION = 'notificationPreferences';
const CHAT_MESSAGE_OPEN_ACTION = 'PENTIA_CHAT_OPEN_ROOM';
function getNotificationBody(message) {
    const trimmedText = message.text?.trim();
    if (trimmedText) {
        return trimmedText;
    }
    if (message.type === 'image' || message.imageUrl) {
        return 'Sent a photo';
    }
    return 'New message';
}
exports.notifyRoomParticipants = (0, firestore_2.onDocumentCreated)('chatRooms/{roomId}/messages/{messageId}', async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
        firebase_functions_1.logger.warn('Message creation trigger ran without snapshot data.');
        return;
    }
    const roomId = event.params.roomId;
    const messageId = event.params.messageId;
    const message = snapshot.data();
    const senderId = message.senderId?.trim();
    if (!senderId) {
        firebase_functions_1.logger.warn('Skipping notification fan-out because senderId was missing.', {
            roomId,
            messageId,
        });
        return;
    }
    const [roomSnapshot, preferenceSnapshots] = await Promise.all([
        db.collection('chatRooms').doc(roomId).get(),
        db
            .collection('chatRooms')
            .doc(roomId)
            .collection(ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION)
            .where('enabled', '==', true)
            .get(),
    ]);
    const targetUserIds = preferenceSnapshots.docs
        .map(documentSnapshot => {
        const data = documentSnapshot.data();
        return data.userId ?? documentSnapshot.id;
    })
        .filter(userId => typeof userId === 'string' && userId.length > 0)
        .filter(userId => userId !== senderId);
    if (targetUserIds.length === 0) {
        firebase_functions_1.logger.info('No opted-in recipients found for chat room notification.', {
            roomId,
            messageId,
        });
        return;
    }
    const deviceSnapshots = await Promise.all(targetUserIds.map(userId => db
        .collection('users')
        .doc(userId)
        .collection(USER_DEVICES_SUBCOLLECTION)
        .get()));
    const tokenDocuments = deviceSnapshots.flatMap(deviceSnapshot => deviceSnapshot.docs);
    const tokens = tokenDocuments
        .map(documentSnapshot => {
        const data = documentSnapshot.data();
        return {
            token: data.token?.trim(),
            ref: documentSnapshot.ref,
        };
    })
        .filter((tokenEntry) => {
        return typeof tokenEntry.token === 'string' && tokenEntry.token.length > 0;
    });
    if (tokens.length === 0) {
        firebase_functions_1.logger.info('No device tokens found for opted-in recipients.', {
            roomId,
            messageId,
            targetUserIds,
        });
        return;
    }
    const roomName = (typeof roomSnapshot.get('name') === 'string' && roomSnapshot.get('name')) ||
        'Chat room';
    const senderName = message.senderName?.trim() || 'Someone';
    const notificationBody = getNotificationBody(message);
    const notificationTitle = roomName;
    const notificationText = `${senderName}: ${notificationBody}`;
    const deepLink = `pentiachat://room/${encodeURIComponent(roomId)}?messageId=${encodeURIComponent(messageId)}`;
    const response = await messaging.sendEachForMulticast({
        tokens: tokens.map(tokenEntry => tokenEntry.token),
        notification: {
            title: notificationTitle,
            body: notificationText,
        },
        data: {
            type: 'chat_message',
            roomId,
            messageId,
            senderId,
            title: notificationTitle,
            body: notificationText,
            deepLink,
        },
        android: {
            priority: 'high',
            notification: {
                clickAction: CHAT_MESSAGE_OPEN_ACTION,
                channelId: 'chat_messages',
            },
        },
    });
    if (response.failureCount === 0) {
        firebase_functions_1.logger.info('Sent chat room notification.', {
            roomId,
            messageId,
            recipientCount: response.successCount,
        });
        return;
    }
    const invalidTokenRefs = response.responses
        .map((sendResponse, index) => {
        if (sendResponse.success) {
            return null;
        }
        const errorCode = sendResponse.error?.code;
        if (errorCode === 'messaging/invalid-registration-token' ||
            errorCode === 'messaging/registration-token-not-registered') {
            return tokens[index]?.ref ?? null;
        }
        firebase_functions_1.logger.error('Failed to send chat notification to device token.', {
            roomId,
            messageId,
            errorCode,
            errorMessage: sendResponse.error?.message,
        });
        return null;
    })
        .filter((value) => value !== null);
    if (invalidTokenRefs.length > 0) {
        await Promise.all(invalidTokenRefs.map(documentRef => documentRef.delete()));
        firebase_functions_1.logger.info('Removed invalid device tokens after FCM send failure.', {
            roomId,
            messageId,
            removedTokenCount: invalidTokenRefs.length,
        });
    }
});
//# sourceMappingURL=index.js.map