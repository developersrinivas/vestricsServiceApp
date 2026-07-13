import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AppContext from '../Context/AppContext';
import { getServiceContract } from '../api/APIs';

const formatDate = dateString => {
  if (!dateString || dateString.includes('1899')) return 'N/A';
  return dateString.split(' ')[0];
};

const EMPTY_STATE_MESSAGE = 'No Service Contracts Available';

const getContractPayload = response => response?.data || response || {};

const hasValidContract = payload =>
  Boolean(payload?.HasContract && payload?.ContractDetails);

export default function ServiceContractScreen() {
  const { singleCallData } = useContext(AppContext);
  const [contractData, setContractData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchContractDetails = useCallback(async () => {
    const callID = singleCallData?.CallID;

    setIsLoading(true);
    setError('');
    setContractData(null);

    if (!callID) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await getServiceContract(callID);
      const payload = getContractPayload(response);

      if (hasValidContract(payload)) {
        setContractData(payload);
      }
    } catch (e) {
      setError(e?.message || 'Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [singleCallData?.CallID]);

  useEffect(() => {
    fetchContractDetails();
  }, [fetchContractDetails]);

  const contractDetails = contractData?.ContractDetails;
  const serviceCallInfo = contractData?.ServiceCallInfo;
  const showEmptyState = !isLoading && !error && !contractDetails;
  const isActive =
    contractDetails?.ContractStatusByDate?.toLowerCase() === 'active';

  if (isLoading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#2563eb" />
      <Text style={styles.loadingText}>Fetching contract details...</Text>
    </View>
  );

  if (error) return (
    <View style={styles.centered}>
      <Icon name="error-outline" size={48} color="#ef4444" />
      <Text style={styles.errorText}>{error}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={fetchContractDetails}>
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  if (showEmptyState) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.centered}>
          <Icon name="description" size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>{EMPTY_STATE_MESSAGE}</Text>
          <Text style={styles.emptyText}>
            There is no service contract linked to this service call right now.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchContractDetails}>
            <Text style={styles.retryText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Header Section */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLabel}>Contract ID</Text>
            <Text style={styles.headerValue}>#{contractDetails?.ContractID || 'N/A'}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: isActive ? '#dcfce7' : '#fee2e2' }]}>
            <Text style={[styles.statusText, { color: isActive ? '#166534' : '#991b1b' }]}>
              {String(contractDetails?.ContractStatusByDate || 'N/A').toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Expiry Overview Card */}
        <View style={styles.overviewCard}>
          <View style={styles.overviewInfo}>
            <Text style={styles.overviewTitle}>{contractDetails?.Description || 'Service Package'}</Text>
            <Text style={styles.overviewSubtitle}>{contractDetails?.CustomerName || 'N/A'}</Text>
          </View>
          <View style={styles.daysBadge}>
            <Text style={styles.daysValue}>{contractDetails?.DaysUntilExpiry ?? '0'}</Text>
            <Text style={styles.daysLabel}>Days Left</Text>
          </View>
        </View>

        {/* Date Timeline Row */}
        <View style={styles.timelineRow}>
          <View style={styles.timelineItem}>
            <Icon name="event-available" size={20} color="#64748b" />
            <Text style={styles.timelineLabel}>Start Date</Text>
            <Text style={styles.timelineDate}>{formatDate(contractDetails?.StartDate)}</Text>
          </View>
          <View style={styles.timelineDivider} />
          <View style={styles.timelineItem}>
            <Icon name="event-busy" size={20} color="#64748b" />
            <Text style={styles.timelineLabel}>End Date</Text>
            <Text style={styles.timelineDate}>{formatDate(contractDetails?.EndDate)}</Text>
          </View>
        </View>

        {/* Serial Number Section */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconBox}>
            <Icon name="qr-code" size={24} color="#2563eb" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Serial Number</Text>
            <Text style={styles.infoValue}>{serviceCallInfo?.SerialNumber || 'N/A'}</Text>
          </View>
        </View>

        {serviceCallInfo?.ManufacturerSN && (
          <View style={styles.infoCard}>
            <View style={styles.infoIconBox}>
              <Icon name="settings" size={24} color="#8b5cf6" />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Manufacturer SN</Text>
              <Text style={styles.infoValue}>{serviceCallInfo?.ManufacturerSN}</Text>
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  scrollContent: { padding: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#64748b' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  headerLabel: { fontSize: 12, color: '#64748b', fontWeight: '600', textTransform: 'uppercase' },
  headerValue: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '800' },

  overviewCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  overviewInfo: { flex: 1 },
  overviewTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  overviewSubtitle: { fontSize: 14, color: '#64748b' },
  daysBadge: {
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 70
  },
  daysValue: { fontSize: 20, fontWeight: 'bold', color: '#2563eb' },
  daysLabel: { fontSize: 10, color: '#64748b', fontWeight: '600' },

  timelineRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    marginBottom: 25,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  timelineItem: { alignItems: 'center' },
  timelineLabel: { fontSize: 11, color: '#94a3b8', marginVertical: 4 },
  timelineDate: { fontSize: 14, fontWeight: '600', color: '#334155' },
  timelineDivider: { width: 1, height: 30, backgroundColor: '#e2e8f0' },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  infoIconBox: {
    width: 48,
    height: 48,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16
  },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 12, color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 },
  infoValue: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  errorText: { marginTop: 10, color: '#ef4444', fontWeight: '500', textAlign: 'center' },
  emptyTitle: { marginTop: 16, fontSize: 18, fontWeight: '700', color: '#334155', textAlign: 'center' },
  emptyText: { marginTop: 8, fontSize: 14, color: '#64748b', textAlign: 'center' },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: { color: '#fff', fontWeight: '700' },
});
