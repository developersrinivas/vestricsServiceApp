import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
    SafeAreaView,
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    FlatList,
    TextInput,
    ActivityIndicator,
} from 'react-native';
import AppContext from '../Context/AppContext'; // Adjust the import path as necessary
import Icon from 'react-native-vector-icons/Ionicons';
import { all } from 'axios';

const ItemSelectionScreen = ({ navigation, route }) => {
    const { items: allItems, isLoading, fetchItems, hasMoreItems } = useContext(AppContext);
    // Correctly receive the codes of items already in the order
    const { initialItemCodes = [] } = route.params;

    const [selectedItemIds, setSelectedItemIds] = useState(() => new Set(initialItemCodes));
    const [searchTerm, setSearchTerm] = useState('');
    const [pageNumber, setPageNumber] = useState(1);
    const [isFetchingMore, setIsFetchingMore] = useState(false);
    const pageSize = 50;

    // Search and Pagination Logic
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            console.log('Searching items with term:', searchTerm);
            fetchItems(1, pageSize, searchTerm);
            setPageNumber(1);
        }, 500); // 500ms debounce

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, fetchItems]);

    // Fetch more data when pageNumber increases
    useEffect(() => {
        if (pageNumber > 1) {
            fetchItems(pageNumber, pageSize, searchTerm);
        }
    }, [pageNumber, fetchItems, searchTerm]);

    const handleLoadMore = async () => {
        if (hasMoreItems && !isLoading && !isFetchingMore) {
            setIsFetchingMore(true);
            const nextPage = pageNumber + 1;
            setPageNumber(nextPage);
            await fetchItems(nextPage, pageSize, searchTerm);
            setIsFetchingMore(false);
        }
    };

    const renderFooter = () => {
        if (!isFetchingMore && !(isLoading && pageNumber === 1)) return null;
        // Don't show footer loader if centered loader is visible
        if (isLoading && pageNumber === 1 && allItems.length === 0) return null;
        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator size="large" color="#007BFF" />
            </View>
        );
    };

    const handleToggleItem = (item) => {
        setSelectedItemIds(prevSelectedIds => {
            const newSelectedIds = new Set(prevSelectedIds);
            if (newSelectedIds.has(item.id)) {
                newSelectedIds.delete(item.id);
            } else {
                newSelectedIds.add(item.id);
            }
            return newSelectedIds;
        });
    };

    const handleDone = () => {
        // Filter the master list to get the full objects for the selected IDs
        const selectedItems = allItems.filter(item => selectedItemIds.has(item.id));
        // Navigate back to OrderItemsScreen with the selected items
        navigation.navigate('OrderItems', { newlySelectedItems: selectedItems });
    };

    const renderItem = ({ item }) => {
        const isSelected = selectedItemIds.has(item.id);
        return (
            <TouchableOpacity style={styles.itemRow} onPress={() => handleToggleItem(item)}>
                <Icon name={isSelected ? 'checkbox' : 'square-outline'} size={24} color={isSelected ? '#007BFF' : '#ccc'} />
                <View style={styles.itemDetails}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemCode}>{item.id}</Text>
                </View>
                <Text style={styles.itemPrice}>
                    {item.unitPrice ? `$${item.unitPrice.toFixed(2)}` : '0'}
                </Text>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Select Items</Text>
                <TouchableOpacity onPress={handleDone} style={styles.doneButton}>
                    <Text style={styles.doneButtonText}>Done</Text>
                </TouchableOpacity>
            </View>

            <TextInput
                style={styles.searchInput}
                placeholder="Search items..."
                value={searchTerm}
                onChangeText={setSearchTerm}
            />

            {isLoading && pageNumber === 1 && allItems.length === 0 ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#007BFF" />
                </View>
            ) : (
                <FlatList
                    data={allItems}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    extraData={selectedItemIds}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={renderFooter}
                    ListEmptyComponent={!isLoading && <Text style={styles.emptyListText}>No items found.</Text>}
                />
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#f0f2f5' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    doneButton: { padding: 5 },
    doneButtonText: { fontSize: 16, fontWeight: 'bold', color: '#007BFF' },
    searchInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, margin: 16 },
    itemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
    itemDetails: { flex: 1, marginHorizontal: 15 },
    itemName: { fontSize: 16, fontWeight: '600', color: '#333' },
    itemCode: { fontSize: 13, color: '#666' },
    itemPrice: { fontSize: 16, fontWeight: 'bold', color: '#555' },
    emptyListText: { textAlign: 'center', paddingVertical: 20, color: '#777', fontSize: 15 },
    footerLoader: { paddingVertical: 20, alignItems: 'center' },
});

export default ItemSelectionScreen;
