import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const splashImage = require('../assets/splashscreen.png');

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image
        accessible
        accessibilityLabel="Business Manager"
        source={splashImage}
        resizeMode="stretch"
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eeeafa',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
