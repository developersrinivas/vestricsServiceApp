import React, { useRef, useState } from 'react';
import {
  TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator, Platform, PermissionsAndroid, View
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import RNPrint from 'react-native-print';
import ActionSheet from 'react-native-actions-sheet';
import RNHTMLtoPDF from 'react-native-html-to-pdf';
import RNFetchBlob from 'rn-fetch-blob';

const PrintButton = ({ ticketData, imageUrl, label = 'Print', iconName = 'print-outline', style, textStyle, iconSize = 20, iconColor = '#007bff' }) => {
  const actionSheetRef = useRef(null);
  const [loading, setLoading] = useState(false);

  // Helper to check and request Android permissions
  const checkAndRequestPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission Required',
            message: 'This app needs access to your storage to download PDFs',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true; // Permissions not needed for iOS or already granted
  };

  const generateTicketHtml = () => {
    // You can customize this HTML template with your actual ticketData
    // Ensure to escape any dynamic data to prevent XSS if it comes from user input
    // For embedding images, you might need to convert local paths or fetch remote images to base64
    // or ensure the PDF generator can access the URL.
    const imageHtml = imageUrl ? `<img src="${imageUrl}" style="max-width: 100%; height: auto; display: block; margin-bottom: 10px;">` : '';

    return `
      <h1 style="text-align: center; color: #007bff;">Ticket Details</h1>
      ${imageHtml}
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Subject:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.subject || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Customer:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.customer || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Contact Person:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.contactPerson || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Service Call:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.serviceCall || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Start Date:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.startDate || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">End Date:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticketData.endDate || 'N/A'}</td>
        </tr>
        </table>
      <p style="text-align: right; font-size: 12px; color: #777;">Generated on: ${new Date().toLocaleDateString()}</p>
    `;
  };

  const handleDownloadPdf = async () => {
    actionSheetRef.current?.hide();
    setLoading(true);

    const hasPermission = await checkAndRequestPermissions();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Cannot download PDF without storage permission.');
      setLoading(false);
      return;
    }

    try {
      const htmlContent = generateTicketHtml();
      const options = {
        html: htmlContent,
        fileName: `TicketDetails_${ticketData.serviceCall || 'NoServiceCall'}`,
        directory: 'Download', // On Android, this goes to the public Downloads folder
        // For iOS, you might need to use a different directory or share the file directly
      };

      const file = await RNHTMLtoPDF.convert(options);
      console.log('PDF path:', file.filePath);

      if (Platform.OS === 'ios') {
        // On iOS, files are typically saved to the app's sandboxed documents directory.
        // You'd then share them or open them in an external app.
        Alert.alert(
          "PDF Generated",
          `PDF saved to: ${file.filePath}. You can now share it.`,
          [{ text: "Share", onPress: () => sharePdf(file.filePath) }, { text: "OK" }]
        );
      } else {
        Alert.alert(
          "PDF Downloaded",
          `PDF saved to: ${file.filePath}. You can find it in your device's Downloads folder.`
        );
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      Alert.alert('Error', `Failed to generate or download PDF: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const sharePdf = async (filePath) => {
    try {
      await RNFetchBlob.fs.stat(filePath); // Check if file exists
      await RNFetchBlob.ios.openDocument(filePath); // For iOS, opens in external app
      // For Android, Share API can be used directly with file:// path
      // if (Platform.OS === 'android') {
      //   Share.share({ url: `file://${filePath}` });
      // } else {
      //   await RNFetchBlob.ios.openDocument(filePath);
      // }
    } catch (error) {
      console.error('Share PDF error:', error);
      Alert.alert('Error', 'Could not open or share PDF file.');
    }
  };


  const handlePrintDocument = async () => {
    actionSheetRef.current?.hide();
    setLoading(true);
    try {
      // You can print the generated HTML or a specific image.
      // For images, RNPrint typically works best with local file paths (file://...).
      // If imageUrl is a remote URL, consider downloading it first, or embed in HTML.
      const htmlContent = generateTicketHtml(); // Use HTML to print the full ticket
      await RNPrint.print({
        html: htmlContent, // Print the entire ticket details as HTML
        // filePath: imageUrl, // Alternatively, print just the image if that's the sole purpose
      });
      Alert.alert("Print Initiated", "Print job sent to your device's print service.");
    } catch (error) {
      console.error('Printing Error:', error);
      Alert.alert('Printing Error', `Failed to print: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const showPrintOptions = () => {
    actionSheetRef.current?.show();
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.button, style]}
        onPress={showPrintOptions}
        disabled={loading} // Disable button while loading
      >
        {loading ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : (
          <Icon name={iconName} size={iconSize} color={iconColor} />
        )}
        <Text style={[styles.buttonText, textStyle]}>{label}</Text>
      </TouchableOpacity>

      <ActionSheet ref={actionSheetRef}>
        <View style={styles.sheetContent}>
          <TouchableOpacity style={styles.sheetOption} onPress={handleDownloadPdf}>
            <Icon name="download-outline" size={24} color="#007bff" />
            <Text style={styles.sheetOptionText}>Download PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetOption} onPress={handlePrintDocument}>
            <Icon name="print-outline" size={24} color="#007bff" />
            <Text style={styles.sheetOptionText}>Print</Text>
          </TouchableOpacity>
        </View>
      </ActionSheet>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    padding: 5,
  },
  buttonText: {
    fontSize: 12,
    color: '#007bff',
    marginTop: 5,
  },
  sheetContent: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  sheetOption: {
    alignItems: 'center',
    padding: 10,
    flex: 1, // Distribute space evenly
  },
  sheetOptionText: {
    marginTop: 8,
    fontSize: 16,
    color: '#333',
  },
});

export default PrintButton;