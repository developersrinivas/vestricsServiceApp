import React, { useRef, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import AppContext from '../Context/AppContext';
import { useAlert } from '../Context/AlertContext';
import Icon from 'react-native-vector-icons/MaterialIcons';


const normalizeRotation = value => ((value % 360) + 360) % 360;

const Signature = ({ navigation, route }) => {
  const { updateReportSignature } = useContext(AppContext);
  const { showAlert } = useAlert();
  const isFromReport = route?.params?.fromReport || false;
  const signatureType = route?.params?.signatureType || 'customer';
  const signatureTitle =
    signatureType === 'engineer' ? 'Engineer Signature' : 'Customer Signature';
  const ref = useRef();
  const [signature, setSignature] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(true);
  const [loading, setLoading] = useState(false);
  const [currentSignatureData, setCurrentSignatureData] = useState(null);
  const [signatureOrientation, setSignatureOrientation] = useState('portrait');
  const [rotation, setRotation] = useState(0);
  const [dimensions, setDimensions] = useState({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  });

  const isLandscapeMode = dimensions.width > dimensions.height;
  const normalizedRotation = normalizeRotation(rotation);
  const previewIsSideways = normalizedRotation === 90 || normalizedRotation === 270;
  const previewHeight = previewIsSideways
    ? Math.min(280, dimensions.height * 0.4)
    : Math.min(220, dimensions.height * 0.3);

  React.useEffect(() => {
    const updateDimensions = () => {
      setDimensions({
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
      });
    };

    const subscription = Dimensions.addEventListener('change', updateDimensions);
    updateDimensions();

    return () => {
      subscription?.remove();
    };
  }, []);

  const handleSignature = sig => {
    const orientation = isLandscapeMode ? 'landscape' : 'portrait';
    setCurrentSignatureData(sig);
    setSignature(sig);
    setSignatureOrientation(orientation);
    setRotation(0);
    setShowSignaturePad(false);
  };

  const handleClear = () => {
    ref.current.clearSignature();
  };

  const handleSave = () => {
    ref.current.readSignature();
  };

  const handleRotateLeft = () => {
    setRotation(prev => prev - 90);
  };

  const handleRotateRight = () => {
    setRotation(prev => prev + 90);
  };

  const handleResetRotation = () => {
    setRotation(0);
  };

  const handleSaveSignature = async () => {
    if (!currentSignatureData) {
      showAlert('Error', 'Please provide a signature first');
      return;
    }

    try {
      setLoading(true);
      updateReportSignature(signatureType, {
        uri: currentSignatureData,
        orientation: signatureOrientation,
        rotation: normalizedRotation,
      });
      // showAlert('Success', 'Signature saved successfully!');

      setTimeout(() => {
        setLoading(false);
        navigation.goBack();
      }, 800);
    } catch (error) {
      console.error('Error saving signature:', error);
      showAlert('Error', 'Failed to save signature');
      setLoading(false);
    }
  };

  const handleCancelSignature = () => {
    setSignature(null);
    setCurrentSignatureData(null);
    setSignatureOrientation('portrait');
    setRotation(0);
    setShowSignaturePad(true);
  };

  return (
    <View
      style={[
        styles.container,
        {
          padding: isLandscapeMode ? 10 : 20,
          paddingTop: isLandscapeMode ? 10 : 50,
        },
      ]}>
      {/* {loading && (
        <ActivityIndicator size="large" color="#3498db" style={{ marginBottom: 15 }} />
      )} */}

      {showSignaturePad ? (
        <View
          style={[
            styles.signatureWrapper,
            {
              minHeight: isLandscapeMode ? dimensions.height * 0.5 : dimensions.height * 0.4,
            },
          ]}>
          <View style={styles.headerTitle}>
            <Text style={[styles.title, { fontSize: isLandscapeMode ? 16 : 20 }]}>{signatureTitle}</Text>
          </View>
          <SignatureScreen
            ref={ref}
            onOK={handleSignature}
            onEmpty={() => showAlert('Heads Up!', 'Please provide a signature before saving.')}
            descriptionText=""
            clearText="Clear"
            confirmText="Confirm"
            webStyle={webStyle}
            autoClear={false}
            // bgHeight={isLandscapeMode ? dimensions.height * 0.5 : dimensions.height * 0.4}
            bgWidth={dimensions.width - 40}
            penColor="#000000"
            penSize={5}
          />
          <View
            style={[
              styles.buttonGroup,
              {
                paddingVertical: isLandscapeMode ? 8 : 12,
                paddingHorizontal: isLandscapeMode ? 8 : 15,
                gap: isLandscapeMode ? 5 : 10,
              },
            ]}>
            <TouchableOpacity
              style={[
                styles.clearButton,
                {
                  paddingVertical: isLandscapeMode ? 8 : 12,
                  paddingHorizontal: isLandscapeMode ? 15 : 25,
                },
              ]}
              onPress={handleClear}>
              <Text style={[styles.buttonText, { fontSize: isLandscapeMode ? 12 : 16 }]}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveButton,
                {
                  paddingVertical: isLandscapeMode ? 8 : 12,
                  paddingHorizontal: isLandscapeMode ? 15 : 25,
                },
              ]}
              onPress={handleSave}>
              <Text style={[styles.buttonText, { fontSize: isLandscapeMode ? 12 : 16 }]}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.signaturePreviewContainer,
            {
              padding: isLandscapeMode ? 10 : 15,
            },
          ]}>
          <View style={styles.headerTitle}>
            <Text style={[styles.title, { fontSize: isLandscapeMode ? 16 : 20 }]}>
              {signatureTitle} Preview
            </Text>
          </View>
          <View
            style={[
              styles.signaturePreviewFrame,
              {
                height: previewHeight,
              },
            ]}>
            <Image
              resizeMode="contain"
              style={[
                styles.signatureImage,
                previewIsSideways ? styles.signatureImageSideways : null,
                { transform: [{ rotate: `${normalizedRotation}deg` }] },
              ]}
              source={{ uri: signature }}
            />
          </View>

          <View style={styles.rotateControls}>

            <TouchableOpacity style={styles.rotateButton} onPress={handleRotateLeft}>
              <Icon name="rotate-left" size={28} color="#000" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.rotateButton} onPress={handleResetRotation}>
              <Icon name="refresh" size={28} color="#000" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.rotateButton} onPress={handleRotateRight}>
              <Icon name="rotate-right" size={28} color="#000" />
            </TouchableOpacity>

          </View>

          {isFromReport ? (
            <View
              style={[
                styles.buttonGroup,
                {
                  paddingVertical: isLandscapeMode ? 8 : 12,
                  paddingHorizontal: isLandscapeMode ? 8 : 15,
                  gap: isLandscapeMode ? 5 : 10,
                },
              ]}>
              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  {
                    paddingVertical: isLandscapeMode ? 8 : 12,
                    paddingHorizontal: isLandscapeMode ? 15 : 25,
                  },
                ]}
                onPress={handleCancelSignature}>
                <Text style={[styles.buttonText, { fontSize: isLandscapeMode ? 12 : 16 }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  {
                    paddingVertical: isLandscapeMode ? 8 : 12,
                    paddingHorizontal: isLandscapeMode ? 15 : 25,
                  },
                ]}
                onPress={handleSaveSignature}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.buttonText, { fontSize: isLandscapeMode ? 12 : 16 }]}>
                    Save Sign
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.signAgainButton,
                {
                  paddingVertical: isLandscapeMode ? 8 : 12,
                  paddingHorizontal: isLandscapeMode ? 15 : 25,
                },
              ]}
              onPress={handleCancelSignature}>
              <Text style={[styles.buttonText, { fontSize: isLandscapeMode ? 12 : 16 }]}>
                Sign Again
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const webStyle = `
  * {
    box-sizing: border-box;
  }
  body, html {
    height: 100%;
    margin: 0;
    padding: 0;
    width: 100%;
    overflow: hidden;
  }
  .m-signature-pad {
    box-shadow: none;
    border: none;
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .m-signature-pad--body {
    border: 2px solid #cbd5e1;
    border-radius: 8px;
    background-color: #ffffff;
    width: 100%;
    height: 100%;
    flex: 1;
    position: relative;
    display: flex;
    overflow: hidden;
  }
  .m-signature-pad canvas {
    width: 100% !important;
    height: 100% !important;
    touch-action: none;
    display: block;
    position: absolute;
    top: 0;
    left: 0;
  }
  .m-signature-pad--footer {
    display: none !important;
  }
`;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FA',
    marginTop:-30,
  },
  headerTitle: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#334155',
    borderRadius: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  signatureWrapper: {
    flex: 1,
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
    paddingVertical: 12,
    paddingHorizontal: 15,
    gap: 10,
  },
  clearButton: {
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    flex: 1,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#2ecc71',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    flex: 1,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    flex: 1,
    alignItems: 'center',
  },
  signAgainButton: {
    backgroundColor: '#3498db',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signaturePreviewContainer: {
    flex: 1,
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
  signaturePreviewFrame: {
    width: '100%',
    marginVertical: 15,
    borderColor: '#e0e0e0',
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: '#fcfcfc',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signatureImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fcfcfc',
  },
  signatureImageSideways: {
    width: '58%',
    height: '145%',
  },
  rotateControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  rotateButton: {
    flex: 1,
    backgroundColor: '#475569',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  rotateButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  rotateControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },

  rotateButton: {
    padding: 12,
    borderRadius: 30,
    backgroundColor: '#eee',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },

});

export default Signature;
