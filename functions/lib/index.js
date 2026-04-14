"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendRoomMessageNotifications = void 0;
const admin = __importStar(require("firebase-admin"));
const firestore_1 = require("firebase-functions/v2/firestore");
admin.initializeApp();
const db = admin.firestore();
exports.sendRoomMessageNotifications = (0, firestore_1.onDocumentCreated)('chatRooms/{roomId}/messages/{messageId}', async (event) => {
    const roomId = event.params.roomId;
    const snapshot = event.data;
    if (!snapshot) {
        return;
    }
    const message = snapshot.data();
    const senderId = message.senderId;
    if (!senderId) {
        return;
    }
    const roomSnapshot = await db.collection('chatRooms').doc(roomId).get();
    const roomName = typeof roomSnapshot.get('name') === 'string'
        ? roomSnapshot.get('name')
        : 'Chat Room';
    const preferenceSnapshots = await db
        .collectionGroup('roomNotificationPrefs')
        .where('roomId', '==', roomId)
        .get();
    const recipientUserIds = Array.from(new Set(preferenceSnapshots.docs
        .map(doc => doc.data())
        .filter(pref => pref.enabled === true && pref.userId && pref.userId !== senderId)
        .map(pref => pref.userId)));
    if (recipientUserIds.length === 0) {
        return;
    }
    const tokenEntries = await Promise.all(recipientUserIds.map(async (userId) => {
        const devicesSnapshot = await db
            .collection('users')
            .doc(userId)
            .collection('devices')
            .get();
        return devicesSnapshot.docs.map(doc => ({
            token: doc.get('token'),
            docRef: doc.ref,
        }));
    }));
    const deviceTokens = tokenEntries.flat().filter(item => item.token);
    if (deviceTokens.length === 0) {
        return;
    }
    const bodyText = typeof message.text === 'string' && message.text.trim().length > 0
        ? `${message.senderName ?? 'Someone'}: ${message.text.trim()}`
        : `${message.senderName ?? 'Someone'} sent a message`;
    const response = await admin.messaging().sendEachForMulticast({
        tokens: deviceTokens.map(item => item.token),
        notification: {
            title: roomName,
            body: bodyText,
        },
        data: {
            roomId,
            deepLink: `pentiachat://room/${roomId}`,
            type: 'chat_message',
        },
        android: {
            priority: 'high',
            notification: {
                channelId: 'chat-messages',
                sound: 'default',
                defaultSound: true,
                defaultVibrateTimings: true,
            },
        },
        apns: {
            payload: {
                aps: {
                    sound: 'default',
                    badge: 1,
                },
            },
        },
    });
    console.log('FCM multicast result', {
        roomId,
        requestedCount: deviceTokens.length,
        successCount: response.successCount,
        failureCount: response.failureCount,
    });
    response.responses.forEach((result, index) => {
        if (result.success) {
            console.log('FCM sent', {
                token: deviceTokens[index]?.token,
                messageId: result.messageId,
            });
            return;
        }
        console.error('FCM send failed', {
            token: deviceTokens[index]?.token,
            errorCode: result.error?.code,
            errorMessage: result.error?.message,
        });
    });
    const invalidCodes = new Set([
        'messaging/invalid-registration-token',
        'messaging/registration-token-not-registered',
    ]);
    await Promise.all(response.responses.map(async (result, index) => {
        if (!result.success &&
            result.error &&
            invalidCodes.has(result.error.code)) {
            await deviceTokens[index]?.docRef.delete();
        }
    }));
});
//# sourceMappingURL=index.js.map