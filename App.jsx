// App.js
import React from 'react';
import { AppProvider } from './src/Context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';



import { AlertProvider } from './src/Context/AlertContext';

export default function App() {
  return (
    <AlertProvider>
      <AppProvider>
        <AppNavigator />
      </AppProvider>
    </AlertProvider>
  );
}
