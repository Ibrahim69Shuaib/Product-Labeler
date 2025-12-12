import { generatePowerPointFromItems } from '@/app/PowerPointGenerator';
import { Container, Product } from '@/app/types';
import { Audio } from 'expo-av';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { Appbar, Button, Card, FAB, IconButton, ProgressBar } from 'react-native-paper';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import uuid from 'react-native-uuid';

let containerCounter = 1;
const ACCENT_COLOR = '#E31837';
const MAX_ITEMS = 4;
const BATCH_SIZE = 10;
const MAX_RETRIES = 3;
const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent';
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export default function ProductScanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [scanningActive, setScanningActive] = useState<boolean>(false);
  const [productDatabase, setProductDatabase] = useState<Product[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [activeContainerIndex, setActiveContainerIndex] = useState<number | null>(null);
  const [scannedItems, setScannedItems] = useState<Product[]>([]);
  const cameraRef = useRef<CameraView>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [expandedCards, setExpandedCards] = useState<{ [key: number]: boolean }>({});
  const CONTAINERS_PATH = `${FileSystem.documentDirectory}containers.json`;
  const ENDPOINT = process.env.EXPO_PUBLIC_API_ENDPOINT || 'http://localhost:3000';
  useEffect(() => {

    (async () => {
      const { sound } = await Audio.Sound.createAsync(
        require('@/assets/sounds/scanner-beep.mp3')
      );
      setSound(sound);
    })();

    return () => {
      sound?.unloadAsync();
    };
  }, []);
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const resp = await fetch(ENDPOINT + '/products');
        const products: Product[] = await resp.json();
        setProductDatabase(products);

        try {
          const saved = await FileSystem.readAsStringAsync(CONTAINERS_PATH);
          setContainers(JSON.parse(saved) || []);
        } catch {
          setContainers([]);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    FileSystem.writeAsStringAsync(CONTAINERS_PATH, JSON.stringify(containers)).catch((e) => {
      console.error('Failed to save containers:', e);
      Alert.alert('Error', 'Failed to save containers.');
    });
  }, [containers]);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (!scanningActive || activeContainerIndex === null) return;

    const code = data.trim();
    const product = productDatabase.find((p) => String(p.barcode) === code);
    if (!product) return;

    const container = containers[activeContainerIndex];
    const isAlreadyInContainer = container.items.some((item) => String(item.barcode) === code);
    const isAlreadyScanned = scannedItems.some((item) => String(item.barcode) === code);
    
    if (!isAlreadyInContainer && !isAlreadyScanned && scannedItems.length < MAX_ITEMS) {
      setScannedItems((prev) => [...prev, product]);
      setContainers((prev) => {
        const updated = [...prev];
        updated[activeContainerIndex].items.push({ ...product, quantity: 1, timestamp: Date.now() });
        return updated;
      });
      
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await sound?.replayAsync();
      if (scannedItems.length + 1 === MAX_ITEMS) {
        setScanningActive(false);
        Alert.alert('Max Reached', `Maximum of ${MAX_ITEMS} items scanned.`);
        setTimeout(() => finishContainer(), 500);
      }
    }
  };
  const clearScannedItems = () => {
    setScannedItems([]);
  };
  const deleteContainer = (index: number) => {
    setContainers((prev) => prev.filter((_, i) => i !== index));
    if (activeContainerIndex === index) setActiveContainerIndex(null);
    setScannedItems([]);
  };
const addContainer = () => {
    const newContainer: Container = {
      containerId: uuid.v4() as string,
      name: `Container ${containerCounter++}`,
      items: [],
      description: "",
    };
    setContainers((prev) => [...prev, newContainer]);
    setActiveContainerIndex(containers.length);
    setScannedItems([]);
  };

  const finishContainer = () => {
    if (containers[activeContainerIndex || 0]?.items.length < 1) {
      deleteContainer(activeContainerIndex || 0);
      return;
    }
    setActiveContainerIndex(null);
    setScannedItems([]);
  };
