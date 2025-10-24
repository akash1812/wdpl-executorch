import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image, Alert, ScrollView } from 'react-native';
import { Card, Button, Title, Paragraph, ActivityIndicator, TextInput, Divider } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMilkOCR, createManualEntry, MilkTestResults } from '../utils/ocr-processor';

export default function TestReportScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const collectionData = JSON.parse(params.collectionData as string);
  
  const [image, setImage] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [testResults, setTestResults] = useState<MilkTestResults | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualResults, setManualResults] = useState({
    fat: '',
    snf: '',
    density: '',
    protein: '',
    lactose: '',
    addedWater: '',
  });

  // Initialize ExecuTorch OCR
  const { processImage, isReady, isGenerating, error, downloadProgress } = useMilkOCR();

  useEffect(() => {
    requestPermissions();
    
    if (error) {
      Alert.alert('OCR Model Error', error);
    }
  }, [error]);

  const requestPermissions = async () => {
    await ImagePicker.requestCameraPermissionsAsync();
    await ImagePicker.requestMediaLibraryPermissionsAsync();
  };

  const pickImage = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets?.[0]) {
        setImage(result.assets[0].uri);
        await processImageWithOCR(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      let result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets?.[0]) {
        setImage(result.assets[0].uri);
        await processImageWithOCR(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const processImageWithOCR = async (imageUri: string) => {
    if (!isReady) {
      Alert.alert('OCR Not Ready', 'Please wait for the OCR model to load');
      return;
    }

    setProcessing(true);
    setTestResults(null);

    try {
      const results = await processImage(imageUri);
      setTestResults(results);
      
      if (results.fat && results.snf) {
        Alert.alert(
          'Success!', 
          `ExecuTorch OCR processed the report!\nFAT: ${results.fat}%, SNF: ${results.snf}%`
        );
      } else {
        Alert.alert(
          'Partial Success', 
          'Some values were detected. Please verify and correct if needed.'
        );
      }
    } catch (error) {
      Alert.alert(
        'OCR Failed', 
        'Could not process the image. Please try again or enter details manually.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleManualSubmit = () => {
    const results = createManualEntry(manualResults);
    setTestResults(results);
    setShowManualEntry(false);
    Alert.alert('Success', 'Manual entry saved!');
  };

  const handleNext = () => {
    if (!testResults) {
      Alert.alert('No Results', 'Please process a test report or enter details manually');
      return;
    }

    router.push({ 
      pathname: '/summary', 
      params: { 
        collectionData: JSON.stringify({
          ...collectionData,
          testResults,
        })
      } 
    });
  };

  if (!isReady) {
    return (
      <View style={styles.container}>
        <Card style={styles.card}>
          <Card.Content style={styles.centerContent}>
            <ActivityIndicator size="large" />
            <Title style={styles.loadingTitle}>Loading ExecuTorch OCR</Title>
            <Paragraph>Downloading AI models... {Math.round((downloadProgress || 0) * 100)}%</Paragraph>
            <Paragraph style={styles.loadingSubtitle}>
              This only happens once. Models work completely offline.
            </Paragraph>
          </Card.Content>
        </Card>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Milk Test Report</Title>
          <Paragraph style={styles.subtitle}>
            Using ExecuTorch AI for offline OCR
          </Paragraph>

          {image && (
            <View style={styles.imageContainer}>
              <Image source={{ uri: image }} style={styles.image} />
              <Paragraph style={styles.imageCaption}>EKOMILK Report</Paragraph>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <Button
              mode="contained"
              icon="camera"
              onPress={takePhoto}
              style={styles.button}
              disabled={processing || isGenerating}
            >
              {processing ? 'Processing...' : 'Take Photo'}
            </Button>
            
            <Button
              mode="contained"
              icon="image"
              onPress={pickImage}
              style={styles.button}
              disabled={processing || isGenerating}
            >
              {processing ? 'Processing...' : 'Choose from Gallery'}
            </Button>
          </View>

          {(processing || isGenerating) && (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color="#2196F3" />
              <Paragraph style={styles.processingText}>
                ExecuTorch AI is processing your image...
              </Paragraph>
            </View>
          )}

          {!showManualEntry ? (
            <>
              {testResults && (
                <Card style={styles.resultsCard}>
                  <Card.Content>
                    <View style={styles.resultsHeader}>
                      <Title style={styles.resultsTitle}>OCR Results</Title>
                      <Paragraph style={styles.confidence}>
                        Confidence: {Math.round((testResults.confidence || 0) * 100)}%
                      </Paragraph>
                    </View>
                    
                    <View style={styles.resultsGrid}>
                      <View style={styles.resultItem}>
                        <Paragraph style={styles.resultLabel}>FAT</Paragraph>
                        <Paragraph style={styles.resultValue}>{testResults.fat}%</Paragraph>
                      </View>
                      
                      <View style={styles.resultItem}>
                        <Paragraph style={styles.resultLabel}>SNF</Paragraph>
                        <Paragraph style={styles.resultValue}>{testResults.snf}%</Paragraph>
                      </View>
                      
                      {testResults.density && (
                        <View style={styles.resultItem}>
                          <Paragraph style={styles.resultLabel}>DENSITY</Paragraph>
                          <Paragraph style={styles.resultValue}>{testResults.density}</Paragraph>
                        </View>
                      )}
                    </View>

                    {(testResults.addedWater || testResults.protein) && (
                      <>
                        <Divider style={styles.divider} />
                        <View style={styles.resultsGrid}>
                          {testResults.addedWater && (
                            <View style={styles.resultItem}>
                              <Paragraph style={styles.resultLabel}>WATER</Paragraph>
                              <Paragraph style={styles.resultValue}>{testResults.addedWater}%</Paragraph>
                            </View>
                          )}
                          
                          {testResults.protein && (
                            <View style={styles.resultItem}>
                              <Paragraph style={styles.resultLabel}>PROTEIN</Paragraph>
                              <Paragraph style={styles.resultValue}>{testResults.protein}%</Paragraph>
                            </View>
                          )}
                        </View>
                      </>
                    )}

                    <Button
                      mode="outlined"
                      onPress={() => setShowManualEntry(true)}
                      style={styles.correctButton}
                      icon="pencil"
                    >
                      Correct Results
                    </Button>
                  </Card.Content>
                </Card>
              )}

              {!testResults && !processing && (
                <Button
                  mode="outlined"
                  onPress={() => setShowManualEntry(true)}
                  style={styles.manualButton}
                  icon="pencil"
                >
                  Enter Details Manually
                </Button>
              )}
            </>
          ) : (
            <Card style={styles.manualCard}>
              <Card.Content>
                <Title>Enter Test Results Manually</Title>
                
                <View style={styles.inputRow}>
                  <TextInput
                    label="FAT (%)"
                    value={manualResults.fat}
                    onChangeText={(text) => setManualResults({...manualResults, fat: text})}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                  
                  <TextInput
                    label="SNF (%)"
                    value={manualResults.snf}
                    onChangeText={(text) => setManualResults({...manualResults, snf: text})}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>

                <View style={styles.inputRow}>
                  <TextInput
                    label="DENSITY"
                    value={manualResults.density}
                    onChangeText={(text) => setManualResults({...manualResults, density: text})}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                  
                  <TextInput
                    label="WATER (%)"
                    value={manualResults.addedWater}
                    onChangeText={(text) => setManualResults({...manualResults, addedWater: text})}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>

                <View style={styles.manualButtons}>
                  <Button
                    mode="outlined"
                    onPress={() => setShowManualEntry(false)}
                    style={styles.cancelManualButton}
                  >
                    Cancel
                  </Button>
                  
                  <Button
                    mode="contained"
                    onPress={handleManualSubmit}
                    style={styles.submitManualButton}
                  >
                    Save Results
                  </Button>
                </View>
              </Card.Content>
            </Card>
          )}

          {testResults && (
            <Button
              mode="contained"
              onPress={handleNext}
              style={styles.nextButton}
              icon="arrow-right"
            >
              Continue to Summary
            </Button>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  card: {
    marginTop: 20,
  },
  centerContent: {
    alignItems: 'center',
    padding: 40,
  },
  loadingTitle: {
    marginTop: 20,
    textAlign: 'center',
  },
  loadingSubtitle: {
    textAlign: 'center',
    color: '#666',
    marginTop: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  imageCaption: {
    marginTop: 8,
    color: '#666',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  processingContainer: {
    alignItems: 'center',
    marginVertical: 16,
    padding: 20,
  },
  processingText: {
    marginTop: 12,
    fontWeight: 'bold',
  },
  resultsCard: {
    marginVertical: 16,
    backgroundColor: '#e8f5e8',
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultsTitle: {
    color: '#2e7d32',
  },
  confidence: {
    fontSize: 12,
    color: '#666',
  },
  resultsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  resultItem: {
    alignItems: 'center',
    marginVertical: 8,
    minWidth: 100,
  },
  resultLabel: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#333',
  },
  resultValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginTop: 4,
  },
  divider: {
    marginVertical: 12,
  },
  correctButton: {
    marginTop: 16,
  },
  manualCard: {
    marginVertical: 16,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  input: {
    flex: 1,
    marginHorizontal: 4,
    marginBottom: 12,
  },
  manualButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelManualButton: {
    flex: 1,
    marginRight: 8,
  },
  submitManualButton: {
    flex: 1,
    marginLeft: 8,
  },
  nextButton: {
    marginTop: 16,
  },
  manualButton: {
    marginTop: 16,
  },
});