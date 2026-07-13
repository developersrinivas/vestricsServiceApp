import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import AppContext from '../Context/AppContext';
import { getServiceCallResolution, updateServiceCallResolution, closeServiceCall, getCustomers } from '../api/APIs';
import { useAlert } from '../Context/AlertContext';
import { useNavigation } from '@react-navigation/native';
import { Modal } from 'react-native';
import SearchableDropdown from '../components/SearchableDropdown';

const ResolutionScreen = () => {
  const { singleCallData } = useContext(AppContext);
  const { showAlert } = useAlert();
  const navigation = useNavigation();

  // State variables
  // const [callID, setCallID] = useState(singleCallData?.CallID || '');
  const [resolution, setResolution] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false); // For Submit Resolution button
  const [isClosing, setIsClosing] = useState(false);       // For Close Ticket button
  const [isFetchingResolution, setIsFetchingResolution] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const callID = singleCallData?.CallID;

  // State for Close Ticket fields
  const [customers, setCustomers] = useState([]);
  const [isFetchingCustomers, setIsFetchingCustomers] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [closeRemarks, setCloseRemarks] = useState('');
  const [customerPage, setCustomerPage] = useState(1);
  const [hasMoreCustomers, setHasMoreCustomers] = useState(true);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isFetchingMoreCustomers, setIsFetchingMoreCustomers] = useState(false);
  const [hasResolutionFromBackend, setHasResolutionFromBackend] = useState(false);
  const [isCloseModalVisible, setIsCloseModalVisible] = useState(false);
  const pageSize = 20;

  // Fetch existing resolution on mount
  useEffect(() => {
    const fetchResolution = async () => {
      if (!callID) return;

      setIsFetchingResolution(true);
      try {
        const data = await getServiceCallResolution(callID);
        if (data.Status === 'Success') {
          const resText = data.Resolution || '';
          setResolution(resText);
          if (resText.trim()) {
            setHasResolutionFromBackend(true);
          }
        } else {
          setError(data.Message || 'Failed to retrieve resolution.');
          setResolution('');
        }
      } catch (err) {
        console.error('Error fetching resolution:', err);
        setError('Failed to fetch resolution. Please try again.');
      } finally {
        setIsFetchingResolution(false);
      }
    };
    fetchResolution();

    // Fetch initial customers
    fetchCustomers(1, '', false);
  }, [callID]);

  // Fetch Customers with pagination and search
  const fetchCustomers = async (pageNum = 1, searchText = '', isLoadMore = false) => {
    if (isLoadMore) {
      setIsFetchingMoreCustomers(true);
    } else {
      setIsFetchingCustomers(true);
      setHasMoreCustomers(true);
    }

    try {
      console.log(`>>> fetchCustomers: page=${pageNum}, search="${searchText}"`);
      const res = await getCustomers(pageNum, pageSize, searchText);

      if (res && res.Status === 'Success' && Array.isArray(res.Data)) {
        const mappedData = res.Data.map((c, index) => ({
          _key: `${c.CardCode}_${pageNum}_${index}_${Date.now()}`,
          id: c.CardCode,
          name: c.CardName,
          ...c
        }));

        if (isLoadMore) {
          setCustomers(prev => {
            const existingKeys = new Set(prev.map(c => c._key));
            const newItems = mappedData.filter(c => !existingKeys.has(c._key));
            return [...prev, ...newItems];
          });
        } else {
          setCustomers(mappedData);
        }

        // Logic for hasMore - based on TotalPages or Data length
        if (res.Data.length < pageSize || pageNum >= (res.TotalPages || 1)) {
          setHasMoreCustomers(false);
        }
      } else {
        if (!isLoadMore) setCustomers([]);
        setHasMoreCustomers(false);
      }
    } catch (err) {
      console.error('>>> fetchCustomers Error:', err);
      if (!isLoadMore) setCustomers([]);
    } finally {
      setIsFetchingCustomers(false);
      setIsFetchingMoreCustomers(false);
    }
  };

  // Debounced search function
  const debounce = (func, wait) => {
    let timeout;
    return (...args) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  const debouncedFetchCustomers = useCallback(
    debounce((text) => {
      fetchCustomers(1, text, false);
    }, 500),
    []
  );

  const handleCustomerSearch = (text) => {
    setCustomerSearchQuery(text);
    setCustomerPage(1);
    debouncedFetchCustomers(text);
  };

  const handleLoadMoreCustomers = () => {
    if (hasMoreCustomers && !isFetchingMoreCustomers && !isFetchingCustomers) {
      const nextPage = customerPage + 1;
      setCustomerPage(nextPage);
      fetchCustomers(nextPage, customerSearchQuery, true);
    }
  };

  // Actual API call for closing the ticket
  const executeCloseTicket = async () => {
    setIsClosing(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const data = await closeServiceCall({
        callID: String(callID),
        resolutionRemarks: resolution.trim() || '',
        customer: selectedCustomer?.id || '',
        remarks: closeRemarks.trim() || '',
      });

      if (data.Status === 'Success') {
        showAlert('Success', data.Message || 'Ticket closed successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        showAlert('Error', data.Message || 'Failed to close ticket.');
      }
    } catch (err) {
      console.error('Error closing ticket:', err);
      showAlert('Error', err.message || 'Failed to close ticket.');
    } finally {
      setIsClosing(false);
    }
  };



  // Handle Update Resolution
  const handleSubmit = async () => {
    if (!callID || !callID.toString().trim() || !resolution.trim()) {
      showAlert('Input Error', 'Please enter both Call ID and Resolution.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const data = await updateServiceCallResolution({
        CallID: callID,
        Resolution: resolution,
      });

      if (data.Status === 'Success') {
        showAlert('Success', data.Message || 'Resolution updated successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        setError(data.Message || 'Failed to update resolution.');
        showAlert('Error', data.Message || 'Failed to update resolution.');
      }
    } catch (err) {
      console.error('Error updating resolution:', err);
      setError(err.message || 'Failed to update resolution.');
      showAlert('Error', err.message || 'Failed to update resolution.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Service Call Resolution</Text>

      {/* Call ID Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Call ID:</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={callID?.toString() ?? ''}
          editable={false}
          placeholderTextColor="#666"
        />
      </View>

      {/* Resolution Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Resolution:</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          multiline
          numberOfLines={4}
          value={resolution}
          onChangeText={setResolution}
          placeholder={isFetchingResolution ? 'Loading resolution...' : 'Enter Resolution'}
          placeholderTextColor="#666"
          editable={!isFetchingResolution && !isSubmitting && !isClosing}
        />
      </View>

      {/* Submit Resolution Button */}
      <TouchableOpacity
        style={[styles.button, (isSubmitting || isClosing) && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting || isClosing}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Submit Resolution</Text>
        )}
      </TouchableOpacity>

      <View style={styles.divider} />

      <View style={styles.inputGroup}>
        <Text style={styles.noteText}>
          Note: End customer information is required only for installation service calls.
        </Text>
        <Text style={styles.label}>Select End Customer:</Text>
        <SearchableDropdown
          data={customers}
          isFetching={isFetchingCustomers}
          isFetchingMore={isFetchingMoreCustomers}
          placeholder="Search Customer..."
          selectedValue={selectedCustomer}
          onSelect={setSelectedCustomer}
          onSearchQueryChange={handleCustomerSearch}
          onEndReached={handleLoadMoreCustomers}
          itemId="_key"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Remarks:</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          multiline
          numberOfLines={3}
          value={closeRemarks}
          onChangeText={setCloseRemarks}
          placeholder="Enter new customer details"
          placeholderTextColor="#666"
          editable={!isClosing}
        />
      </View>

      {/* Close Ticket Button */}
      <TouchableOpacity
        style={[
          styles.closeTicketButton,
          (isSubmitting || isClosing || !hasResolutionFromBackend) && styles.closeTicketButtonDisabled
        ]}
        onPress={executeCloseTicket}
        disabled={isSubmitting || isClosing || !hasResolutionFromBackend}
      >
        {isClosing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Close Ticket</Text>
        )}
      </TouchableOpacity>

      {/* Error Message Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', flexGrow: 1 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 16, marginBottom: 5, color: '#555', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16, color: '#000', backgroundColor: '#f9f9f9' },
  textArea: { height: 100, textAlignVertical: 'top' },
  button: { backgroundColor: '#007bff', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonDisabled: { backgroundColor: '#a0cfff' },
  closeTicketButton: { backgroundColor: '#28a745', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  closeTicketButtonDisabled: { backgroundColor: '#abdbb6ff' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  divider: { height: 1.5, backgroundColor: '#eee', marginVertical: 25 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  noteText: { fontSize: 13, color: '#777', marginBottom: 8, fontStyle: 'italic' },
  errorContainer: { marginTop: 20, padding: 10, backgroundColor: '#f8d7da', borderRadius: 5 },
  errorText: { color: '#721c24', textAlign: 'center' },
  modalSubmitButton: { backgroundColor: '#28a745', marginLeft: 10 },
  modalButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default ResolutionScreen;