import React, { useState, useEffect, useCallback, useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Linking,
  SafeAreaView,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { launchCamera } from 'react-native-image-picker';
import { pick, keepLocalCopy, isCancel } from '@react-native-documents/picker';
import { request, check, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { uploadServiceCallImage } from '../api/APIs';
import AppContext from '../Context/AppContext';
import { useAlert } from '../Context/AlertContext';
import { generateServiceFileName } from '../utils/fileHelpers';

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const getFileExtension = ({ fileName, type, uri }, fallback = 'jpg') => {
  const nameParts = String(fileName || '').split('.');
  const extensionFromName = nameParts.length > 1 ? nameParts.pop() : '';
  if (extensionFromName) {
    return extensionFromName.toLowerCase();
  }

  const extensionFromType = String(type || '').split('/')[1];
  if (extensionFromType) {
    return extensionFromType.toLowerCase();
  }

  const uriParts = String(uri || '').split('.');
  const extensionFromUri = uriParts.length > 1 ? uriParts.pop() : '';
  if (extensionFromUri) {
    return extensionFromUri.toLowerCase();
  }

  return fallback;
};

const normalizeFileUri = uri => {
  if (!uri) {
    return '';
  }

  if (uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('ph://')) {
    return uri;
  }

  return `file://${uri}`;
};

const FileUploadScreen = () => {
  const navigation = useNavigation();
  const { singleCallData } = useContext(AppContext);
  const { showAlert } = useAlert();
  console.log('singleCallData', singleCallData);
  const serviceCallID = singleCallData?.CallID || '23';

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [isThumbnailLoading, setIsThumbnailLoading] = useState(false);

  useEffect(() => {
    checkAndSetCameraPermission();
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkAndSetCameraPermission();
    }, []),
  );

  const openAppSettings = () => {
    Platform.OS === 'ios' ? Linking.openURL('app-settings:') : Linking.openSettings();
  };

  const checkAndSetCameraPermission = async () => {
    const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const status = await check(permission);
    setHasCameraPermission(status === RESULTS.GRANTED);
    return status;
  };

  const requestAndHandleCameraPermission = async () => {
    const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const status = await request(permission);
    if (status === RESULTS.GRANTED) {
      setHasCameraPermission(true);
      return true;
    }
    showAlert(
      'Permission Required',
      'Camera permission is required to take photos.',
      [{ text: 'Cancel' }, { text: 'Open Settings', onPress: openAppSettings }]
    );
    return false;
  };

  const openCamera = async () => {
    let permissionGranted = hasCameraPermission;
    if (!permissionGranted) permissionGranted = await requestAndHandleCameraPermission();
    if (!permissionGranted) return;

    launchCamera(
      {
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: true,
        assetRepresentationMode: 'compatible',
      },
      response => {
        if (response?.didCancel) {
          return;
        }

        if (response?.errorCode) {
          showAlert('Camera Error', response?.errorMessage || 'Failed to capture image.');
          return;
        }

        const asset = response?.assets?.[0];
        if (!asset?.uri) {
          showAlert('Camera Error', 'No image was returned from the camera.');
          return;
        }

        const extension = getFileExtension(asset, 'jpg');
        const mimeType =
          extension === 'heic' || extension === 'heif'
            ? 'image/jpeg'
            : (asset?.type || 'image/jpeg');
        const fileName = generateServiceFileName(
          singleCallData?.CustomerName,
          serviceCallID,
          extension === 'heic' || extension === 'heif' ? 'jpg' : extension,
        );

        setSelectedFile({
          uri: normalizeFileUri(asset?.uri),
          name: fileName,
          type: mimeType,
          size: asset?.fileSize || 0,
        });
      },
    );
  };

  const selectDocument = async () => {
    try {
      const pickerTypes = Platform.select({
        ios: ['public.item', 'public.data'], // UTType: allow all file-like items
        android: ['*/*'], // MIME: allow all
        default: ['*/*'],
      });

      const docs = await pick({
        type: pickerTypes,
        allowMultiSelection: false,
      });

      if (!docs || docs.length === 0) return;
      const doc = docs[0];

      try {
        const extension = (doc.name ? doc.name.split('.').pop() : 'bin').toLowerCase();
        const newName = generateServiceFileName(
          singleCallData?.CustomerName,
          serviceCallID,
          extension
        );

        const result = await keepLocalCopy({
          files: [{ uri: doc.uri, fileName: newName }],
          destination: 'documentDirectory',
        });

        const fileUri = result[0].status === 'success' ? result[0].fileCopyUri : doc.uri;
        setSelectedFile({
          uri: normalizeFileUri(fileUri),
          name: newName,
          type: doc.type || 'application/octet-stream',
          size: doc.size,
        });
      } catch (e) {
        // Even if local copy fails, we force our naming convention for the upload name
        const extension = (doc.name ? doc.name.split('.').pop() : 'bin').toLowerCase();
        const fallbackName = generateServiceFileName(
          singleCallData?.CustomerName,
          serviceCallID,
          extension
        );
        setSelectedFile({
          uri: normalizeFileUri(doc.uri),
          name: fallbackName,
          type: doc.type || 'application/octet-stream',
          size: doc.size || 0,
        });
      }
    } catch (err) {
      if (!isCancel(err)) showAlert('Error', 'Failed to pick document');
    }
  };


  

  const uploadFile = async () => {
    if (!selectedFile) return;

    // Hard block for size
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      showAlert('File Too Large', `This file is ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB. Please select a file smaller than ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.type,
      });
      formData.append('ServiceCallID', serviceCallID);

      const result = await uploadServiceCallImage(formData);
      if (result.Status === 'Success') {
        showAlert('Success', 'File uploaded successfully!', [
          { text: 'OK', onPress: () => { setSelectedFile(null); navigation.navigate('Attachments'); } }
        ]);
      } else {
        showAlert('Error', result.Message || 'Upload failed');
      }
    } catch (err) {
      showAlert('Error', err?.message || 'An error occurred during upload');
    } finally {
      setUploading(false);
    }
  };

  const isTooLarge = selectedFile?.size > MAX_FILE_SIZE_BYTES;
  const fileSizeMB = selectedFile?.size ? (selectedFile.size / (1024 * 1024)).toFixed(2) : "0";

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerSection}>
          <Text style={styles.headerTitle}>Attachments</Text>
          <Text style={styles.headerSub}>Call ID: <Text style={styles.callIdText}>{serviceCallID}</Text></Text>
          <Text style={styles.headerSub}>Customer Code: <Text style={styles.callIdText}>{singleCallData?.Customer}</Text></Text>
        </View>

        <View style={styles.selectionCard}>
          <Text style={styles.selectionTitle}>Choose a source</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.sourceBtn} onPress={openCamera}>
              <View style={[styles.iconCircle, { backgroundColor: '#E3F2FD' }]}>
                <Text style={styles.emojiIcon}>📸</Text>
              </View>
              <Text style={styles.sourceText}>Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sourceBtn} onPress={selectDocument}>
              <View style={[styles.iconCircle, { backgroundColor: '#F3E5F5' }]}>
                <Text style={styles.emojiIcon}>📄</Text>
              </View>
              <Text style={styles.sourceText}>Files</Text>
            </TouchableOpacity>
          </View>
        </View>

        {selectedFile && (
          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewLabel}>Selected File</Text>
              <TouchableOpacity onPress={() => setSelectedFile(null)}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.fileDetailRow}>
              {selectedFile.type?.startsWith('image/') ? (
                <View style={styles.thumbnailContainer}>
                  <Image
                    source={{ uri: selectedFile.uri }}
                    style={styles.thumbnail}
                    onLoadStart={() => setIsThumbnailLoading(true)}
                    onLoadEnd={() => setIsThumbnailLoading(false)}
                  />
                  {isThumbnailLoading && (
                    <ActivityIndicator
                      size="small"
                      color="#3B82F6"
                      style={styles.thumbnailLoader}
                    />
                  )}
                </View>
              ) : (
                <View style={styles.filePlaceholder}><Text style={styles.fileEmoji}>📂</Text></View>
              )}
              <View style={styles.fileMeta}>
                <Text style={styles.fileName} numberOfLines={2} ellipsizeMode="middle">{selectedFile.name}</Text>
                <Text style={[styles.fileSize, isTooLarge && styles.errorText]}>
                  {fileSizeMB} MB {isTooLarge ? ' (Exceeds Limit)' : ''}
                </Text>
              </View>
            </View>

            {isTooLarge && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>⚠️ File size must be under 10MB to upload.</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.uploadBtn, (uploading || isTooLarge) && styles.disabledBtn]}
              onPress={uploadFile}
              disabled={uploading || isTooLarge}
            >
              {uploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.uploadBtnText}>{isTooLarge ? 'File Too Large' : 'Upload Now'}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { flex: 1, padding: 20 },
  headerSection: { marginBottom: 25 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#1E293B' },
  headerSub: { fontSize: 16, color: '#64748B', marginTop: 4 },
  callIdText: { color: '#3B82F6', fontWeight: 'bold' },

  selectionCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, marginBottom: 20 },
  selectionTitle: { fontSize: 14, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 15, letterSpacing: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  sourceBtn: { alignItems: 'center' },
  iconCircle: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  emojiIcon: { fontSize: 24 },
  sourceText: { fontSize: 14, fontWeight: '600', color: '#475569' },

  previewCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  previewLabel: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  removeText: { color: '#EF4444', fontWeight: '600' },

  fileDetailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  thumbnailContainer: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnail: { width: 50, height: 50, borderRadius: 8, backgroundColor: '#F1F5F9' },
  thumbnailLoader: { position: 'absolute' },
  filePlaceholder: { width: 50, height: 50, borderRadius: 8, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  fileEmoji: { fontSize: 20 },
  fileMeta: { marginLeft: 12, flex: 1 },
  fileName: { fontSize: 16, fontWeight: '600', color: '#1E293B' },
  fileSize: { fontSize: 13, color: '#64748B', marginTop: 2 },

  errorText: { color: '#EF4444', fontWeight: 'bold' },
  errorBanner: { backgroundColor: '#FEF2F2', padding: 10, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#FEE2E2' },
  errorBannerText: { color: '#B91C1C', fontSize: 13, textAlign: 'center', fontWeight: '500' },

  uploadBtn: { backgroundColor: '#10B981', height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  disabledBtn: { backgroundColor: '#CBD5E1' },
  uploadBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

export default FileUploadScreen;
