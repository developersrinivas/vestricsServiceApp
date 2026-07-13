import React, { useState } from "react";
import { View, Image, StyleSheet, SafeAreaView, Text, ActivityIndicator } from "react-native";

export default function AttachmentPreviewScreen({ route }) {
  const { uri, name } = route.params;
  const [loading, setLoading] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.fileName}>{name}</Text>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri }}
          style={styles.fullImage}
          resizeMode="contain"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />
        {loading && (
          <ActivityIndicator
            size="large"
            color="#ffffff"
            style={styles.loader}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  fileName: {
    color: "#fff",
    fontSize: 16,
    marginBottom: 10,
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  imageContainer: {
    width: "100%",
    height: "90%",
    justifyContent: "center",
    alignItems: "center",
  },
  loader: {
    position: "absolute",
  },
});
