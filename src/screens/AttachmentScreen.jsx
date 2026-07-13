import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import Config from 'react-native-config';
import { getServiceCallAttachments } from '../api/APIs';
import AppContext from '../Context/AppContext';
import { useAlert } from '../Context/AlertContext';

// Helper to format API date
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch (e) {
    return dateStr;
  }
};

export default function AttachmentScreen() {
  const [attachments, setAttachments] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(false);

  const navigation = useNavigation();
  const { singleCallData } = useContext(AppContext);
  const { showAlert } = useAlert();
  const serviceCallID = singleCallData?.CallID;

  const fetchAttachments = async (isManualRefresh = false) => {
    if (!serviceCallID) return;
    if (isManualRefresh) setIsRefreshing(true);
    else setIsFetching(true);
    try {
      const result = await getServiceCallAttachments(serviceCallID);
      console.log('Attachments result:', result);
      if (result && result.Attachments) {
        // Map API data to UI structure
        const mapped = result.Attachments.map(item => {
          const ext = (item.FileExtension || '').toLowerCase();
          let type = 'document';
          if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) type = 'image';
          else if (ext === 'pdf') type = 'pdf';

          return {
            id: String(item.LineNum),
            name: `${item.FileName}.${item.FileExtension}`,
            date: formatDate(item.Date),
            type: type,
            uri: `${Config.API_BASE_URL}/VestricsServiceApp/api/servicecall/${serviceCallID}/attachments/download?fileName=${item.FileName}.${item.FileExtension}`,
            raw: item
          };
        });
        setAttachments(mapped);
      }
    } catch (error) {
      console.error('Fetch attachments error:', error);
      // Alert.alert('Error', 'Failed to load attachments');
    } finally {
      setIsFetching(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    fetchAttachments(true);
  }, [serviceCallID]);

  useFocusEffect(
    useCallback(() => {
      fetchAttachments();
    }, [serviceCallID])
  );

  const handleAddAttachment = () => {
    navigation.navigate('OpenCemara');
  };

  const handleViewAttachment = (item) => {
    if (!item.uri) {
      showAlert('Info', 'File download/view URL is not available.');
      return;
    }
    if (item.type === 'image') {
      console.log('Image URI:', item.uri);
      setSelectedImage(item.uri);
      setIsModalVisible(true);
    } else if (item.type === 'document' || item.type === 'pdf') {
      handleDownloadAndOpenFile(item);
    } else {
      showAlert('Unsupported File', 'Cannot open this file type.');
    }
  };

  const getFileExtension = (filename) => {
    return filename.split('.').pop();
  };

  const handleDownloadAndOpenFile = async (item) => {
    setIsLoading(true);
    const extension = getFileExtension(item.name);
    const localFile = `${RNFS.DocumentDirectoryPath}/${item.name}`;

    const options = {
      fromUrl: item.uri,
      toFile: localFile,
    };

    try {
      const download = RNFS.downloadFile(options);
      await download.promise;

      await FileViewer.open(localFile, { showOpenWithDialog: true });
    } catch (error) {
      console.error('Error opening file:', error);
      showAlert('Download Failed', 'Could not download or open the file.');
    } finally {
      setIsLoading(false);
    }
  };

  const getFileIcon = (type) => {
    switch (type) {
      case 'image':
        return 'image';
      case 'document':
        return 'insert-drive-file';
      case 'pdf':
        return 'picture-as-pdf';
      default:
        return 'insert-drive-file';
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.attachmentItem}
      onPress={() => handleViewAttachment(item)}
      activeOpacity={0.7}
    >
      <MaterialIcons
        name={getFileIcon(item.type)}
        size={28}
        color="#007bff"
        style={styles.fileIcon}
      />
      <View style={styles.textContainer}>
        <Text style={styles.fileName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.date}>{item.date}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#ccc" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Loading Indicator Overlay (Only for initial fetch or file download) */}
      {(isLoading || (isFetching && !isRefreshing)) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>
            {isFetching ? 'Loading attachments...' : 'Downloading file...'}
          </Text>
        </View>
      )}

      {/* Image Preview Modal */}
      <Modal
        visible={isModalVisible}
        transparent={true}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setIsModalVisible(false)}
          >
            <MaterialIcons name="close" size={30} color="#fff" />
          </TouchableOpacity>
          <Image
            source={{ uri: selectedImage }}
            style={styles.fullScreenImage}
            resizeMode="contain"
            onLoadStart={() => setIsImageLoading(true)}
            onLoadEnd={() => setIsImageLoading(false)}
          />
          {isImageLoading && (
            <ActivityIndicator
              size="large"
              color="#ffffff"
              style={styles.modalLoader}
            />
          )}
        </View>
      </Modal>

      {/* Main Screen Content */}
      <View style={styles.header}>
        <Text style={styles.title}>Attachments</Text>
        <TouchableOpacity onPress={handleAddAttachment} style={styles.addButton}>
          <MaterialIcons name="add-circle-outline" size={30} color="#007bff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={attachments}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContentContainer}
        ListEmptyComponent={
          <Text style={styles.emptyListText}>No attachments found.</Text>
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#007bff']}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#343a40',
  },
  addButton: {
    padding: 5,
  },
  listContentContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  fileIcon: {
    marginRight: 15,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  fileName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#495057',
  },
  date: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 2,
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#adb5bd',
  },
  // --- Modal Styles ---
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '80%',
  },
  modalLoader: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
    padding: 10,
  },
  // --- Loading Styles ---
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
});
