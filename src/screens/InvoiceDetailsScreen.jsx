import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getInvoiceDetails } from '../api/APIs';

// --- Helper Function to Format Date ---
const formatDate = dateString => {
    if (!dateString) return 'N/A';
    // Attempt to parse 'YYYY-MM-DD' part
    const date = dateString.split(' ')[0];
    return date;
};

// --- Invoice Details Screen Component ---
export default function InvoiceDetailsScreen({ route }) {
    const [invoiceDetails, setInvoiceDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Default active tab
    const [activeTab, setActiveTab] = useState('Contents');

    // Get the initial invoice data passed from the previous screen
    const { invoice: initialInvoice } = route.params || {};

    useEffect(() => {
        const docEntry = initialInvoice?.id; // mapped to DocNum/DocEntry

        if (!docEntry) {
            setError('No Invoice ID found to fetch details.');
            setLoading(false);
            return;
        }

        const fetchDetails = async () => {
            try {
                setLoading(true);
                setError(null);

                console.log('Fetching Invoice Details for DocEntry:', docEntry);
                // Using the API helper function
                const data = await getInvoiceDetails(docEntry);
                console.log('Invoice Details Response:', data);

                let details = null;
                // Check if InvoiceDetails is an array and take the first item, or an object
                if (Array.isArray(data?.InvoiceDetails) && data.InvoiceDetails.length > 0) {
                    details = data.InvoiceDetails[0];
                } else if (data?.InvoiceDetails && !Array.isArray(data.InvoiceDetails)) {
                    details = data.InvoiceDetails;
                } else if (data?.Invoice) {
                    details = data.Invoice;
                }

                if (data?.Status === 'Success' && details) {
                    setInvoiceDetails(details);
                } else {
                    setError(data?.Message || 'Failed to fetch details.');
                }
            } catch (err) {
                console.error('Error fetching invoice details:', err);
                setError('An error occurred while fetching data.');
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();

    }, [initialInvoice?.id]);

    const renderTabContent = () => {
        if (!invoiceDetails) return null;

        switch (activeTab) {
            case 'Contents':
                return (
                    <View style={styles.itemListContainer}>
                        {invoiceDetails.LineItems?.length ? (
                            invoiceDetails.LineItems.map((item, index) => (
                                <View key={index} style={styles.itemRow}>
                                    <Text style={styles.itemCode}>{index + 1}.{" "}</Text>
                                    <Text style={styles.itemName}>
                                        {item.ItemDescription}
                                        {item.ItemCode && <Text style={styles.tinyText}> ({item.ItemCode})</Text>}
                                    </Text>
                                    <Text style={styles.itemQuantity}>{item.Quantity}</Text>
                                    <Text style={styles.itemTotal}>
                                        {invoiceDetails.Currency} {parseFloat(item.LineTotal || 0).toLocaleString('en-IN', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}
                                    </Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.noItemsText}>No items in this invoice.</Text>
                        )}
                    </View>
                );
            case 'Logistics':
                return (
                    <View style={styles.logisticsContainer}>
                        <View style={styles.logisticsCard}>
                            <View style={styles.addressHeader}>
                                <Icon name="person" size={18} color="#007AFF" />
                                <Text style={styles.addressTitle}>BILL TO</Text>
                            </View>
                            <Text style={styles.addressValue}>
                                {invoiceDetails.BillToAddress
                                    ? invoiceDetails.BillToAddress.replace(/\r/g, '')
                                    : invoiceDetails.BillTo || 'Address not provided'}
                            </Text>
                        </View>
                        <View style={styles.logisticsCard}>
                            <View style={styles.addressHeader}>
                                <Icon name="local-shipping" size={18} color="#34C759" />
                                <Text style={styles.addressTitle}>SHIP TO</Text>
                            </View>
                            <Text style={styles.addressValue}>
                                {invoiceDetails.ShipToAddress
                                    ? invoiceDetails.ShipToAddress.replace(/\r/g, '')
                                    : invoiceDetails.ShipTo || 'Address not provided'}
                            </Text>
                        </View>
                    </View>
                );
            case 'Accounting':
                return (
                    <View style={styles.tabContentContainer}>
                        <View style={styles.detailRow}>
                            <Text style={styles.label}>Remarks</Text>
                            <Text style={styles.value}>{invoiceDetails.Comments || 'N/A'}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.label}>Payment Terms</Text>
                            <Text style={styles.value}>{invoiceDetails.PaymentTerms || 'N/A'}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.label}>Payment Method</Text>
                            <Text style={styles.value}>{invoiceDetails.PaymentMethod || 'N/A'}</Text>
                        </View>
                    </View>
                );
            default:
                return null;
        }
    };

    if (loading) {
        return (
            <View style={styles.centeredContainer}>
                <ActivityIndicator size="large" color="#007bff" />
                <Text style={styles.infoText}>Loading Invoice Details...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.centeredContainer}>
                <Icon name="error-outline" size={48} color="#D32F2F" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={() => setLoading(true)} style={{ marginTop: 20 }}>
                    <Text style={{ color: '#007bff' }}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (!invoiceDetails) {
        return (
            <View style={styles.centeredContainer}>
                <Text style={styles.infoText}>No invoice details available.</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView contentContainerStyle={styles.scrollViewContent}>
                {/* Primary Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>Primary</Text>
                    {[
                        { label: 'Invoice No.', value: invoiceDetails.DocNum },
                        { label: 'Customer Name', value: invoiceDetails.CustomerName },
                        { label: 'Customer Ref. No.', value: invoiceDetails.CustomerRefNo || 'N/A' },
                        { label: 'Currency', value: invoiceDetails.Currency },
                        { label: 'Posting Date', value: formatDate(invoiceDetails.InvoiceDate) },
                        { label: 'Due Date', value: formatDate(invoiceDetails.DueDate) },
                        { label: 'Tax Date', value: formatDate(invoiceDetails.TaxDate) },
                    ].map((item, index) => (
                        <View key={index} style={styles.detailRow}>
                            <Text style={styles.label}>{item.label}</Text>
                            <Text style={styles.value}>{item.value}</Text>
                        </View>
                    ))}
                </View>

                {/* Contents Section with Tabs */}
                <View style={styles.section}>
                    <View style={styles.contentsHeaderTabs}>
                        {['Contents', 'Logistics', 'Accounting'].map(tabName => (
                            <TouchableOpacity
                                key={tabName}
                                style={[
                                    styles.contentsTabButton,
                                    activeTab === tabName && styles.activeTabButton,
                                ]}
                                onPress={() => setActiveTab(tabName)}>
                                <Text
                                    style={[
                                        styles.contentsTab,
                                        activeTab === tabName && styles.activeTabText,
                                    ]}>
                                    {tabName}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    {renderTabContent()}
                </View>
            </ScrollView>

            {/* Total Container */}
            <View style={styles.totalContainer}>
                <Text style={styles.totalLabel}>Total ({invoiceDetails.DocCur || invoiceDetails.Currency}):</Text>
                <Text style={styles.totalValue}>
                    {parseFloat(invoiceDetails.DocTotal || invoiceDetails.TotalAmount || 0).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}
                </Text>
            </View>
        </SafeAreaView>
    );
}

// --- Styles ---
const styles = StyleSheet.create({
    centeredContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f0f2f5',
        padding: 20,
    },
    infoText: {
        marginTop: 15,
        fontSize: 16,
        color: '#555',
    },
    errorText: {
        marginTop: 15,
        fontSize: 16,
        color: '#D32F2F',
        textAlign: 'center',
        fontWeight: '500',
    },
    safeArea: {
        flex: 1,
        backgroundColor: '#f0f2f5',
    },
    scrollViewContent: {
        paddingHorizontal: 15,
        paddingTop: 15,
        paddingBottom: 30,
    },
    logisticsContainer: {
        paddingVertical: 10,
    },
    logisticsCard: {
        backgroundColor: '#F7F7F7',
        borderRadius: 8,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#EFEFEF',
    },
    addressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    addressTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8A8A8E',
        marginLeft: 6,
        letterSpacing: 0.5,
    },
    addressValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#000000',
        lineHeight: 20,
    },
    section: {
        backgroundColor: '#ffffff',
        padding: 15,
        marginBottom: 15,
        borderRadius: 8,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#444',
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        paddingBottom: 8,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    label: {
        fontSize: 14,
        color: '#666',
        flex: 1,
    },
    value: {
        fontSize: 14,
        color: '#333',
        flex: 1.5,
        textAlign: 'right',
        fontWeight: '500',
    },
    contentsHeaderTabs: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        marginBottom: 10,
    },
    contentsTabButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    contentsTab: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        textAlign: 'center',
    },
    activeTabButton: {
        borderBottomWidth: 2,
        borderBottomColor: '#007bff',
    },
    activeTabText: {
        color: '#007bff',
    },
    tabContentContainer: {
        paddingVertical: 15,
    },
    itemListContainer: {
        marginTop: 5,
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    itemName: {
        flex: 3,
        fontSize: 14,
        color: '#333',
    },
    tinyText: {
        fontSize: 10,
        color: '#666',
    },
    itemCode: {
        fontSize: 12,
        color: '#888',
        marginRight: 5,
        width: 20,
    },
    itemQuantity: {
        flex: 0.8,
        fontSize: 14,
        color: '#555',
        textAlign: 'center',
    },
    itemTotal: {
        flex: 1.2,
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        textAlign: 'right',
    },
    noItemsText: {
        textAlign: 'center',
        color: '#777',
        paddingVertical: 15,
        fontSize: 14,
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 15,
        paddingBottom: 25,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        elevation: 5,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    totalValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#007bff',
    },
});