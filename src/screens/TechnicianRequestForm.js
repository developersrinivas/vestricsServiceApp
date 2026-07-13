import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import SearchableDropdown from '../components/SearchableDropdown';
import AppContext from './../Context/AppContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { postTechnicianRequests, getItems } from '../api/APIs';
import { useAlert } from '../Context/AlertContext';

// --- Helpers to map raw API arrays into SearchableDropdown {id, name, raw} ---
const mapItems = (arr = []) =>
  arr.map(it => ({
    id: it.ItemCode,
    name: `${it.ItemCode} — ${it.ItemName ?? ''}`.trim(),
    raw: it,
  }));

const mapCustomers = (arr = []) =>
  arr.map(c => ({
    id: c.CardCode,
    name: `${c.CardCode} — ${c.CardName ?? ''}`.trim(),
    raw: c,
  }));

const mapTaxCodes = (arr = []) =>
  arr.map(t => ({
    id: t.Code,
    name: `${t.Code} — ${t.Name ?? ''} ${typeof t.Rate === 'number' ? `(${t.Rate}%)` : ''
      }`.trim(),
    raw: t,
  }));

const mapWarehouses = (arr = []) =>
  arr.map(w => ({
    id: w.WhsCode,
    name: `${w.WhsCode} — ${w.WhsName ?? ''}`.trim(),
    raw: w,
  }));

const getTodayISO = () => new Date().toISOString().slice(0, 10); // YYYY-MM-DD
const getNowHHMM = () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const ReadOnlyRow = ({ icon, value }) => (
  <View style={[styles.inputRow, { marginTop: 6 }]}>
    <Icon name={icon} size={18} color="#777" style={styles.leftIcon} />
    <TextInput value={value ?? ''} editable={false} style={styles.input} />
  </View>
);

