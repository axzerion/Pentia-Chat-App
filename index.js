/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerBackgroundMessagingHandler } from './src/services/notifications/registerBackgroundMessaging';

registerBackgroundMessagingHandler();
AppRegistry.registerComponent(appName, () => App);
