import React, { useState, useEffect } from 'react';
import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  StatusBar,
  ActivityIndicator,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import TicketDetails from '../screens/TicketDetails';
import AttachmentScreen from '../screens/AttachmentScreen';
import SalesOrderListScreen from '../screens/SalesOrderListScreen';
import FileUploadScreen from '../components/FileUploadScreen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import SettingsScreen from '../screens/SettingsScreen';
import SalesOrderDetailScreen from '../screens/SalesOrderDetailScreen';
import TechnicianCheckInScreen from '../screens/TechnicianCheckInScreen';
import Signature from '../screens/SignatureScreen';
import ResolutionScreen from '../screens/ResolutionScreen';
import CreateSalesOrder from '../screens/CreateSalesOrder';
import ItemSelectionScreen from '../components/ItemSelectionScreen';
import OrderItemsScreen from '../screens/OrderItemsScreen';
import SplashScreen from '../screens/SplashScreen';
import AttachmentPreviewScreen from '../components/AttachmentPreviewScreen';
import InvoicesList from '../screens/InvoicesListScreen';
import Notification from '../screens/NotificationTest';
import TechnicianRequestForm from '../screens/TechnicianRequestForm';
import TechnicianRequestsScreen from '../screens/TechnicianRequestsScreen';
import ServiceContractScreen from '../screens/ServiceContractScreen';
import InvoiceDetailsScreen from '../screens/InvoiceDetailsScreen';
import PdfScreen from '../screens/PdfScreen';
import CCRequestForm from '../screens/CCRequestForm';
import ServiceContractListScreen from '../screens/ServiceContractListScreen';
import ServiceEngineerActivitiesScreen from '../screens/ServiceEngineerActivitiesScreen';
import ServiceInstallationReport from '../screens/ServiceInstallationReport';


const Stack = createNativeStackNavigator();

// Main App Navigator
export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoadingInitialState, setIsLoadingInitialState] = useState(true);
  const initialRoute = isLoggedIn ? 'Home' : 'Login'; // Assuming 'Home' is your main authenticated screen

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const userCredentials = await AsyncStorage.getItem('userCredentials');
        if (userCredentials) {
          setIsLoggedIn(true);
        } else {
          setIsLoggedIn(false);
        }
      } catch (error) {
        console.error(
          'Failed to load user credentials from AsyncStorage',
          error,
        );
        setIsLoggedIn(false);
      } finally {
        setIsLoadingInitialState(false);
      }
    };

    checkLoginStatus();
  }, []);

  if (isLoadingInitialState) {
    return <SplashScreen navigation={{ replace: () => { } }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar backgroundColor="#007bff" barStyle="light-content" translucent={false} />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={({ navigation }) => ({
            headerShown: true,
            headerRight: () => (
              <TouchableOpacity onPress={() => navigation.navigate('Home')} style={{ marginRight: 10 }}>
                <Icon name="home" size={25} color="#000" />
              </TouchableOpacity>
            ),
          })}
          initialRouteName={initialRoute} // Use the dynamically determined initial route
        >
          {/* Login Screen - Always defined */}
          <Stack.Screen name="Login" options={{ headerShown: false }}>
            {props => <LoginScreen {...props} setIsLoggedIn={setIsLoggedIn} />}
          </Stack.Screen>

          {/* Authenticated Screens - Always defined */}
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="TicketDetails" component={TicketDetails} />
          <Stack.Screen name="Attachments" component={AttachmentScreen} />

          <Stack.Screen name="SalesOrders" component={SalesOrderListScreen} />
          <Stack.Screen name="OpenCemara" component={FileUploadScreen} />
          <Stack.Screen name="Settings">
            {props => (
              <SettingsScreen {...props} setIsLoggedIn={setIsLoggedIn} />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="OrderDetails"
            component={SalesOrderDetailScreen}
            options={{ title: 'Order Details' }}
          />
          <Stack.Screen name="CheckIn" component={TechnicianCheckInScreen} />
          <Stack.Screen name="ResolutionScreen" component={ResolutionScreen} options={{ title: 'Resolution Screen' }} />
          <Stack.Screen name="Signature" component={Signature} />
          <Stack.Screen
            name="AttachmentPreview"
            component={AttachmentPreviewScreen}
          />
          <Stack.Screen name="CreateSalesOrder" component={CreateSalesOrder} />
          <Stack.Screen
            name="ItemSelection"
            component={ItemSelectionScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="OrderItems" component={OrderItemsScreen} options={{ title: 'Order Items' }} />
          <Stack.Screen name="Invoice" component={InvoicesList} />
          <Stack.Screen name="notify" component={Notification} />
          <Stack.Screen name="TechnicianRequestsScreen" component={TechnicianRequestsScreen} options={{ title: 'Service Engineer Requests' }} />
          <Stack.Screen
            name="requestForm"
            component={TechnicianRequestForm}
            options={{ title: 'Request Form' }}
          />
          <Stack.Screen
            name="ServiceContractScreen"
            component={ServiceContractScreen}
            options={{ title: 'Service Contract Screen' }}
          />
          <Stack.Screen
            name="InvoiceDetails"
            component={InvoiceDetailsScreen}
            options={{ title: 'Invoice Details' }}
          />
          <Stack.Screen
            name="PdfScreen"
            component={PdfScreen}
            options={{ title: 'PDF Download' }}
          />
          <Stack.Screen
            name="CCRequestForm"
            component={CCRequestForm}
            options={{ title: 'CC Request Form' }}
          />
          <Stack.Screen
            name="ServiceContractList"
            component={ServiceContractListScreen}
            options={{ title: 'Service Contracts' }}
          />
          <Stack.Screen
            name="ServiceEngineerActivities"
            component={ServiceEngineerActivitiesScreen}
            options={{ title: 'Service Engineer Activities' }}
          />
          <Stack.Screen
            name="ServiceInstallationReport"
            component={ServiceInstallationReport}
            options={{ title: 'Service Installation Report' }}
          />

        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
});
