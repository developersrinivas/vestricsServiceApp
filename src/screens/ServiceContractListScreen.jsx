import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getServiceContractsDetails } from '../api/APIs';
import { useAlert } from '../Context/AlertContext';

const statusLabel = status => {
  if (String(status).toUpperCase() === 'A') {
    return 'Active';
  }
  if (String(status).toUpperCase() === 'C') {
    return 'Closed';
  }
  return String(status || '-');
};

const formatDate = value => {
  if (!value) {
    return '-';
  }
  const parts = String(value).split(' ')[0]?.split('-') || [];
  if (parts.length === 3) {
    return `${parts[0]}-${parts[1]}-${parts[2]}`;
  }
  return String(value);
};

const getContractsFromResponse = response => {
  const data = response?.data || response?.Data || [];
  return Array.isArray(data) ? data : [];
};

export default function ServiceContractListScreen() {
  const { showAlert } = useAlert();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [technicianCode, setTechnicianCode] = useState('');

  const fetchContracts = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const userCredentials = await AsyncStorage.getItem('userCredentials');
      const parsed = userCredentials ? JSON.parse(userCredentials) : {};
      const technician = String(
        parsed?.Technician || parsed?.EmpCode || parsed?.EmployeeCode || '',
      ).trim();

      if (!technician) {
        throw new Error('Technician code not found in user credentials.');
      }

      setTechnicianCode(technician);
      const response = await getServiceContractsDetails(technician);
      const rows = getContractsFromResponse(response);
      setContracts(rows);
    } catch (err) {
      const message =
        err?.message || 'Failed to load service contract details.';
      setContracts([]);
      setError(message);
      if (!isRefresh) {
        showAlert('Error', message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showAlert]);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  const hasContracts = contracts.length > 0;
  const showEmptyState = !loading && !error && !hasContracts;

  const renderItem = ({ item }) => {
    const status = statusLabel(item?.Status);
    const isActive = status === 'Active';

    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.9}>
        <View style={styles.cardHeader}>
          <View style={styles.idBadge}>
            <Text style={styles.idText}>#{String(item?.ContractNumber || '-')}</Text>
          </View>
          <View style={[styles.statusBadge, isActive ? styles.activeBadge : styles.otherBadge]}>
            <Text style={[styles.statusText, isActive ? styles.activeBadgeText : styles.otherBadgeText]}>
              {status}
            </Text>
          </View>
        </View>

        <Text style={styles.customerName}>{String(item?.CustomerName || '-')}</Text>
        <Text style={styles.customerCode}>Customer: {String(item?.CustomerCode || '-')}</Text>
        <Text style={styles.contractType}>{String(item?.Description || '-')}</Text>

        <View style={styles.dateRow}>
          <View style={styles.dateInfo}>
            <Icon name="event-note" size={16} color="#64748b" />
            <Text style={styles.dateText}>Start: {formatDate(item?.StartDate)}</Text>
          </View>
          <View style={styles.dateInfo}>
            <Icon name="event" size={16} color="#64748b" />
            <Text style={styles.dateText}>End: {formatDate(item?.EndDate)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Service Contracts</Text>
        <Text style={styles.headerSubtitle}>
          Technician: {technicianCode || '--'} | Total: {contracts.length}
        </Text>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Fetching contracts...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Icon name="error-outline" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchContracts()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : showEmptyState ? (
        <View style={styles.centered}>
          <Icon name="description" size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No Service Contracts Available</Text>
          <Text style={styles.emptyText}>
            There are currently no service contracts assigned to this technician.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchContracts()}>
            <Text style={styles.retryText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={contracts}
          renderItem={renderItem}
          keyExtractor={(item, index) =>
            String(item?.ContractNumber || `contract-${index}`)
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onRefresh={() => fetchContracts(true)}
          refreshing={refreshing}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  headerSubtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  loadingText: { marginTop: 10, color: '#64748b', fontSize: 14 },
  errorText: { marginTop: 10, color: '#ef4444', fontWeight: '500', textAlign: 'center' },
  retryButton: {
    marginTop: 14,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  listContent: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  idBadge: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  idText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  activeBadge: { backgroundColor: '#dcfce7' },
  otherBadge: { backgroundColor: '#e2e8f0' },
  statusText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  activeBadgeText: { color: '#166534' },
  otherBadgeText: { color: '#475569' },
  customerName: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  customerCode: { fontSize: 13, color: '#334155', marginBottom: 8 },
  contractType: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  dateRow: { paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  dateInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  dateText: { fontSize: 13, color: '#64748b', marginLeft: 6 },
  emptyTitle: { marginTop: 16, fontSize: 18, fontWeight: '700', color: '#334155', textAlign: 'center' },
  emptyText: { marginTop: 8, fontSize: 14, color: '#64748b', textAlign: 'center' },
});
