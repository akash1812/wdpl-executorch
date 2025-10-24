import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Button, Card, TextInput, Title, Paragraph } from 'react-native-paper';
import { useRouter } from 'expo-router';
import QRScanner from '../components/QRScanner';

export default function HomeScreen() {
  const [mobileNumber, setMobileNumber] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const router = useRouter();

  const handleQRScan = (data: string) => {
    setShowScanner(false);
    setMobileNumber(data);
  };

  const handleContinue = () => {
    if (mobileNumber.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return;
    }
    
    router.push({
      pathname: '/milk-quantity',
      params: { farmerId: mobileNumber }
    });
  };

  if (showScanner) {
    return <QRScanner onScan={handleQRScan} onCancel={() => setShowScanner(false)} />;
  }

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Milk Collection System</Title>
          <Paragraph style={styles.subtitle}>
            Scan QR code or enter farmer mobile number
          </Paragraph>
          
          <Button
            mode="contained"
            icon="qrcode-scan"
            onPress={() => setShowScanner(true)}
            style={styles.button}
          >
            Scan QR Code
          </Button>

          <Paragraph style={styles.orText}>OR</Paragraph>

          <TextInput
            label="Farmer Mobile Number"
            value={mobileNumber}
            onChangeText={setMobileNumber}
            keyboardType="phone-pad"
            style={styles.input}
            maxLength={10}
          />

          <Button
            mode="contained"
            onPress={handleContinue}
            style={styles.button}
            disabled={!mobileNumber}
          >
            Continue
          </Button>
        </Card.Content>
      </Card>
    </View>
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
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginVertical: 8,
  },
  orText: {
    textAlign: 'center',
    marginVertical: 16,
    fontSize: 16,
    color: '#666',
  },
});