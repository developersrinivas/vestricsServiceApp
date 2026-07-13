import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  ScrollView,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';


const SearchableDropdown = ({
  label,
  data = [],
  onSelect,
  selectedValue,
  placeholder,
  isFetching,
  itemId,
  onEndReached,
  onSearchQueryChange,
  isFetchingMore,
  onOpen,
  compact,
  allowManualEntry = false
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const idKey = itemId || 'id';

  const handleOpen = () => {
    setModalVisible(true);
    if (onOpen) onOpen();
  };

  const filteredData = useMemo(() => {
    // If parent handles search, just return data as is
    if (onSearchQueryChange) return data;
    if (!searchQuery) return data;
    return data.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [data, searchQuery, onSearchQueryChange]);

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    if (onSearchQueryChange) {
      onSearchQueryChange(text);
    }
  };

  const handleSelect = item => {
    onSelect(item);
    setModalVisible(false);
    setSearchQuery('');
    if (onSearchQueryChange) onSearchQueryChange('');
  };

  const renderFooter = () => {
    if (isFetchingMore) {
      return (
        <View style={{ paddingVertical: 20 }}>
          <ActivityIndicator size="large" color="#007bff" />
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.outerLabel}>{label}</Text>}
      <TouchableOpacity
        style={[styles.button, compact && styles.buttonCompact]}
        onPress={handleOpen}>
        <Text
          numberOfLines={1}
          style={[styles.buttonText, compact && styles.buttonTextCompact, !selectedValue && styles.placeholderText]}>
          {selectedValue ? selectedValue.name : placeholder}
        </Text>
        <Icon name="chevron-down-outline" size={compact ? 16 : 20} color="#666" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select {label}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close-circle" size={28} color="#999" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchContainer}>
              <Icon
                name="search-outline"
                size={20}
                color="#999"
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchBar}
                placeholder="Search..."
                placeholderTextColor="#666"
                value={searchQuery}
                onChangeText={handleSearchChange}
              />
            </View>
            {isFetching ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator
                  size="large"
                  color="#007bff"
                />
              </View>
            ) : (
              <FlatList
                data={filteredData}
                keyExtractor={(item, index) => String(item[idKey] ?? item.id ?? index)}
                onEndReached={onEndReached}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.item}
                    onPress={() => handleSelect(item)}>
                    <Text style={styles.itemName}>
                      {item.name}
                      {item?.ZipCode && item?.CardCode
                        ? ` ${item.CardCode} | ${item.ZipCode} | ${item.City}`
                        : ''}
                      (ID: {String(item[idKey] ?? item.id ?? '')})
                    </Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  !isFetching && (
                    <View style={styles.noResultsContainer}>
                      <Text style={styles.noResultsText}>No results found.</Text>
                      {allowManualEntry && searchQuery.length > 0 && (
                        <TouchableOpacity
                          style={styles.manualEntryButton}
                          onPress={() => handleSelect(searchQuery)}>
                          <Text style={styles.manualEntryText}>Use "{searchQuery}"</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )
                }
                initialNumToRender={15}
                maxToRenderPerBatch={20}
                windowSize={10}
                keyboardShouldPersistTaps="handled"
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  outerLabel: { fontSize: 14, color: '#666', marginBottom: 6, fontWeight: '500' },
  button: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
  },
  buttonCompact: { paddingHorizontal: 6, paddingVertical: 6, backgroundColor: '#fff' },
  buttonText: { fontSize: 16, color: '#333' },
  buttonTextCompact: { fontSize: 13 },
  placeholderText: { color: '#666' },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    height: '60%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f1f1',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginVertical: 15,
  },
  searchIcon: { marginRight: 10 },
  searchBar: { flex: 1, height: 45, fontSize: 16 },
  item: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  itemName: { fontSize: 16 },
  noResultsContainer: {
    padding: 20,
    alignItems: 'center',
  },
  noResultsText: { textAlign: 'center', color: '#999', marginBottom: 15 },
  manualEntryButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#007bff',
    borderRadius: 6,
  },
  manualEntryText: { color: '#fff', fontWeight: 'bold' },
});

export default SearchableDropdown;
