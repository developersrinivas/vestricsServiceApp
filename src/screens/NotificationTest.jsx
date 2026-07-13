// import React, { useEffect } from 'react';
// import { View, Button, StyleSheet } from 'react-native';

// // Import the separated notification functions
// import { requestNotificationPermission, showNotification } from '../utils/notificationService';

// export default function NotificationTest() {
//   // On component mount, request notification permissions using the service.
//   useEffect(() => {
//     requestNotificationPermission();
//   }, []);

//   function handleShowNotification() {
//     // Call the displayNotification function from the service.
//     showNotification(
//       '🚀 New Notification!',
//       'This was triggered from the notification service.'
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <Button title="Show Notification" onPress={handleShowNotification} />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F5FCFF',
//   },
// });



import React, { useEffect } from 'react';
import { View, Button, StyleSheet } from 'react-native';
import { requestNotificationPermission, showNotification } from '../utils/notificationService';

export default function NotificationTest() {
  useEffect(() => {
    requestNotificationPermission(); // 👉 Will log FCM token in console
  }, []);

  return (
    <View style={styles.container}>
      <Button
        title="Show Local Notification"
        onPress={() =>
          showNotification('🚀 Local Test', 'This is a test notification.')
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

