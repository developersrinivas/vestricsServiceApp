import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AppContext from '../Context/AppContext'; // Adjust path as necessary
import SearchableDropdown from '../components/SearchableDropdown'; // Adjust path as necessary
import {currenciesList} from '../data/currencies'; // Adjust path as necessary

/**
 * A combined screen for managing items in a sales order.
 * It supports individual tax codes, warehouses, and discounts per item.
 */
const OrderItemsScreen = ({navigation, route}) => {
  // --- STATE & CONTEXT ---
  const {
    items: initialItems = [],
    customerName,
    taxCodes: allTaxCodes = [],
    defaultTaxCode = null,
    warehouses: allWarehouses = [],
  } = route.params;

  const {items: allItems, isLoading,orderData} = useContext(AppContext);

  // View control state
  const [isSelectingItems, setIsSelectingItems] = useState(
    initialItems.length === 0,
  );

  // State for the "Order Items" view
  const [orderItems, setOrderItems] = useState(() =>
    initialItems.map(item => ({
      ...item,
      taxCode: item.taxCode || defaultTaxCode,
      discount: item.discount || 0, // Ensure discount exists
      warehouse: item.warehouse,
    })),
  );

  // State for the "Item Selection" view
  const [selectedItemIds, setSelectedItemIds] = useState(
    () => new Set(initialItems.map(item => item.id)),
  );
  const [searchTerm, setSearchTerm] = useState('');

  // --- HANDLERS (Wrapped in useCallback for stability) ---

  const handleSelectionDone = useCallback(() => {
    const selectedItemsFromMaster = allItems.filter(item =>
      selectedItemIds.has(item.id),
    );

    setOrderItems(currentOrderItems => {
      const currentItemMap = new Map(
        currentOrderItems.map(item => [item.id, item]),
      );

      selectedItemsFromMaster.forEach(masterItem => {
        if (!currentItemMap.has(masterItem.id)) {
          const unitPrice = masterItem.unitPrice || 0;
          currentItemMap.set(masterItem.id, {
            ...masterItem,
            qty: 1,
            unitPrice: unitPrice,
            discount: 0, // Default discount to 0 for new items
            total: unitPrice * 1,
            taxCode: defaultTaxCode,
          });
        }
      });

      const finalItems = Array.from(currentItemMap.values()).filter(item =>
        selectedItemIds.has(item.id),
      );
      return finalItems;
    });

    setIsSelectingItems(false);
  }, [allItems, selectedItemIds, defaultTaxCode]);

  const handleDoneEditing = useCallback(() => {
    navigation.navigate('CreateSalesOrder', {updatedItems: orderItems});
  }, [navigation, orderItems]);

  // --- HEADER CONFIGURATION ---
  useLayoutEffect(() => {
    navigation.setOptions({
      title: isSelectingItems ? 'Select Items' : 'Items in Order',
      headerRight: () => (
        <TouchableOpacity
          onPress={isSelectingItems ? handleSelectionDone : handleDoneEditing}>
          <Text style={styles.headerDoneButton}>Done</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, isSelectingItems, handleSelectionDone, handleDoneEditing]);

  // --- Other Handlers ---
  const handleUpdateItem = useCallback((itemId, field, value) => {
    setOrderItems(prevItems =>
      prevItems.map(item => {
        if (item.id === itemId) {
          const updatedItem = {...item, [field]: value};
          // Recalculate total whenever qty, unitPrice, or discount changes
          if (['qty', 'unitPrice', 'discount'].includes(field)) {
            const qty = parseFloat(updatedItem.qty) || 0;
            const unitPrice = parseFloat(updatedItem.unitPrice) || 0;
            const discount = parseFloat(updatedItem.discount) || 0;
            const lineSubtotal = qty * unitPrice;
            const discountAmount = lineSubtotal * (discount / 100);
            updatedItem.total = lineSubtotal - discountAmount;
          }
          return updatedItem;
        }
        return item;
      }),
    );
  }, []);

  const handleQuantityChange = useCallback(
    (itemId, newQty) => {
      const quantity = Math.max(1, parseInt(newQty, 10) || 1);
      handleUpdateItem(itemId, 'qty', quantity);
    },
    [handleUpdateItem],
  );

  const handlePriceChange = useCallback(
    (itemId, newPrice) => {
      const price = parseFloat(newPrice) || 0;
      handleUpdateItem(itemId, 'unitPrice', price);
    },
    [handleUpdateItem],
  );

  const handleDiscountChange = useCallback(
    (itemId, newDiscount) => {
      const discount = parseFloat(newDiscount) || 0;
      handleUpdateItem(itemId, 'discount', discount);
    },
    [handleUpdateItem],
  );

  const handleRemoveItem = useCallback(itemId => {
    setOrderItems(prev => prev.filter(item => item.id !== itemId));
    setSelectedItemIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(itemId);
      return newSet;
    });
  }, []);

  const totalAmount = orderItems.reduce((sum, item) => sum + item.total, 0);

  const filteredItems = useMemo(() => {
    if (!searchTerm) return allItems;
    const lowercasedSearchTerm = searchTerm.toLowerCase();
    return allItems.filter(
      item =>
        item.name.toLowerCase().includes(lowercasedSearchTerm) ||
        item.id.toLowerCase().includes(lowercasedSearchTerm),
    );
  }, [allItems, searchTerm]);

  const handleToggleItem = useCallback(item => {
    setSelectedItemIds(prevSelectedIds => {
      const newSelectedIds = new Set(prevSelectedIds);
      if (newSelectedIds.has(item.id)) {
        newSelectedIds.delete(item.id);
      } else {
        newSelectedIds.add(item.id);
      }
      return newSelectedIds;
    });
  }, []);
  

  // --- RENDER FUNCTIONS ---
  const renderItemSelectionView = () => (
    <SafeAreaView style={styles.safeArea}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search items by name or code..."
        value={searchTerm}
        onChangeText={setSearchTerm}
      />
      {isLoading ? (
        <ActivityIndicator
          size="large"
          style={{marginTop: 20}}
          color="#5a67d8"
        />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.id}
          renderItem={({item}) => {
            const isSelected = selectedItemIds.has(item.id);
            return (
              <TouchableOpacity
                style={styles.selectionItemRow}
                onPress={() => handleToggleItem(item)}>
                <Icon
                  name={isSelected ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isSelected ? '#5a67d8' : '#ccc'}
                />
                <View style={styles.selectionItemDetails}>
                  <Text style={styles.selectionItemName}>{item.name}</Text>
                  <Text style={styles.selectionItemCode}>{item.id}</Text>
                </View>
                <Text style={styles.selectionItemPrice}>
                  {item.unitPrice ? `${ currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'} ${" "}} ${item.unitPrice.toFixed(2)}` : `${ currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'} ${" "} 0.00`}
                </Text>
              </TouchableOpacity>
            );
          }}
          extraData={selectedItemIds}
          ListEmptyComponent={
            <Text style={styles.emptyListText}>No items found.</Text>
          }
        />
      )}
    </SafeAreaView>
  );

  const renderOrderItemsView = () => (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <View style={styles.mainContainer}>
          <View style={styles.customerInfoContainer}>
            <Text style={styles.customerName}>Customer: {customerName}</Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            keyboardShouldPersistTaps="handled">
            {orderItems.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  No items added yet. Use the button below to add items.
                </Text>
              </View>
            ) : (
              orderItems.map(item => (
                <View key={item.id} style={styles.itemCard}>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveItem(item.id)}>
                    <Icon name="close-circle" size={24} color="#e53e3e" />
                  </TouchableOpacity>
                  <View style={styles.itemTopRow}>
                    <View style={styles.iconContainer}>
                      <Icon name="cube-outline" size={28} color="#5a67d8" />
                    </View>
                    <View style={styles.nameContainer}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemCode}>Item Code: {item.id}</Text>
                    </View>
                  </View>
                  <View style={styles.itemBottomRow}>
                    {/* Quantity */}
                    <View style={styles.inputSection}>
                      <Text style={styles.inputLabel}>Qty:</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() =>
                          handleQuantityChange(item.id, item.qty - 1)
                        }>
                        <Icon name="remove" size={16} color="#495057" />
                      </TouchableOpacity>
                      <TextInput
                        style={styles.quantityInput}
                        keyboardType="numeric"
                        value={String(item.qty)}
                        onChangeText={text =>
                          handleQuantityChange(item.id, text)
                        }
                      />
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() =>
                          handleQuantityChange(item.id, item.qty + 1)
                        }>
                        <Icon name="add" size={16} color="#495057" />
                      </TouchableOpacity>
                    </View>
                    {/* Price */}
                    <View style={styles.inputSection}>
                      <Text style={styles.inputLabel}>Price:</Text>
                      <TextInput
                        style={styles.priceInput}
                        keyboardType="numeric"
                        value={String(item.unitPrice)}
                        onChangeText={text => handlePriceChange(item.id, text)}
                      />
                    </View>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          width: '100%',
                        }}>
                        <View style={styles.inputSection}>
                          <Text style={styles.inputLabel}>Discount(%):</Text>
                          <TextInput
                            style={styles.priceInput}
                            keyboardType="numeric"
                            value={String(item.discount)}
                            maxLength={2}
                            onChangeText={text =>
                              handleDiscountChange(item.id, text)
                            }
                          />
                        </View>
                        <View style = {{flexDirection: 'row', alignItems: 'center',justifyContent: 'center',paddingTop: 20}}>
                            <Text style={styles.totalPriceLabel}>Total:</Text>
                        <Text style={styles.totalPriceValue}>
                           {currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'}{" "}{item.total.toFixed(2)}
                        </Text>
                        </View>
                      </View>
                      {/* Total Price */}
                      <View style={styles.totalPriceContainer}>
                      
                      </View>
                  </View>

                  <SearchableDropdown
                    label="Tax Code"
                    data={allTaxCodes}
                    onSelect={selectedOption =>
                      handleUpdateItem(item.id, 'taxCode', selectedOption)
                    }
                    selectedValue={item.taxCode}
                    placeholder="Select tax"
                    isFetching={isLoading}
                  />

                  <SearchableDropdown
                    label="Warehouse"
                    data={allWarehouses}
                    onSelect={selectedOption =>
                      handleUpdateItem(item.id, 'warehouse', selectedOption)
                    }
                    selectedValue={item.warehouse}
                    placeholder="Select warehouse"
                    isFetching={isLoading}
                  />
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.summaryContainer}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Items Total</Text>
              <Text style={styles.summaryValue}>{ currenciesList.find(c => c.code === orderData.currency?.id)
                ?.symbol || '₹'} {totalAmount.toFixed(2)}</Text>
            </View>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setIsSelectingItems(true)}>
              <Icon name="add-circle-outline" size={22} color="white" />
              <Text style={styles.buttonText}>Add / Choose Items</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  // --- MAIN RENDER ---
  return isSelectingItems ? renderItemSelectionView() : renderOrderItemsView();
};

