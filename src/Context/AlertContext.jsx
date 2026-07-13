import React, { createContext, useState, useContext, useCallback } from 'react';
import CustomAlert from '../components/CustomAlert';

const AlertContext = createContext();

export const useAlert = () => {
    const context = useContext(AlertContext);
    if (!context) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return context;
};

export const AlertProvider = ({ children }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [config, setConfig] = useState({
        title: '',
        message: '',
        buttons: [],
        // You could satisfy other options like cancelable here
    });

    const hideAlert = useCallback(() => {
        setIsVisible(false);
    }, []);

    const showAlert = useCallback((title, message, buttons = []) => {
        // If no buttons, default to a single OK button that closes the alert
        const processedButtons = buttons.length > 0
            ? buttons.map(btn => ({
                ...btn,
                onPress: () => {
                    if (btn.onPress) {
                        btn.onPress();
                    }
                    hideAlert();
                }
            }))
            : [{ text: 'OK', onPress: hideAlert }];

        setConfig({
            title,
            message,
            buttons: processedButtons,
        });
        setIsVisible(true);
    }, [hideAlert]);

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            <CustomAlert
                isVisible={isVisible}
                title={config.title}
                message={config.message}
                buttons={config.buttons}
                onClose={hideAlert}
            />
        </AlertContext.Provider>
    );
};

export default AlertContext;
