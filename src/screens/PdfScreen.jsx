import React, { useEffect, useState, useContext } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AppContext from '../Context/AppContext';

const PdfScreen = () => {
    const route = useRoute();
    const navigation = useNavigation();
    const { CallID } = route.params || {};
    const [loading, setLoading] = useState(true);
    const [pdfUrl, setPdfUrl] = useState(null);
    const [error, setError] = useState(null);

    const { getPdfPath } = useContext(AppContext);

    useEffect(() => {
        if (CallID) {
            fetchPdfUrl(CallID);
        } else {
            setError('No CallID provided');
            setLoading(false);
        }
    }, [CallID]);

    const fetchPdfUrl = async (id) => {
        try {
            setLoading(true);
            const json = await getPdfPath(id);

            console.log('GetPDF response:', json);

            if (json && json.Path) {
                setPdfUrl(json.Path);
            } else {
                setError('PDF Path not found in response');
            }
        } catch (err) {
            console.error('Error fetching PDF URL:', err);
            setError('Failed to fetch PDF URL');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenBrowser = () => {
        if (!pdfUrl) return;

        // Ensure URL is encoded to handle spaces
        const encodedUrl = pdfUrl.replace(/ /g, '%20');
        console.log('Opening browser with URL:', encodedUrl);

        Linking.openURL(encodedUrl).catch(err => {
            console.error("Failed to open URL:", err);
            Alert.alert("Error", "Could not open browser to view PDF.");
        });
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#007bff" />
                <Text style={styles.text}>Fetching PDF...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.container}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.button}>
                    <Text style={styles.buttonText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Ionicons name="document-text-outline" size={64} color="#007bff" style={{ marginBottom: 20 }} />
            <Text style={styles.title}>PDF Available</Text>

            <TouchableOpacity
                onPress={handleOpenBrowser}
                style={styles.viewButton}
            >
                <Ionicons name="globe-outline" size={20} color="#fff" style={{ marginRight: 10 }} />
                <Text style={styles.buttonText}>View PDF in Browser</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 20,
    },
    text: {
        marginTop: 10,
        fontSize: 16,
        color: '#333',
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 30,
        color: '#333',
    },
    errorText: {
        fontSize: 16,
        color: 'red',
        marginBottom: 20,
        textAlign: 'center',
    },
    button: {
        backgroundColor: '#007bff',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
    viewButton: {
        backgroundColor: '#007bff', // Standard blue for external link action
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default PdfScreen;
