import React, { useState, useContext, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import AppContext from '../Context/AppContext';
import { useAlert } from '../Context/AlertContext';
import { submitServiceInstallationReport, getServiceInstallationReport } from '../api/APIs';
import DateTimePicker from '@react-native-community/datetimepicker';

const ServiceInstallationReport = ({ navigation, route }) => {
  const { showAlert } = useAlert();
  const { reportSignatures, clearReportSignature, singleCallData } = useContext(AppContext);
  const formatDateForPayload = value => {
    if (!value) {
      return '';
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return new Intl.DateTimeFormat('en-CA').format(date);
  };

  const parsePayloadDate = value => {
    if (!value) {
      return new Date();
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  };

  const initialState = {
    // Header Info
    reportNo: 'VSLP0485',
    date: new Intl.DateTimeFormat('en-CA').format(new Date()),
    // Left Column
    customerName: '',
    address: '',
    telephone: '',
    contactPerson: '',
    department: '',
    modelNo: '',
    // Right Column & Checkboxes
    attendingEngineer: '',
    visitType: '', // Installation, Inspection, AMC
    amcVisitNo: '', // 1, 2, Breakdown, OTS
    productLine: '', // Water, Colour
    serialNo: '',
    // Multi-line Text Fields
    complaintsIssues: '',
    actionsTaken: '',
    attendingEngineerNotes: '',
    customerRemarks: '',
    additionalSpares: '',
    // Rating
    rating: 0,
  };
  // Local state for signature URIs and rotations
  const [engineerSignatureUri, setEngineerSignatureUri] = useState(null);
  const [customerSignatureUri, setCustomerSignatureUri] = useState(null);
  const [engineerRotation, setEngineerRotation] = useState(0);
  const [customerRotation, setCustomerRotation] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [isExistingReport, setIsExistingReport] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Computed values for rotation
  const normalizedEngineerRotation = ((engineerRotation % 360) + 360) % 360;
  const normalizedCustomerRotation = ((customerRotation % 360) + 360) % 360;
  const engineerSignatureIsSideways =
    normalizedEngineerRotation === 90 || normalizedEngineerRotation === 270;
  const customerSignatureIsSideways =
    normalizedCustomerRotation === 90 || normalizedCustomerRotation === 270;
  const reportCallId =
    route?.params?.CallID ||
    route?.params?.callId ||
    singleCallData?.CallID ||
    singleCallData?.ServiceCallID ||
    '';

  // Sync local state with reportSignatures from context
  useEffect(() => {
    if (reportSignatures?.engineer) {
      const sig = reportSignatures.engineer;
      const uri = typeof sig === 'string' ? sig : sig?.uri || null;
      const rot = typeof sig === 'string' ? 0 : sig?.rotation || 0;
      setEngineerSignatureUri(uri);
      setEngineerRotation(rot);
    }
    if (reportSignatures?.customer) {
      const sig = reportSignatures.customer;
      const uri = typeof sig === 'string' ? sig : sig?.uri || null;
      const rot = typeof sig === 'string' ? 0 : sig?.rotation || 0;
      setCustomerSignatureUri(uri);
      setCustomerRotation(rot);
    }
  }, [reportSignatures?.engineer, reportSignatures?.customer]);

  const handleInputChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS !== 'ios') {
      setShowDatePicker(false);
    }

    if (selectedDate) {
      handleInputChange('date', formatDateForPayload(selectedDate));
    }
  };

  const formatToSuccessDate = (dateStr) => {
    if (!dateStr) return "";
    // If date is YYYY-MM-DD, convert it
    if (dateStr.includes('-') && dateStr.split('-')[0].length === 4) {
      const [y, m, d] = dateStr.split('-');
      return `${d}-${m}-${y}`;
    }
    return dateStr;
  };

const handleSubmit = async () => {
  if (isExistingReport) return;
  setSubmitting(true);
  try {
    const userCredentials = await AsyncStorage.getItem('userCredentials');
    const technicianId = userCredentials
      ? String(JSON.parse(userCredentials)?.Technician || '')
      : '';

    // Format the name exactly like the success image: "Name (ID) (ID)"
    const attendingEngineerFormatted = technicianId 
      ? `${formData.attendingEngineer} (${technicianId}) (${technicianId})`
      : formData.attendingEngineer;

    const payload = {
      "Technician": technicianId,
      "U_VSPCALID": String(reportCallId || ''),
      
      // Fixed: Matches the "Name (T058) (T058)" pattern from success image
      "U_VSPATENN": attendingEngineerFormatted,
      
      "U_VSPDATE": formatToSuccessDate(formData.date),
      "U_VSPDTE": formatToSuccessDate(formData.date),
      "U_VSPCUSNM": formData.customerName,
      
      // Cleaned Address
      "U_VSPADDRS": formData.address.replace(/[\r\n]+/g, ' ').trim().substring(0, 100),
      
      // Fixed: Send a dummy space or "0" if empty to prevent 500 error
      "U_VSPTELE": formData.telephone || "0", 
      
      "U_VSPCNTPR": formData.contactPerson,
      "U_VSPDPRT": formData.department,
      "U_VSPMODEL": formData.modelNo,
      "U_VSPSERL": formData.serialNo,

      // Visit Type
      "U_VSPINSDM": formData.visitType === 'Installation' ? 'Y' : 'N',
      "U_VSPIRSW": formData.visitType === 'Service' ? 'Y' : 'N',
      "U_VSPANMNC": formData.visitType === 'AMC' ? 'Y' : 'N',

      // AMC Visit No
      "U_VSPONE": formData.amcVisitNo === '1.' ? 'Y' : 'N',
      "U_VSPTWO": formData.amcVisitNo === '2.' ? 'Y' : 'N',
      "U_VSPBRKDN": formData.amcVisitNo === 'Breakdown' ? 'Y' : 'N',
      "U_VSPOTS": formData.amcVisitNo === 'OTS' ? 'Y' : 'N',

      // Product Line
      "U_VSPWTRPR": formData.productLine === 'Water' ? 'Y' : 'N',
      "U_VSPCLRPR": formData.productLine === 'Colour' ? 'Y' : 'N',

      // Details
      "U_VSPCMPIS": formData.complaintsIssues || "None",
      "U_VSPACTTK": formData.actionsTaken || "Completed",
      "U_VSPATENT": formData.attendingEngineerNotes || "Ok",
      "U_VSPCUSRM": formData.customerRemarks || "Satisfied",
      "U_VSPADSRC": formData.additionalSpares || "No",

      // Signatures
      "U_VSPCUSIG": customerSignatureUri || "",
      "U_VSPSRENS": engineerSignatureUri || "",

      // Rating
      "U_VSPPOOR": formData.rating === 1 ? 'Y' : 'N',
      "U_VSPAVRG": formData.rating === 2 ? 'Y' : 'N',
      "U_VSPGOOD": formData.rating === 3 ? 'Y' : 'N',
      "U_VSPEXCLT": formData.rating === 4 ? 'Y' : 'N',
    };

    const response = await submitServiceInstallationReport(payload);
    showAlert('Success', 'Service Installation Report Created Successfully');
    
    clearReportSignature();
    navigation.goBack();

  } catch (error) {
    console.error('Submission Error:', error);
    showAlert('Error', 'Server Error (500). Please ensure all fields are filled.');
  } finally {
    setSubmitting(false);
  }
};

  const getServiceInstallationReportData = async () => {
    setLoading(true);
    try {
      const response = await getServiceInstallationReport(reportCallId);
      console.log('Fetched Report Data:', response);

      // Access the ReportData object from the response
      const data = response?.ReportData;

      if (data) {
        setIsExistingReport(true);
        // Set signature URIs and rotations from fetched data
        setEngineerSignatureUri(data.ServiceEngSign || null);
        console.log('Fetched Engineer Signature URI:', data.ServiceEngSign);
        setCustomerSignatureUri(data.CustomerSign || null);
        console.log('Fetched Customer Signature URI:', data.CustomerSign);
        setEngineerRotation(0); // API doesn't provide rotation, default to 0
        setCustomerRotation(0);

        setFormData((prev) => ({
          ...prev,
          customerName: data.CustomerName || '',
          address: data.Address || '',
          telephone: data.Telephone || '',
          contactPerson: data.ContactPerson || '',
          department: data.Department || '',
          modelNo: data.ModelNo || '',
          serialNo: data.SerialNo || '',
          attendingEngineer: data.AttendingEngName || '',

          // Visit Type Mapping
          visitType: data.Installation === 'Y' ? 'Installation' :
            data.AnnualMaintainance === 'Y' ? 'AMC' :
              data.Inspection === 'Y' ? 'Service' : '',

          // AMC Visit No Mapping
          amcVisitNo: data['1.'] === 'Y' ? '1.' :
            data['2.'] === 'Y' ? '2.' :
              data.Breakdown === 'Y' ? 'Breakdown' :
                data.OTS === 'Y' ? 'OTS' : '',

          // Product Line Mapping
          productLine: data.WaterProduct === 'Y' ? 'Water' :
            data.ColourProduct === 'Y' ? 'Colour' : '',

          complaintsIssues: data.Complaints || '',
          actionsTaken: data.ActionTaken || '',
          attendingEngineerNotes: data.Attending || '',
          customerRemarks: data.CustomerRemarks || '',
          additionalSpares: data.AdditionalSpare || '',

          // Rating Mapping
          rating: data.Excellent === 'Y' ? 4 :
            data.Good === 'Y' ? 3 :
              data.Average === 'Y' ? 2 :
                data.Poor === 'Y' ? 1 : 0,
        }));
      } else {
        // No existing report, reset signature states
        setIsExistingReport(false);
        setEngineerSignatureUri(null);
        setCustomerSignatureUri(null);
        setEngineerRotation(0);
        setCustomerRotation(0);
      }

    } catch (error) {
      console.error('Error fetching report data:', error);
      showAlert('Error', 'Failed to load report data. Please try again.');
    }
    finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const getlocalData = async () => {
      const userCredentials = await AsyncStorage.getItem('userCredentials');
      const techId = JSON.parse(userCredentials).Technician;
      const username = JSON.parse(userCredentials).Username;
      setFormData((prev) => ({ ...prev, technicianId: techId, attendingEngineer: username, address: singleCallData?.BPShipAddr, telephone: singleCallData?.Telephone, modelNo: singleCallData?.InstrumentModelNo, serialNo: singleCallData?.InternalSN, customerName: singleCallData?.CustomerName }));
      console.log('Fetched Technician ID on mount:', singleCallData);
    };
    getServiceInstallationReportData();
    getlocalData();
  }, []);

  const formatBase64 = (base64String) => {
  if (!base64String) return null;
  // If it already has the prefix, return as is. Otherwise, add it.
  return base64String.startsWith('data:image') 
    ? base64String 
    : `data:image/png;base64,${base64String}`;
};



  const CheckOption = ({ label, value, selectedValue, onSelect, disabled }) => (
    <TouchableOpacity
      style={[styles.checkOptionContainer, disabled && { opacity: 0.5 }]}
      onPress={() => {
        if (disabled) return;
        if (selectedValue === value) {
          onSelect('');
        } else {
          onSelect(value);
        }
      }}
      disabled={disabled}
    >
      <Icon
        name={selectedValue === value ? "checkbox" : "square"}
        size={22}
        color={selectedValue === value ? "#2563eb" : "#cbd5e1"}
      />
      <Text style={[styles.checkOptionText, selectedValue === value && styles.checkOptionTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* FULL SCREEN LOADER MODAL */}
      <Modal transparent={true} animationType="none" visible={submitting || loading}>
        <View style={styles.loaderContainer}>
          <View style={styles.loaderWrapper}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loaderText}>
              {submitting ? "Submitting Report..." : "Loading Data..."}
            </Text>
          </View>
        </View>
      </Modal>
      <ScrollView contentContainerStyle={styles.scrollContainer}>

        {/* TOP HEADER */}
        <View style={styles.topHeader}>
          {/* <View style={styles.titleBox}>
            <Text style={styles.titleText}>callID:{String(reportCallId || '')}</Text>
            <Text style={styles.titleText}>callID:{String(reportCallId || '')}</Text>
          </View> */}
          <Text style={styles.reportNoText}>Call ID : {String(reportCallId || '')}</Text>
        </View>

        {/* SECTION 1: CUSTOMER & ENGINEER */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Primary Information</Text>

          <Text style={styles.label}>Customer's Name:</Text>
          <TextInput
            style={styles.input}
            placeholder="Required"
            placeholderTextColor="#94a3b8"
            value={formData.customerName}
            onChangeText={(t) => handleInputChange('customerName', t)}
            editable={!isExistingReport}
          />

          <Text style={styles.label}>Attending Engineer's Name:</Text>
          <TextInput
            style={styles.input}
            placeholder="Name of engineer"
            placeholderTextColor="#94a3b8"
            value={formData.attendingEngineer}
            onChangeText={(t) => handleInputChange('attendingEngineer', t)}
            editable={!isExistingReport}
          />

          <Text style={styles.label}>Address:</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            placeholder="Full Address"
            placeholderTextColor="#94a3b8"
            value={formData.address}
            onChangeText={(t) => handleInputChange('address', t)}
            editable={!isExistingReport}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Date:</Text>

              <TouchableOpacity
                style={[styles.input, styles.dateInput, isExistingReport && { opacity: 0.5 }]}
                onPress={() => !isExistingReport && setShowDatePicker(true)}
                disabled={isExistingReport}
              >
                <Text style={styles.dateText}>{formData.date || 'Select date'}</Text>
                <Icon name="calendar-outline" size={20} color="#64748b" />
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={parsePayloadDate(formData.date)}
                  mode="date"
                  display="default"
                  onChange={handleDateChange}
                />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Telephone:</Text>
              <TextInput
                style={styles.input}
                keyboardType="phone-pad"
                placeholder="Number"
                maxLength={12}
                placeholderTextColor="#94a3b8"
                value={formData.telephone}
                onChangeText={(t) => handleInputChange('telephone', t)}
                editable={!isExistingReport}
              />
            </View>
          </View>

          <Text style={styles.label}>Contact Person:</Text>
          <TextInput
            style={styles.input}
            placeholder="Person Name"
            placeholderTextColor="#94a3b8"
            value={formData.contactPerson}
            onChangeText={(t) => handleInputChange('contactPerson', t)}
            editable={!isExistingReport}
          />
        </View>

        {/* SECTION 2: THE CHECKBOX BOX (TYPE OF VISIT) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Type of Visit / Job</Text>

          <CheckOption label="Installation & Demonstration" value="Installation" selectedValue={formData.visitType} onSelect={(v) => handleInputChange('visitType', v)} disabled={isExistingReport} />
          <CheckOption label="Inspection / Repairs / Service / Warranty" value="Service" selectedValue={formData.visitType} onSelect={(v) => handleInputChange('visitType', v)} disabled={isExistingReport} />
          <CheckOption label="Annual Maintenance Contract (AMC)" value="AMC" selectedValue={formData.visitType} onSelect={(v) => handleInputChange('visitType', v)} disabled={isExistingReport} />

          <Text style={styles.subLabel}>If AMC (Silver/ Gold/ Platinum), visit no:</Text>
          <View style={styles.rowWrap}>
            {['1.', '2.', 'Breakdown', 'OTS'].map(item => (
              <CheckOption key={item} label={item} value={item} selectedValue={formData.amcVisitNo} onSelect={(v) => handleInputChange('amcVisitNo', v)} disabled={isExistingReport} />
            ))}
          </View>

          <View style={[styles.row, { marginTop: 10 }]}>
            <CheckOption label="Water Product" value="Water" selectedValue={formData.productLine} onSelect={(v) => handleInputChange('productLine', v)} disabled={isExistingReport} />
            <View style={{ width: 20 }} />
            <CheckOption label="Colour Product" value="Colour" selectedValue={formData.productLine} onSelect={(v) => handleInputChange('productLine', v)} disabled={isExistingReport} />
          </View>
        </View>

        {/* SECTION 3: MODEL & COMPLAINTS */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Equipment Details</Text>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Department:</Text>
              <TextInput style={styles.input} placeholder="Dept" placeholderTextColor="#94a3b8" value={formData.department} onChangeText={(t) => handleInputChange('department', t)} editable={!isExistingReport} />
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Model No.:</Text>
              <TextInput style={styles.input} placeholder="Model" placeholderTextColor="#94a3b8" value={formData.modelNo} onChangeText={(t) => handleInputChange('modelNo', t)} editable={!isExistingReport} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Serial No.:</Text>
              <TextInput style={styles.input} placeholder="Serial" placeholderTextColor="#94a3b8" value={formData.serialNo} onChangeText={(t) => handleInputChange('serialNo', t)} editable={!isExistingReport} />
            </View>
          </View>

          <Text style={styles.label}>Complaints & Issues Identified:</Text>
          <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Describe issues..." placeholderTextColor="#94a3b8" value={formData.complaintsIssues} onChangeText={(t) => handleInputChange('complaintsIssues', t)} editable={!isExistingReport} />

          <Text style={styles.label}>Actions Taken:</Text>
          <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Steps performed..." placeholderTextColor="#94a3b8" value={formData.actionsTaken} onChangeText={(t) => handleInputChange('actionsTaken', t)} editable={!isExistingReport} />

          <Text style={styles.label}>Attending Engineer's Notes:</Text>
          <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Notes..." placeholderTextColor="#94a3b8" value={formData.attendingEngineerNotes} onChangeText={(t) => handleInputChange('attendingEngineerNotes', t)} editable={!isExistingReport} />

          <Text style={styles.label}>Customer's Remarks:</Text>
          <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Remarks..." placeholderTextColor="#94a3b8" value={formData.customerRemarks} onChangeText={(t) => handleInputChange('customerRemarks', t)} editable={!isExistingReport} />

          <Text style={styles.label}>Additional Spares Required/ Recommendations:</Text>
          <TextInput style={[styles.input, styles.textArea]} multiline placeholder="List items..." placeholderTextColor="#94a3b8" value={formData.additionalSpares} onChangeText={(t) => handleInputChange('additionalSpares', t)} editable={!isExistingReport} />
        </View>




        {/* SECTION 4: Service Engineer SIGNATURES */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Service Engineer Signature</Text>
          {engineerSignatureUri ? (
            <View style={styles.signaturePreviewContainer}>
              <Text style={styles.signatureLabel}>Service Engineer Signature:</Text>
              <View style={styles.signatureImageFrame}>
                <Image
                  resizeMode="contain"
                  style={[
                    styles.signatureImage,
                    engineerSignatureIsSideways ? styles.signatureImageSideways : null,
                    { transform: [{ rotate: `${normalizedEngineerRotation}deg` }] },
                  ]}
                  source={{ uri: formatBase64(engineerSignatureUri) }}
                />
              </View>
              <TouchableOpacity
                style={[styles.reSignButton, isExistingReport && { opacity: 0.5 }]}
                onPress={() => !isExistingReport && navigation.navigate('Signature', { fromReport: true, signatureType: 'engineer' })}
                disabled={isExistingReport}
              >
                <Icon name="pencil" size={18} color="#fff" />
                <Text style={styles.reSignButtonText}>Re-Sign</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.sigArea, isExistingReport && { opacity: 0.5 }]}
              onPress={() => !isExistingReport && navigation.navigate('Signature', { fromReport: true, signatureType: 'engineer' })}
              disabled={isExistingReport}
            >
              <Icon name="pencil" size={20} color="#2563eb" />
              <Text style={styles.sigText}>Add Engineer Signature</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* SECTION 5: Customer SIGNATURES */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Customer Signature</Text>
          {customerSignatureUri ? (
            <View style={styles.signaturePreviewContainer}>
              <Text style={styles.signatureLabel}>Customer Signature:</Text>
              <View style={styles.signatureImageFrame}>
                <Image
                  resizeMode="contain"
                  style={[
                    styles.signatureImage,
                    customerSignatureIsSideways ? styles.signatureImageSideways : null,
                    { transform: [{ rotate: `${normalizedCustomerRotation}deg` }] },
                  ]}
                  source={{ uri: formatBase64(customerSignatureUri) }}
                />
              </View>
              <TouchableOpacity
                style={[styles.reSignButton, isExistingReport && { opacity: 0.5 }]}
                onPress={() => !isExistingReport && navigation.navigate('Signature', { fromReport: true, signatureType: 'customer' })}
                disabled={isExistingReport}
              >
                <Icon name="pencil" size={18} color="#fff" />
                <Text style={styles.reSignButtonText}>Re-Sign</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.sigArea, isExistingReport && { opacity: 0.5 }]}
              onPress={() => !isExistingReport && navigation.navigate('Signature', { fromReport: true, signatureType: 'customer' })}
              disabled={isExistingReport}
            >
              <Icon name="pencil" size={20} color="#2563eb" />
              <Text style={styles.sigText}>Add Customer Signature</Text>
            </TouchableOpacity>
          )}
        </View>



        {/* SECTION 5: CUSTOMER RATING */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Customer Satisfaction Rating</Text>
          <View style={[styles.ratingContainer, isExistingReport && { opacity: 0.5 }]}>
            {[1, 2, 3, 4].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => !isExistingReport && handleInputChange('rating', star)}
                disabled={isExistingReport}
                style={styles.starContainer}
              >
                <Icon
                  name={star <= formData.rating ? 'star' : 'star-outline'}
                  size={30}
                  color={star <= formData.rating ? '#f59e0b' : '#cbd5e1'}
                />
              </TouchableOpacity>
            ))}
          </View>
          {formData.rating > 0 && (
            <Text style={styles.emojiText}>
              {['😔', '😐', '🙂', '😊'][formData.rating - 1]}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, (!formData.rating || submitting || isExistingReport) && styles.submitBtnDisabled, isExistingReport && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={!formData.rating || submitting || isExistingReport}
        >
          <Text style={styles.submitBtnText}>
            {isExistingReport
              ? 'REPORT VIEW ONLY'
              : submitting
              ? 'SUBMITTING...'
              : false
                ? 'ADD ENGINEER SIGNATURE'
                : false
                  ? 'ADD CUSTOMER SIGNATURE'
                  : !formData.rating
                    ? 'ADD RATING FIRST'
                    : 'SUBMIT REPORT'}
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Dimmed background
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderWrapper: {
    backgroundColor: 'transparent', // Transparent background for loader box
    alignItems: 'center',
  },
  loaderText: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContainer: { padding: 16, paddingBottom: 50 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  titleBox: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#334155', padding: 10, borderRadius: 4, flex: 1, marginRight: 20 },
  titleText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  reportNoText: { color: '#2563eb', fontSize: 20, fontWeight: 'bold', textAlign: 'center', flex: 1 },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2
  },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 5 },
  label: { fontSize: 13, fontWeight: '600', color: '#1e293b', marginTop: 10, marginBottom: 5 },
  subLabel: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8', marginTop: 15, marginBottom: 5 },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#0f172a'
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 15,
    color: '#0f172a',
  },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  disabledInput: { backgroundColor: '#e2e8f0', color: '#64748b' },
  row: { flexDirection: 'row' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  checkOptionContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 6, marginRight: 15 },
  checkOptionText: { marginLeft: 8, fontSize: 14, color: '#475569' },
  checkOptionTextActive: { color: '#2563eb', fontWeight: 'bold' },
  sigArea: { borderStyle: 'dashed', borderWidth: 1.5, borderColor: '#2563eb', borderRadius: 10, padding: 20, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', backgroundColor: '#f0f9ff' },
  sigText: { color: '#2563eb', fontWeight: 'bold', marginLeft: 10 },
  signaturePreviewContainer: { alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 10, padding: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  signatureLabel: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 10 },
  signatureImageFrame: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signatureImage: { width: '100%', height: '100%' },
  signatureImageSideways: { width: '58%', height: '145%' },
  reSignButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f59e0b', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, marginTop: 12 },
  reSignButtonText: { color: '#fff', fontWeight: 'bold', marginLeft: 8 },
  ratingContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  starContainer: { marginHorizontal: 5 },
  emojiText: { fontSize: 40, textAlign: 'center', marginTop: 10 },
  submitBtn: { backgroundColor: '#2563eb', padding: 18, borderRadius: 12, alignItems: 'center' },
  submitBtnDisabled: { backgroundColor: '#94a3b8' },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});

export default ServiceInstallationReport;
