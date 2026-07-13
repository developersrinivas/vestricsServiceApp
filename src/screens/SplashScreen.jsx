import React, { useEffect } from 'react';
import { View, Image, Text, StyleSheet, StatusBar } from 'react-native';
import * as Animatable from 'react-native-animatable';

const SplashScreen = ({ navigation }) => {
  // Navigate to the main screen after a delay
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('CreateSalesOrder'); // Replace with your main screen name
    }, 2000); // 2-second delay
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Animatable.View
        animation={{
          0: { opacity: 0, scale: 0.8 },
          1: { opacity: 1, scale: 1 },
        }}
        duration={800}
        style={styles.logoContainer}
      >
        <View style={styles.logoBackground}>
          <Image
            source={require('../assets/logo.png')} // Adjust path to your logo
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Animatable.Text
          animation="fadeInUp"
          duration={1500}
          delay={500}
          style={styles.tagline}
        >
          Your Sales Order App
        </Animatable.Text>
      </Animatable.View>
      <Animatable.Text
        animation="fadeIn"
        duration={500}
        delay={500}
        style={styles.footerText}
      >
        Powered by xAI
      </Animatable.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff', // Vibrant blue background
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  logoBackground: {
    padding: 20,
  },
  logo: {
    width: 200, // Adjust based on your logo size
    height: 200,
  },
  tagline: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff', // White text for contrast
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
  },
  footerText: {
    position: 'absolute',
    bottom: 30,
    fontSize: 16,
    color: '#ffffff', // White text for contrast
    opacity: 0.7,
  },
});

export default SplashScreen;