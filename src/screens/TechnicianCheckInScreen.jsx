import React, { useEffect, useRef, useState, useContext, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Dimensions,
    ActivityIndicator,
    Modal,
    TextInput,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    PermissionsAndroid,
    Linking,
    Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppContext from '../Context/AppContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Geolocation from '@react-native-community/geolocation';

const screenWidth = Dimensions.get('window').width;

// --- CONSTANTS ---
// const callTypes = [
//     { label: 'Phonecall', value: 'Phonecall' },
//     { label: 'Video Call', value: 'Video Call' },
//     { label: 'Client Visit', value: 'Client Visit' },
// ];

// --- HELPER FUNCTIONS ---

const parseDateTime = (dateStr, timeStr) => {
    try {
        if (!dateStr) return null;

        // --- 1. Parse Date Part ---
        let year, month, day;
        const datePart = (typeof dateStr === 'string' && dateStr.includes(' ')) ? dateStr.split(' ')[0] : String(dateStr);

        if (datePart.includes('-')) {
            const parts = datePart.split('-');
            if (parts[0].length === 4) { // YYYY-MM-DD
                year = parseInt(parts[0], 10);
                month = parseInt(parts[1], 10) - 1;
                day = parseInt(parts[2], 10);
            } else { // DD-MM-YYYY
                day = parseInt(parts[0], 10);
                month = parseInt(parts[1], 10) - 1;
                year = parseInt(parts[2], 10);
            }
        } else if (datePart.includes('/')) {
            const parts = datePart.split('/');
            if (parts[2].length === 4) { // MM/DD/YYYY or DD/MM/YYYY
                // Standardizing on DD/MM/YYYY based on app patterns, or checking year position
                day = parseInt(parts[0], 10);
                month = parseInt(parts[1], 10) - 1;
                year = parseInt(parts[2], 10);
            } else {
                year = parseInt(parts[0], 10);
                month = parseInt(parts[1], 10) - 1;
                day = parseInt(parts[2], 10);
            }
        } else if (datePart.length === 8) {
            year = parseInt(datePart.substring(0, 4), 10);
            month = parseInt(datePart.substring(4, 6), 10) - 1;
            day = parseInt(datePart.substring(6, 8), 10);
        }

        // --- 2. Parse Time Part ---
        let hours = 0, minutes = 0, seconds = 0;
        if (!timeStr || timeStr === "0" || timeStr === "00:00:00") {
            // No time or zero
        } else if (timeStr.includes(':')) {
            const tParts = timeStr.split(':');
            hours = parseInt(tParts[0], 10) || 0;
            minutes = parseInt(tParts[1], 10) || 0;
            seconds = parseInt(tParts[2], 10) || 0;
        } else {
            const timeNum = parseInt(timeStr, 10);
            if (timeNum > 2400) {
                // Likely minutes from midnight (e.g., 600 = 10:00 AM)
                hours = Math.floor(timeNum / 60);
                minutes = timeNum % 60;
            } else {
                // Likely HHMM (e.g., 930 = 09:30 AM)
                hours = Math.floor(timeNum / 100);
                minutes = timeNum % 100;
            }
        }

        const dateObj = new Date(year, month, day, hours, minutes, seconds);
        return isNaN(dateObj.getTime()) ? null : dateObj;
    } catch (e) {
        console.error("parseDateTime error:", e);
        return null;
    }
};

// Converts a Date object to "minutes from midnight" for the API
const formatTimeToMinutesForAPI = (date) => {
    if (!date) return '0';
    return String(date.getHours() * 60 + date.getMinutes());
};

const formatDuration = (seconds) => {
    if (isNaN(seconds) || seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [h, m, s].map(v => (v < 10 ? '0' + v : v)).join(':');
};

const formatTimeOfDay = (date) => {
    if (!date || isNaN(date.getTime())) return '--:--:--';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
};

const formatDateForAPI = (date) => {
    if (!date || isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};


// --- COMPONENT DEFINITION ---
import { getTechnicianCheckin, postTechnicianCheckin } from '../api/APIs';

// --- COMPONENT DEFINITION ---
const TechnicianCheckInScreen = ({ navigation }) => {
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState('Loading...');
    const [latitude, setLatitude] = useState("");
    const [longitude, setLongitude] = useState("");
    const [isSessionCompleted, setIsSessionCompleted] = useState(false);

    // Modal state for check-in details
    const [showCheckInModal, setShowCheckInModal] = useState(false);
    const [typeOfCall, setTypeOfCall] = useState('');
    const [showTypeCallModal, setShowTypeCallModal] = useState(false);
    const [remarks, setRemarks] = useState('');

    // Modal state for check-out details
    const [showCheckOutModal, setShowCheckOutModal] = useState(false);
    const [checkoutTypeOfCall, setCheckoutTypeOfCall] = useState('');
    const [location, setLocation] = useState('');
    const [showCheckoutTypeCallModal, setShowCheckoutTypeCallModal] = useState(false);
    const [checkoutRemarks, setCheckoutRemarks] = useState('');

    const [typeOfCallOptions, setTypeOfCallOptions] = useState([]);

    const [currentSessionTypeOfCall, setCurrentSessionTypeOfCall] = useState('');
    const [currentSessionRemarks, setCurrentSessionRemarks] = useState('');
    const [currentSessionLocation, setCurrentSessionLocation] = useState('');

    const [checkInTime, setCheckInTime] = useState(null);
    const [checkOutTime, setCheckOutTime] = useState(null);
    const [totalTimeSpent, setTotalTimeSpent] = useState('');

    const localTimerIntervalRef = useRef(null);
    const { UpdateServiceCallTimes, singleCallData } = useContext(AppContext);
    const callId = singleCallData?.CallID || '20';

    const startLocalTimer = useCallback(() => {
        if (localTimerIntervalRef.current) clearInterval(localTimerIntervalRef.current);
        localTimerIntervalRef.current = setInterval(() => {
            setElapsedTime(prev => prev + 1);
        }, 1000);
    }, []);

    const stopLocalTimer = useCallback(() => {
        if (localTimerIntervalRef.current) {
            clearInterval(localTimerIntervalRef.current);
            localTimerIntervalRef.current = null;
        }
    }, []);

    // Fallback: Use singleCallData if the history API has no records
    const processFallbackData = useCallback(() => {
        const data = singleCallData;
        if (!data) {
            setIsCheckedIn(false);
            setIsSessionCompleted(false);
            return;
        }

        const isNotCheckedIn = data.Checintime === "0" || !data.Checkindate || data.Checkindate.includes("1899");
        const isNotCheckedOut = data.Checkouttime === "0" || !data.CheckOutdate || data.CheckOutdate.includes("1899");

        if (isNotCheckedIn) {
            console.log("Fallback: Not checked in.");
            setIsCheckedIn(false);
        } else if (!isNotCheckedOut) {
            console.log("Fallback: Session already completed.");
            // Note: We still let them check in again if they want, per previous request
            setIsSessionCompleted(true);
            setIsCheckedIn(false);

            const reconstructedCheckIn = parseDateTime(data.Checkindate, data.Checintime);
            const reconstructedCheckOut = parseDateTime(data.CheckOutdate, data.Checkouttime);

            if (reconstructedCheckIn && reconstructedCheckOut) {
                setCheckInTime(reconstructedCheckIn);
                setCheckOutTime(reconstructedCheckOut);
                const durationInSeconds = Math.max(0, Math.floor((reconstructedCheckOut - reconstructedCheckIn) / 1000));
                setTotalTimeSpent(formatDuration(durationInSeconds));
            }
        } else {
            console.log("Fallback: Session is active. Resuming timer.");
            setIsCheckedIn(true);
            const reconstructedCheckIn = parseDateTime(data.Checkindate, data.Checintime);
            if (reconstructedCheckIn) {
                const now = new Date();
                const secondsElapsed = Math.max(0, Math.floor((now - reconstructedCheckIn) / 1000));
                setCheckInTime(reconstructedCheckIn);
                setElapsedTime(secondsElapsed);
                startLocalTimer();
            }
        }
    }, [singleCallData, startLocalTimer]);

    // Fetch check-in records from the API and calculate cumulative time
    const fetchCheckInData = useCallback(async () => {
        setIsLoading(true);
        setLoadingMessage('Loading');
        try {
            console.log("Fetching check-in history for Call ID:", callId);
            const response = await getTechnicianCheckin(callId);
            setTypeOfCallOptions(response.Lines || []);
            if (response && response.CheckinRecords && response.CheckinRecords.length > 0) {
                let totalAccumulatedSeconds = 0;
                let activeSessionStartTime = null;
                // Set type of call options for modals
                response.CheckinRecords.forEach(record => {
                    const checkIn = parseDateTime(record.CheckinDate, response.CheckinTime);  //// Note: Using CheckinTime from response as per API structure, adjust if needed
                    // console.log("Record Check-In:", checkIn, "Rrrrrrrrrrrraw:", record.CheckinDate, record.CheckinTime, record.Remarks, record["Type Of Call"]);
                    // console.log(record.CheckinRecords[0]["Type of Call"], "Type of Call in Lines:", record.Lines?.map(l => l['Type of Call']));
                    setRemarks(record.Remarks || '');
                    setTypeOfCall(record.TypeofCall || '');
                    console.log(record.TypeofCall);

                    // Determine if this specific record has a checkout
                    const hasCheckOut = record.CheckOutTime && record.CheckOutTime !== "0" && record.CheckOutTime !== "00:00:00";

                    if (hasCheckOut) {
                        const checkOut = parseDateTime(record.CheckOutDate, record.CheckOutTime);
                        if (checkIn && checkOut) {
                            totalAccumulatedSeconds += Math.max(0, Math.floor((checkOut - checkIn) / 1000));
                        }
                    } else if (checkIn) {
                        // This is currently an active session
                        activeSessionStartTime = checkIn;
                        setCurrentSessionTypeOfCall(record.TypeofCall || '');
                        setCurrentSessionRemarks(record.Remarks || '');
                        setCurrentSessionLocation(record.Location || '');
                    }
                });

                if (activeSessionStartTime) {
                    setIsCheckedIn(true);
                    setIsSessionCompleted(false);
                    setCheckInTime(activeSessionStartTime);

                    const now = new Date();
                    const sessionSeconds = Math.floor((now - activeSessionStartTime) / 1000);
                    setElapsedTime(totalAccumulatedSeconds + (sessionSeconds > 0 ? sessionSeconds : 0));
                    startLocalTimer();
                } else {
                    console.log("Status: All sessions in history completed.");
                    setIsCheckedIn(false);
                    setIsSessionCompleted(false);
                    setElapsedTime(totalAccumulatedSeconds);
                    setTotalTimeSpent(formatDuration(totalAccumulatedSeconds));

                    // Set check-in/out times from the last session for display info
                    const latest = response.CheckinRecords[response.CheckinRecords.length - 1];
                    setCheckInTime(parseDateTime(latest.CheckinDate, latest.CheckinTime));
                    setCheckOutTime(parseDateTime(latest.CheckOutDate, latest.CheckOutTime));
                }
            } else {
                console.log("Status: History is empty. Using context fallback.");
                // processFallbackData();
            }
        } catch (error) {
            console.error("Error in cumulative fetch:", error);
            // processFallbackData();
        } finally {
            setIsLoading(false);
        }
    }, [callId, startLocalTimer, processFallbackData]);


    useEffect(() => {
        fetchCheckInData();
        return () => stopLocalTimer();
    }, [fetchCheckInData, stopLocalTimer]);


    // --- HANDLERS ---

    // Show check-in modal
    const handleCheckInPress = () => {
        // setRemarks('');
        setShowCheckInModal(true);
    };


    const getLocation = useCallback(() => {
        return new Promise(async (resolve, reject) => {
            try {
                console.log("Requesting location...");

                // 🔹 Android Permission
                if (Platform.OS === 'android') {
                    const granted = await PermissionsAndroid.request(
                        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
                    );

                    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
                        return reject(new Error("Permission Required: Please allow location access."));
                    }
                }

                // 🔹 Try HIGH ACCURACY first
                Geolocation.getCurrentPosition(
                    (position) => {
                        console.log("High accuracy success");

                        const lat = position.coords.latitude;
                        const lng = position.coords.longitude;

                        setLatitude(String(lat));
                        setLongitude(String(lng));

                        resolve({ latitude: lat, longitude: lng });
                    },
                    (error) => {
                        console.log("High accuracy failed:", error);

                        // 🔥 Retry with LOW ACCURACY
                        Geolocation.getCurrentPosition(
                            (position) => {
                                console.log("Low accuracy success");

                                const lat = position.coords.latitude;
                                const lng = position.coords.longitude;

                                setLatitude(String(lat));
                                setLongitude(String(lng));

                                resolve({ latitude: lat, longitude: lng });
                            },
                            (err) => {
                                console.log("Low accuracy failed:", err);
                                reject(new Error("Location Error: Unable to fetch location."));
                            },
                            {
                                enableHighAccuracy: false,
                                timeout: 20000,
                                maximumAge: 10000,
                            }
                        );
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 20000,
                        maximumAge: 0,
                    }
                );
            } catch (err) {
                console.log("Location exception:", err);
                reject(err);
            }
        });
    }, []);

    // --- HELPER FUNCTIONS FOR NEW API ---
    const formatTimeForAPI_New = (date) => {
        if (!date) return "00:00:00";
        const h = String(date.getHours()).padStart(2, '0');
        const m = String(date.getMinutes()).padStart(2, '0');
        const s = String(date.getSeconds()).padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    // --- HANDLERS (UPDATED TO NEW API) ---

    const handleCheckIn = async (callType, callRemarks) => {
        if (!callType) {
            Alert.alert('Required Field', 'Please select a Type of Call.');
            return;
        }
        setShowCheckInModal(false);
        setIsLoading(true);
        setLoadingMessage('Fetching location...');

        try {
            // 🔥 Prevent infinite loading using timeout race
            const coords = await Promise.race([
                getLocation(),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error("Location timeout")), 25000)
                )
            ]);

            setLoadingMessage('Submitting check-in...');
            console.log("Latitude:", coords.latitude);
            console.log("Longitude:", coords.longitude);

            const locationStr = `${coords.latitude},${coords.longitude}`;

            const userCredentials = await AsyncStorage.getItem('userCredentials');
            if (!userCredentials) {
                throw new Error("User not logged in");
            }

            const techId = JSON.parse(userCredentials).Technician;
            const now = new Date();

            const payload = {
                CallID: String(callId),
                
                TechnicianCheckinLines: [{
                    CheckinDate: formatDateForAPI(now),
                    CheckinTime: formatTimeForAPI_New(now),
                    CheckOutDate: "",
                    CheckOutTime: "",
                    Technician: String(techId),
                    Location: locationStr,
                    Type_Of_Call: callType,
                    Remarks: callRemarks,
                    Total_Time_Spend: "0"
                }]
            };

            console.log("Check-In Payload:", payload);

            const response = await postTechnicianCheckin(payload);

            if (response?.Status === 'Success') {
                setIsCheckedIn(true);
                setElapsedTime(0);
                setTotalTimeSpent('');
                setCheckInTime(now);
                setCheckOutTime(null);
                startLocalTimer();

                Alert.alert('Success', 'Successfully checked in.', [{
                    text: 'OK',
                    onPress: () => navigation.goBack()
                }]);
            } else {
                throw new Error(response?.Message || "API failed");
            }

        } catch (error) {
            console.log("Check-in error:", error);
            const errorMsg = error.message || "Something went wrong";
            if (errorMsg.includes("Permission Required")) {
                Alert.alert("Permission Required", "Please allow location access.");
            } else if (errorMsg.includes("Location Error") || errorMsg.includes("Location timeout")) {
                Alert.alert("Location Error", "Unable to fetch location. Please try again.");
            } else {
                Alert.alert("Error", errorMsg);
            }
        } finally {
            setIsLoading(false); // 🔥 ALWAYS stop loader
            setLoadingMessage('');
        }
    };

    // Show check-out modal
    const handleCheckOutPress = () => {
        const matchingOption = typeOfCallOptions.find(option => option['TypeofCall'] === currentSessionTypeOfCall);
        setCheckoutTypeOfCall(matchingOption ? matchingOption['TypeofCall'] : '');
        setCheckoutRemarks(currentSessionRemarks);
        setLocation(currentSessionLocation);
        setShowCheckOutModal(true);
    };

    // Actual check-out API call
    const handleCheckOut = async (location, callType, callRemarks) => {
        setShowCheckOutModal(false);
        const finalElapsedTime = formatDuration(elapsedTime);
        setIsLoading(true);
        setLoadingMessage('Checking out...');
        stopLocalTimer();
        const now = new Date();

        try {
            const userCredentials = await AsyncStorage.getItem('userCredentials');
            const techId = userCredentials ? JSON.parse(userCredentials).Technician : 'TECH001';

            const payload = {
                CallID: String(callId),
                TechnicianCheckinLines: [{
                    CheckinDate: "",
                    CheckinTime: "",
                    CheckOutDate: formatDateForAPI(now),
                    CheckOutTime: formatTimeForAPI_New(now),
                    Technician: String(techId),
                    Location:location,
                    Type_Of_Call: callType,
                    Remarks: callRemarks,
                    Total_Time_Spend: finalElapsedTime
                }]
            };

            console.log('Sending Check-Out Payload:', payload);
            const response = await postTechnicianCheckin(payload);

            if (response?.Status === 'Success') {
                setIsCheckedIn(false);
                setTotalTimeSpent(finalElapsedTime);
                setCheckOutTime(now);
                setElapsedTime(0);
                setIsSessionCompleted(true);
                Alert.alert('Checked Out', `Total time spent: ${finalElapsedTime}`, [{
                    text: 'OK',
                    onPress: () => navigation.goBack()
                }]);
            } else {
                throw new Error(response?.Message || 'API error');
            }
        } catch (error) {
            console.error('Check-out API error:', error);
            Alert.alert('Check-Out Failed', error.message || 'Failed to update times.');
            startLocalTimer();
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
        }
    };

    // --- JSX / RENDER (Unchanged) ---
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Service Engineer Check-In</Text>
            <View style={styles.timerDisplay}>
                <View style={[styles.circleOuter, { borderColor: isCheckedIn ? '#28a745' : '#6c757d' }]}>
                    <View style={styles.circleInner}>
                        {isLoading ? (
                            <View style={{ alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#2c3e50" />
                                <Text style={styles.loadingStatusText}>{loadingMessage}</Text>
                            </View>
                        ) : isCheckedIn ? (
                            <>
                                <Text style={styles.elapsedTimeText}>{formatDuration(elapsedTime)}</Text>
                                <Text style={styles.timerLabel}>Working Hours</Text>
                            </>
                        ) : (
                            <>
                                {totalTimeSpent && <Text style={styles.elapsedTimeText}>{totalTimeSpent}</Text>}
                                <Text style={styles.timerLabel}>{isSessionCompleted ? 'Session Completed' : 'Not Checked In'}</Text>
                            </>
                        )}
                    </View>
                </View>
            </View>
            <View style={styles.sessionCard}>
                <Text style={styles.cardTitle}>Session Info</Text>
                <Text style={styles.cardItem}>Check In: {formatTimeOfDay(checkInTime)}</Text>
                <Text style={styles.cardItem}>Check Out: {formatTimeOfDay(checkOutTime)}</Text>
                <Text style={styles.cardItem}>Total Time: {totalTimeSpent || '--:--:--'}</Text>
                <Text style={styles.highlightedCallId}>Call ID: {callId}</Text>
            </View>
            <TouchableOpacity
                style={[
                    styles.actionButton,
                    { backgroundColor: isCheckedIn ? '#dc3545' : '#28a745' }
                ]}
                onPress={isCheckedIn ? handleCheckOutPress : handleCheckInPress}
                disabled={isLoading}
            >
                <Text style={styles.buttonText}>
                    {isLoading ? 'Processing...'
                        : isCheckedIn ? 'Check Out'
                            : 'Check In'}
                </Text>
            </TouchableOpacity>

            {/* Check-In Modal */}
            <Modal
                visible={showCheckInModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowCheckInModal(false)}
            >
                <View style={{ flex: 1 }}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <ScrollView
                            contentContainerStyle={styles.modalScrollContent}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={styles.modalContent}>
                                <Text style={styles.modalTitle}>Check In Details</Text>

                                {/* Type of Call Selection */}
                                <Text style={styles.inputLabel}>Type of Call</Text>
                                <TouchableOpacity
                                    style={[styles.dropdownButton, !typeOfCall && styles.placeholderButton]}
                                    onPress={() => {
                                        Keyboard.dismiss();
                                        setShowTypeCallModal(true);
                                    }}
                                >
                                    <Text style={[styles.dropdownButtonText, !typeOfCall && styles.placeholderText]}>{typeOfCall || 'Select Type of Call'}</Text>
                                    <Icon name="arrow-drop-down" size={24} color="#555" />
                                </TouchableOpacity>

                                {/* Remarks Input */}
                                <Text style={styles.inputLabel}>Remarks</Text>
                                <TextInput
                                    style={styles.remarksInput}
                                    placeholder="Enter remarks..."
                                    placeholderTextColor="#999"
                                    value={remarks}
                                    onChangeText={setRemarks}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />

                                {/* Check In Button */}
                                <TouchableOpacity
                                    style={styles.modalCheckInButton}
                                    onPress={() => handleCheckIn(typeOfCall, remarks)}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.modalCheckInButtonText}>
                                        {isLoading ? 'Processing...' : 'Check In'}
                                    </Text>
                                </TouchableOpacity>

                                {/* Cancel Button */}
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={() => setShowCheckInModal(false)}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </KeyboardAvoidingView>

                    {/* Inline Bottom Sheet Overlay for Check-In Type of Call */}
                    {showTypeCallModal && (
                        <View style={[styles.bottomSheetOverlay, StyleSheet.absoluteFill]}>
                            <View style={styles.bottomSheetContent}>
                                {/* Handle Bar */}
                                <View style={styles.handleBar} />

                                <Text style={styles.bottomSheetTitle}>Select Type of Call</Text>

                                {typeOfCallOptions.map((option) => (
                                    <TouchableOpacity
                                        key={option['TypeofCall']}
                                        style={[
                                            styles.bottomSheetItem,
                                            typeOfCall === option['TypeofCall'] && styles.bottomSheetItemSelected
                                        ]}
                                        onPress={() => {
                                            setTypeOfCall(option['TypeofCall']);
                                            setShowTypeCallModal(false);
                                        }}
                                    >
                                        <View style={styles.radioButton}>
                                            {typeOfCall === option['TypeofCall'] && (
                                                <View style={styles.radioButtonInner} />
                                            )}
                                        </View>
                                        <Text style={[
                                            styles.bottomSheetItemText,
                                            typeOfCall === option['TypeofCall'] && styles.bottomSheetItemTextSelected
                                        ]}>
                                            {option['TypeofCall']}
                                        </Text>
                                    </TouchableOpacity>
                                ))}

                                {/* Close Button */}
                                <TouchableOpacity
                                    style={styles.bottomSheetCloseButton}
                                    onPress={() => setShowTypeCallModal(false)}
                                >
                                    <Text style={styles.bottomSheetCloseButtonText}>Close</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </Modal>

            {/* Check-Out Modal (Mandatory fields) */}
            <Modal
                visible={showCheckOutModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowCheckOutModal(false)}
            >
                <View style={{ flex: 1 }}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <ScrollView
                            contentContainerStyle={styles.modalScrollContent}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={styles.modalContent}>
                                <Text style={styles.modalTitle}>Check Out Details</Text>

                                {/* Type of Call Selection */}
                                <Text style={styles.inputLabel}>Type of Call</Text>
                                <TouchableOpacity
                                    style={[styles.dropdownButton, !checkoutTypeOfCall && styles.placeholderButton]}
                                    onPress={() => {
                                        Keyboard.dismiss();
                                        setShowCheckoutTypeCallModal(true);
                                    }}
                                >
                                    <Text style={[styles.dropdownButtonText, !checkoutTypeOfCall && styles.placeholderText]}>{checkoutTypeOfCall || 'Select Type of Call'}</Text>
                                    <Icon name="arrow-drop-down" size={24} color="#555" />
                                </TouchableOpacity>

                                {/* Remarks Input */}
                                <Text style={styles.inputLabel}>Remarks</Text>
                                <TextInput
                                    style={styles.remarksInput}
                                    placeholder="Enter remarks..."
                                    placeholderTextColor="#999"
                                    value={checkoutRemarks}
                                    onChangeText={setCheckoutRemarks}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />

                                {/* Check Out Button */}
                                <TouchableOpacity
                                    style={styles.modalCheckOutButton}
                                    onPress={() => {
                                        if (!checkoutTypeOfCall || !checkoutRemarks.trim()) {
                                            Alert.alert('Required Fields', 'Please fill in both Type of Call and Remarks to check out.');
                                            return;
                                        }
                                        handleCheckOut(location,checkoutTypeOfCall, checkoutRemarks);
                                    }}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.modalCheckOutButtonText}>
                                        {isLoading ? 'Processing...' : 'Check Out'}
                                    </Text>
                                </TouchableOpacity>

                                {/* Cancel Button */}
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={() => setShowCheckOutModal(false)}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </KeyboardAvoidingView>

                    {/* Inline Bottom Sheet Overlay for Check-Out Type of Call */}
                    {showCheckoutTypeCallModal && (
                        <View style={[styles.bottomSheetOverlay, StyleSheet.absoluteFill]}>
                            <View style={styles.bottomSheetContent}>
                                {/* Handle Bar */}
                                <View style={styles.handleBar} />

                                <Text style={styles.bottomSheetTitle}>Select Type of Call</Text>

                                {typeOfCallOptions.map((option) => (
                                    <TouchableOpacity
                                        key={option['TypeofCall']}
                                        style={[
                                            styles.bottomSheetItem,
                                            checkoutTypeOfCall === option['TypeofCall'] && styles.bottomSheetItemSelected
                                        ]}
                                        onPress={() => {
                                            setCheckoutTypeOfCall(option['TypeofCall']);
                                            setShowCheckoutTypeCallModal(false);
                                        }}
                                    >
                                        <View style={styles.radioButton}>
                                            {checkoutTypeOfCall === option['TypeofCall'] && (
                                                <View style={styles.radioButtonInner} />
                                            )}
                                        </View>
                                        <Text style={[
                                            styles.bottomSheetItemText,
                                            checkoutTypeOfCall === option['TypeofCall'] && styles.bottomSheetItemTextSelected
                                        ]}>
                                            {option['TypeofCall']}
                                        </Text>
                                    </TouchableOpacity>
                                ))}

                                {/* Close Button */}
                                <TouchableOpacity
                                    style={styles.bottomSheetCloseButton}
                                    onPress={() => setShowCheckoutTypeCallModal(false)}
                                >
                                    <Text style={styles.bottomSheetCloseButtonText}>Close</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </Modal>
        </View>
    );
};

// --- STYLES (Unchanged) ---
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6F8', alignItems: 'center', paddingVertical: 30, },
    title: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50', marginBottom: 20, },
    timerDisplay: { marginVertical: 30, alignItems: 'center', },
    circleOuter: { width: screenWidth * 0.6, height: screenWidth * 0.6, borderRadius: screenWidth * 0.3, borderWidth: 8, justifyContent: 'center', alignItems: 'center', },
    circleInner: { width: screenWidth * 0.5, height: screenWidth * 0.5, borderRadius: screenWidth * 0.25, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4, elevation: 4, },
    elapsedTimeText: { fontSize: 38, fontWeight: 'bold', color: '#34495e', },
    timerLabel: { fontSize: 16, color: '#7f8c8d', marginTop: 4, },
    sessionCard: { backgroundColor: '#fff', padding: 18, borderRadius: 12, width: '90%', marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 5, elevation: 5, },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 8, },
    cardItem: { fontSize: 15, color: '#555', marginVertical: 2, },
    highlightedCallId: { fontSize: 16, fontWeight: 'bold', color: '#1abc9c', marginTop: 5, },
    actionButton: { width: '80%', paddingVertical: 16, borderRadius: 10, alignItems: 'center', elevation: 6, },
    buttonText: { color: '#fff', fontSize: 20, fontWeight: 'bold', },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.7)', // Deeper, modern overlay tint
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalScrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
        width: '100%',
    },
    modalContent: {
        backgroundColor: '#ffffff',
        borderRadius: 24, // Smoother corners
        padding: 24,
        width: '100%', // Full width horizontally
        maxHeight: '90%',
        // Premium Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1e293b', // Darker navy for premium feel
        marginBottom: 24,
        textAlign: 'center',
        letterSpacing: -0.5,
        marginHorizontal: "20%"
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#64748b', // Muted slate color
        textTransform: 'uppercase', // Professional label look
        letterSpacing: 0.5,
        marginBottom: 8,
        marginTop: 16,
    },
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1.5, // Slightly thicker for definition
        borderColor: '#e2e8f0',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: '#f8fafc',
    },
    dropdownButtonText: {
        fontSize: 16,
        color: '#334155',
    },
    placeholderText: {
        color: '#a0aec0',
    },
    dropdownList: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 12,
        marginTop: 8,
        backgroundColor: '#fff',
        // Floating effect
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        overflow: 'hidden',
    },
    dropdownItem: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    dropdownItemSelected: {
        backgroundColor: '#f0fdf4', // Very light green
    },
    dropdownItemText: {
        fontSize: 16,
        color: '#475569',
    },
    dropdownItemTextSelected: {
        color: '#16a34a',
        fontWeight: '700',
    },
    remarksInput: {
        borderWidth: 1.5,
        borderColor: '#e2e8f0',
        borderRadius: 12,
        padding: 16,
        fontSize: 15,
        color: '#334155',
        minHeight: 120,
        backgroundColor: '#f8fafc',
        textAlignVertical: 'top', // Ensures text starts at top on Android
    },
    modalCheckInButton: {
        backgroundColor: '#22c55e', // Vibrant modern green
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginTop: 28,
        // Button shadow
        shadowColor: '#22c55e',
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 8,
        elevation: 4,
    },
    modalCheckInButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    cancelButton: {
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8,
    },
    cancelButtonText: {
        color: '#94a3b8',
        fontSize: 15,
        fontWeight: '600',
    },
    modalCheckOutButton: {
        backgroundColor: '#dc3545', // Red for check-out
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginTop: 28,
        shadowColor: '#dc3545',
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 8,
        elevation: 4,
    },
    modalCheckOutButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    mandatoryNote: {
        fontSize: 13,
        color: '#dc3545',
        textAlign: 'center',
        marginBottom: 16,
        fontWeight: '500',
    },
    placeholderButton: {
        backgroundColor: '#f0f4f8',
    },
    bottomSheetOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    bottomSheetContent: {
        backgroundColor: '#ffffff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 30,
        paddingHorizontal: 20,
        maxHeight: '70%',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowOffset: { width: 0, height: -5 },
        shadowRadius: 10,
        elevation: 10,
    },
    handleBar: {
        width: 50,
        height: 5,
        backgroundColor: '#cbd5e1',
        borderRadius: 2.5,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 16,
    },
    bottomSheetTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 16,
        textAlign: 'center',
    },
    bottomSheetItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    bottomSheetItemSelected: {
        backgroundColor: '#f0fdf4',
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#cbd5e1',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    radioButtonInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#16a34a',
    },
    bottomSheetItemText: {
        fontSize: 16,
        color: '#475569',
        fontWeight: '500',
    },
    bottomSheetItemTextSelected: {
        color: '#16a34a',
        fontWeight: '700',
    },
    bottomSheetCloseButton: {
        backgroundColor: '#f1f5f9',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 16,
    },
    bottomSheetCloseButtonText: {
        color: '#475569',
        fontSize: 16,
        fontWeight: '600',
    },
    loadingStatusText: {
        marginTop: 10,
        fontSize: 14,
        color: '#64748b',
        fontWeight: '600',
        textAlign: 'center',
    },

});

export default TechnicianCheckInScreen;
