import React, { useState, useContext, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AppContext from '../Context/AppContext';
import { useAlert } from '../Context/AlertContext';
import {
  getCCFormDefaults,
  getCCRequestForm,
  postCCRequestForm,
} from '../api/APIs';
import SearchableDropdown from '../components/SearchableDropdown';
import DateTimePicker from '@react-native-community/datetimepicker';

const getTodayISO = () => new Date().toISOString().slice(0, 10);

const getDefaultLines = () => ([
  { id: 1, standard: '', filterValue: '', tolerance: '', result: '' },
]);

const normalizeDateToISO = value => {
  if (!value) {
    return '';
  }
  const trimmed = String(value).trim();

  const yyyyMmDd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (yyyyMmDd) {
    return `${yyyyMmDd[1]}-${yyyyMmDd[2]}-${yyyyMmDd[3]}`;
  }

  const ddMmYyyy = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (ddMmYyyy) {
    return `${ddMmYyyy[3]}-${ddMmYyyy[2]}-${ddMmYyyy[1]}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return trimmed;
};

const normalizeDisplayDate = value => {
  const normalized = normalizeDateToISO(value);
  if (normalized === '1899-12-30' || normalized === '1900-01-01') {
    return '';
  }
  return normalized;
};

const mapLines = (lines = [], includeResults = false) => {
  const validLines = Array.isArray(lines) ? lines.filter(l => l?.Standard && l.Standard.trim() !== '') : [];
  const mapped = validLines.map((line, index) => ({
    id: index + 1,
    standard: String(line?.Standard ?? ''),
    filterValue: String(line?.FilterCertifiedValue ?? ''),
    tolerance: String(line?.Tolerance ?? ''),
    result: includeResults ? String(line?.InstrumentResult ?? '') : '',
  }));

  if (mapped.length === 0) {
    mapped.push({
      id: 1,
      standard: '',
      filterValue: '',
      tolerance: '',
      result: '',
    });
  }

  return mapped;
};

const resolveEmpCode = userData => {
  if (typeof userData === 'string') return userData.trim();
  const d = userData?.Data || userData;
  return String(
    d?.Technician ||
    d?.EmpCode ||
    d?.EmployeeCode ||
    d?.UserName ||
    '',
  ).trim();
};
const resolveEmpName = userData => {
  if (typeof userData === 'string') return userData.trim();
  const d = userData?.Data || userData;
  return String(
    d?.Username ||
    d?.UserName ||
    d?.TechnicianName ||
    d?.EmpName ||
    d?.EmployeeName ||
    d?.Name ||
    d?.Technician || // Fallback to technician ID if no name found
    '',
  ).trim();
};

const formatRequestedBy = (code, name) => {
  if (code && name) return `${code} - ${name}`;
  return (code || name || '').trim();
};

const buildBaseForm = ({ singleCallData, empCode, empName, routeParams }) => ({
  instrumentModel: String(routeParams?.defaultModel || singleCallData?.ItemName || ''),
  serialNo: String(routeParams?.defaultSerial || singleCallData?.ItemCode || ''),
  customerAddress: String(routeParams?.defaultAddress || singleCallData?.BPShipAddr || ''),
  contactNameNo: String(singleCallData?.CustomerName || routeParams?.contactPerson || ''),
  employeeName: empName || '',
  calibrationDate: getTodayISO(),
  dueDate: '',
  requestedBy: formatRequestedBy(empCode, empName),
  date: getTodayISO(),
});

export default function CCRequestForm() {
  const navigation = useNavigation();
  const route = useRoute();
  const { singleCallData, fetchSingleCallData } = useContext(AppContext);
  const { showAlert } = useAlert();

  const callID = String(
    route?.params?.CallID ??
    singleCallData?.CallID ??
    singleCallData?.ServiceCallID ??
    '',
  ).trim();

  // useEffect(() => {
  //   if (callID) {
  //     fetchSingleCallData(callID);
  //   }
  // }, [callID, fetchSingleCallData]);

  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasExistingRequest, setHasExistingRequest] = useState(false);
  const [formData, setFormData] = useState(buildBaseForm({ singleCallData, empCode: '', empName: '', routeParams: route.params || {} }));
  const [measurements, setMeasurements] = useState(getDefaultLines());
  const [standardsData, setStandardsData] = useState([]);

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingRowId, setEditingRowId] = useState(null);
  const [newLineData, setNewLineData] = useState({ standard: '', filterValue: '', tolerance: '', result: '' });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateField, setDateField] = useState(null);
  const [dateObj, setDateObj] = useState(new Date());

  const openDatePicker = (field, currentVal) => {
    let d = new Date();
    if (currentVal) {
      const parsed = new Date(currentVal);
      if (!isNaN(parsed)) d = parsed;
    }
    setDateObj(d);
    setDateField(field);
    setShowDatePicker(true);
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate && dateField) {
      handleInputChange(dateField, normalizeDateToISO(selectedDate));
    }
    setDateField(null);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLineChange = (id, field, value) => {
    setMeasurements(prev =>
      prev.map(line => {
        if (line.id === id) {
          if (field === 'standard') {
            const valStr = typeof value === 'string' ? value : value?.name;
            const selectedStandard = standardsData.find(s => s.Standard === valStr);
            return {
              ...line,
              standard: valStr,
              filterValue: selectedStandard ? String(selectedStandard.FilterCertifiedValue ?? '') : line.filterValue,
              tolerance: selectedStandard ? String(selectedStandard.Tolerance ?? '') : line.tolerance,
            };
          }
          return { ...line, [field]: value };
        }
        return line;
      }),
    );
  };

  const openAddModal = () => {
    setNewLineData({ standard: '', filterValue: '', tolerance: '', result: '' });
    setEditingRowId(null);
    setIsAddModalVisible(true);
  };

  const openEditModal = (item) => {
    setNewLineData({ standard: item.standard, filterValue: item.filterValue, tolerance: item.tolerance, result: item.result });
    setEditingRowId(item.id);
    setIsAddModalVisible(true);
  };

  const deleteRow = (id) => {
    Alert.alert(
      'Confirm Deletion',
      'Are you sure you want to delete this row?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => setMeasurements(prev => prev.filter(item => item.id !== id))
        },
      ],
      { cancelable: true }
    );
  };

  const handleNewLineStandardSelect = (selected) => {
    const valStr = typeof selected === 'string' ? selected : selected?.name;
    const standard = standardsData.find(s => s.Standard === valStr);
    setNewLineData(prev => ({
      ...prev,
      standard: valStr,
      filterValue: standard ? String(standard.FilterCertifiedValue ?? '') : prev.filterValue,
      tolerance: standard ? String(standard.Tolerance ?? '') : prev.tolerance,
    }));
  };

  const confirmAddLine = () => {
    if (!newLineData.standard) {
      showAlert('Error', 'Please select a standard');
      return;
    }

    if (editingRowId) {
      setMeasurements(prev => prev.map(p => p.id === editingRowId ? { ...p, ...newLineData } : p));
      setEditingRowId(null);
    } else {
      setMeasurements(prev => [
        ...prev,
        {
          id: prev.length > 0 ? Math.max(...prev.map(p => p.id)) + 1 : 1,
          ...newLineData,
        },
      ]);
    }
    setIsAddModalVisible(false);
  };

  const handleCloseModal = () => {
    setIsAddModalVisible(false);
    setEditingRowId(null);
  };

  const initializeForm = useCallback(async () => {
    setIsInitializing(true);

    try {
      const userCredentials = await AsyncStorage.getItem('userCredentials');
      const parsedCredentials = userCredentials ? JSON.parse(userCredentials) : {};
      const empCode = resolveEmpCode(parsedCredentials);
      const empName = resolveEmpName(parsedCredentials);

      const baseForm = buildBaseForm({ singleCallData, empCode, empName, routeParams: route.params || {} });
      setFormData(baseForm);
      setMeasurements(getDefaultLines());
      setHasExistingRequest(false);

      let existingFormLoaded = false;

      if (callID) {
        try {
          const existingResponse = await getCCRequestForm(callID);
          if (existingResponse?.Status === 'Success' && existingResponse?.Header) {
            const header = existingResponse.Header;
            setFormData({
              instrumentModel: String(
                header?.InstrumentModel || baseForm.instrumentModel || '',
              ),
              serialNo: String(header?.SlNo || baseForm.serialNo || ''),
              customerAddress: String(
                header?.CustomerAddress || baseForm.customerAddress || '',
              ),
              contactNameNo: String(header?.ContactNo || baseForm.contactNameNo || ''),
              employeeName: String(header?.EmployeeName || baseForm.employeeName || ''),
              calibrationDate: normalizeDisplayDate(header?.CalibrationDate) || '',
              dueDate: normalizeDisplayDate(header?.DueDate) || '',
              requestedBy: header?.RequestedBy 
                ? (String(header.RequestedBy).includes('-') ? String(header.RequestedBy) : formatRequestedBy(header.RequestedBy, empName))
                : baseForm.requestedBy,
              date: normalizeDisplayDate(header?.Date) || baseForm.date,
            });
            setMeasurements(mapLines(existingResponse?.Lines, true));
            setHasExistingRequest(true);
            existingFormLoaded = true;
            // Even if there is an existing form, we need the standards for the dropdown.
          }
        } catch (error) {
          console.log('No existing CC request form found. Loading defaults...', error);
        }
      }

      if (empCode) {
        try {
          const defaultsResponse = await getCCFormDefaults(empCode);
          if (defaultsResponse?.Status === 'Success') {
            setStandardsData(defaultsResponse?.Lines || []);
            if (!existingFormLoaded) { // Only set measurements if no existing form was loaded
              setFormData(prev => ({
                ...prev,
                requestedBy: (defaultsResponse?.Header?.EmpCode 
                  ? formatRequestedBy(defaultsResponse.Header.EmpCode, empName) 
                  : prev.requestedBy || baseForm.requestedBy),
              }));
              setMeasurements(mapLines(defaultsResponse?.Lines, false));
            }
          }
        } catch (error) {
          console.log('Failed to load CC default values:', error);
        }
      }
    } catch (error) {
      console.error('CC form initialization error:', error);
      showAlert('Error', 'Failed to load CC form details.');
    } finally {
      setIsInitializing(false);
    }
  }, [callID, showAlert, singleCallData]);

  useEffect(() => {
    initializeForm();
  }, [initializeForm]);

  const validateForm = () => {
    if (!callID) {
      return 'CallID is required to submit the CC Request form.';
    }
    if (!formData.instrumentModel?.trim()) {
      return 'Instrument Model is required.';
    }
    if (!formData.serialNo?.trim()) {
      return 'Serial Number is required.';
    }
    if (!formData.calibrationDate?.trim()) {
      return 'Calibration Date is required.';
    }
    if (!formData.requestedBy?.trim()) {
      return 'Requested By is required.';
    }
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateForm();
    if (validationError) {
      showAlert('Error', validationError);
      return;
    }

    const payload = {
      CallID: String(callID),
      InstrumentModel: formData.instrumentModel.trim(),
      SlNo: formData.serialNo.trim(),
      CustomerAddress: formData.customerAddress.trim(),
      ContactNo: formData.contactNameNo.trim(),
      CalibrationDate: formData.calibrationDate ? normalizeDateToISO(formData.calibrationDate) : '',
      DueDate: formData.dueDate ? normalizeDateToISO(formData.dueDate) : '',
      RequestedBy: formData.requestedBy.trim(),
      Date: normalizeDateToISO(formData.date || getTodayISO()),
      Lines: measurements
        .filter(line => line.standard && line.standard.trim() !== '')
        .map(line => ({
          Standard: String(line.standard || '').trim(),
          FilterCertifiedValue: String(line.filterValue || '').trim(),
          Tolerance: String(line.tolerance || '').trim(),
          InstrumentResult: String(line.result || '').trim(),
        })),
    };

    setIsSubmitting(true);
    console.log('Final Submission Payload:', JSON.stringify(payload, null, 2));
    try {
      const response = await postCCRequestForm(payload);
      if (response?.Status === 'Success') {
        showAlert('Success', response?.Message || 'CC Request submitted successfully.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        showAlert('Error', response?.Message || response?.Error || 'Failed to submit CC Request.');
      }
    } catch (error) {
      console.error('Post CC form error:', error);
      const backendError = error?.response?.data?.Message || error?.response?.data?.Error || error?.message || 'Failed to submit CC Request.';
      showAlert('Error', backendError);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isInitializing) {
    return (
      <SafeAreaView style={styles.loaderArea}>
        <ActivityIndicator size="large" color="#3182ce" />
        <Text style={styles.loaderText}>Loading CC Request Form...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>CC Request Form</Text>
          <Text style={styles.subtitle}>Call ID: {callID || '--'}</Text>
          <Text style={styles.modeText}>
            {hasExistingRequest ? 'Existing request loaded' : 'Default values loaded'}
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Icon name="document-text-outline" size={20} color="#3182ce" />
          <Text style={styles.sectionTitle}>Instrument Details</Text>
        </View>

        <View style={styles.section}>
          {/* <View style={styles.subheadingContainer}>
            <Text style={styles.subheadingText}>Customer: {singleCallData?.CustomerName}</Text>
            <Text style={styles.subheadingText}>Address: {singleCallData?.BPShipAddr}</Text>
          </View> */}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Instrument Model</Text>
            <TextInput
              style={styles.formInput}
              value={formData.instrumentModel}
              onChangeText={v => handleInputChange('instrumentModel', v)}
              placeholder="Enter Instrument Model"
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>SL No</Text>
            <TextInput
              style={styles.formInput}
              value={formData.serialNo}
              onChangeText={v => handleInputChange('serialNo', v)}
              placeholder="Enter Serial Number"
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer Address</Text>
            <TextInput
              style={[styles.formInput, styles.textArea]}
              value={formData.customerAddress}
              onChangeText={v => handleInputChange('customerAddress', v)}
              placeholder="Enter Customer Address"
              placeholderTextColor="#666"
              multiline
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contact Name & No</Text>
            <TextInput
              style={styles.formInput}
              value={formData.contactNameNo}
              onChangeText={v => handleInputChange('contactNameNo', v)}
              placeholder="Enter Contact Name & Number"
              placeholderTextColor="#666"
            />
          </View>
        </View>

        <View style={[styles.sectionHeader, { justifyContent: 'space-between' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="grid-outline" size={20} color="#3182ce" />
            <Text style={styles.sectionTitle}>Calibration Results</Text>
          </View>
          <TouchableOpacity style={styles.headerAddButton} onPress={openAddModal}>
            <Icon name="add" size={22} color="#3182ce" />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
          <View style={styles.tableContainer}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.tableHeaderCell, { width: 140 }]}>Standard</Text>
              <Text style={[styles.tableHeaderCell, { width: 100 }]}>Filter Value</Text>
              <Text style={[styles.tableHeaderCell, { width: 80 }]}>Tolerance</Text>
              <Text style={[styles.tableHeaderCell, { flex: 1, minWidth: 90 }]}>Inst. Result</Text>
              <Text style={[styles.tableHeaderCell, { width: 80, borderRightWidth: 0, textAlign: 'center' }]}>Actions</Text>
            </View>

            {/* Table Rows */}
            {measurements.map(item => (
              <View key={item.id} style={[styles.tableRow, { zIndex: 100 - item.id, elevation: 100 - item.id }]}>
                <View style={[styles.tableCell, { width: 140, overflow: 'visible', padding: 4 }]}>
                  <SearchableDropdown
                    compact
                    data={standardsData.map((s, idx) => ({ id: idx, name: String(s.Standard) }))}
                    onSelect={handleLineChange.bind(null, item.id, 'standard')}
                    selectedValue={item.standard ? { name: item.standard } : null}
                    placeholder="Select"
                    allowManualEntry={true} // Ensuring the dropdown allows typing
                  />
                </View>
                <View style={[styles.tableCell, { width: 100, backgroundColor: '#fff', padding: 4 }]}>
                  <TextInput
                    style={styles.tableInput}
                    value={item.filterValue}
                    onChangeText={v => handleLineChange(item.id, 'filterValue', v)}
                    placeholder="Filter"
                    placeholderTextColor="#666"
                  />
                </View>
                <View style={[styles.tableCell, { width: 80, backgroundColor: '#fff', padding: 4 }]}>
                  <TextInput
                    style={styles.tableInput}
                    value={item.tolerance}
                    onChangeText={v => handleLineChange(item.id, 'tolerance', v)}
                    placeholder="Tolerance"
                    placeholderTextColor="#666"
                  />
                </View>
                <View style={[styles.tableCell, { flex: 1, minWidth: 90, padding: 4 }]}>
                  <TextInput
                    style={styles.tableInput}
                    value={item.result}
                    onChangeText={v => handleLineChange(item.id, 'result', v)}
                    placeholder="Result"
                    placeholderTextColor="#666"
                  />
                </View>
                <View style={[styles.tableCell, { width: 80, borderRightWidth: 0, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' }]}>
                  <TouchableOpacity onPress={() => openEditModal(item)} style={styles.actionIconButton}>
                    <Icon name="create-outline" size={20} color="#0ea5e9" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteRow(item.id)} style={styles.actionIconButton}>
                    <Icon name="trash-outline" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        <Modal visible={isAddModalVisible} transparent animationType="fade" onRequestClose={handleCloseModal}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalBody}>
              <Text style={styles.modalTitle}>{editingRowId ? 'Edit Row' : 'Add New Row'}</Text>

              <View style={[styles.inputGroup, { zIndex: 10 }]}>
                <Text style={styles.label}>Standard</Text>
                <SearchableDropdown
                  data={standardsData.map((s, idx) => ({ id: idx, name: String(s.Standard) }))}
                  onSelect={handleNewLineStandardSelect}
                  selectedValue={newLineData.standard ? { name: newLineData.standard } : null}
                  placeholder="Select Standard"
                  allowManualEntry={true}
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputGroup, styles.inlineGroup, { zIndex: 1 }]}>
                  <Text style={styles.label}>Filter Certified Value</Text>
                  <TextInput
                    style={styles.formInput}
                    value={newLineData.filterValue}
                    onChangeText={v => setNewLineData(prev => ({ ...prev, filterValue: v }))}
                    placeholder="Enter Filter Value"
                  />
                </View>

                <View style={[styles.inputGroup, styles.inlineGroup, { zIndex: 1 }]}>
                  <Text style={styles.label}>Tolerance</Text>
                  <TextInput
                    style={styles.formInput}
                    value={newLineData.tolerance}
                    onChangeText={v => setNewLineData(prev => ({ ...prev, tolerance: v }))}
                    placeholder="Enter Tolerance"
                  />
                </View>
              </View>

              <View style={[styles.inputGroup, { zIndex: 1 }]}>
                <Text style={styles.label}>Instrument Result</Text>
                <TextInput
                  style={styles.formInput}
                  value={newLineData.result}
                  onChangeText={v => setNewLineData(prev => ({ ...prev, result: v }))}
                  placeholder="Enter Result"
                />
              </View>

              <View style={[styles.row, { marginTop: 10, zIndex: 1 }]}>
                <TouchableOpacity style={[styles.submitButton, { flex: 1, backgroundColor: '#94a3b8', marginRight: 10 }]} onPress={handleCloseModal}>
                  <Text style={styles.submitButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.submitButton, { flex: 1 }]} onPress={confirmAddLine}>
                  <Text style={styles.submitButtonText}>{editingRowId ? 'Save' : 'Add Line'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.sectionHeader}>
          <Icon name="calendar-outline" size={20} color="#3182ce" />
          <Text style={styles.sectionTitle}>Footer Details</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Calibration Date</Text>
            <TouchableOpacity
              style={[styles.formInput, styles.datePickerWrapper]}
              onPress={() => openDatePicker('calibrationDate', formData.calibrationDate)}
            >
              <Text style={{ color: formData.calibrationDate ? '#1e293b' : '#9ca3af' }}>
                {normalizeDisplayDate(formData.calibrationDate) || 'YYYY-MM-DD'}
              </Text>
              <Icon name="calendar-outline" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Due Date</Text>
            <TouchableOpacity
              style={[styles.formInput, styles.datePickerWrapper]}
              onPress={() => openDatePicker('dueDate', formData.dueDate)}
            >
              <Text style={{ color: formData.dueDate ? '#1e293b' : '#9ca3af' }}>
                {normalizeDisplayDate(formData.dueDate) || 'YYYY-MM-DD'}
              </Text>
              <Icon name="calendar-outline" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>




          <View style={styles.inputGroup}>
            <Text style={styles.label}>Requested By</Text>
            <TextInput
              style={styles.formInput}
              value={formData.requestedBy}
              onChangeText={v => handleInputChange('requestedBy', v)}
              placeholder="Code - Employee Name"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date</Text>
            <TouchableOpacity
              style={[styles.formInput, styles.datePickerWrapper]}
              onPress={() => openDatePicker('date', formData.date)}
            >
              <Text style={{ color: formData.date ? '#1e293b' : '#9ca3af' }}>
                {normalizeDisplayDate(formData.date) || 'YYYY-MM-DD'}
              </Text>
              <Icon name="calendar-outline" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={dateObj}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {hasExistingRequest ? 'Update CC Form' : 'Submit CC Form'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f7fa' },
  loaderArea: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f7fa' },
  loaderText: { marginTop: 10, color: '#334155', fontSize: 14 },
  container: { padding: 16 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a202c' },
  subtitle: { marginTop: 4, color: '#475569', fontSize: 14 },
  modeText: { marginTop: 4, color: '#0f766e', fontSize: 12, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, marginTop: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#2d3748', marginLeft: 8 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  inputGroup: { marginBottom: 16 },
  inlineGroup: { flex: 1, marginRight: 8 },
  label: { fontSize: 13, fontWeight: '600', color: '#4a5568', marginBottom: 6 },
  formInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 6,
    padding: 12,
    fontSize: 15,
    color: '#1e293b',
    backgroundColor: '#fff',
  },
  datePickerWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  tableScroll: {
    marginBottom: 20,
    borderRadius: 8,
  },
  tableContainer: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    backgroundColor: '#fff',
    width: '100%',
    minWidth: 420,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  tableHeaderCell: {
    padding: 10,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#334155',
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  tableCell: {
    padding: 8,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    justifyContent: 'center',
    minHeight: 50,
  },
  cellText: {
    fontSize: 14,
    color: '#334155',
    textAlign: 'center',
  },
  tableInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 4,
    padding: 8,
    fontSize: 14,
    color: '#1e293b',
    backgroundColor: '#fff',
  },
  submitButton: {
    backgroundColor: '#3182ce',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  headerAddButton: {
    backgroundColor: '#e6f2ff',
    padding: 4,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledInput: {
    backgroundColor: '#f1f5f9',
    color: '#64748b',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBody: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1e293b',
  },
  subheadingContainer: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
  },
  subheadingText: {
    fontSize: 14,
    color: '#334155',
  },
  actionIconButton: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#f8fafc',
  },
});
