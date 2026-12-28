
import { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { supabase } from '../services/supabase';
import type { RootStackParamList } from '../navigation/RootNavigator';

type RegisterNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Register'
>;

export default function RegisterScreen() {
  const navigation = useNavigation<RegisterNavigationProp>();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing Information', 'Please complete all fields.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        Alert.alert('Registration Failed', error.message);
        return;
      }

      Alert.alert(
        'Registration Successful',
        'Check your email if confirmation is required.',
        [
          {
            text: 'Go to Login',
            onPress: () => navigation.navigate('Login'),
          },
        ],
      );
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>T</Text>
          </View>

          <Text style={styles.brand}>TutorHub</Text>
          <Text style={styles.headerSubtitle}>
            Start your learning journey with us.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join TutorHub and connect with learning opportunities.
          </Text>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor="#A69AAF"
            autoCapitalize="words"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#A69AAF"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Create a password"
            placeholderTextColor="#A69AAF"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={styles.passwordHint}>
            Password must be at least 6 characters.
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={() => void handleRegister()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </Pressable>

          <View style={styles.loginContainer}>
            <Text style={styles.normalText}>
              Already have an account?{' '}
            </Text>

            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Login here</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.footer}>
          Learn together. Grow together.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FA',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 25,
  },
  header: {
    backgroundColor: '#432765',
    alignItems: 'center',
    paddingTop: 45,
    paddingBottom: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  logo: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoText: {
    fontSize: 35,
    fontWeight: 'bold',
    color: '#5B348A',
  },
  brand: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#E5D9F0',
    marginTop: 7,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 22,
    marginTop: -30,
    padding: 23,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E9E3F0',
    elevation: 4,
    shadowColor: '#432765',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#30213F',
  },
  subtitle: {
    fontSize: 13,
    color: '#887B96',
    marginTop: 7,
    marginBottom: 22,
    lineHeight: 19,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#49375A',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FAF9FC',
    borderWidth: 1,
    borderColor: '#E5DDEC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: '#30213F',
    marginBottom: 16,
  },
  passwordHint: {
    fontSize: 11,
    color: '#887B96',
    marginTop: -8,
    marginBottom: 18,
  },
  button: {
    backgroundColor: '#5B348A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 3,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 21,
  },
  normalText: {
    color: '#887B96',
    fontSize: 13,
  },
  linkText: {
    color: '#5B348A',
    fontWeight: 'bold',
    fontSize: 13,
  },
  footer: {
    textAlign: 'center',
    color: '#9A8DA6',
    fontSize: 12,
    marginTop: 20,
  },
});