const TechnicianRequestForm = ({ route, navigation }) => {
  const app = useContext(AppContext);

  const {
    customers = [],
    warehouses = [],
    taxCodes = [],
    salesEmployees = [],
    orderData, // may contain CardCode / Technician
    singleCallData, // may contain CallID / Customer
    isLoading,
  } = app || {};

  const inventoryItems = app?.items || app?.inventoryItems || [];

  // Prefills from route/context (fix: use CardCode, not CallID)
  const initialCallId = route?.params?.CallID ?? singleCallData?.CallID ?? '';
  const initialCardCode =
    route?.params?.CardCode ??
    singleCallData?.Customer ??
    orderData?.CardCode ??
    '';
  const CustomerName = route?.params?.CustomerName ?? singleCallData?.CustomerName ?? orderData?.CustomerName ?? '';
  const contactPerson = route?.params?.ContactPerson ?? singleCallData?.ContactPerson ?? orderData?.contactPerson ?? '';

  // Heuristic for Technician id: route param > orderData?.Technician > first salesEmployee > AsyncStorage (below)
  const initialTechnician =
    route?.params?.Technician ??
    orderData?.Technician ??
    (Array.isArray(salesEmployees) && salesEmployees[0]?.SalesEmployeeCode) ??
    '';

  // Local state
  const [callId, setCallId] = useState(String(initialCallId || ''));
  const [technician, setTechnician] = useState(String(initialTechnician || ''));
  const [technicianName, setTechnicianName] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [remarks, setRemarks] = useState('');
  const [customerName, setCustomerName] = useState(CustomerName);

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState({
    id: singleCallData.Customer,
    name: singleCallData.Customer,
  });
  const [selectedTax, setSelectedTax] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);


  const [submitting, setSubmitting] = useState(false);

  // Pagination and search for items dropdown
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [pagedItems, setPagedItems] = useState([]);
  const [itemPage, setItemPage] = useState(1);
  const [hasMoreItems, setHasMoreItems] = useState(true);
  const [isFetchingItems, setIsFetchingItems] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const pageSize = 50;

  // Mapped dropdown data
  const itemOptions = useMemo(() => mapItems(inventoryItems), [inventoryItems]);
  const customerOptions = useMemo(() => mapCustomers(customers), [customers]);
  const taxOptions = useMemo(() => mapTaxCodes(taxCodes), [taxCodes]);
  const warehouseOptions = useMemo(
    () => mapWarehouses(warehouses),
    [warehouses],
  );

  // Pull technician id from AsyncStorage if present
  useEffect(() => {
    const getTechnicianData = async () => {
      try {
        const data = await AsyncStorage.getItem('userCredentials');
        if (data) {
          const userData = JSON.parse(data);
          console.log(userData);
          const TechnicianId = userData.Technician;
          const techName = userData.Username;
          if (TechnicianId) setTechnician(String(TechnicianId));
          if (techName) setTechnicianName(String(techName));

        }
      } catch {
        console.log('Failed to load technician data');
      }
    };
    getTechnicianData();
  }, []);

  const fetchItemNumbers = async (searchText = '', pageNum = 1) => {
    if (pageNum === 1) {
      setIsFetchingItems(true);
      setHasMoreItems(true);
    } else {
      setIsFetchingMore(true);
    }

    try {
      const apiResponse = await getItems(pageNum, pageSize, searchText);
      const itemsData = Array.isArray(apiResponse?.Data) ? apiResponse.Data : (Array.isArray(apiResponse) ? apiResponse : []);
      console.log(`[ItemFetch] UI Page: ${pageNum}, Search: "${searchText}", Response Count: ${itemsData.length}`);
      if (itemsData.length > 0) {
        console.log('[ItemFetch] Sample Item:', JSON.stringify(itemsData[0]));
      }
      const mappedItems = mapItems(itemsData);
      console.log(`[ItemFetch] Mapped items count: ${mappedItems.length}`);

      if (pageNum === 1) {
        setPagedItems(mappedItems);
      } else {
        setPagedItems(prev => [...prev, ...mappedItems]);
      }

      if (itemsData.length < pageSize) {
        setHasMoreItems(false);
      }
    } catch (err) {
      console.error('Failed to fetch item numbers:', err);
      showAlert('Error', `Failed to load items: ${err.message}`);
      setHasMoreItems(false);
    } finally {
      setIsFetchingItems(false);
      setIsFetchingMore(false);
    }
  };

  const handleOpenItemDropdown = () => {
    setItemPage(1);
    // If the query is already empty, reset pagedItems and fetch page 1 manually.
    // Otherwise, changing it to '' will trigger the debounced useEffect automatically.
    if (itemSearchQuery === '') {
      fetchItemNumbers('', 1);
    } else {
      setItemSearchQuery('');
    }
  };

  const handleItemSelect = (item) => {
    setSelectedItem(item);
    // Automatically set quantity to 1 if it's currently 0 or empty when an item is selected
    if (item && (quantity === '0' || quantity === '')) {
      setQuantity('1');
    }
  };

  // Search debouncing for items
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setItemPage(1);
      fetchItemNumbers(itemSearchQuery, 1);
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [itemSearchQuery]);

  const handleLoadMoreItems = () => {
    if (hasMoreItems && !isFetchingItems && !isFetchingMore) {
      const nextPage = itemPage + 1;
      setItemPage(nextPage);
      fetchItemNumbers(itemSearchQuery, nextPage);
    }
  };

  // Preselect customer by initialCardCode once options are ready
  useEffect(() => {
    if (!selectedCustomer && initialCardCode && customerOptions.length) {
      const preset = customerOptions.find(
        opt =>
          String(opt.id).toLowerCase() ===
          String(initialCardCode).toLowerCase(),
      );
      if (preset) setSelectedCustomer(preset);
    }
  }, [customerOptions, initialCardCode, selectedCustomer]);

  // Basic validation (date/time auto-filled later)
  const validate = () => {
    if (!callId) return 'CallID is required.';
    if (!technician) return 'Technician is required.';
    if (!selectedCustomer?.id) return 'CardCode is required.';
    if (!remarks?.trim()) return 'Remarks is required.';

    const q = Number(quantity);
    if (!Number.isFinite(q) || q < 0)
      return 'Quantity must be a non-negative number.';

    // If an item is selected, we generally expect a quantity > 0
    if (selectedItem?.id && q <= 0) {
      return 'Quantity must be greater than 0 when an item is selected.';
    }

    return null;
  };

  const increase = () => setQuantity(prev => String((parseInt(prev) || 0) + 1));
  const decrease = () =>
    setQuantity(prev => {
      const newVal = (parseInt(prev) || 0) - 1;
      return String(newVal < 0 ? 0 : newVal);
    });

  const { showAlert } = useAlert(); // 1. Use custom alert hook

  const postTechnicianRequest = async () => {
    const err = validate();
    if (err) {
      showAlert('Validation', err); // 2. Replace Alert.alert
      return;
    }
    try {
      setSubmitting(true);

      const RequestDate = getTodayISO();
      const RequestTime = getNowHHMM();

      const body = {
        CallID: String(callId),
        DocumentLines: [
          {
            Technician: String(technician),
            TechnicianName: technicianName || '',
            ItemCode: selectedItem?.id || '',
            ItemName: selectedItem?.name?.split(' — ')[1] || selectedItem?.name || '',
            CardCode: selectedCustomer.id,
            CardName: customerName || selectedCustomer.name || '',
            TaxCode: '',
            Warehouse: '',
            Quantity: Number(quantity),
            RequestDate,
            RequestTime,
            Remarks: remarks?.trim() || '',
          },
        ],
      };

      const json = await postTechnicianRequests(body);

      // 3. Fix Logic: json is the data object, NOT the response object.
      // 'postTechnicianRequests' already throws if fetch fails (!res.ok).
      // So here we only check the payload status.
      if (json?.Status !== 'Success') {
        throw new Error(
          json?.Message || 'Failed to post Service Engineer request',
        );
      }

      showAlert(
        'Success',
        'Request submitted successfully',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (e) {
      showAlert('Error', e?.message || 'Failed to post Service Engineer request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Post Service Engineer Request</Text>

      {/* CallID */}
      <Text style={styles.label}>Call ID</Text>
      <View style={styles.inputRow}>
        <Icon
          name="call-outline"
          size={18}
          color="#777"
          style={styles.leftIcon}
        />
        <TextInput
          placeholder="Enter Call ID"
          value={callId}
          onChangeText={setCallId}
          keyboardType="number-pad"
          style={styles.input}
          editable={false}
        />
      </View>

      {/* Technician */}
      <Text style={styles.label}>Technician</Text>
      <View style={styles.inputRow}>
        <Icon
          name="person-outline"
          size={18}
          color="#777"
          style={styles.leftIcon}
        />
        <TextInput
          placeholder="Technician ID"
          value={technician}
          onChangeText={setTechnician}
          placeholderTextColor={'#938b8bff'}
          keyboardType="number-pad"
          style={styles.input}
          editable={false}
        />
      </View>
      <Text style={styles.label}>Customer Name</Text>
      <View style={styles.inputRow}>
        <Icon
          name="person-outline"
          size={18}
          color="#777"
          style={styles.leftIcon}
        />
        <TextInput
          placeholder="Customer Name"
          value={customerName}
          onChangeText={setCustomerName}
          placeholderTextColor={'#938b8bff'}
          keyboardType="default"
          style={styles.input}
          editable={false}
        />
      </View>

      {/* Customer Dropdown */}
      <SearchableDropdown
        label="Customer"
        data={customerOptions}
        selectedValue={selectedCustomer}
        onSelect={setSelectedCustomer}
        placeholder="Select Customer"
        isFetching={isLoading && customers.length === 0}
        itemId="cardcode"
      />

      {/* Auto-filled Customer Code & Name */}
      {/* {selectedCustomer ? (
        <View style={{ marginTop: 8 }}>
          <ReadOnlyRow icon="pricetag-outline" value={String(selectedCustomer.id || '')} />
          <ReadOnlyRow
            icon="person-circle-outline"
            value={selectedCustomer.raw?.CardName ?? selectedCustomer.name}
          />
        </View>
      ) : null} */}

      {/* Item Selection using standardized SearchableDropdown */}
      <SearchableDropdown
        label="Item"
        data={pagedItems}
        selectedValue={selectedItem}
        onSelect={handleItemSelect}
        placeholder="Select Item"
        isFetching={isFetchingItems}
        isFetchingMore={isFetchingMore}
        onSearchQueryChange={setItemSearchQuery}
        onEndReached={handleLoadMoreItems}
        onOpen={handleOpenItemDropdown}
        itemId="itemcode"
      />

      {/* Tax Code */}
      {/* <SearchableDropdown
        label="Tax Code"
        data={taxOptions}
        selectedValue={selectedTax}
        onSelect={setSelectedTax}
        placeholder="Select Tax"
        isFetching={isLoading && taxCodes.length === 0}
        itemId="taxcode"
      /> */}

      {/* Warehouse */}
      {/* <SearchableDropdown
        label="Warehouse"
        data={warehouseOptions}
        selectedValue={selectedWarehouse}
        onSelect={setSelectedWarehouse}
        placeholder="Select Warehouse"
        isFetching={isLoading && warehouses.length === 0}
        itemId="warehouse"
      /> */}

      {/* Quantity */}
      <View>
        <Text style={styles.label}>Quantity</Text>
        <View style={styles.inputRowButton}>
          <TouchableOpacity onPress={decrease} style={styles.iconBtn}>
            <Text style={styles.btnText}>-</Text>
          </TouchableOpacity>

          <TextInput
            placeholder="Enter Quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType={Platform.OS === 'ios' ? 'decimal-pad' : 'numeric'}
            style={styles.inputButton}
          />

          <TouchableOpacity onPress={increase} style={styles.iconBtn}>
            <Text style={styles.btnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Remarks */}
      <Text style={styles.label}>Remarks</Text>
      <View
        style={[
          styles.inputRow,
          { height: 100, alignItems: 'flex-start', paddingTop: 10 },
        ]}>
        <Icon
          name="chatbubbles-outline"
          size={18}
          color="#777"
          style={styles.leftIcon}
        />
        <TextInput
          placeholder="Remarks"
          placeholderTextColor={'#938b8bff'}
          value={remarks}
          onChangeText={setRemarks}
          style={[styles.input, { height: '100%' }]}
          multiline
        />
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, (submitting || isLoading) && { opacity: 0.6 }]}
        onPress={postTechnicianRequest}
        disabled={submitting || isLoading}>
        {submitting ? (
          <ActivityIndicator />
        ) : (
          <>
            <Icon name="paper-plane-outline" size={18} color="#fff" />
            <Text style={styles.submitText}>Submit Request</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

export default TechnicianRequestForm;

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
    marginBottom: 6,
    fontWeight: '500',
  },
  inputRowButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fafafa',
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  leftIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 10,
  },
  submitBtn: {
    marginTop: 18,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#0a84ff',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  btnText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  inputButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 8,
    fontSize: 16,
    textAlign: 'center',
    marginHorizontal: 8,
  },
});
