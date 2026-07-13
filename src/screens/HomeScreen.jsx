import React, {
  useState,
  useEffect,
  useCallback,
  useContext,
} from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import TicketCard from '../components/TicketCard';
import FilterBottomSheet from '../components/FilterBottomSheet';
import AppContext from '../Context/AppContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startBackgroundTask, stopBackgroundTask } from '../utils/backgroundTask';
import { useAlert } from '../Context/AlertContext';

// --- No changes to statusMap or priorityMap ---
const statusMap = {
  All: 'All',
  Open: '-3',
  Pending: '-2',
  Closed: '-1',
};
const priorityMap = {
  All: 'All',
  Critical: 'C',
  High: 'H',
  Medium: 'M',
  Low: 'L',
};

export default function HomeScreen() {
  const navigation = useNavigation();
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState('status'); // 'status', 'priority', or 'due'
  const [filters, setFilters] = useState({
    status: 'Open',
    priority: 'All',
    startDate: null,
    endDate: null,
  });
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState(false);
  const { ticketData, error, fetchTicketData, clearError, hasMoreTickets, isLoading, setIsLoading } =
    useContext(AppContext);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 50;

  // Fetch tickets whenever the active tab, filters, or pageNumber change
  useEffect(() => {
    const fetchData = async () => {
      try {
        const userCredentials = await AsyncStorage.getItem('userCredentials');
        if (!userCredentials) return;

        const techId = JSON.parse(userCredentials).Technician;

        const apiPriority =
          filters.priority && filters.priority !== 'All'
            ? filters.priority.toLowerCase()
            : null;

        const apiStatus =
          filters.status && filters.status !== 'All'
            ? filters.status
            : null;

        const apiFilterType = activeTab === 'due' ? 'due' : null;

        console.log('Fetching tickets with:', { techId, filterType: apiFilterType, apiPriority, apiStatus, fromDate: filters.startDate, toDate: filters.endDate, pageNumber, pageSize });
        await fetchTicketData(techId, apiFilterType, apiPriority, apiStatus, filters.startDate, filters.endDate, pageNumber, pageSize);
      } catch (err) {
        console.error('Error during ticket fetch:', err);
      }
    };

    fetchData();
  }, [activeTab, filters.priority, filters.status, filters.startDate, filters.endDate, fetchTicketData, pageNumber]);

  // Reset page number when filters change (filters are handled differently than tabs now)
  useEffect(() => {
    setPageNumber(1);
  }, [filters.priority, filters.status, filters.startDate, filters.endDate]);

  const handleTabChange = useCallback((tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setPageNumber(1);
    setIsLoading(true);

    // Update filters based on tab selection
    if (tab === 'priority') {
      setFilters(prev => ({ ...prev, priority: 'High' }));
    } else if (tab === 'status') {
      setFilters(prev => ({ ...prev, status: 'Open', priority: 'All' }));
    }
  }, [activeTab, setIsLoading]);
  // Handle errors
  useEffect(() => {
    if (error) {
      showAlert('Network Error', error, [{ text: 'OK', onPress: clearError }]);
    }
  }, [error, clearError, showAlert]);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(async () => {
    try {
      if (pageNumber === 1) {
        // Just trigger the effect by maintaining pageNumber 1
        const userCredentials = await AsyncStorage.getItem('userCredentials');
        if (!userCredentials) return;

        const techId = JSON.parse(userCredentials).Technician;
        setIsRefreshing(true);

        const apiPriority =
          filters.priority && filters.priority !== 'All'
            ? filters.priority.toLowerCase()
            : null;

        const apiStatus =
          filters.status && filters.status !== 'All'
            ? filters.status
            : null;

        const apiFilterType = activeTab === 'due' ? 'due' : null;

        await fetchTicketData(techId, apiFilterType, apiPriority, apiStatus, filters.startDate, filters.endDate, 1, pageSize);
      } else {
        setPageNumber(1);
      }
    } catch (error) {
      console.error('Error during refresh:', error);
    }
    finally {
      setIsRefreshing(false);
    }
  }, [fetchTicketData, activeTab, filters.priority, filters.status, filters.startDate, filters.endDate, pageNumber]);

  const handleLoadMore = () => {
    if (hasMoreTickets && !isLoading && !isRefreshing) {
      setPageNumber(prev => prev + 1);
    }
  };

  const renderFooter = () => {
    // Show footer loader only when loading subsequent pages and there's more to fetch
    if (isLoading && pageNumber > 1) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="large" color="#007bff" />
          {/* <Text style={styles.footerLoaderText}>Loading more tickets...</Text> */}
        </View>
      );
    }
    return null;
  };

  const dataSource = ticketData || [];

  // Local filtering removed as per requirement. All filtering is now server-side.
  const filteredTickets = dataSource;

  const handleApplyFilters = newFilters => {
    setFilters(newFilters);
    setIsFilterSheetVisible(false);
    // Fetching is automatically handled by the useEffect above
  };

  const keyExtractor = (item, index) => {
    return item.CallID ? String(item.CallID) : `fallback-${index}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerTabs}>
          <TouchableOpacity style={[styles.headerTab, styles.headerTabActive]}>
            <Text style={[styles.headerTabText, styles.headerTabTextActive]}>Tickets</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerTab}
            onPress={() => navigation.navigate('ServiceContractList')}
          >
            <Text style={styles.headerTabText}>Service Contracts</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Settings')}
          style={styles.settingsIcon}>
          <Ionicons name="settings-outline" size={24} color="#343a40" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'status' && styles.activeTab]}
          onPress={() => handleTabChange('status')}>
          <Text style={[styles.tabText, activeTab === 'status' && styles.activeTabText]}>
            Status
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'priority' && styles.activeTab]}
          onPress={() => handleTabChange('priority')}>
          <Text style={[styles.tabText, activeTab === 'priority' && styles.activeTabText]}>
            Priority
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'due' && styles.activeTab]}
          onPress={() => handleTabChange('due')}>
          <Text style={[styles.tabText, activeTab === 'due' && styles.activeTabText]}>
            Due Tickets
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterBar}>
        <View style={styles.filterInfo}>
          <View style={{ marginRight: 15 }}>
            <Text style={styles.filterLabel}>Status:</Text>
            <Text style={styles.filterValue}>{filters.status}</Text>
          </View>
          <View>
            <Text style={styles.filterLabel}>Priority:</Text>
            <Text style={styles.filterValue}>{filters.priority}</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setIsFilterSheetVisible(true)}
          style={styles.filterIcon}>
          <MaterialIcons name="filter-list" size={24} color="#007bff" />
        </TouchableOpacity>
      </View>

      {isLoading && pageNumber === 1 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>Loading tickets...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredTickets}
          keyExtractor={keyExtractor}
          renderItem={({ item }) => <TicketCard ticket={item} />}
          contentContainerStyle={styles.listContentContainer}
          ListEmptyComponent={
            !isLoading && (
              <Text style={styles.emptyListText}>
                No Service calls found.
              </Text>
            )
          }
          onRefresh={handleRefresh}
          refreshing={isRefreshing}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
        />
      )}

      <FilterBottomSheet
        isVisible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        currentFilters={filters}
        onApplyFilters={handleApplyFilters}
        activeTab={activeTab}
      />
    </SafeAreaView>
  );
}


// Styles remain exactly the same
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f1f1f1',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingsIcon: {
    padding: 5,
  },
  headerTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    flex: 1,
    marginRight: 12,
  },
  headerTab: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  headerTabActive: {
    backgroundColor: '#ffffff',
  },
  headerTabText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '700',
  },
  headerTabTextActive: {
    color: '#0f172a',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007bff',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#007bff',
    fontWeight: 'bold',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  filterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterLabel: {
    fontWeight: 'bold',
    marginRight: 5,
    color: '#333',
    fontSize: 15,
  },
  filterValue: {
    color: '#007bff',
    fontSize: 15,
  },
  filterIcon: {
    marginLeft: 'auto',
    padding: 5,
  },
  listContentContainer: {
    paddingVertical: 10,
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#6c757d',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f1f1f1',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#6c757d',
  },
  footerLoader: {
    paddingVertical: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoaderText: {
    marginTop: 8,
    fontSize: 14,
    color: '#007bff',
    fontWeight: '600',
  },
});