const generateContainerLabelsBatch = async (
    batch: Container[],
    attempt: number = 1
  ): Promise<{ containerId: string; label: { name: string; Ctg: string } }[]> => {
    const prompt = `Generate labels for multiple containers in this exact JSON format:
[
  {
    "containerId": string,
    "label": {
      "name": string,
      "Ctg": string
    }
  }
]
Rules:
  Name Field:
  - If items share a common name (e.g., "THE COLLECTION RG WOOD EDP 100ML, THE COLLECTION BERGAMOTE EDP 100ML" → use shared prefix: "The Collection EDP 100ML").
  - If no shared name, list all items concisely (e.g., "Screwdriver, Hammer, Wrench").
  - Shorten only when obvious (e.g., "iPhone Charger, USB-C Cable" → "Charger, USB Cable").
  Category (Ctg) Field:
  - Assign the broadest relevant category (e.g., "Perfumes" → "Fragrance").
  - Avoid vague terms like "Miscellaneous."
  Minimalism: Keep both fields short and clear.
  Ensure containerId matches the input.

Input:
${JSON.stringify(
  batch.map((container) => ({
    containerId: container.containerId,
    descriptions: container.items.map((item) => item.name).join(', '),
  })),
  null,
  2
)}`;

    const payload = {
      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.3,
        topP: 0.8,
        topK: 40
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    };

    try {
      const response = await fetch(`${GEMINI_API_ENDPOINT}?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`HTTP Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('API Response:', JSON.stringify(data, null, 2));
      
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) {
        throw new Error('No content in response');
      }
      
      const jsonMatch = content.match(/\[.*\]/s);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in response');
      }
      
      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error(`Failed to generate labels for batch (attempt ${attempt}):`, error);
      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        return generateContainerLabelsBatch(batch, attempt + 1);
      }
      return batch.map((container) => ({
        containerId: container.containerId,
        label: { name: 'NO LABEL', Ctg: 'Unknown' },
      }));
    }
  };

  const generateAllContainerLabels = async (): Promise<Container[]> => {
    const containersToLabel = containers.filter((c) => c.items.length > 0 && !c.description);
    if (containersToLabel.length === 0) return containers;

    const updatedContainers = [...containers];
    const totalBatches = Math.ceil(containersToLabel.length / BATCH_SIZE);

    for (let i = 0; i < containersToLabel.length; i += BATCH_SIZE) {
      const batch = containersToLabel.slice(i, i + BATCH_SIZE);
      setProgress((i + batch.length) / containersToLabel.length);

      const labels = await generateContainerLabelsBatch(batch);
      labels.forEach(({ containerId, label }) => {
        const index = updatedContainers.findIndex((c) => c.containerId === containerId);
        if (index !== -1) {
          updatedContainers[index] = { ...updatedContainers[index], description: label.name };
        }
      });
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    setProgress(0);
    return updatedContainers;
  };

  const handlePrint = async () => {
    setLoading(true);
    try {
      const updatedContainers = await generateAllContainerLabels();
      setContainers(updatedContainers);
      await generatePowerPointFromItems(updatedContainers);
    } catch (error) {
      console.error('Print failed:', error);
      Alert.alert('Error', 'Failed to generate PowerPoint.');
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const toggleCardExpansion = (index: number) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };
  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Scanner" titleStyle={styles.appbarTitle} />
        <Appbar.Action icon="plus" color={ACCENT_COLOR} onPress={addContainer} size={28} />
      </Appbar.Header>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={ACCENT_COLOR} />
          <Text style={styles.loadingText}>
            {activeContainerIndex === null ? 'Generating labels and PowerPoint...' : 'Loading products...'}
          </Text>
          {progress > 0 && (
            <ProgressBar progress={progress} color={ACCENT_COLOR} style={styles.progressBar} />
          )}
        </View>
      ) : permission && !permission.granted ? (
        <View style={styles.centered}>
          <Text style={styles.text}>Camera permission required</Text>
          <Button
            mode="contained"
            onPress={requestPermission}
            contentStyle={styles.buttonContent}
            style={styles.primaryButton}
            labelStyle={styles.buttonLabel}
            theme={{ colors: { primary: ACCENT_COLOR } }}
          >
            Grant Permission
          </Button>
        </View>
      ) : activeContainerIndex !== null ? (
        <View style={styles.scannerContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          />
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.scanText}>
              {scanningActive ? 'Scanning...' : 'Tap to start scanning'}
            </Text>
          </View>
          <View style={styles.controls}>
            <Button
              mode={scanningActive ? 'contained' : 'outlined'}
              onPress={() => setScanningActive((p) => !p)}
              style={scanningActive ? styles.primaryButton : styles.secondaryButton}
              labelStyle={scanningActive ? styles.buttonLabel : styles.secondaryButtonLabel}
              theme={{ colors: { primary: ACCENT_COLOR } }}
            >
              {scanningActive ? 'Stop' : 'Scan'}
            </Button>
            <Button
              mode="contained"
              onPress={finishContainer}
              contentStyle={styles.buttonContent}
              style={styles.primaryButton}
              labelStyle={styles.buttonLabel}
              theme={{ colors: { primary: ACCENT_COLOR } }}
            >
              Done
            </Button>
          </View>
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.bufferContainer}>
            <Text style={styles.bufferText}>Scanned Items ({scannedItems.length}/{MAX_ITEMS})</Text>
            {scannedItems.length === 0 ? (
              <Text style={styles.bufferEmpty}>No items scanned yet.</Text>
            ) : (
              scannedItems.map((item, index) => (
                <View key={index} style={styles.bufferItem}>
                  <Text style={styles.bufferItemText}>
                    {item.name} - {item.description.substring(0, 20)}
                    {item.description.length > 20 ? '...' : ''}
                  </Text>
                  <IconButton
                    icon="close"
                    size={20}
                    iconColor="#666666"
                    onPress={() => setScannedItems((prev) => prev.filter((_, i) => i !== index))}
                  />
                </View>
              ))
            )}
            {scannedItems.length > 0 && (
              <View style={styles.bufferButtons}>
                <Button
                  mode="outlined"
                  onPress={clearScannedItems}
                  style={styles.secondaryButton}
                  labelStyle={styles.buttonLabel}
                  theme={{ colors: { primary: ACCENT_COLOR } }}
                >
                  Clear
                </Button>
              </View>
            )}
          </Animated.View>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={containers}
          keyExtractor={(item) => item.containerId}
          ListEmptyComponent={
            <View style={styles.emptyList}>
              <Text style={styles.emptyText}>No containers yet.</Text>
              <Text style={styles.emptySubText}>Add a container to start scanning.</Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <Card style={styles.containerCard}>
              <Card.Title
                title={item.name}
                subtitle={item.description || 'No label generated'}
                titleStyle={styles.cardTitle}
                subtitleStyle={styles.cardSubtitle}
                right={(props) => (
                  <IconButton
                    {...props}
                    icon={expandedCards[index] ? 'chevron-up' : 'chevron-down'}
                    onPress={() => toggleCardExpansion(index)}
                  />
                )}
              />
              <Card.Content>
                <Text style={styles.cardContent}>
                  {item.items.length} item{item.items.length !== 1 ? 's' : ''}
                </Text>
                {expandedCards[index] && (
                  <View style={styles.itemList}>
                    {item.items.map((product, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <Text style={styles.itemName}>{product.name}</Text>
                        <Text style={styles.itemDescription}>
                          {product.description.substring(0, 30)}
                          {product.description.length > 30 ? '...' : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </Card.Content>
              <Card.Actions>
                <Button
                  onPress={() => setActiveContainerIndex(index)}
                  style={styles.secondaryButton}
                  labelStyle={styles.buttonLabel}
                  theme={{ colors: { primary: ACCENT_COLOR } }}
                >
                  Edit
                </Button>
                <Button
                  onPress={() => deleteContainer(index)}
                  style={styles.secondaryButton}
                  labelStyle={styles.buttonLabel}
                  theme={{ colors: { primary: ACCENT_COLOR } }}
                >
                  Delete
                </Button>
              </Card.Actions>
            </Card>
          )}
        />
      )}

      {activeContainerIndex === null && (
        <FAB
          style={styles.fab}
          icon="printer"
          onPress={handlePrint}
          color="#FFFFFF"
          theme={{ colors: { accent: ACCENT_COLOR } }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  appbar: {
    backgroundColor: '#FFFFFF',
  },
  appbarTitle: {
    fontFamily: 'PoppinsBold',
    fontSize: 24,
    color: '#000000',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    fontFamily: 'Poppins',
    fontSize: 16,
    color: '#666666',
    marginTop: 12,
  },
  progressBar: {
    marginTop: 12,
    width: '80%',
  },
  text: {
    fontFamily: 'Poppins',
    fontSize: 18,
    color: '#000000',
    marginBottom: 16,
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#E31837',
    borderRadius: 16,
    opacity: 0.8,
  },
  scanText: {
    fontFamily: 'Poppins',
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 16,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  bufferContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  bufferText: {
    fontFamily: 'PoppinsBold',
    fontSize: 18,
    color: '#000000',
    marginBottom: 12,
  },
  bufferEmpty: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    marginVertical: 16,
  },
  bufferItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    marginBottom: 8,
  },
  bufferItemText: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#000000',
  },
  bufferButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontFamily: 'PoppinsBold',
    fontSize: 18,
    color: '#000000',
    marginBottom: 8,
  },
  emptySubText: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  containerCard: {
    marginVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F8F8F8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: 'PoppinsBold',
    fontSize: 16,
    color: '#000000',
  },
  cardSubtitle: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#666666',
  },
  cardContent: {
    fontFamily: 'Poppins',
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  primaryButton: {
    marginHorizontal: 8,
    borderRadius: 12,
  },
  secondaryButton: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  buttonContent: {
    height: 48,
  },
  buttonLabel: {
    fontFamily: 'PoppinsBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  secondaryButtonLabel: {
    fontFamily: 'PoppinsBold',
    fontSize: 16,
    color: '#E31837',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 90,
    backgroundColor: '#E31837',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  itemList: {
    marginTop: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  itemRow: {
    marginBottom: 8,
  },
  itemName: {
    fontFamily: 'PoppinsBold',
    fontSize: 14,
    color: '#000000',
  },
  itemDescription: {
    fontFamily: 'Poppins',
    fontSize: 12,
    color: '#666666',
  },
});