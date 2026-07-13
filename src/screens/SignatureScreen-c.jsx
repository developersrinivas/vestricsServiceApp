import React, { useRef, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Alert,
  FlatList,
  TouchableOpacity,
  Modal,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import AppContext from '../Context/AppContext';

const Signature = () => {
  const { name, uploadSignature } = useContext(AppContext);
  const ref = useRef();
  const [signature, setSignature] = useState(null);
  const [savedSignatures, setSavedSignatures] = useState([]);
  const [showSignaturePad, setShowSignaturePad] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSignature = async (sig) => {
    setSignature(sig);
    setSavedSignatures(prev => [...prev, sig]);
    setShowSignaturePad(false);

    setLoading(true);
    try {
      const response = await uploadSignature(sig); // Send to API
      console.log('Server response:', response);
      Alert.alert('Success', 'Signature uploaded successfully!');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to upload signature');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    ref.current.clearSignature();
  };

  const handleSave = () => {
    ref.current.readSignature();
  };

  const handleDelete = (index) => {
    const updated = [...savedSignatures];
    updated.splice(index, 1);
    setSavedSignatures(updated);
    if (updated.length === 0) setSignature(null);
  };

  const renderSavedItem = ({ item, index }) => (
    <TouchableOpacity
      onPress={() => setSelectedImage(item)}
      style={styles.signatureItemTouchable}>
      <View style={styles.signatureItem}>
        <Image source={{ uri: item }} style={styles.thumbnail} />
        <TouchableOpacity
          onPress={() => handleDelete(index)}
          style={styles.deleteButton}>
          <Text style={styles.deleteButtonText}>✖</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Signature Screen</Text>

      {loading && (
        <ActivityIndicator size="large" color="#3498db" style={{ marginBottom: 15 }} />
      )}

      {showSignaturePad ? (
        <View style={styles.signatureWrapper}>
          <SignatureScreen
            ref={ref}
            onOK={handleSignature}
            onEmpty={() =>
              Alert.alert('Heads Up!', 'Please provide a signature before saving.')
            }
            descriptionText="Sign above"
            clearText="Clear"
            confirmText="Save"
            webStyle={webStyle}
            autoClear={false}
          />
          <View style={styles.buttonGroup}>
            <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
              <Text style={styles.buttonText}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.buttonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.signaturePreviewContainer}>
          <Text style={styles.previewText}>Your Signature:</Text>
          <Image
            resizeMode="contain"
            style={styles.signatureImage}
            source={{ uri: signature }}
          />
          <TouchableOpacity
            style={styles.signAgainButton}
            onPress={() => setShowSignaturePad(true)}>
            <Text style={styles.buttonText}>Sign Again</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.subTitle}>Saved Signatures</Text>
      {savedSignatures.length === 0 ? (
        <Text style={styles.noSignaturesText}>
          No signatures saved yet. Get signing!
        </Text>
      ) : (
        <FlatList
          data={savedSignatures}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderSavedItem}
          horizontal
          contentContainerStyle={styles.list}
          showsHorizontalScrollIndicator={false}
        />
      )}

      <Modal visible={!!selectedImage} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Image source={{ uri: selectedImage }} style={styles.fullImage} />
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setSelectedImage(null)}>
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const webStyle = `
  .m-signature-pad {
    box-shadow: none;
    border: none;
    margin: 0;
    padding: 0;
  }
  .m-signature-pad--body {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    background-color: #fcfcfc;
  }
  body,html {
    height: 100%;
    margin: 0;
  }
`;

const SCREEN_HEIGHT = Dimensions.get('window').height;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#F5F8FA',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 20,
  },
  signatureWrapper: {
    height: SCREEN_HEIGHT * 0.4,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  clearButton: {
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    minWidth: 120,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#2ecc71',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    minWidth: 120,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signaturePreviewContainer: {
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 15,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  previewText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#34495e',
    marginBottom: 5,
  },
  signatureImage: {
    width: '100%',
    height: 200,
    borderColor: '#e0e0e0',
    borderWidth: 1,
    borderRadius: 10,
    marginVertical: 15,
    backgroundColor: '#fcfcfc',
  },
  signAgainButton: {
    backgroundColor: '#3498db',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    marginTop: 10,
    minWidth: 150,
    alignItems: 'center',
  },
  subTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#34495e',
    marginTop: 25,
    marginBottom: 15,
    textAlign: 'center',
  },
  noSignaturesText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
  },
  list: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  signatureItemTouchable: {
    marginHorizontal: 8,
  },
  signatureItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 5,
    alignItems: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  thumbnail: {
    width: 120,
    height: 70,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    resizeMode: 'contain',
    backgroundColor: '#fcfcfc',
  },
  deleteButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#e74c3c',
    borderRadius: 15,
    width: 25,
    height: 25,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  fullImage: {
    width: 300,
    height: 200,
    resizeMode: 'contain',
    backgroundColor: '#fcfcfc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 20,
  },
  modalCloseButton: {
    backgroundColor: '#7f8c8d',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  modalCloseButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default Signature;
