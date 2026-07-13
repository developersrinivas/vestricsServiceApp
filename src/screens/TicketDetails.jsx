import React, { useRef, useCallback, useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Modal,
  FlatList,
  Button,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import ActionSheet from 'react-native-actions-sheet';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AppContext from '../Context/AppContext';
import Config from 'react-native-config';
import { getItems, updateServiceCallContact } from '../api/APIs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

// Formats a date object or ISO date string to M/D/YYYY (e.g., 8/5/2025)
export const formatDate = dateInput => {
  if (!dateInput) return '';

  // Expecting format: "8/5/2025 12:00:00 AM"
  // So split by space and take the first part: "8/5/2025"
  const parts = dateInput.split(' ');
  if (parts.length > 0) {
    return parts[0]; // e.g., "8/5/2025"
  }

  return ''; // fallback
};

// Formats a time string like "943" or "1838" to "9:43" or "18:38"
export const formatTime = timeStr => {
  if (!timeStr) return '';

  // remove colons or any non-numeric characters
  const digitsOnly = timeStr.replace(/\D/g, '');

  const padded = digitsOnly.padStart(4, '0'); // "943" -> "0943"
  const hours = padded.slice(0, 2);
  const minutes = padded.slice(2, 4);

  return `${hours}:${minutes}`;
};


import { useAlert } from '../Context/AlertContext';

export default function TicketDetails({ route }) {
  const actionSheetRef = useRef(null);
  const navigation = useNavigation();
  const { showAlert } = useAlert();

  const { id } = route.params || {};
  console.log('Ticket ID:', id);

  const {
    isLoading,
    error,
    fetchSingleCallData,
    singleCallData,
    clearError,
    setIsEditing,
    isEditing,
    fetchTicketData,
    getPdfPath,
  } = useContext(AppContext);

  const [ticket, setTicket] = useState({
    subject: '',
    customer: '',
    contactPerson: '',
    serviceCall: '',
    startDate: '',
    endDate: '',
    itemNo: '',
    itemDescription: '',
    priority: '',
    address: '',
    telephone: '',
    serialNo: '',
    instrumentModel: '',
    udf1: '',
    udf2: '',
  });

  const [editableTicket, setEditableTicket] = useState({
    address: '',
    telephone: '',
    itemNo: '',
    udf1: '',
    udf2: '',
    itemDescription: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [allItemsData, setAllItemsData] = useState([]);
  const [filteredItemNumbers, setFilteredItemNumbers] = useState([]);
  const [isFetchingItems, setIsFetchingItems] = useState(false);
  const [isItemModalVisible, setIsItemModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [itemPage, setItemPage] = useState(1);
  const [hasMoreItems, setHasMoreItems] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const pageSize = 50;

  useFocusEffect(
    useCallback(() => {
      if (id) {
        fetchSingleCallData(id);
      }
    }, [id, fetchSingleCallData])
  );

  useEffect(() => {
    if (singleCallData) {
      const data = singleCallData;

      const formatDateTime = (dateString, timeString) => {
        if (!dateString || !timeString) return 'N/A';
        const datePart = dateString.split(' ')[0];
        const hours =
          timeString.length > 2
            ? timeString.substring(0, timeString.length - 2)
            : '00';
        const minutes =
          timeString.length > 2
            ? timeString.substring(timeString.length - 2)
            : timeString;

        const formattedTime = `${hours.padStart(2, '0')}:${minutes.padStart(
          2,
          '0',
        )}`;
        return `${formattedTime}, ${datePart}`;
      };

      const newTicketData = {
        subject: String(data.Subject || ''),
        customer: String(data.Customer || ''),
        checkInTime: String(data.Checintime || ''),
        checkInDate: String(data.Checkindate || ''),
        checkOutDate: String(data.CheckOutdate || ''),
        checkOutTime: String(data.Checkouttime || ''),
        contactPerson: String(data.CustomerName || ''),
        serviceCall: String(data.CallID || ''),
        startDate: formatDateTime(data.CreateDate, data.CreateTime),
        endDate: formatDateTime(data.EndDate, data.EndTime),
        itemNo: String(data.ItemCode || ''),
        itemDescription: String(data.ItemName || ''),
        priority:
          data.Priority === 'H'
            ? 'High'
            : data.Priority === 'M'
              ? 'Medium'
              : data.Priority === 'L'
                ? 'Low'
                : '',
        address: data.BPShipAddr
          ? String(data.BPShipAddr).replace(/\r/g, '').replace(/\n/g, ', ')
          : '',
        telephone: String(data.Telephone || ''),
        serialNo: String(data.InternalSN || ''),
        instrumentModel: String(data.InstrumentModelNo || 'N/A'),
        // udf1: String(data.UDF1 || ''),
        // udf2: String(data.UDF2 || ''),
      };
      setTicket(newTicketData);
      setEditableTicket({
        address: newTicketData.address,
        telephone: newTicketData.telephone,
        itemNo: newTicketData.itemNo,
        // udf1: newTicketData.udf1,
        // udf2: newTicketData.udf2,
        itemDescription: newTicketData.itemDescription,
      });
    }
  }, [singleCallData]);

  useEffect(() => {
    return () => setIsEditing(false);
  }, []);

  const fetchItemNumbers = async (searchText = '', pageNum = 1) => {
    if (pageNum === 1) {
      setIsFetchingItems(true);
      setHasMoreItems(true);
    } else {
      setIsFetchingMore(true);
    }

    try {
      console.log(`Fetching items with search: "${searchText}", page: ${pageNum}`);
      const apiResponse = await getItems(pageNum, pageSize, searchText);
      const itemsData = apiResponse?.Data || [];

      if (Array.isArray(itemsData)) {
        console.log(`Successfully fetched ${itemsData.length} items for page ${pageNum}.`);

        if (pageNum === 1) {
          setFilteredItemNumbers(itemsData);
        } else {
          setFilteredItemNumbers(prev => [...prev, ...itemsData]);
        }

        if (itemsData.length < pageSize) {
          setHasMoreItems(false);
        }
      } else {
        console.warn("API response 'Data' property was not an array or was missing:", apiResponse);
        setHasMoreItems(false);
        if (pageNum === 1) setFilteredItemNumbers([]);
      }
    } catch (err) {
      console.error('Failed to fetch item numbers:', err);
      showAlert('Error', `Failed to load item numbers: ${err.message}.`);
      setHasMoreItems(false);
    } finally {
      if (pageNum === 1) {
        setIsFetchingItems(false);
      } else {
        setIsFetchingMore(false);
      }
    }
  };

  const handleLoadMoreItems = () => {
    if (hasMoreItems && !isFetchingItems) {
      const nextPage = itemPage + 1;
      setItemPage(nextPage);
      fetchItemNumbers(searchQuery, nextPage);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setItemPage(1);
      fetchItemNumbers(searchQuery, 1);
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const openMap = () => {
    const address = encodeURIComponent(ticket.address);
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${address}`;
    Linking.openURL(googleMapsUrl).catch(err => {
      console.error('Failed to open map:', err);
      showAlert(
        'Error',
        'Could not open map. Please ensure you have a map application installed.',
      );
    });
  };

  const hasChanges = () => {
    return (
      editableTicket.address !== ticket.address ||
      editableTicket.telephone !== ticket.telephone ||
      editableTicket.itemNo !== ticket.itemNo ||
      editableTicket.itemDescription !== ticket.itemDescription
      // editableTicket.udf1 !== ticket.udf1 ||
      // editableTicket.udf2 !== ticket.udf2
    );
  };

  // Updated validation function for telephone number to include 10-digit length
  const isValidPhoneNumber = text => {
    // Allows only digits and checks for exactly 10 digits
    return /^\d{10}$/.test(text);
  };

  // Function to filter input for phone number (allowing only digits, but not enforcing length yet)
  const filterPhoneNumberInput = text => {
    return text.replace(/[^0-9]/g, ''); // Remove non-digit characters
  };

  const performSave = async () => {
    // Validate mandatory fields


    // Validate telephone number before saving


    setIsSaving(true);
    const body = {
      CallID: parseInt(ticket.serviceCall, 10),
      PhoneNumber: editableTicket.telephone,
      Address: editableTicket.address,
      ItemCode: editableTicket.itemNo,
    };
    console.log('Saving ticket with payload:', body);
    try {
      const response = await updateServiceCallContact(body);
      console.log('Save API response:', response);

      if (response && (response.Status === 'Success' || response.status === 'Success')) {
        setTicket(prevTicket => ({
          ...prevTicket,
          address: editableTicket.address,
          telephone: editableTicket.telephone,
          itemNo: editableTicket.itemNo,
          itemDescription: editableTicket.itemDescription,
        }));

        showAlert('Success', 'Updated successfully!', [
          {
            text: 'OK',
            onPress: async () => {
              const userCredentials = await AsyncStorage.getItem('userCredentials');
              const techId = JSON.parse(userCredentials).Technician;
              setIsEditing(false);
              // Refresh local state from server
              fetchSingleCallData(ticket.serviceCall);
              fetchTicketData(techId);
              navigation.navigate('Home');
            }
          },
        ]);
      } else {
        const errorMsg = response?.Message || response?.message || 'An error occurred during save.';
        showAlert('Save Failed', errorMsg, [{ text: 'OK' }]);
      }
    } catch (error) {
      console.error('Failed to save ticket:', error);
      showAlert('Error', `Failed to save ticket: ${error.message}`, [{ text: 'OK' }]);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = () => {
    if (!hasChanges()) {
      showAlert('Info', 'No changes to save.', [{ text: 'OK' }]);
      return;
    }
    if (!editableTicket.address?.trim() || !editableTicket.telephone?.trim()) {
      showAlert('Required Field', 'Address and Telephone are mandatory.', [{ text: 'OK' }]);
      return;
    }
    if (!isValidPhoneNumber(editableTicket.telephone)) {
      showAlert(
        'Invalid Input',
        'Telephone number must be exactly 10 digits and contain only numbers.',
        [{ text: 'OK' }]
      );
      return;
    } 
    showAlert(
      'Confirm Save',
      'Are you sure you want to save changes?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'OK', onPress: performSave },
      ],
      { cancelable: false },
    );
  };

  const handleAction = type => {
    switch (type) {
      case 'call':
        if (ticket.telephone && ticket.telephone !== 'N/A') {
          Linking.openURL(`tel:${ticket.telephone}`);
        } else {
          showAlert(
            'Information',
            'No telephone number available for this ticket.',
            [{ text: 'OK' }]
          );
        }
        break;
      case 'photo':
        navigation.push('OpenCemara');
        break;
      case 'checkin':
        navigation.push('CheckIn');
        break;
      case 'history':
        showAlert(
          'Information',
          'Showing previous service history (Functionality to be implemented).',
          [{ text: 'OK' }]
        );
        break;
      case 'editItemNo':
        setSearchQuery('');
        setItemPage(1);
        fetchItemNumbers('', 1);
        setIsItemModalVisible(true);
        break;
      case 'editFields':
        setIsEditing(true);
        break;
      case 'cancelEdit':
        setEditableTicket({
          address: ticket.address,
          telephone: ticket.telephone,
          itemNo: ticket.itemNo,
          itemDescription: ticket.itemDescription,
          // udf1: ticket.udf1,
          // udf2: ticket.udf2,
        });
        setIsEditing(false);
        break;
      default:
        showAlert('Action', `${type} action triggered.`);
        break;
    }
  };

  const handleQuickAction = async action => {
    actionSheetRef.current?.hide();
    if (action === 'PdfScreen') {
      try {
        setIsPdfLoading(true);
        const json = await getPdfPath(ticket.serviceCall);
        if (json && json.Path) {
          const encodedUrl = json.Path.replace(/ /g, '%20');
          Linking.openURL(encodedUrl).catch(err => {
            console.error('Failed to open URL:', err);
            showAlert('Error', 'Could not open browser to view PDF.');
          });
        } else {
          showAlert('Error', 'PDF Path not found.');
        }
      } catch (err) {
        console.error('Error fetching PDF URL:', err);
        showAlert('Error', 'Failed to fetch PDF URL.');
      } finally {
        setIsPdfLoading(false);
      }
    } else if (action === 'CCRequestForm') {
      navigation.navigate(action, {
        CallID: ticket.serviceCall,
        defaultAddress: ticket.address,
        defaultContact: ticket.telephone,
        defaultModel: ticket.instrumentModel,
        defaultSerial: ticket.serialNo
      });
    } else {
      navigation.navigate(action);
    }
  };

  const selectItemNumber = selectedItem => {
    console.log('Selected Item:', selectedItem);
    setEditableTicket(prevEditableTicket => {
      const newEditableTicket = {
        ...prevEditableTicket,
        itemNo: String(selectedItem.ItemCode || 'N/A'),
        itemDescription: String(selectedItem.ItemName || 'N/A'),
      };
      console.log(
        'New editableTicket state after selection:',
        newEditableTicket,
      );
      return newEditableTicket;
    });
    setIsItemModalVisible(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Loading ticket details...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={clearError} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Clear Error</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Prevents flashing "No Data" while local state syncs with Context data
  const hasContextData = singleCallData && Object.keys(singleCallData).length > 0;
  const hasLocalData = ticket.serviceCall && ticket.serviceCall !== 'N/A';

  if (hasContextData && !hasLocalData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Processing ticket data...</Text>
      </View>
    );
  }

  console.log('Ticket Data:', ticket);

  if (!hasLocalData) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>No ticket details available.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Ticket ID: <Text style={styles.ticketId}>{ticket.serviceCall}</Text></Text>
          <View style={styles.headerActions}>
            {isEditing ? (
              <>
                <View style={styles.saveButtonContainer}>
                  <TouchableOpacity
                    onPress={handleSave}
                    style={styles.headerActionButton}
                    disabled={isSaving}
                    accessibilityLabel="Save ticket">
                    <Icon
                      name="save-outline"
                      size={24}
                      color={isSaving ? '#ccc' : '#007bff'}
                    />
                  </TouchableOpacity>
                  {isSaving && (
                    <ActivityIndicator
                      size="small"
                      color="#007bff"
                      style={styles.saveLoader}
                    />
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => handleAction('cancelEdit')}
                  style={styles.headerActionButton}
                  accessibilityLabel="Cancel edit">
                  <Icon name="close-circle-outline" size={24} color="#dc3545" />
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={() => handleAction('editFields')}
                style={styles.headerActionButton}
                accessibilityLabel="Edit ticket">
                <Icon name="create-outline" size={24} color="#007bff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => actionSheetRef.current?.show()}
              style={styles.headerActionButton}
              accessibilityLabel="More options">
              <Icon name="ellipsis-vertical" size={24} color="#000" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Ionicons
              name="star-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Subject</Text>
            <View style={styles.valueContainer}>
              <Text style={styles.value}>{ticket.subject}</Text>
              <Text style={styles.subValue}>{ticket.priority}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Ionicons
              name="person-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Customer</Text>
            <View style={styles.valueContainer}>
              <Text style={styles.value}>{ticket.customer}</Text>
              <Text style={styles.subValue}>{ticket.contactPerson}</Text>
            </View>
          </View>

          {/* <View style={styles.row}>
            <MaterialIcons name="person-pin" size={16} color="#007bff" style={styles.icon} />
            <Text style={styles.label}>Contact Person</Text>
            <View style={styles.valueContainer}>
              <Text style={styles.value}>{ticket.contactPerson}</Text>
            </View>
          </View> */}

          <View style={styles.row}>
            <MaterialIcons
              name="assignment"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Service Call</Text>
            <View style={styles.valueContainer}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}>
                <Text style={styles.value}>{ticket.serviceCall}</Text>
                <View
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        ticket.priority === 'High'
                          ? '#ff5c5c'
                          : ticket.priority === 'Medium'
                            ? '#ffc107'
                            : '#007bff',
                    },
                  ]}>
                  <Text style={styles.chipText}>{ticket.priority}</Text>
                </View>
                {/* {ticket.telephone && ticket.telephone !== "N/A" && (
                  <Text style={styles.telephoneParallel}>
                    (Tel: {ticket.telephone})
                  </Text>
                )} */}
              </View>
            </View>
          </View>

          <View style={styles.row}>
            <Ionicons
              name="calendar-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Check In</Text>
            <View style={styles.valueContainer}>
              <Text>
                {formatDate(ticket.checkInDate)},
                {formatTime(ticket.checkInTime)}
              </Text>
              {/* <Text style={styles.value}>End - {ticket.endDate}</Text> */}
            </View>
          </View>
          <View style={styles.row}>
            <Ionicons
              name="calendar-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Check Out</Text>
            <View style={styles.valueContainer}>
              <Text>
                {formatDate(ticket.checkOutDate)},{' '}
                {formatTime(ticket.checkOutTime)}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <MaterialIcons
              name="location-pin"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Address</Text>
            <View style={styles.valueContainer}>
              {isEditing ? (
                <TextInput
                  style={styles.editableInput}
                  value={editableTicket.address}
                  onChangeText={text =>
                    setEditableTicket({ ...editableTicket, address: text })
                  }
                  multiline
                  accessibilityLabel="Edit address"
                />
              ) : (
                <Text style={styles.value}>{ticket.address}</Text>
              )}
            </View>
            <TouchableOpacity onPress={openMap} accessibilityLabel="Open map">
              <Icon
                name="map-outline"
                size={16}
                color="#007bff"
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <Ionicons
              name="call-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Telephone</Text>
            <View style={styles.valueContainer}>
              {isEditing ? (
                <TextInput
                  style={styles.editableInput}
                  value={editableTicket.telephone}
                  onChangeText={text => {
                    const filteredText = filterPhoneNumberInput(text); // Only allow digits
                    // We allow input up to 10 characters during typing for better UX.
                    // Full 10-digit validation happens on save.
                    setEditableTicket({
                      ...editableTicket,
                      telephone: filteredText,
                    });
                  }}
                  keyboardType="phone-pad" // Restrict keyboard to phone digits
                  maxLength={10} // Enforce maximum length at input level
                  accessibilityLabel="Edit telephone"
                />
              ) : (
                <Text style={styles.value}>{ticket.telephone}</Text>
              )}
            </View>
            {!isEditing && (
              <TouchableOpacity
                onPress={() => handleAction('call')}
                accessibilityLabel="Call">
                <Icon
                  name="call-outline"
                  size={16}
                  color="#007bff"
                  style={{ marginLeft: 8 }}
                />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.row}>
            <Ionicons
              name="cube-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Item No.</Text>
            <View style={styles.valueContainer}>
              {false ? (
                <TouchableOpacity
                  onPress={() => handleAction('editItemNo')}
                  style={styles.editableItemNo}
                  accessibilityLabel="Select item number">
                  <Text style={styles.value}>{editableTicket.itemNo}</Text>
                  <Icon name="chevron-down-outline" size={16} color="#007bff" />
                </TouchableOpacity>
              ) : (
                <Text style={styles.value}>{ticket.itemNo}</Text>
              )}
            </View>
            {!isEditing && (
              <TouchableOpacity
                onPress={() => handleAction('editItemNo')}
                accessibilityLabel="Edit item number">
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.row}>
            <Ionicons
              name="text-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Item Description</Text>
            <View style={styles.valueContainer}>
              {isEditing ? (
                <Text style={styles.value}>
                  {editableTicket.itemDescription}
                </Text>
              ) : (
                <Text style={styles.value}>{ticket.itemDescription}</Text>
              )}
            </View>
          </View>

          <View style={styles.row}>
            <Ionicons
              name="barcode-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Serial No.</Text>
            <View style={styles.valueContainer}>
              <Text style={styles.value}>{ticket.serialNo}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Ionicons
              name="hardware-chip-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>Instrument Model</Text>
            <View style={styles.valueContainer}>
              <Text style={styles.value}>{ticket.instrumentModel}</Text>
            </View>
          </View>

          {/* <View style={styles.row}>
            <Icon
              name="information-circle-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>UDF1</Text>
            <View style={styles.valueContainer}>
              {isEditing ? (
                <TextInput
                  style={styles.editableInput}
                  value={editableTicket.udf1}
                  onChangeText={text =>
                    setEditableTicket({ ...editableTicket, udf1: text })
                  }
                  accessibilityLabel="Edit UDF1"
                />
              ) : (
                <Text style={styles.value}>{ticket.udf1}</Text>
              )}
            </View>
          </View> */}

          {/* <View style={styles.row}>
            <Icon
              name="information-circle-outline"
              size={16}
              color="#007bff"
              style={styles.icon}
            />
            <Text style={styles.label}>UDF2</Text>
            <View style={styles.valueContainer}>
              {isEditing ? (
                <TextInput
                  style={styles.editableInput}
                  value={editableTicket.udf2}
                  onChangeText={text =>
                    setEditableTicket({ ...editableTicket, udf2: text })
                  }
                  accessibilityLabel="Edit UDF2"
                />
              ) : (
                <Text style={styles.value}>{ticket.udf2}</Text>
              )}
            </View>
          </View> */}
        </View>

        <View style={styles.actionsContainer}>
          {['checkin', 'call', 'photo'].map((type, index) => (
            <TouchableOpacity
              key={index}
              style={styles.actionItem}
              onPress={() => handleAction(type)}
              accessibilityLabel={
                type === 'checkin'
                  ? 'Check in'
                  : type === 'call'
                    ? 'Phone call'
                    : type === 'photo'
                      ? 'Take photo'
                      : 'Service history'
              }>
              <Icon
                name={
                  type === 'checkin'
                    ? 'checkmark-circle-outline'
                    : type === 'call'
                      ? 'call-outline'
                      : type === 'photo'
                        ? 'camera-outline'
                        : 'document-text-outline'
                }
                size={28}
                color={
                  type === 'call'
                    ? '#28a745'
                    : type === 'photo'
                      ? '#ffc107'
                      : type === 'history'
                        ? '#6c757d'
                        : '#007bff'
                }
              />
              <Text style={styles.actionText}>
                {type === 'checkin'
                  ? 'Check In'
                  : type === 'call'
                    ? 'Phone Call'
                    : type === 'photo'
                      ? 'Take Photo'
                      : 'Service History'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.reportContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={() =>
              navigation.navigate('ServiceInstallationReport', {
                CallID: ticket.serviceCall,
              })
            }
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>
              Service Installation Report
            </Text>
          </TouchableOpacity>
        </View>



      </ScrollView>

      <ActionSheet ref={actionSheetRef}>
        <View style={styles.sheetContainer}>
          {[

            // {
            //   label: 'Sales Order',
            //   icon: 'document-outline',
            //   route: 'SalesOrders',
            // },
            {
              label: 'Activities',
              icon: 'pulse-outline', // Updated from document-outline
              route: 'ServiceEngineerActivities',
            },
            {
              label: 'Invoice',
              icon: 'receipt-outline',
              route: 'Invoice',
            },
            {
              label: 'Request',
              icon: 'list-outline', // ✅ new Request icon
              route: 'TechnicianRequestsScreen',
            },
            {
              label: 'Service Contract',
              icon: 'star-outline',
              route: 'ServiceContractScreen',
            },
            {
              label: 'Attachment',
              icon: 'attach-outline',
              route: 'Attachments',
            },
            {
              label: 'CC Request',
              icon: 'clipboard-outline',
              route: 'CCRequestForm',
            },

            {
              label: 'Invoice Pdf',
              icon: 'document-text-outline', // Standard Ionicons name
              route: 'PdfScreen',
            },
            {
              label: 'Resolution',
              icon: 'create-outline',
              route: 'ResolutionScreen',
            },
          ].map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.sheetItem}
              onPress={() =>
                item.route
                  ? handleQuickAction(item.route)
                  : handleAction(item.actionType)
              }
              accessibilityLabel={item.label}>
              <Icon name={item.icon} size={24} color="#007bff" />
              <Text style={styles.sheetText}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ActionSheet>

      <Modal visible={isItemModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Item</Text>
              <TouchableOpacity onPress={() => setIsItemModalVisible(false)}>
                <Icon name="close" size={22} />
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Type at least 2 letters..."
              style={styles.searchBar}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {isFetchingItems && itemPage === 1 && filteredItemNumbers.length === 0 && (
              <View style={{ marginVertical: 20, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#007bff" />
              </View>
            )}

            <FlatList
              data={filteredItemNumbers}
              keyExtractor={(item, i) =>
                item.ItemCode ? `${item.ItemCode}-${i}` : `item-${i}`
              }
              initialNumToRender={20}
              maxToRenderPerBatch={20}
              windowSize={10}
              onEndReached={handleLoadMoreItems}
              onEndReachedThreshold={0.5}
              ListFooterComponent={() => {
                if ((isFetchingMore || isFetchingItems)) {
                  // If it's page 1 and list is empty, don't show footer (show centered loader instead)
                  if (itemPage === 1 && filteredItemNumbers.length === 0) return null;
                  return <ActivityIndicator size="large" style={{ marginVertical: 20 }} />;
                }
                return null;
              }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.item}
                  onPress={() => {
                    setEditableTicket(prev => ({
                      ...prev,
                      itemNo: item.ItemCode,
                      itemDescription: item.ItemName,
                    }));
                    setIsItemModalVisible(false);
                  }}>
                  <Text>
                    {item.ItemName} ({item.ItemCode})
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                !isFetchingItems && searchQuery.length >= 2 ? (
                  <Text style={{ textAlign: 'center' }}>No results</Text>
                ) : null
              }
            />
          </View>
        </View>
      </Modal>
      <Modal visible={isPdfLoading} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loaderContent}>
            <ActivityIndicator size="large" color="#007bff" />
            <Text style={styles.loaderText}>Generating PDF...</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerActionButton: {
    marginLeft: 15,
  },
  saveButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saveLoader: {
    marginLeft: 8,
  },
  card: {
    padding: 16,
    backgroundColor: '#f7f7f7',
    borderRadius: 8,
    flexDirection: 'column',
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  icon: {
    marginRight: 6,
    marginTop: 2,
  },
  label: {
    width: 110,
    color: '#555',
    fontWeight: '500',
    fontSize: 14,
  },
  valueContainer: {
    flex: 1,
  },
  value: {
    color: '#000',
    fontSize: 14,
  },
  subValue: {
    color: '#555',
    fontSize: 13,
  },
  telephoneParallel: {
    marginLeft: 10,
    fontSize: 12,
    color: '#666',
    alignSelf: 'flex-end',
  },
  chip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  chipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  editableInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    fontSize: 14,
    color: '#000',
    minHeight: 30,
    textAlignVertical: 'top',
  },
  editableItemNo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 30,
    flex: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 10,
  },
  actionItem: {
    alignItems: 'center',
    flex: 1,
  },
  actionText: {
    marginTop: 6,
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
  },
  sheetContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    justifyContent: 'space-between',
  },
  sheetItem: {
    width: '45%',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetText: {
    marginTop: 8,
    fontSize: 14,
    color: '#000',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 10,
    padding: 16,
    flex: 0.9,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  searchBar: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  item: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  noResultsText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 18,
    color: '#333',
    marginTop: 10,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginBottom: 10,
  },
  retryButton: {
    backgroundColor: '#007bff',
    padding: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  createSalesOrderButtonContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  createSalesOrderButton: {
    backgroundColor: '#28a745',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  createSalesOrderButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  ticketId: {
    color: '#007bff',
    fontWeight: 'bold',
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderContent: {
    backgroundColor: '#fff',
    padding: 25,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loaderText: {
    marginTop: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },

  reportContainer: {
    marginBottom: 20,
    marginTop: 10,
  },
  button: {
    height: 50,
    backgroundColor: '#4CAF50', // nice green
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',

    // Shadow (iOS)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,

    // Elevation (Android)
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
