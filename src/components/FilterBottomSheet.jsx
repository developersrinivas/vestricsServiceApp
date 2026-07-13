import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import Modal from 'react-native-modal'; // npm install react-native-modal
import MaterialIcons from 'react-native-vector-icons/MaterialIcons'; // npm install react-native-vector-icons
import DateTimePicker from '@react-native-community/datetimepicker'; // npm install @react-native-community/datetimepicker

const statuses = ['All', 'Open', 'Pending', 'Closed'];
const priorities = ['All', 'High', 'Medium', 'Low'];

const FilterBottomSheet = ({
  isVisible,
  onClose,
  currentFilters,
  onApplyFilters,
  activeTab, // 'status', 'priority', or 'due'
}) => {
  const [selectedStatus, setSelectedStatus] = useState(currentFilters.status || 'All');
  const [selectedPriority, setSelectedPriority] = useState(currentFilters.priority || 'All');
  const [startDate, setStartDate] = useState(currentFilters.startDate || null);
  const [endDate, setEndDate] = useState(currentFilters.endDate || null);

  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const onDateChange = (event, selectedDate, type) => {
    if (Platform.OS !== 'ios') {
      if (type === 'start') setShowStartDatePicker(false);
      if (type === 'end') setShowEndDatePicker(false);
    }

    if (selectedDate) {
      if (type === 'start') setStartDate(selectedDate);
      if (type === 'end') setEndDate(selectedDate);
    }
  };

  const handleApply = () => {
    onApplyFilters({
      status: selectedStatus,
      priority: selectedPriority,
      startDate,
      endDate,
    });
    onClose();
  };

  const handleClearFilters = () => {
    setSelectedStatus('All');
    setSelectedPriority('All');
    setStartDate(null);
    setEndDate(null);
  };

  const getSheetTitle = () => {
    switch (activeTab) {
      case 'status': return 'Filter by Status';
      case 'priority': return 'Filter by Priority';
      case 'due': return 'Filter Due Tickets';
      default: return 'Filter Tickets';
    }
  };

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection={['down']}
      style={styles.modal}
      backdropOpacity={0.4}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      hardwareAccelerated={false}
    >
      <View style={styles.sheetContainer}>
        <View style={styles.handleBar} />
        <Text style={styles.sheetTitle}>{getSheetTitle()}</Text>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.filterSectionTitle}>Priority</Text>
          <View style={styles.optionContainer}>
            {priorities.map((priority) => (
              <TouchableOpacity
                key={priority}
                style={[
                  styles.optionButton,
                  selectedPriority === priority && styles.optionButtonSelected,
                ]}
                onPress={() => setSelectedPriority(priority)}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    selectedPriority === priority && styles.optionButtonTextSelected,
                  ]}
                >
                  {priority}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterSectionTitle}>Status</Text>
          <View style={styles.optionContainer}>
            {statuses.map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.optionButton,
                  selectedStatus === status && styles.optionButtonSelected,
                ]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    selectedStatus === status && styles.optionButtonTextSelected,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View>
            <Text style={styles.filterSectionTitle}>Date Range</Text>
            <View style={styles.datePickerContainer}>
              <TouchableOpacity
                onPress={() => setShowStartDatePicker(true)}
                style={styles.dateInput}
              >
                <MaterialIcons name="calendar-today" size={20} color="#6c757d" />
                <Text style={styles.dateText}>
                  {startDate instanceof Date
                    ? startDate.toLocaleDateString()
                    : 'Start Date'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.dateSeparator}>to</Text>

              <TouchableOpacity
                onPress={() => setShowEndDatePicker(true)}
                style={styles.dateInput}
              >
                <MaterialIcons name="calendar-today" size={20} color="#6c757d" />
                <Text style={styles.dateText}>
                  {endDate instanceof Date
                    ? endDate.toLocaleDateString()
                    : 'End Date'}
                </Text>
              </TouchableOpacity>
            </View>

            {showStartDatePicker && (
              <DateTimePicker
                value={startDate || new Date()}
                mode="date"
                display="default"
                onChange={(event, date) => onDateChange(event, date, 'start')}
              />
            )}

            {showEndDatePicker && (
              <DateTimePicker
                value={endDate || new Date()}
                mode="date"
                display="default"
                onChange={(event, date) => onDateChange(event, date, 'end')}
              />
            )}
          </View>
        </ScrollView>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.clearButton} onPress={handleClearFilters}>
            <Text style={styles.clearButtonText}>Clear Filters</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  sheetContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: '50%',
  },
  handleBar: {
    width: 40,
    height: 5,
    backgroundColor: '#ccc',
    borderRadius: 2.5,
    alignSelf: 'center',
    marginBottom: 15,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#343a40',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  filterSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 15,
    marginBottom: 10,
    color: '#343a40',
  },
  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginRight: 10,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
  },
  optionButtonSelected: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  optionButtonText: {
    color: '#495057',
    fontSize: 14,
  },
  optionButtonTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  datePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  dateText: {
    marginLeft: 10,
    color: '#495057',
    fontSize: 15,
  },
  dateSeparator: {
    marginHorizontal: 10,
    color: '#6c757d',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    marginTop: 20,
  },
  clearButton: {
    backgroundColor: '#6c757d',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    flex: 1,
    marginRight: 10,
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  applyButton: {
    backgroundColor: '#007bff',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    flex: 1,
    marginLeft: 10,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default FilterBottomSheet;
