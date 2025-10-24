import { Stack } from 'expo-router';
import { Provider as PaperProvider } from 'react-native-paper';

export default function RootLayout() {
  return (
    <PaperProvider>
      <Stack>
        <Stack.Screen 
          name="index" 
          options={{ 
            title: 'Milk Collection',
            headerShown: true
          }} 
        />
        <Stack.Screen 
          name="milk-quantity" 
          options={{ 
            title: 'Milk Quantity',
            headerShown: true
          }} 
        />
        <Stack.Screen 
          name="test-report" 
          options={{ 
            title: 'Test Report',
            headerShown: true
          }} 
        />
        <Stack.Screen 
          name="summary" 
          options={{ 
            title: 'Collection Summary',
            headerShown: true
          }} 
        />
      </Stack>
    </PaperProvider>
  );
}