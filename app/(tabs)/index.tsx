import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function HomeScreen() {
  const router = useRouter();
  const ACCENT_COLOR = '#E31837';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <ThemedView style={styles.header}>
        <ThemedText style={styles.title}>Product Labeler</ThemedText>
      </ThemedView>

      <Animated.View entering={FadeInDown.duration(600)} style={styles.heroSection}>
        <ThemedText style={styles.heroTitle}>Welcome to Product Labeler</ThemedText>
        <ThemedText style={styles.heroText}>
          Scan, organize, and create stunning label templates for your products with ease.
        </ThemedText>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: ACCENT_COLOR }]}
          onPress={() => router.push('/product-scanner')}
        >
          <MaterialCommunityIcons name="barcode-scan" size={24} color="#FFFFFF" />
          <ThemedText style={styles.buttonText}>Start Scanning</ThemedText>
        </TouchableOpacity>
      </Animated.View>

      <ThemedView style={styles.featuresSection}>
        <ThemedText style={styles.sectionTitle}>Key Features</ThemedText>
        <View style={styles.featuresGrid}>
          <Animated.View entering={FadeInDown.duration(600).delay(200)} style={styles.featureCard}>
            <MaterialCommunityIcons name="barcode" size={35} color={ACCENT_COLOR} />
            <ThemedText style={styles.featureTitle}>Easy Scan</ThemedText>
            <ThemedText style={styles.featureText}>
              Quickly scan product barcodes using your device’s camera.
            </ThemedText>
          </Animated.View>
          <Animated.View entering={FadeInDown.duration(600).delay(300)} style={styles.featureCard}>
            <MaterialCommunityIcons name="file-document-multiple-outline" size={35} color={ACCENT_COLOR} />
            <ThemedText style={styles.featureTitle}>Perfect Layout</ThemedText>
            <ThemedText style={styles.featureText}>
              Generate label slides with a precise 4-card layout.
            </ThemedText>
          </Animated.View>
          <Animated.View entering={FadeInDown.duration(600).delay(400)} style={styles.featureCard}>
            <MaterialCommunityIcons name="tooltip-text" size={32} color={ACCENT_COLOR} />
            <ThemedText style={styles.featureTitle}>AI Descriptions</ThemedText>
            <ThemedText style={styles.featureText}>
              Create smart container labels using AI.
            </ThemedText>
          </Animated.View>
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  logo: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  title: {
    fontFamily: 'PoppinsBold',
    fontSize: 24,
    color: '#000000',
  },
  heroSection: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  heroTitle: {
    fontFamily: 'PoppinsBold',
    fontSize: 28,
    color: '#000000',
    marginBottom: 12,
    textAlign: 'center',
  },
  heroText: {
    fontFamily: 'Poppins',
    fontSize: 16,
    color: '#666666',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 24,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    gap: 12,
    width: '90%',
  },
  buttonText: {
    fontFamily: 'PoppinsBold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  featuresSection: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  sectionTitle: {
    fontFamily: 'PoppinsBold',
    fontSize: 22,
    color: '#000000',
    marginBottom: 16,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '48%',
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  featureTitle: {
    fontFamily: 'PoppinsBold',
    fontSize: 16,
    color: '#000000',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  featureText: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
  },
});