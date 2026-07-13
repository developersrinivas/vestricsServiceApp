import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authenticate, updateDeviceToken } from '../api/APIs';
import { CommonActions } from '@react-navigation/native';
import { requestNotificationPermission } from '../utils/notificationService';

const syncDeviceTokenInBackground = async credentials => {
  try {
    const token = await requestNotificationPermission();

    if (!token) {
      console.warn('FCM token still unavailable after login; skipping device token sync.');
      return;
    }

    const response = await updateDeviceToken({
      ...credentials,
      DeviceToken: token,
    });

    if (response?.Status === 'Success') {
      console.log('FCM token synced successfully after login.');
    } else {
      console.warn('FCM token sync did not succeed:', response?.Message || 'Unknown response');
    }
  } catch (error) {
    console.warn('Background FCM token sync failed:', error);
  }
};

export default function LoginScreen({ navigation, setIsLoggedIn }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    setErrorMessage('');

    if (!userId || !password) {
      setErrorMessage('Please enter both User ID and Password.');
      return;
    }

    setIsLoading(true);

    try {
      let token = null;
      try {
        token = await requestNotificationPermission();
      } catch (permissionError) {
        console.warn('Notification permission failed, continuing login:', permissionError);
      }

      if (!token) {
        console.warn('FCM token missing during login. Proceeding without device token.');
      }

      const credentials = {
        UserName: userId,
        Password: password,
        DeviceToken: token ?? '',
      };

      const data = await authenticate(credentials);

      if (data.Status === 'Success') {
        await AsyncStorage.setItem('userCredentials', JSON.stringify(data));
        setIsLoggedIn(true);

        if (!token) {
          syncDeviceTokenInBackground({
            UserName: userId,
            Password: password,
          });
        }

        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          }),
        );
      } else {
        setErrorMessage(
          data.Message || 'Invalid Credentials. Please try again.',
        );
      }
    } catch (error) {
      console.error('Login API Error:', error);
      setErrorMessage(
        'Network error: Could not connect to the server. Please check your internet connection.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} // Use undefined for Android to avoid height issues
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20} // Adjusted offset for stability
        enabled // Explicitly enable KeyboardAvoidingView
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive" // Smooth keyboard dismissal
          showsVerticalScrollIndicator={false}
          bounces={false} // Disable iOS bounce to reduce flickering
        >
          <View style={styles.innerContainer}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain" // Ensure stable image rendering
            />
            <Text style={styles.title}>Service App</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>User ID:</Text>
              <TextInput
                style={styles.input}
                onChangeText={setUserId}
                value={userId}
                placeholder="Enter your user ID"
                placeholderTextColor="#999"
                autoCapitalize="none"
                editable={!isLoading}
                autoCorrect={false} // Disable auto-correct to prevent input glitches
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password:</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  secureTextEntry={!showPassword}
                  onChangeText={setPassword}
                  value={password}
                  placeholder="Enter your password"
                  placeholderTextColor="#999"
                  editable={!isLoading}
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={isLoading}>
                  <Icon
                    name={showPassword ? 'eye-slash' : 'eye'}
                    size={20}
                    color="#333"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            <TouchableOpacity
              style={[
                styles.loginButton,
                isLoading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Login</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,

  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 50,
    paddingBottom: 20, // Ensure content isn't cut off at the bottom
    justifyContent: 'flex-start',

  },
  innerContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 50,
  },
  logo: {
    width: 100,
    height: 100,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 40,
    textAlign: 'center',
    color: '#0e4c66',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  eyeIcon: {
    padding: 12,
  },
  loginButton: {
    backgroundColor: '#007bff',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 30,
  },
  loginButtonDisabled: {
    backgroundColor: '#a0cbe0',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 10,
    fontSize: 14,
  },
});
