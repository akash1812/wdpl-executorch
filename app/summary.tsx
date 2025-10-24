import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Card, Button, Title, Paragraph, Divider } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';

interface CollectionData {
  farmerId: string;
  quantity: number;
  testResults: any;
  timestamp: string;
}

export default function SummaryScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const collectionData: CollectionData = JSON.parse(params.collectionData as string);
  const { farmerId, quantity, testResults } = collectionData;

  const handleSubmit = () => {
    Alert.alert(
      'Success',
      'Milk collection recorded successfully!',
      [
        {
          text: 'OK',
          onPress: () => router.push('/'),
        }
      ]
    );
  };

  const calculatePayment = () => {
    const baseRate = 30;
    const fatBonus = testResults.fat ? (parseFloat(testResults.fat) - 3.5) * 2 : 0;
    const rate = baseRate + Math.max(0, fatBonus);
    return (quantity * rate).toFixed(2);
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Collection Summary</Title>
          
          <Title style={styles.sectionTitle}>Farmer Details</Title>
          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Mobile:</Paragraph>
            <Paragraph style={styles.value}>{farmerId}</Paragraph>
          </View>

          <Divider style={styles.divider} />

          <Title style={styles.sectionTitle}>Collection Details</Title>
          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Quantity:</Paragraph>
            <Paragraph style={styles.value}>{quantity} liters</Paragraph>
          </View>

          <Divider style={styles.divider} />

          <Title style={styles.sectionTitle}>Test Results</Title>
          {testResults.fat && (
            <View style={styles.detailRow}>
              <Paragraph style={styles.label}>Fat Content:</Paragraph>
              <Paragraph style={styles.value}>{testResults.fat}%</Paragraph>
            </View>
          )}
          {testResults.snf && (
            <View style={styles.detailRow}>
              <Paragraph style={styles.label}>SNF Content:</Paragraph>
              <Paragraph style={styles.value}>{testResults.snf}%</Paragraph>
            </View>
          )}
          {testResults.density && (
            <View style={styles.detailRow}>
              <Paragraph style={styles.label}>Density:</Paragraph>
              <Paragraph style={styles.value}>{testResults.density}</Paragraph>
            </View>
          )}
          {testResults.protein && (
            <View style={styles.detailRow}>
              <Paragraph style={styles.label}>Protein:</Paragraph>
              <Paragraph style={styles.value}>{testResults.protein}%</Paragraph>
            </View>
          )}
          {testResults.addedWater && (
            <View style={styles.detailRow}>
              <Paragraph style={styles.label}>Added Water:</Paragraph>
              <Paragraph style={styles.value}>{testResults.addedWater}%</Paragraph>
            </View>
          )}

          <Divider style={styles.divider} />

          <Title style={styles.sectionTitle}>Payment</Title>
          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Total Payment:</Paragraph>
            <Paragraph style={[styles.value, styles.payment]}>₹{calculatePayment()}</Paragraph>
          </View>

          <Button
            mode="contained"
            onPress={handleSubmit}
            style={styles.submitButton}
            icon="check"
          >
            Submit Collection
          </Button>

          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            Go Back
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
    marginVertical: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    fontSize: 18,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  label: {
    fontWeight: 'bold',
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
  payment: {
    fontWeight: 'bold',
    color: '#2e7d32',
    fontSize: 18,
  },
  divider: {
    marginVertical: 16,
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 8,
  },
  backButton: {
    marginBottom: 8,
  },
});