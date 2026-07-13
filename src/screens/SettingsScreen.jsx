import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SettingsScreen = () => {
  const navigation = useNavigation();
  const [technicianId, setTechnicianId] = useState({});

  useEffect(() => {
    const getUserCredentials = async () => {
      try {
        const userCredentials = await AsyncStorage.getItem('userCredentials');
        if (userCredentials) {
          const parsedCredentials = JSON.parse(userCredentials);
          console.log('User Credentials:', parsedCredentials);
          setTechnicianId(parsedCredentials);
        }
      } catch (error) {
        console.error('Failed to load user credentials:', error);
      }
    };
    getUserCredentials();
  }, []);

  // ✅ SYSTEM ALERT
  const handleLogOff = () => {
    Alert.alert(
      'Confirm Log Off',
      'Are you sure you want to log off?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'OK',
          onPress: handleConfirm,
        },
      ],
      { cancelable: true },
    );
  };

  const handleConfirm = async () => {
    try {
      await AsyncStorage.removeItem('userCredentials');
      navigation.replace('Login');
    } catch (error) {
      console.error('Failed to log off:', error);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Settings</Text>
      </View>



      {/* TECHNICIAN CARD */}
      <View style={styles.technicianCard}>
        <Text style={styles.technicianCardTitle}>
          User Information
        </Text>

        <View style={styles.technicianRow}>
          <Ionicons
            name="finger-print-outline"
            size={18}
            color="#333"
            style={styles.icon}
          />
          <Text style={styles.technicianLabel}>User ID:</Text>
          <Text style={styles.technicianValue}>
            {technicianId.Technician || '--'}
          </Text>
        </View>
        <View style={styles.technicianRow}>
          <Ionicons
            name="person-outline"
            size={18}
            color="#333"
            style={styles.icon}
          />
          <Text style={styles.technicianLabel}>User Name:</Text>
          <Text style={styles.technicianValue}>
            {technicianId.Username || '--'}
          </Text>
        </View>




        <View style={styles.technicianRow}>
          <Ionicons
            name="business-outline"
            size={18}
            color="#333"
            style={styles.icon}
          />
          <Text style={styles.technicianLabel}>Company DB:</Text>
          <Text style={styles.technicianValue}>
            {technicianId.CompanyDB || '--'}
          </Text>
        </View>
      </View>

      {/* LOG OFF BUTTON (BOTTOM FIXED) */}
      <View style={styles.logOffContainer}>
        <TouchableOpacity style={styles.logOffButton} onPress={handleLogOff}>
          <Text style={styles.logOffButtonText}>Log Off</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f0f0f0',
  },

  header: {
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },

  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  technicianCard: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b3e0ff',
    marginHorizontal: 20,
    marginTop: 15,
  },

  technicianCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0056b3',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#cceeff',
    paddingBottom: 5,
  },

  technicianRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  technicianLabel: {
    width: 110,
    color: '#333',
    fontWeight: '500',
    fontSize: 14,
    marginRight: 5,
  },

  technicianValue: {
    flex: 1,
    color: '#000',
    fontSize: 14,
  },

  logOffContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },

  logOffButton: {
    backgroundColor: '#e6e6e6',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },

  logOffButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
});

export default SettingsScreen;
