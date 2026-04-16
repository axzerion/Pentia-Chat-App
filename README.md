# PentiaChatApp

PentiaChatApp is a React Native chat application built with Firebase. It includes authentication, a chat room overview, realtime messaging, image messages, room-level notification preferences, push notifications, and deep linking from notifications into chat rooms.

The project is structured to keep app wiring, feature logic, shared code, and backend notification handling clearly separated for easier review and maintenance.

## Setup And Run

### Prerequisites
- Node.js `>= 22.11.0`
- React Native Android environment configured
- Firebase project configured for Authentication, Firestore, Storage, and Messaging
- `android/app/google-services.json` present

### Install
```bash
npm install
cd functions
npm install
cd ..
```

### Run
```bash
npm start
OR
npm react-native (add --reset-cache if issues)
then
npm run android
```

### Verification
```bash
npx tsc --noEmit
npm test
```

Note: `npm test` currently needs additional Jest mocking/configuration for some native modules such as `@react-native-firebase/auth`.

## Architecture Overview

### `src/app`
Top-level app shell. This layer contains the app entrypoint, provider composition, navigation container setup, linking configuration, and root navigator.

### `src/features`
Feature-oriented modules grouped by responsibility:
- `auth`: sign-in flows and auth state
- `chatRooms`: room list and room repository access
- `chatRoom`: single-room messaging, pagination, and send flows
- `notifications`: token registration, room preferences, foreground banners, and routing
- `media`: image upload support
- `splash`: startup/loading screen

### `src/shared`
Cross-feature building blocks such as shared components, theme, route constants, types, and small utility helpers.

### `functions`
Firebase Cloud Functions used for backend notification fan-out when new chat messages are created.

## Task Requirement Checklist

### Implemented Features
- Splash screen during startup
- Login screen with Firebase-backed Google and Facebook sign-in
- Chat room overview
- Realtime chat messages
- Text message sending
- Image message upload and sending
- Push notifications for new messages
- Deep linking from notifications into chat rooms
- Room-level notification preferences

### Code Quality And Structure
- Feature-based project structure
- Clear separation between `app`, `features`, `shared`, and `functions`
- Repository/service abstractions around Firebase access
- Smaller hooks extracted for notification and chat-room concerns
- Shared helper for more consistent warning/error handling

## Firebase, Notifications And Deep Linking

- Firebase Authentication is used for sign-in.
- Firestore stores users, rooms, messages, device tokens, and room notification preferences.
- Firebase Storage stores uploaded chat images.
- Firebase Cloud Functions send FCM notifications to opted-in room participants.
- The app uses the `pentiachat://` deep link scheme to open chat rooms from notifications.

## Notes For Review

- Main mobile app code lives in `src/`.
- Backend notification logic lives in `functions/src/index.ts`.
- Android notifications depend on FCM availability and Android notification permission.
- Facebook login has had first-run instability during development, so that flow is worth checking directly on device/emulator during evaluation.

## Known Limitations

- `npm test` currently requires additional Jest mocking/configuration for native modules such as `@react-native-firebase/auth`.
- Facebook login has shown first-run instability during development and may still have such.
- iOS has not been the main validation target for this project (no Mac available to test on) and support is therefore limited.