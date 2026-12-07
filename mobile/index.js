import { registerRootComponent } from 'expo';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

function Brickwatch() {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>Brickwatch</Text>
      <Text style={styles.status}>No verified offers available.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: '#faf9f6' },
  title: { color: '#222126', fontSize: 24, fontWeight: '600' },
  status: { color: '#545159', fontSize: 16, marginTop: 8 },
});

registerRootComponent(process.env.EXPO_PUBLIC_DESIGN_REVIEW === '1' ? require('./review/shop/Shop').default : Brickwatch);
