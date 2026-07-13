// notificationService.js - Complete sound fix
import { Platform, PermissionsAndroid, Alert, Linking } from 'react-native';
import notifee, { AndroidImportance, AndroidVisibility } from '@notifee/react-native';
import messaging, { AuthorizationStatus } from '@react-native-firebase/messaging';
import { ensureFirebaseApp } from './firebaseBootstrap';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// Request notification permissions with sound
export async function requestNotificationPermission() {
  let hasPermission = false;

  try {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        try {
          const alreadyGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          if (alreadyGranted) {
            hasPermission = true;
          } else {
          const result = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          hasPermission =
            result === PermissionsAndroid.RESULTS.GRANTED;
            if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
              Alert.alert(
                'Notification Permission Blocked',
                'Please enable notifications from Settings to receive updates.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Open Settings', onPress: () => Linking.openSettings() },
                ]
              );
            }
          }
        } catch (err) {
          console.warn(err);
        }
      } else {
        hasPermission = true;
      }
    } else if (Platform.OS === 'ios') {
      const settings = await messaging().requestPermission({
        alert: true,
        badge: true,
        sound: true,
        provisional: false,
      });
      hasPermission =
        settings === AuthorizationStatus.AUTHORIZED ||
        settings === AuthorizationStatus.PROVISIONAL;

      await notifee.requestPermission({
        alert: true,
        badge: true,
        sound: true,
      });
    } else {
      hasPermission = true;
    }
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    hasPermission = false;
  }

  if (!hasPermission) {
    return null;
  }

  try {
    await ensureFirebaseApp();

    if (Platform.OS === 'ios') {
      await messaging().registerDeviceForRemoteMessages();
    }

    // Retry token fetch because APNs/FCM registration can be delayed on iOS.
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const token = await messaging().getToken();
      if (token) {
        console.log('📌 FCM Token:', token);
        return token;
      }

      if (attempt < 3) {
        await wait(1200);
      }
    }
  } catch (e) {
    console.warn('FCM token unavailable during initial fetch:', e);
  }

  try {
    // Last fallback: refresh and try once more.
    await messaging().deleteToken();
    const refreshedToken = await messaging().getToken();
    if (refreshedToken) {
      console.log('📌 Refreshed FCM Token:', refreshedToken);
      return refreshedToken;
    }
  } catch (e) {
    console.warn('FCM token refresh fallback failed:', e);
  }

  return null;
}



// Create channel with HIGH importance (crucial for sound)
export async function createSoundChannel() {
  try {
    const channelId = await notifee.createChannel({
      id: 'high_importance',
      name: 'High Importance Notifications',
      importance: AndroidImportance.HIGH, // This is KEY for sound
      sound: 'default',
      vibration: true,
      vibrationPattern: [300, 500],
      visibility: AndroidVisibility.PUBLIC, // Helps with sound on lock screen
    });

    console.log('✅ High importance channel created:', channelId);
    return channelId;
  } catch (error) {
    console.error('❌ Error creating sound channel:', error);
    return null;
  }
}

// Method 1: Using the high importance channel
export async function showNotificationWithSound(remoteMessage) {
  const { title, body } = remoteMessage.notification;

  try {
    // Ensure high importance channel exists
    await createSoundChannel();

    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId: 'high_importance',
        importance: AndroidImportance.HIGH, // Explicit importance
        sound: 'default',
        vibrationPattern: [300, 500],
        pressAction: {
          id: 'default',
        },
        showTimestamp: true,
        autoCancel: true,
      },
      ios: {
        sound: 'default',
        volume: 1.0,
      },
    });

    console.log('✅ High importance notification displayed!');
  } catch (error) {
    console.error('❌ Error displaying notification:', error);
  }
}

// Method 2: Force delete and recreate channel (for testing)
export async function recreateChannelAndTest() {
  try {
    console.log('🔄 Recreating channel...');

    // Delete existing channels
    await notifee.deleteChannel('default');
    await notifee.deleteChannel('high_importance');

    // Create fresh channel
    const channelId = await notifee.createChannel({
      id: 'high_importance',
      name: 'High Importance Notifications',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
      vibrationPattern: [500, 300, 500],
      visibility: AndroidVisibility.PUBLIC,
      description: 'Important notifications with sound',
    });

    console.log('✅ Fresh channel created:', channelId);

    // Test immediately
    await notifee.displayNotification({
      title: '🔊 Sound Test After Recreation',
      body: 'This should definitely play sound now!',
      android: {
        channelId: 'high_importance',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [500, 300, 500],
        pressAction: {
          id: 'default',
        },
      },
      ios: {
        sound: 'default',
        volume: 1.0,
      },
    });

    console.log('🔊 Test notification sent after channel recreation');
  } catch (error) {
    console.error('❌ Error recreating channel:', error);
  }
}

