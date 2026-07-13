import { AppRegistry } from 'react-native';
import App from './App';
import messaging from '@react-native-firebase/messaging';
import { showNotification } from './src/utils/notificationService';
import { ensureFirebaseApp } from './src/utils/firebaseBootstrap';
import { name as appName } from './app.json';

const setupFirebaseMessaging = async () => {
  try {
    await ensureFirebaseApp();

    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('📩 Background message received:', remoteMessage);
      await showNotification(remoteMessage);
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log(
            '🚀 App opened from quit state by tapping notification:',
            remoteMessage,
          );
        }
      });

    messaging().onMessage(async remoteMessage => {
      console.log('🟢 Foreground message:', remoteMessage);
      await showNotification(remoteMessage);
    });
  } catch (error) {
    console.error('Firebase bootstrap failed:', error);
  }
};

setupFirebaseMessaging();

AppRegistry.registerComponent(appName, () => App);