// --- STYLES ---
const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#f7fafc'},
  headerDoneButton: {
    color: '#5a67d8',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 10,
  },
  keyboardAvoidingView: {flex: 1},
  mainContainer: {flex: 1, backgroundColor: '#f7fafc'},
  customerInfoContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  customerName: {fontSize: 17, fontWeight: '600', color: '#2d3748'},
  scrollView: {flex: 1},
  scrollViewContent: {paddingVertical: 8, paddingBottom: 20},
  emptyCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    marginHorizontal: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: '#718096',
    lineHeight: 22,
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginVertical: 6,
    marginHorizontal: 16,
    padding: 12,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  removeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 10,
    zIndex: 1,
  },
  itemTopRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  iconContainer: {
    backgroundColor: '#ebf4ff',
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  nameContainer: {flex: 1, marginRight: 30},
  itemName: {fontSize: 15, fontWeight: '600', color: '#2d3748'},
  itemCode: {fontSize: 12, color: '#718096'},
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 12,
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#4a5568',
    marginRight: 4,
    fontWeight: '500',
  },
  inputSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  quantityButton: {
    backgroundColor: '#edf2f7',
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    width: 45,
    height: 32,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 6,
    paddingVertical: 0,
    color: '#2d3748',
  },
  priceInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    width: 70,
    height: 32,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 0,
    color: '#2d3748',
  },
  totalPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  totalPriceLabel: {
    fontSize: 12,
    color: '#4a5568',
    marginRight: 4,
    fontWeight: '500',
  },
  totalPriceValue: {fontSize: 16, fontWeight: 'bold', color: '#5a67d8'},
  summaryContainer: {
    backgroundColor: 'white',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    elevation: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    alignItems: 'center',
  },
  summaryLabel: {fontSize: 16, fontWeight: '500', color: '#4a5568'},
  summaryValue: {fontSize: 20, fontWeight: 'bold', color: '#2d3748'},
  actionButton: {
    flexDirection: 'row',
    backgroundColor: '#38a169',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: {color: 'white', fontSize: 16, fontWeight: '600', marginLeft: 10},
  searchInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    margin: 16,
  },
  selectionItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectionItemDetails: {flex: 1, marginHorizontal: 15},
  selectionItemName: {fontSize: 16, fontWeight: '600', color: '#333'},
  selectionItemCode: {fontSize: 13, color: '#666'},
  selectionItemPrice: {fontSize: 16, fontWeight: 'bold', color: '#555'},
  emptyListText: {
    textAlign: 'center',
    paddingVertical: 20,
    color: '#777',
    fontSize: 15,
  },
});

export default OrderItemsScreen;
