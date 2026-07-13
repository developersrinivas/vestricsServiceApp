import { Platform } from 'react-native';
import firebase from '@react-native-firebase/app';

const IOS_OPTIONS = {
  appId: '1:166133268303:ios:5b9bec009a553432914f3a',
  apiKey: 'AIzaSyAc9gOy69siE2ZcH8n8M3nhNaUpUEEsunU',
  projectId: 'serviceapp-987b3',
  messagingSenderId: '166133268303',
  databaseURL: 'https://serviceapp-987b3-default-rtdb.firebaseio.com',
  storageBucket: 'serviceapp-987b3.firebasestorage.app',
};

const ANDROID_OPTIONS = {
  appId: '1:613180731521:android:aa1ed1bbba9c62dcb85d80',
  apiKey: 'AIzaSyDeetKFMV4bBo500AqIEui1cJQsrhTauhc',
  projectId: 'sapbos-b3da7',
  messagingSenderId: '613180731521',
  databaseURL: 'https://sapbos-b3da7-default-rtdb.firebaseio.com',
  storageBucket: 'sapbos-b3da7.firebasestorage.app',
};

export async function ensureFirebaseApp() {
  if (firebase.apps.length > 0) {
    return firebase.app();
  }

  const options = Platform.OS === 'ios' ? IOS_OPTIONS : ANDROID_OPTIONS;
  await firebase.initializeApp(options);
  return firebase.app();
}
