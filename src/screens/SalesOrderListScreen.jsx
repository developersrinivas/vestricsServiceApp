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
import { useAlert } from '../Context/AlertContext';
import { currenciesList } from '../data/currencies'; // Assuming you have a currencies list utility
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCustomerSalesOrders } from '../api/APIs';

// --- Helper function to get status colors and icons ---
const getStatusStyles = status => {
  switch (status) {
    case 'Open':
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

// --- Sales Order Item Component ---
const SalesOrderItem = ({ order }) => {
  const statusStyles = getStatusStyles(order.status);
  const navigation = useNavigation();

  const formatDate = dateString => {
    if (!dateString) return 'N/A';
    // Handles dates like "2024-08-05T00:00:00" or "8/2/2024 12:00:00 AM"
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
      onPress={() => navigation.navigate('OrderDetails', { salesOrder: order })}>
      <View style={styles.itemHeader}>
        <Text style={styles.orderId}>{order.customerCode}</Text>
        <Text style={[styles.orderTotal, { color: statusStyles.color }]}>
          {currenciesList.find(c => c.code === order.currency)?.symbol || '₹'}{' '}
          {parseFloat(order.total).toFixed(2)}
        </Text>
      </View>
      <Text style={styles.customerName}>{order.customer}</Text>

      <View style={styles.itemSubDetailsContainer}>
        <Text style={styles.itemSubDetailText}>
          Ref No: {order.customerRefNo || 'N/A'}
        </Text>
        <Text style={styles.itemSubDetailText}>
          Delivery Date: {formatDate(order.deliveryDate)}
        </Text>
      </View>

      {order.comments && (
        <View style={styles.commentsContainer}>
          <Text style={styles.commentsText}>Notes: {order.comments}</Text>
        </View>
      )}

      <View style={styles.itemDetails}>
        <Text style={styles.orderDate}>
          Order Date: {formatDate(order.date)}
        </Text>
        <View style={styles.statusContainer}>
          <Icon
            name={statusStyles.icon}
            size={16}
            color={statusStyles.color}
            style={styles.statusIcon}
          />
          <Text style={[styles.orderStatus, { color: statusStyles.color }]}>
            {order.status}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// --- Order List Component ---
const OrderList = ({ data, isLoading, onRefresh, refreshing }) => {
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Fetching Orders...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data}
      keyExtractor={item => item.id.toString()}
      renderItem={({ item }) => <SalesOrderItem order={item} />}
      contentContainerStyle={styles.listContentContainer}
      ListEmptyComponent={
        <Text style={styles.emptyListText}>No orders to display.</Text>
      }
      onRefresh={onRefresh}
      refreshing={refreshing}
    />
  );
};

// --- Main Sales Order List Screen Component ---
export default function SalesOrderListScreen() {
  const layout = useWindowDimensions();
  const navigation = useNavigation();
  const { singleCallData, customers } = useContext(AppContext);
  const { showAlert } = useAlert();

  const [index, setIndex] = useState(0);
  const [openOrders, setOpenOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [closedOrders, setClosedOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false); // New state for pull-to-refresh
  const [showBtn, setShowBtn] = useState()

  // The Sales Orders API expects a customer code, not the service call ID.
  // Prefer CardCode / Customer code from singleCallData, fallback to CallID for compatibility.
  const customerCode = singleCallData?.CardCode || singleCallData?.Customer || singleCallData?.CustomerCode || singleCallData?.CallID;
  console.log('Customer Code (resolved):', customerCode);

  const formatOrderData = order => ({
    id: order.DocEntry,
    customer: order.CustomerName,
    date: order.OrderDate,
    status: order.StatusDescription,
    total: order.TotalAmount,
    deliveryDate: order.DeliveryDate,
    customerRefNo: order.CustomerRefNo,
    comments: order.Comments,
    currency: order.Currency,
    customerCode: order.CustomerCode,
    billTo: order.BillTo,
    shipTo: order.ShipTo,
  });
  console.log();

  const fetchOrders = React.useCallback(async (isRefresh = false) => {
    if (!customerCode) {
      setIsLoading(false);
      return;
    }

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const allData = await getCustomerSalesOrders(singleCallData?.CallID);

      // Handle explicit Success
      if (allData.Status === 'Success') {
        const formattedAll = (allData.SalesOrders || []).map(formatOrderData);
        setAllOrders(formattedAll);
        setOpenOrders(formattedAll.filter(o => o.status === 'Open'));
        setClosedOrders(
          formattedAll.filter(o => o.status === 'Closed' || o.status === 'C'),
        );
      }
      // Handle explicit Error from API (e.g. SQL conversion errors)
      else if (allData.Status === 'Error') {
        const errMsg = allData.Error || allData.Message || 'Unknown server error';
        console.error('API Error Response:', errMsg);
        showAlert('Error Fetching Orders', errMsg);
      }
    } catch (error) {
      console.error('Failed to fetch sales orders:', error);
      showAlert('Network Error', 'Could not connect to the server.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [customerCode, showAlert]);

  useEffect(() => {
    fetchOrders(false);

    const getTechnicianData = async () => {
      try {
        const data = await AsyncStorage.getItem('userCredentials');
        if (data) {
          const TechnicianId = JSON.parse(data);
          setShowBtn(TechnicianId.SalesOrderProvision);
        }
      } catch { }
    };
    getTechnicianData();
  }, [fetchOrders]); // Changed dependency to fetchOrders


  const [routes] = useState([
    { key: 'all', title: 'All Orders' },
    { key: 'open', title: 'Open' },
    { key: 'closed', title: 'Closed' },
  ]);

  const renderScene = SceneMap({
    open: () => <OrderList data={openOrders} isLoading={isLoading && !isRefreshing} onRefresh={() => fetchOrders(true)} refreshing={isRefreshing} />,
    all: () => <OrderList data={allOrders} isLoading={isLoading && !isRefreshing} onRefresh={() => fetchOrders(true)} refreshing={isRefreshing} />,
    closed: () => <OrderList data={closedOrders} isLoading={isLoading && !isRefreshing} onRefresh={() => fetchOrders(true)} refreshing={isRefreshing} />,
  });

  return (
    <View style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Sales Orders List</Text>

          {/* {showBtn === 'Y' && (
            <TouchableOpacity
              onPress={() => navigation.navigate('CreateSalesOrder')}
              activeOpacity={0.8}
            >
              <Icon name="add-circle" size={35} color="#007bff" />
            </TouchableOpacity>
          )} */}
        </View>
      </View>

      {/* ✅ DIRECT LIST RENDER */}
      <OrderList
        data={allOrders}
        isLoading={isLoading && !isRefreshing}
        onRefresh={() => fetchOrders(true)}
        refreshing={isRefreshing}
      />
    </View>
  );

}

// --- Stylesheet ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#eef2f6',
  },
  // --- NEW HEADER STYLES ---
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
    marginBottom: 15,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#34495e',
  },
  addressCard: {
    flexDirection: 'row',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  addressColumn: {
    flex: 1,
    paddingHorizontal: 5,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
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
  },
  verticalSeparator: {
    width: 1,
    height: '100%',
    backgroundColor: '#EAEAEA',
    marginHorizontal: 5,
  },
  // --- END OF NEW HEADER STYLES ---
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
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34495e',
  },
  orderTotal: {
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
  commentsContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  commentsText: {
    fontSize: 14,
    color: '#555',
    fontStyle: 'italic',
  },
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f2f2f2',
    paddingTop: 10,
  },
  orderDate: {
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
  orderStatus: {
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
