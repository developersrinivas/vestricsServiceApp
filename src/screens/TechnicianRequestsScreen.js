import React, { useContext, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AppContext from '../Context/AppContext';
import { getTechnicianRequests } from '../api/APIs';

export default function TechnicianRequestsScreen() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigation = useNavigation();
  const { singleCallData } = useContext(AppContext);
  const initialCallId = singleCallData?.CallID ?? '';

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Defaulting to '52' if no ID found, as per your original logic
      const json = await getTechnicianRequests(initialCallId || '52');

      if (json.Status === 'Success' && json.Requests) {
        setRequests(json.Requests);
      } else if (json.Status === 'Success' || json.Status === 'NotFound') {
        setRequests([]);
      } else {
        setError('Failed to fetch requests');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [initialCallId]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const renderItem = ({ item }) => {
    console.log(item);
    return (
      <View style={styles.card}>
        {/* Header Section: Item & Date */}
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <View style={styles.iconBg}>
              <Icon name="inventory-2" size={18} color="#007AFF" />
            </View>
            <Text style={styles.itemTitle} selectable>
              {String(item.ItemCode ?? 'N/A')}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.dateText}>
              {item.RequestDate ? new Date(item.RequestDate).toLocaleDateString() : ''}
            </Text>
            <View
              style={{
                backgroundColor: '#E2E8F0',
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 4,
                marginTop: 4,
              }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: '#475569',
                }}>
                {`Status: ${item.Status || 'N/A'}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Item Name Row */}
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, color: '#334155', fontWeight: '600' }}>
            {item.ItemName || 'N/A'}
          </Text>
        </View>

        {/* Body Section: Quantity and Remarks */}
        <View style={styles.body}>
          <View style={styles.quantityBadge}>
            <Text style={styles.quantityLabel}>QTY</Text>
            <Text style={styles.quantityValue}>{String(item.Quantity ?? '0')}</Text>
          </View>

          {item.Remarks ? (
            <View style={styles.remarksContainer}>
              <Icon name="notes" size={14} color="#666" />
              <Text style={styles.remarksText} numberOfLines={2}>
                {item.Remarks}
              </Text>
            </View>
          ) : (
            <View style={[styles.remarksContainer, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.remarksText, { color: '#ccc' }]}>No remarks</Text>
            </View>
          )}
        </View>
      </View >
    );
  };

  const renderContent = () => {
    if (loading && requests.length === 0) {
      return (
        <View style={styles.centerContainer}>
          <View style={styles.loaderWrapper}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading data...</Text>
          </View>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContainer}>
          <View style={[styles.statusCircle, { backgroundColor: '#FFE5E5' }]}>
            <Icon name="error-outline" size={40} color="#FF3B30" />
          </View>
          <Text style={styles.statusTitle}>Connection Error</Text>
          <Text style={styles.statusSubText}>{error}</Text>
          <TouchableOpacity onPress={fetchData} style={styles.retryButton}>
            <Icon name="refresh" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={requests}
        keyExtractor={(item, index) => String(item.LineId ?? index)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onRefresh={onRefresh}
        refreshing={loading}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.centerContainer}>
            <View style={[styles.statusCircle, { backgroundColor: '#F0F2F5' }]}>
              <Icon name="inbox" size={40} color="#ACB1B6" />
            </View>
            <Text style={styles.statusTitle}>No Requests Found</Text>
            <Text style={styles.statusSubText}>
              There are no Service Engineer requests for this call yet.
            </Text>
          </View>
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <View style={styles.header}>
        <View>
          <Text style={styles.screenTitle}>Service Engineer Requests</Text>
          <Text style={styles.screenSubTitle}>Call ID: #{initialCallId || '52'}</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('requestForm')}
          activeOpacity={0.7}
          style={styles.addButton}>
          <Icon name="add" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
      {renderContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  screenSubTitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    // borderWidth: 1,
    // borderColor: '#F1F5F9',
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: 2 },
    // shadowOpacity: 0.05,
    // shadowRadius: 8,
    // elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  quantityLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#166534',
    marginRight: 4,
  },
  quantityValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#14532D',
  },
  remarksContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
    marginLeft: 12,
  },
  remarksText: {
    fontSize: 13,
    color: '#475569',
    marginLeft: 6,
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 100,
  },
  loaderWrapper: {
    padding: 24,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  statusCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  statusSubText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 24,
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});