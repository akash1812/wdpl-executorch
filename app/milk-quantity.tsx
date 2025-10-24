import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Button, Title, TextInput } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function MilkQuantityScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const farmerId = params.farmerId as string;
  const [quantity, setQuantity] = useState('');

  const handleNext = () => {
    if (!quantity || isNaN(parseFloat(quantity))) {
      alert('Please enter valid milk quantity');
      return;
    }

    const collectionData = {
      farmerId,
      quantity: parseFloat(quantity),
      timestamp: new Date().toISOString(),
    };

    router.push({
      pathname: '/test-report',
      params: { collectionData: JSON.stringify(collectionData) }
    });
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Milk Collection</Title>
          
          <View style={styles.farmerInfo}>
            <Title style={styles.farmerText}>Farmer: {farmerId}</Title>
          </View>

          <TextInput
            label="Milk Quantity (liters)"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            style={styles.input}
            placeholder="Enter quantity in liters"
          />

          <Button
            mode="contained"
            onPress={handleNext}
            style={styles.button}
            disabled={!quantity}
            icon="arrow-right"
          >
            Next - Test Report
          </Button>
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
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  farmerInfo: {
    backgroundColor: '#e3f2fd',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  farmerText: {
    textAlign: 'center',
    color: '#1976d2',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
});