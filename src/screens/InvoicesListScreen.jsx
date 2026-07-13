import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import AppContext from '../Context/AppContext';
import { currenciesList } from '../data/currencies';
import Config from 'react-native-config';
import { getInvoicesAgainstServiceCalls } from '../api/APIs';

// const API_BASE_URL = Config.API_BASE_URL;

// --- Helper function to get status colors and icons ---
const getStatusStyles = status => {
  switch (status) {
    case 'Open':
    case 'O':
      return { color: '#28a745', icon: 'check-circle' }; // Green
    case 'Closed':
    case 'C':
      return { color: '#6c757d', icon: 'archive' }; // Gray
    case 'Pending':
      return { color: '#ffc107', icon: 'access-time' }; // Yellow/Orange
    case 'Cancelled':
      return { color: '#dc3545', icon: 'cancel' }; // Red
    default:
      return { color: '#007bff', icon: 'info' }; // Blue
  }
};

// --- Invoice Item Component ---
const InvoiceItem = ({ invoice }) => {
  const statusStyles = getStatusStyles(invoice.status);
  const navigation = useNavigation();

  const formatDate = dateString => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date)) return 'Invalid Date';

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  };

  return (
    <TouchableOpacity
      style={styles.itemCard}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('InvoiceDetails', { invoice: invoice })}>
      <View style={styles.itemHeader}>
        <Text style={styles.invoiceId}>{invoice.invoiceNo}</Text>
        <Text style={[styles.invoiceTotal, { color: statusStyles.color }]}>
          {currenciesList.find(c => c.code === invoice.currency)?.symbol || '₹'}{' '}
          {parseFloat(invoice.total).toFixed(2)}
        </Text>
      </View>
      <Text style={styles.customerName}>{invoice.customer}</Text>

      <View style={styles.itemSubDetailsContainer}>
        <Text style={styles.itemSubDetailText}>
          Customer PO: {invoice.customerPo || 'N/A'}
        </Text>
        <Text style={styles.itemSubDetailText}>
          Due Date: {formatDate(invoice.dueDate)}
        </Text>
      </View>

      <View style={styles.itemDetails}>
        <Text style={styles.invoiceDate}>
          Invoice Date: {formatDate(invoice.date)}
        </Text>
        <View style={styles.statusContainer}>
          <Icon
            name={statusStyles.icon}
            size={16}
            color={statusStyles.color}
            style={styles.statusIcon}
          />
          <Text style={[styles.invoiceStatus, { color: statusStyles.color }]}>
            {invoice.status === 'O'
              ? 'Open'
              : invoice.status === 'C'
                ? 'Closed'
                : invoice.status}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// --- Invoice List Component ---
const InvoiceList = ({ data, isLoading, onRefresh, isRefreshing }) => {
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Fetching Invoices...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data}
      keyExtractor={item => item.id.toString()}
      renderItem={({ item }) => <InvoiceItem invoice={item} />}
      contentContainerStyle={styles.listContentContainer}
      ListEmptyComponent={
        <Text style={styles.emptyListText}>No invoices to display.</Text>
      }
    />
  );
};

// --- Main Invoices List Screen Component ---
export default function InvoicesList() {
  const layout = useWindowDimensions();
  const { singleCallData } = useContext(AppContext);

  const [index, setIndex] = useState(0);
  const [openInvoices, setOpenInvoices] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
  const [closedInvoices, setClosedInvoices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const customerCode = singleCallData?.CallID;

  // ✅ UPDATED: Function to format data based on the new API response
  const formatInvoiceData = invoice => ({
    id: invoice.DocEntry,
    invoiceNo: invoice.DocEntry,
    customer: invoice.CustomerName,
    date: invoice.InvoiceDate, // Changed from DocDate
    dueDate: invoice.DueDate, // Changed from DocDueDate
    status: invoice.Status,
    total: invoice.TotalAmount,
    customerPo: invoice.CustomerRefNo,
    currency: invoice.Currency,
    customerCode: invoice.CustomerCode,
  });

  useEffect(() => {
    const fetchInvoices = async () => {
      if (!customerCode) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const data = await getInvoicesAgainstServiceCalls(customerCode);
        console.log('Fetched Invoices Data:', data);

        if (data.Status === 'Success' && data.HasInvoice) {
          const invoicesArray = [data.InvoiceDetails];
          const formattedData = invoicesArray.map(formatInvoiceData);

          setAllInvoices(formattedData);
          setOpenInvoices(formattedData.filter(i => i.status === 'O'));
          setClosedInvoices(formattedData.filter(i => i.status === 'C'));
        } else {
          setAllInvoices([]);
          setOpenInvoices([]);
          setClosedInvoices([]);
        }
      } catch (error) {
        console.error('Failed to fetch invoices:', error);
        setAllInvoices([]);
        setOpenInvoices([]);
        setClosedInvoices([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoices();
  }, [customerCode]);

  const [routes] = useState([
    { key: 'all', title: 'All Invoices' },
    { key: 'open', title: 'Open' },
    { key: 'closed', title: 'Closed' },
  ]);

  // Pass isLoading only to the 'all' tab scene
  const renderScene = SceneMap({
    open: () => <InvoiceList data={openInvoices} isLoading={false} />,
    all: () => <InvoiceList data={allInvoices} isLoading={isLoading} />,
    closed: () => <InvoiceList data={closedInvoices} isLoading={false} />,
  });

  // return (
  //   <SafeAreaView style={styles.safeArea}>
  //     <View style={styles.header}>
  //       <View style={styles.titleRow}>
  //         <Text style={styles.screenTitle}>Invoices</Text>
  //       </View>
  //     </View>

  //     <TabView
  //       navigationState={{index, routes}}
  //       renderScene={renderScene}
  //       onIndexChange={setIndex}
  //       initialLayout={{width: layout.width}}
  //       renderTabBar={props => (
  //         <TabBar
  //           {...props}
  //           indicatorStyle={styles.tabIndicator}
  //           style={styles.tabBar}
  //           labelStyle={styles.tabLabel}
  //           activeColor={'#007bff'}
  //           inactiveColor={'#6c757d'}
  //           pressColor={'rgba(0, 123, 255, 0.1)'}
  //         />
  //       )}
  //     />
  //   </SafeAreaView>
  // );

  return (
    <View style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Invoices</Text>
        </View>
      </View>

      {/* ✅ DIRECT LIST (NO TABS) */}
      <InvoiceList
        data={allInvoices}
        isLoading={isLoading}
      />
    </View>
  );

}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#eef2f6',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingBottom: 15,
    paddingHorizontal: 15,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eceff1',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 1,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#34495e',
  },
  listContentContainer: {
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 18,
    marginVertical: 8,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  invoiceId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34495e',
  },
  invoiceTotal: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  customerName: {
    fontSize: 16,
    color: '#555',
    marginBottom: 10,
  },
  itemSubDetailsContainer: {
    marginBottom: 10,
  },
  itemSubDetailText: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 20,
  },
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f2f2f2',
    paddingTop: 10,
  },
  invoiceDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    marginRight: 5,
  },
  invoiceStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabBar: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#eceff1',
    elevation: 0,
  },
  tabIndicator: {
    backgroundColor: '#007bff',
    height: 3,
    borderRadius: 2,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#7f8c8d',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555',
  },
});
