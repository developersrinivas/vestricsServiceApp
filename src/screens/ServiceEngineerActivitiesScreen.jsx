import React, { useState, useContext, useEffect } from "react";
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    SafeAreaView,
    StatusBar,
    ActivityIndicator, // Added for loader

} from "react-native";
import AppContext from '../Context/AppContext';
import { getServiceCallActivities } from '../api/APIs';

const THEME_COLOR = "#2563eb";

function calculateTotalSpent(data) {
    let totalSeconds = 0;

    // Convert HH:MM:SS to seconds
    function timeToSeconds(time) {
        if (!time || time === "0") return 0;
        const parts = time.split(":").map(Number);
        if (parts.length !== 3) return 0;
        const [h, m, s] = parts;
        return (h * 3600) + (m * 60) + s;
    }

    // Add all times
    data.forEach(item => {
        totalSeconds += timeToSeconds(item.TotalTimeSpent);
    });

    // Convert total seconds
    const secondsInMinute = 60;
    const secondsInHour = 3600;
    const secondsInDay = 86400;
    const secondsInWeek = 604800;
    const secondsInMonth = 2592000; // 30 days approx

    const months = Math.floor(totalSeconds / secondsInMonth);
    totalSeconds %= secondsInMonth;

    const weeks = Math.floor(totalSeconds / secondsInWeek);
    totalSeconds %= secondsInWeek;

    const days = Math.floor(totalSeconds / secondsInDay);
    totalSeconds %= secondsInDay;

    const hours = Math.floor(totalSeconds / secondsInHour);
    totalSeconds %= secondsInHour;

    const minutes = Math.floor(totalSeconds / secondsInMinute);

    let result = [];

    if (months) result.push(`${months} m`);
    if (weeks) result.push(`${weeks} w`);
    if (days) result.push(`${days} d`);
    if (hours) result.push(`${hours} h`);
    if (minutes) result.push(`${minutes} min`);

    return result.join(", ") || "0 min";
}

