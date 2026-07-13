import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import { currenciesList } from '../data/currencies';

import AppContext from './../Context/AppContext'; // Adjust path
import SearchableDropdown from './../components/SearchableDropdown'; // The reusable component

// Define the initial state for the order data so it can be reused for resetting the form.
const initialOrderDataState = {
  customer: null,
  contactPerson: null,
  salesEmployee: null,
  series: null,
  currency: null,
  postingDate: new Date(),
  deliveryDate: new Date(),
  documentDate: new Date(),
  items: [],
  taxCode: null,
  defaultWarehouse: null,
  shipTo: null,
  billTo: null,
  paymentTerm: null,
  paymentMethod: null,
  project: null,
  remarks: '',
  customerRefNo: '',
  rounding: 0,
};

/**
 * Main form for creating a Sales Order with detailed fields.
 * This version supports per-line tax, discount, and warehouse codes.
 */
const CreateSalesOrderScreen = ({ navigation, route }) => {
  const {
    customers,
    salesEmployees,
    projects,
    paymentTerms,
    paymentMethods,
    seriesData,
    warehouses,
    taxCodes,
    currencies,
    isLoading,
    fetchContactPersonsForCustomer,
    fetchBillToAddresses,
    fetchShipToAddresses,
    postSalesOrder,
    orderData,
    setOrderData,
    singleCallData,
  } = useContext(AppContext);

  // --- LOCAL STATE ---
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [currentDateField, setCurrentDateField] = useState('postingDate');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const callId = singleCallData?.CallID;
  const ServiceCallID = singleCallData?.ServiceCallID || callId; // Use ServiceCallID if available, otherwise fallback to CallID

  // State for dynamically fetched data
  const [billToAddresses, setBillToAddresses] = useState([]);
  const [shipToAddresses, setShipToAddresses] = useState([]);
  const [contactPersons, setContactPersons] = useState([]);
  const [isDynamicLoading, setIsDynamicLoading] = useState(false);

  // --- EFFECTS ---
  useEffect(() => {
    if (route.params?.updatedItems && setOrderData) {
      handleUpdateField('items', route.params.updatedItems);
    }
  }, [route.params?.updatedItems]);

  // src/screens/CreateSalesOrderScreen.js

  // ... (imports and other code)

  useEffect(() => {
    const loadCustomerData = async () => {
      if (orderData?.customer) {
        setIsDynamicLoading(true);

        const [billTo, shipTo, contacts] = await Promise.all([
          fetchBillToAddresses(orderData.customer.id),
          fetchShipToAddresses(orderData.customer.id),
          fetchContactPersonsForCustomer(orderData.customer.id),
        ]);

        setBillToAddresses(billTo);
        setShipToAddresses(shipTo);
        setContactPersons(contacts);

        let defaultShipTo = null;
        if (orderData.customer.ShipToDefault) {
          defaultShipTo = shipTo.find(
            addr => addr.name === orderData.customer.ShipToDefault,
          ) || {
            id: orderData.customer.ShipToDefault,
            name: orderData.customer.ShipToDefault,
          };
        }

        let defaultBillTo = null;
        if (orderData.customer.BillToDefault) {
          defaultBillTo = billTo.find(
            addr => addr.name === orderData.customer.BillToDefault,
          ) || {
            id: orderData.customer.BillToDefault,
            name: orderData.customer.BillToDefault,
          };
        }

        const defaultCurrency =
          currencies.find(c => c.id === orderData.customer.Currency) || null;
        const defaultPaymentTerm =
          paymentTerms.find(
            pt => pt.id === orderData.customer.PaymentTermsCode,
          ) || null;
        const defaultPaymentMethod =
          paymentMethods.find(
            pm => pm.id === orderData.customer.PaymentMethodCode,
          ) || null;
        const defaultContact =
          contacts.find(c => c.name === orderData.customer.ContactPerson) ||
          null;

        const defaultSalesEmployee =
          salesEmployees.find(
            emp => emp.name === orderData.customer.SalesEmployeeName,
          ) || null;

        // This line correctly finds the full project object
        const defaultProject =
          projects.find(p => p.name === orderData.customer.BPProject) || null;

        if (setOrderData) {
          setOrderData(prev => ({
            ...prev,
            currency: defaultCurrency,
            shipTo: defaultShipTo,
            billTo: defaultBillTo,
            contactPerson: defaultContact,
            paymentTerm: defaultPaymentTerm,
            paymentMethod: defaultPaymentMethod,
            salesEmployee: defaultSalesEmployee,
            // --- THIS IS THE FIX ---
            // Use the 'defaultProject' object instead of the raw string
            project: defaultProject,
          }));
        }
        setIsDynamicLoading(false);
      } else {
        setBillToAddresses([]);
        setShipToAddresses([]);
        setContactPersons([]);
        if (orderData && setOrderData) {
          setOrderData(prev => ({
            ...prev,
            shipTo: null,
            billTo: null,
            currency: null,
            contactPerson: null,
            salesEmployee: null,
            project: null, // Also reset the project here
          }));
        }
      }
    };
    loadCustomerData();
  }, [
    orderData?.customer,
    currencies,
    paymentTerms,
    paymentMethods,
    salesEmployees,
    projects, // Add projects to the dependency array
  ]);

  // ... (rest of the component)

  // --- HANDLERS ---
  const handleUpdateField = (field, value) => {
    if (setOrderData) {
      if (field === 'taxCode' || field === 'defaultWarehouse') {
        setOrderData(prev => {
          const keyToUpdate = field === 'taxCode' ? 'taxCode' : 'warehouse';
          const updatedItems = prev.items.map(item => ({
            ...item,
            [keyToUpdate]: value,
          }));
          return { ...prev, items: updatedItems, [field]: value };
        });
      } else {
        setOrderData(prev => ({ ...prev, [field]: value }));
      }
    }
  };

  const showDatePicker = field => {
    setCurrentDateField(field);
    setDatePickerVisibility(true);
  };

  const handleDateConfirm = date => {
    setDatePickerVisibility(false);

    // Create a mutable copy of the order data
    const updatedData = { ...orderData };

    // Set the date for the field that was being edited
    updatedData[currentDateField] = date;

    // Apply cascading date updates to ensure logical consistency
    if (currentDateField === 'postingDate') {
      // If the new Posting Date is after the current Document Date, update the Document Date
      if (date > updatedData.documentDate) {
        updatedData.documentDate = date;
      }
      // If the (potentially new) Document Date is after the current Delivery Date, update the Delivery Date
      if (updatedData.documentDate > updatedData.deliveryDate) {
        updatedData.deliveryDate = updatedData.documentDate;
      }
    } else if (currentDateField === 'documentDate') {
      // If the new Document Date is after the current Delivery Date, update the Delivery Date
      if (date > updatedData.deliveryDate) {
        updatedData.deliveryDate = date;
      }
    }

    // Update the state with the new, consistent dates
    setOrderData(updatedData);
  };

  const IndianformatDate = date => {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const formatDate = date =>
    date ? new Date(date).toISOString().split('T')[0] : '';

  const handleSubmit = async () => {

    if (!orderData?.customer || !orderData?.customerRefNo || !orderData?.series) {
      Alert.alert(
        'Validation Error',
        'Please select a series, Customer and provide a Customer Ref. No.',
      );
      return;
    }
    if (!orderData?.items || orderData.items.length === 0) {
      Alert.alert(
        'Validation Error',
        'Please add at least one item to the order.',
      );
      return;
    }

    for (const item of orderData.items) {
      if (!item.warehouse && !orderData.defaultWarehouse) {
        Alert.alert(
          'Validation Error',
          `Item "${item.name}" is missing a warehouse. Please select one or set a default.`,
        );
        return;
      }
      if (!item.taxCode && !orderData.taxCode) {
        Alert.alert(
          'Validation Error',
          `Item "${item.name}" is missing a tax code. Please select one or set a default.`,
        );
        return;
      }
    }

    setIsSubmitting(true);

    // --- UPDATED PAYLOAD ---
    // This payload is structured based on the JSON example provided.
    const payload = {
      CardCode: orderData.customer?.id || '', // "C20000"
      CardName: orderData.customer?.name || '', // "Maxi-Teq"
      NumAtCard: orderData.customerRefNo || '', // "CUST-REF-2025-001"
      PostingDate: formatDate(orderData.postingDate), // "2025-08-04"
      DeliveryDate: formatDate(orderData.deliveryDate), // "2025-08-04"
      DocumentDate: formatDate(orderData.documentDate), // "2025-08-04"
      Series: orderData.series?.id?.toString(),
      ServiceCallID: ServiceCallID?.toString(),
      OrderLines: orderData.items.map(item => ({
        ItemCode: item.ItemCode || '', // "C00002"
        ItemDescription: item.name || '', // "Motherboard MicroATX"
        Quantity: Number(item.qty), // 1
        UnitPrice: Number(item.unitPrice), // 100.50
        DiscPrcnt: item.discount?.toString() || '0', // "5"
        WhsCode: item.warehouse?.id || orderData.defaultWarehouse?.id || '01',
        TaxCode: item.taxCode?.id || orderData.taxCode?.id || 'CST@4',
      })),
    };

    console.log('Payload to submit:', JSON.stringify(payload, null, 2));
    const result = await postSalesOrder(payload);
    setIsSubmitting(false);

    if (result.success) {
      setOrderData(initialOrderDataState);
      Alert.alert(
        'Success',
        result.message || 'Sales Order submitted successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('SalesOrders'); // Navigate back to the list
            },
          },
        ],
      );
    } else {
      Alert.alert('Submission Failed', result.message || 'An error occurred.');
    }
  };

  // --- CALCULATIONS ---
  const { subtotal, totalDiscount, totalTax, grandTotal } = useMemo(() => {
    const items = orderData?.items || [];
    let runningSubtotal = 0,
      runningDiscount = 0,
      runningTax = 0;

    items.forEach(item => {
      const lineSubtotal = (item.qty || 0) * (item.unitPrice || 0);
      const lineDiscountAmount = lineSubtotal * ((item.discount || 0) / 100);
      const taxableAmount = lineSubtotal - lineDiscountAmount;
      const lineTaxAmount = taxableAmount * ((item.taxCode?.rate || 0) / 100);

      runningSubtotal += lineSubtotal;
      runningDiscount += lineDiscountAmount;
      runningTax += lineTaxAmount;
    });

    const finalTotal = runningSubtotal - runningDiscount + runningTax;
    return {
      subtotal: runningSubtotal,
      totalDiscount: runningDiscount,
      totalTax: runningTax,
      grandTotal: finalTotal,
    };
  }, [orderData?.items]);

  // --- DYNAMIC PROPS ---
  const getMinimumDate = () => {
    if (currentDateField === 'documentDate') {
      return new Date(orderData.postingDate);
    }
    if (currentDateField === 'deliveryDate') {
      return new Date(orderData.documentDate);
    }
    return undefined; // No minimum for Posting Date
  };
  console.log('Order Data:', orderData);
  // console.log(orderData.currency.id || 'USD');

  // --- RENDER ---
  if (!orderData) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>Loading Order Data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Header</Text>

          <Text style={styles.label}>Series</Text>
          <SearchableDropdown
            data={seriesData}
            onSelect={v => handleUpdateField('series', v)}
            selectedValue={orderData.series}
            placeholder="Select a Series"
            isFetching={isLoading}
          />

          <Text style={styles.label}>Customer</Text>
          <SearchableDropdown
            data={customers}
            onSelect={v => handleUpdateField('customer', v)}
            selectedValue={orderData.customer}
            placeholder="Select a customer"
            isFetching={isLoading}
          />

          <Text style={styles.label}>Contact Person</Text>
          <SearchableDropdown
            data={contactPersons}
            onSelect={v => handleUpdateField('contactPerson', v)}
            selectedValue={orderData.contactPerson}
            placeholder={isDynamicLoading ? 'Loading...' : 'Select a contact'}
            isFetching={isDynamicLoading}
            disabled={!orderData.customer || isDynamicLoading}
          />

          <Text style={styles.label}>Sales Employee</Text>
          <SearchableDropdown
            data={salesEmployees}
            onSelect={v => handleUpdateField('salesEmployee', v)}
            selectedValue={orderData.salesEmployee}
            placeholder={isDynamicLoading ? 'Loading...' : 'Select employee'}
            isFetching={isLoading}
          />

          <Text style={styles.label}>Currency</Text>
          <SearchableDropdown
            data={currencies}
            onSelect={v => handleUpdateField('currency', v)}
            selectedValue={orderData.currency}
            placeholder={isDynamicLoading ? 'Loading...' : 'Select currency'}
            isFetching={isLoading}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dates</Text>
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => showDatePicker('postingDate')}>
              <Text style={styles.label}>Posting Date</Text>
              <Text style={styles.dateText}>
                {IndianformatDate(orderData.postingDate)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => showDatePicker('documentDate')}>
              <Text style={styles.label}>Document Date</Text>
              <Text style={styles.dateText}>
                {IndianformatDate(orderData.documentDate)}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.datePickerButtonFullWidth}
            onPress={() => showDatePicker('deliveryDate')}>
            <Text style={styles.label}>Delivery Date</Text>
            <Text style={styles.dateText}>
              {IndianformatDate(orderData.deliveryDate)}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Content</Text>
          <TouchableOpacity
            style={styles.itemsButton}
            onPress={() => {
              if (!orderData.customer) {
                Alert.alert('Please select a customer first.');
                return;
              }
              navigation.navigate('OrderItems', {
                items: orderData.items,
                customerName: orderData.customer.name,
                taxCodes: taxCodes,
                defaultTaxCode: orderData.taxCode,
                warehouses: warehouses,
                defaultWarehouse: orderData.defaultWarehouse,
              });
            }}>
            <Text style={styles.itemsButtonText}>
              Manage Items ({(orderData.items || []).length})
            </Text>
            <Icon name="chevron-forward-outline" size={22} color="#007bff" />
          </TouchableOpacity>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>
              {currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'}{" "}
              {subtotal.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Discount</Text>
            <Text style={[styles.summaryValue, { color: '#e53e3e' }]}>
              -  {currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'}{" "} {totalDiscount.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Tax</Text>
            <Text style={styles.summaryValue}> {currenciesList.find(c => c.code === orderData.currency?.id)
              ?.symbol || '₹'}{" "} {totalTax.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total</Text>
            <Text style={styles.summaryValue}> {currenciesList.find(c => c.code === orderData.currency?.id)
              ?.symbol || '₹'}{" "} {grandTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Logistics</Text>

          <Text style={styles.label}>Ship To</Text>
          <SearchableDropdown
            data={shipToAddresses}
            onSelect={v => handleUpdateField('shipTo', v)}
            selectedValue={orderData.shipTo}
            placeholder={
              isDynamicLoading ? 'Loading...' : 'Select shipping address'
            }
            isFetching={isDynamicLoading}
            disabled={!orderData.customer || isDynamicLoading}
          />

          <Text style={styles.label}>Bill To</Text>
          <SearchableDropdown
            data={billToAddresses}
            onSelect={v => handleUpdateField('billTo', v)}
            selectedValue={orderData.billTo}
            placeholder={
              isDynamicLoading ? 'Loading...' : 'Select billing address'
            }
            isFetching={isDynamicLoading}
            disabled={!orderData.customer || isDynamicLoading}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Details</Text>

          <Text style={styles.label}>Payment Terms</Text>
          <SearchableDropdown
            data={paymentTerms}
            onSelect={v => handleUpdateField('paymentTerm', v)}
            selectedValue={orderData.paymentTerm}
            placeholder={
              isDynamicLoading ? 'Loading...' : 'Select payment terms'
            }
            isFetching={isLoading}
            disabled={!orderData.customer || isDynamicLoading}
          />

          <Text style={styles.label}>Payment Method</Text>
          <SearchableDropdown
            data={paymentMethods}
            onSelect={v => handleUpdateField('paymentMethod', v)}
            selectedValue={orderData.paymentMethod}
            placeholder={
              isDynamicLoading ? 'Loading...' : 'Select payment method'
            }
            isFetching={isLoading}
            disabled={!orderData.customer || isDynamicLoading}
          />

          <Text style={styles.label}>BP Project</Text>
          <SearchableDropdown
            data={projects}
            onSelect={v => handleUpdateField('project', v)}
            selectedValue={orderData.project}
            placeholder={
              isDynamicLoading ? 'Loading...' : 'Select project'
            }
            isFetching={isLoading}
          />

          {/* <Text style={styles.label}>Remarks</Text>
          <TextInput
            style={styles.input}
            value={orderData.remarks}
            onChangeText={val => handleUpdateField('remarks', val)}
            placeholder="Add remarks..."
            placeholderTextColor={'#999'}
          /> */}
          <Text style={styles.label}>Customer Ref. No.</Text>
          <TextInput
            style={styles.input}
            value={orderData.customerRefNo}
            onChangeText={val => handleUpdateField('customerRefNo', val)}
            placeholder="Customer reference number"
            placeholderTextColor={'#999'}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Order</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleDateConfirm}
        onCancel={() => setDatePickerVisibility(false)}
        date={new Date(orderData[currentDateField] || new Date())}
        minimumDate={getMinimumDate()}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f2f5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 16, color: '#555' },
  container: { flex: 1 },
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  label: { fontSize: 14, color: '#666', marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  datePickerButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 12,
    width: '48%',
  },
  datePickerButtonFullWidth: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 12,
    width: '100%',
  },
  dateText: { fontSize: 16, color: '#333' },
  itemsButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e7f3ff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  itemsButtonText: { fontSize: 16, color: '#007bff', fontWeight: 'bold' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  summaryLabel: { fontSize: 16, color: '#555' },
  summaryValue: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  footer: { padding: 16, backgroundColor: '#f0f2f5' },
  submitButton: {
    backgroundColor: '#28a745',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  disabledButton: { backgroundColor: '#a5d6a7' },
});

export default CreateSalesOrderScreen;
