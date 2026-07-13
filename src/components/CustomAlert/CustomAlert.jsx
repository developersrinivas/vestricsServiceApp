import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Modal from 'react-native-modal';
import * as Animatable from 'react-native-animatable';
import Ionicons from 'react-native-vector-icons/Ionicons';

const CustomAlert = ({
  isVisible,
  type = 'info',
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'OK',
  cancelText = 'Cancel',
  showCancel = false,
}) => {
  // Auto-dismiss after 5 seconds if no cancel button
  useEffect(() => {
    let timer;
    if (isVisible && !showCancel) {
      timer = setTimeout(() => {
        onConfirm();
      }, 3000); // 5 seconds
    }
    return () => clearTimeout(timer); // Cleanup timer on unmount or when isVisible changes
  }, [isVisible, showCancel, onConfirm]);

  const alertStyles = {
    success: {
      icon: 'checkmark-circle',
      color: '#2ecc71',
      backgroundColor: '#e8f8ee',
      iconColor: '#2ecc71',
    },
    error: {
      icon: 'close-circle',
      color: '#e74c3c',
      backgroundColor: '#fdedec',
      iconColor: '#e74c3c',
    },
    warning: {
      icon: 'warning',
      color: '#f1c40f',
      backgroundColor: '#fef9e7',
      iconColor: '#f1c40f',
    },
    info: {
      icon: 'information-circle',
      color: '#3498db',
      backgroundColor: '#e8f4fd',
      iconColor: '#3498db',
    },
  };

  const { icon, color, backgroundColor, iconColor } = alertStyles[type] || alertStyles.info;

  return (
    <Modal
      isVisible={isVisible}
      animationIn="fadeIn"
      animationOut="fadeOut"
      backdropOpacity={0.5}
      style={styles.modal}
    >
      <Animatable.View
        animation="bounceIn"
        duration={600}
        style={[styles.container, { backgroundColor }]}
      >
        <Animatable.View animation="pulse" iterationCount="infinite" duration={2000}>
          <Ionicons name={icon} size={50} color={iconColor} style={styles.icon} />
        </Animatable.View>
        <Text style={[styles.title, { color }]}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.buttonContainer}>
          {showCancel && (
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
            >
              <Text style={styles.buttonText}>{cancelText}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.button, { backgroundColor: color }]}
            onPress={onConfirm}
          >
            <Text style={[styles.buttonText, { color: '#fff' }]}>{confirmText}</Text>
          </TouchableOpacity>
        </View>
      </Animatable.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'center',
    margin: 20,
  },
  container: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  icon: {
    marginBottom: 15,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#34495e',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#7f8c8d',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default CustomAlert;