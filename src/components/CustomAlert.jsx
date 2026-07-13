import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import Modal from 'react-native-modal';

const { width } = Dimensions.get('window');

// Helper to determine theme colors/icons based on the title or message
const getTheme = (title) => {
    const t = title?.toLowerCase() || '';
    if (t.includes('success')) return { color: '#10b981', icon: '✓' }; // Emerald Green
    if (t.includes('error') || t.includes('fail')) return { color: '#f43f5e', icon: '✕' }; // Rose Red
    if (t.includes('confirm') || t.includes('want')) return { color: '#3b82f6', icon: '?' }; // Blue
    return { color: '#8b5cf6', icon: '!' }; // Violet for Info
};

const CustomAlert = ({ isVisible, title, message, buttons = [], onClose }) => {
    const theme = getTheme(title);

    // Default to an "OK" button if none are provided
    const alertButtons = buttons.length > 0 ? buttons : [{ text: 'OK', onPress: onClose }];

    return (
        <Modal
            isVisible={isVisible}
            onBackdropPress={onClose}
            onBackButtonPress={onClose}
            // --- ZOOM ANIMATIONS ---
            animationIn="zoomIn"
            animationOut="zoomOut"
            animationInTiming={300}
            animationOutTiming={300}
            // -----------------------
            backdropOpacity={0.45}
            useNativeDriver={true}
            useNativeDriverForBackdrop={true}
            style={styles.modal}
        >
            <View style={styles.container}>
                {/* Thematic Icon Header */}
                <View style={[styles.iconContainer, { backgroundColor: theme.color + '20' }]}>
                    <View style={[styles.iconCircle, { backgroundColor: theme.color }]}>
                        <Text style={styles.iconText}>{theme.icon}</Text>
                    </View>
                </View>

                {/* Text Content */}
                <View style={styles.textSection}>
                    {title ? <Text style={styles.title}>{title}</Text> : null}
                    {message ? <Text style={styles.message}>{message}</Text> : null}
                </View>

                {/* Action Buttons */}
                <View style={[
                    styles.buttonWrapper,
                    alertButtons.length > 2 ? { flexDirection: 'column' } : { flexDirection: 'row' }
                ]}>
                    {alertButtons.map((btn, index) => {
                        const isCancel = btn.style === 'cancel';

                        return (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.8}
                                style={[
                                    styles.button,
                                    alertButtons.length <= 2 ? { flex: 1 } : { width: '100%' },
                                    isCancel ? styles.cancelBtn : { backgroundColor: theme.color }
                                ]}
                                onPress={btn.onPress}
                            >
                                <Text style={[
                                    styles.btnText,
                                    isCancel ? styles.cancelBtnText : styles.defaultBtnText
                                ]}>
                                    {btn.text}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modal: {
        margin: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: width * 0.85,
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    iconCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconText: {
        color: '#FFF',
        fontSize: 30,
        fontWeight: '800',
    },
    textSection: {
        width: '100%',
        marginBottom: 25,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        textAlign: 'center',
        marginBottom: 8,
    },
    message: {
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 22,
    },
    buttonWrapper: {
        width: '100%',
        gap: 12,
    },
    button: {
        height: 56,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelBtn: {
        backgroundColor: '#F3F4F6',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    defaultBtnText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: '700',
    },
    cancelBtnText: {
        color: '#4B5563',
        fontSize: 17,
        fontWeight: '600',
    },
});

export default CustomAlert;