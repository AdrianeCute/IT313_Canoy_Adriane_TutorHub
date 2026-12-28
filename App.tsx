import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';

function HomeScreen() {
  const { loading, session } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TutorHub</Text>
      <Text>Welcome to TutorHub!</Text>
      <Text>
        {loading ? 'Loading...' : session ? 'Logged in' : 'Not logged in'}
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HomeScreen />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 12,
  },
});