const ServiceEngineerActivitiesScreen = () => {
    const { singleCallData } = useContext(AppContext);

    // 1. Initialize as an array since we are mapping ActivitiesData directly
    const [activityData, setActivityData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [totalTimeSpent, setTotalTimeSpent] = useState("0 min");

    const formatShortYear = (dateString) => {
        if (!dateString) return "";

        // 1. First, remove the "00:00:00" part
        const dateOnly = dateString.split(' ')[0];

        // 2. Replace "-20" with "-" to turn 2026 into 26
        return dateOnly.replace('-20', '-');
    };

    const renderActivity = ({ item, index }) => {
        return (
            <View style={styles.timelineRow}>
                {/* LEFT TIMELINE SECTION */}
                <View style={styles.timelineLeft}>
                    <View style={styles.dot} />
                    {index !== activityData.length - 1 && <View style={styles.line} />}
                </View>

                {/* RIGHT CARD CONTENT */}
                <View style={styles.activityCard}>

                    {/* TOP SECTION: Name and Time Info */}
                    <View style={styles.cardHeader}>
                        <View style={styles.engineerInfo}>
                            <View style={styles.vectorIcon}>
                                <Text style={styles.iconInitial}>
                                    {item.ServiceEngineer ? item.ServiceEngineer.charAt(0) : "?"}
                                </Text>
                            </View>
                            <View style={{ width: 120 }}>
                                <Text
                                    style={[styles.footerName, { flexWrap: 'wrap' }]}
                                    numberOfLines={2} // Optional: limits it to 2 lines then adds "..."
                                >
                                    {item.ServiceEngineer}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.timeContainer}>
                            <View style={styles.timeBlock}>
                                <Text style={styles.timeLabel}>IN</Text>
                                <Text style={styles.timeValue}>{item.CheckInTime}</Text>
                                <Text style={styles.timeValue}>{formatShortYear(item.CheckInDate)}</Text>
                            </View>
                            <View style={styles.timeSeparator} />
                            <View style={styles.timeBlock}>
                                <Text style={styles.timeLabel}>OUT</Text>
                                <Text style={styles.timeValue}>{item.CheckoutTime}</Text>
                                <Text style={styles.timeValue}>{formatShortYear(item.CheckoutDate)}</Text>
                            </View>
                        </View>
                    </View>

                    {/* MIDDLE SECTION: Activity Type */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <Text style={styles.activityTitle}>{item.TypeofCall}</Text>
                        {/* ADDED TOTAL TIME SPENT BADGE */}
                        <View style={{ backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>
                                ⏱ {item.TotalTimeSpent}
                            </Text>
                        </View>
                    </View>

                    {/* BOTTOM SECTION: Remarks */}
                    <View style={styles.remarksContainer}>
                        <Text style={styles.remarksText}>
                            {item.Remarks || "No remarks provided"}
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    useEffect(() => {
        const fetchActivities = async () => {
            setLoading(true);
            try {
                const response = await getServiceCallActivities(singleCallData.CallID);
                // 8. Set state to the ActivitiesData array specifically
                if (response.Status === "Success") {
                    setActivityData(response.ActivitiesData || []);
                    setTotalTimeSpent(calculateTotalSpent(response.ActivitiesData || []));
                }
            } catch (error) {
                console.error("Error fetching activity data:", error);
            } finally {
                setLoading(false);
            }
        };

        if (singleCallData?.CallID) {
            fetchActivities();
        }
    }, [singleCallData]);


    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />


            <View style={styles.body}>
                <View
                    style={{
                        backgroundColor: '#F8FAFC',
                        paddingVertical: 12,
                        paddingHorizontal: 14,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 10,
                        borderWidth: 1,
                        borderColor: '#E2E8F0'
                    }}
                >
                    <View
                        style={{
                            width: '50%',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Text
                            style={{
                                fontSize: 14,
                                color: '#64748B',
                                fontWeight: '500',
                                textAlign: 'center',
                            }}
                        >
                            Total Time Spent on this Ticket
                        </Text>
                    </View>

                    <View
                        style={{
                            width: '50%',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Text
                            style={{
                                fontSize: 16,
                                fontWeight: '700',
                                color: '#0F172A',
                                textAlign: 'center',
                                flexWrap: 'wrap',
                            }}
                        >
                            {totalTimeSpent}
                        </Text>
                    </View>
                </View>
                <Text style={styles.bodyTitle}>Activity Logs</Text>
                {loading ? (
                    <ActivityIndicator size="large" color={THEME_COLOR} style={{ marginTop: 50 }} />
                ) : (
                    <FlatList
                        data={activityData}
                        renderItem={renderActivity}
                        // 9. Use index or a unique field for keyExtractor
                        keyExtractor={(item, index) => index.toString()}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                        ListEmptyComponent={
                            <Text style={{ textAlign: 'center', marginTop: 20, color: '#94a3b8' }}>
                                No activities found for this call.
                            </Text>
                        }
                    />
                )}
            </View>
        </SafeAreaView>
    );
};


const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#ffffff" },
    body: { flex: 1, paddingHorizontal: 16, paddingTop: 20 },
    bodyTitle: { fontSize: 22, fontWeight: "bold", color: "#0f172a", marginBottom: 24, paddingLeft: 8 },

    // Timeline logic
    timelineRow: { flexDirection: "row", minHeight: 120 },
    timelineLeft: { alignItems: "center", marginRight: 12, width: 20 },

    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: THEME_COLOR,
        zIndex: 1,
        borderWidth: 2,
        borderColor: '#ffffff',
        shadowColor: THEME_COLOR,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
    },

    line: {
        width: 2,
        flex: 1,
        backgroundColor: "#f1f5f9",
        marginTop: -2
    },

    // Card Styling
    activityCard: {
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
        // elevation: 2,
        borderWidth: 1,
        borderColor: "#f1f5f9",
        // shadowColor: "#000",
        // shadowOffset: { width: 0, height: 2 },
        // shadowOpacity: 0.05,
        // shadowRadius: 4,
    },

    // Header: Name and Time (Top)
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f8fafc'
    },
    engineerInfo: { flexDirection: "row", alignItems: "center" },
    vectorIcon: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#eff6ff",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 8,
    },
    iconInitial: { fontSize: 12, fontWeight: "bold", color: THEME_COLOR },
    footerName: { fontSize: 14, color: "#1e293b", fontWeight: "700" },

    // Time Badges
    timeContainer: { flexDirection: 'row', alignItems: 'center' },
    timeBlock: { alignItems: 'center' },
    timeLabel: { fontSize: 8, fontWeight: '800', color: '#94a3b8', marginBottom: 2 },
    timeValue: { fontSize: 11, fontWeight: '600', color: '#475569' },
    timeSeparator: { width: 1, height: 15, backgroundColor: '#e2e8f0', marginHorizontal: 8 },

    // Activity Type (Middle)
    activityTitle: {
        fontSize: 12,
        fontWeight: "800",
        color: THEME_COLOR,
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: 0.5
    },

    // Remarks (Bottom)
    remarksContainer: {
        backgroundColor: '#f8fafc',
        padding: 10,
        borderRadius: 8,
    },
    remarksText: {
        fontSize: 14,
        color: "#475569",
        lineHeight: 20,
    },
});

export default ServiceEngineerActivitiesScreen;