// Method 3: Check system settings and provide debug info
export async function debugNotificationSound() {
  try {
    console.log('🔍 Debugging notification sound...');

    // Check notification settings
    const settings = await notifee.getNotificationSettings();
    console.log('📱 Notification settings:', JSON.stringify(settings, null, 2));

    // Check channels
    if (Platform.OS === 'android') {
      const channels = await notifee.getChannels();
      console.log('📢 Available channels:', channels.length);

      channels.forEach(channel => {
        console.log(`Channel: ${channel.name}`);
        console.log(`- ID: ${channel.id}`);
        console.log(`- Importance: ${channel.importance}`);
        console.log(`- Sound: ${channel.sound}`);
        console.log(`- Vibration: ${channel.vibration}`);
        console.log('---');
      });

      // Find our channel
      const ourChannel = channels.find(ch => ch.id === 'high_importance');
      if (ourChannel) {
        console.log('✅ Our channel found with sound:', ourChannel.sound);
      } else {
        console.log('❌ Our channel not found!');
      }
    }

    // Check if Do Not Disturb might be on
    console.log('⚠️ If no sound, check:');
    console.log('1. Device volume is up');
    console.log('2. Do Not Disturb is OFF');
    console.log('3. App notification settings allow sound');
    console.log('4. Battery optimization is disabled for your app');

  } catch (error) {
    console.error('❌ Error debugging:', error);
  }
}

// Method 4: Alternative using Firebase notification directly
export async function showFirebaseNotification(remoteMessage) {
  try {
    console.log('🔥 Using Firebase notification method');

    // For Firebase, let the system handle the notification sound
    // This works when the app is in background/killed state

    const { title, body } = remoteMessage.notification;

    // Create a local notification that mimics Firebase format
    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId: 'high_importance',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        // Try different sound approaches
        defaults: [0, 1, 2, 4], // DEFAULT_SOUND, DEFAULT_VIBRATE, DEFAULT_LIGHTS, DEFAULT_ALL
        pressAction: {
          id: 'default',
        },
        largeIcon: 'ic_large'
      },
      ios: {
        sound: 'default',
        volume: 1.0,
      },
    });

  } catch (error) {
    console.error('❌ Firebase notification error:', error);
  }
}

// Method 5: Test all sound methods
// export async function testAllSoundMethods() {
//   console.log('🧪 Testing all sound methods...');

//   // Test 1: Basic sound
//   setTimeout(async () => {
//     await notifee.displayNotification({
//       title: '🔊 Test 1: Basic Sound',
//       body: 'Basic notification with sound',
//       android: {
//         channelId: 'high_importance',
//         sound: 'default',
//       },
//       ios: {
//         sound: 'default',
//       },
//     });
//     console.log('Test 1 sent');
//   }, 1000);

//   // Test 2: High importance
//   setTimeout(async () => {
//     await notifee.displayNotification({
//       title: '🔊 Test 2: High Importance',
//       body: 'High importance notification',
//       android: {
//         channelId: 'high_importance',
//         importance: AndroidImportance.HIGH,
//         sound: 'default',
//         smallIcon: 'ic_stat_notification',
//       },
//       ios: {
//         sound: 'default',
//       },
//     });
//     console.log('Test 2 sent');
//   }, 3000);

//   // Test 3: With vibration
//   setTimeout(async () => {
//     await notifee.displayNotification({
//       title: '🔊 Test 3: Sound + Vibration',
//       body: 'Sound with vibration',
//       android: {
//         channelId: 'high_importance',
//         importance: AndroidImportance.HIGH,
//         sound: 'default',
//         vibrationPattern: [500, 500, 500],
//       },
//       ios: {
//         sound: 'default',
//         volume: 1.0,
//       },
//     });
//     console.log('Test 3 sent');
//   }, 5000);
// }

// Initialize everything
export async function initializeNotificationSound() {
  try {
    console.log('🚀 Initializing notification sound system...');

    // Request permissions first
    await requestNotificationPermission();

    // Create the sound channel
    await createSoundChannel();

    // Debug current state
    await debugNotificationSound();

    console.log('✅ Notification sound system initialized');

  } catch (error) {
    console.error('❌ Error initializing sound:', error);
  }
}

// Your main function - use this one
export async function showNotification(remoteMessage) {
  // Try the high importance method first
  await showNotificationWithSound(remoteMessage);
}
