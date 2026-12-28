
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import { useProfileStore } from '../store/useProfileStore';

export default function ProfileScreen() {
  const { session } = useAuth();

  const photoUri = useProfileStore((state) => state.photoUri);
  const setPhotoUri = useProfileStore((state) => state.setPhotoUri);

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const avatarUrl =
    photoUri ?? session?.user.user_metadata?.avatar_url ?? null;

  useEffect(() => {
    const savedAvatar = session?.user.user_metadata?.avatar_url ?? null;

    if (savedAvatar && !photoUri) {
      setPhotoUri(savedAvatar);
    }
  }, [session?.user.user_metadata?.avatar_url, photoUri, setPhotoUri]);

  const email = session?.user.email ?? 'No email available';
  const fullName =
    session?.user.user_metadata?.full_name ?? 'TutorHub Student';

  async function uploadImage(
    uri: string,
    fileName?: string,
    mimeType?: string
  ) {
    if (!session?.user) {
      setErrorMessage('Please log in first.');
      return;
    }

    setUploading(true);
    setErrorMessage('');

    try {
      const extension =
        fileName?.split('.').pop()?.toLowerCase() ||
        uri.split('.').pop()?.split('?')[0] ||
        'jpg';

      const filePath = `${session.user.id}/${Date.now()}.${extension}`;

      const response = await fetch(uri);

      if (!response.ok) {
        throw new Error('Unable to read the selected image.');
      }

      const fileData = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, fileData, {
          contentType: mimeType || 'image/jpeg',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = data.publicUrl;

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      });

      if (updateError) {
        await supabase.storage.from('avatars').remove([filePath]);
        throw updateError;
      }

      setPhotoUri(publicUrl);

      Alert.alert('Success', 'Your profile picture has been updated.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to upload profile picture.'
      );
    } finally {
      setUploading(false);
    }
  }

  async function pickFromGallery() {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission Required', 'Allow access to your gallery.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0];

      await uploadImage(
        asset.uri,
        asset.fileName ?? undefined,
        asset.mimeType ?? undefined
      );
    }
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission Required', 'Allow access to your camera.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0];

      await uploadImage(
        asset.uri,
        asset.fileName ?? undefined,
        asset.mimeType ?? undefined
      );
    }
  }

  function chooseProfilePicture() {
    if (uploading) return;

    if (Platform.OS === 'web') {
      void pickFromGallery();
      return;
    }

    Alert.alert('Profile Picture', 'Choose where to get your picture.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Gallery', onPress: () => void pickFromGallery() },
      { text: 'Camera', onPress: () => void takePhoto() },
    ]);
  }

  async function handleLogout() {
    setLoggingOut(true);
    setErrorMessage('');

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setShowConfirmation(false);
    } catch {
      setErrorMessage('Unable to log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
        <Text style={styles.headerSubtitle}>
          Manage your TutorHub account
        </Text>
      </View>

      <View style={styles.profileCard}>
        <Pressable
          style={styles.avatarContainer}
          onPress={chooseProfilePicture}
          disabled={uploading}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.cameraIcon}>
            <Text style={styles.cameraIconText}>+</Text>
          </View>
        </Pressable>

        <Text style={styles.name}>{fullName}</Text>
        <Text style={styles.subtitle}>TutorHub Student</Text>

        <Pressable
          style={[
            styles.changePictureButton,
            uploading && styles.disabledButton,
          ]}
          onPress={chooseProfilePicture}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.changePictureText}>
              Change Profile Picture
            </Text>
          )}
        </Pressable>

        <View style={styles.infoContainer}>
          <Text style={styles.label}>Full Name</Text>
          <Text style={styles.info}>{fullName}</Text>

          <Text style={styles.label}>Email Address</Text>
          <Text style={styles.info}>{email}</Text>
        </View>

        {errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        {!showConfirmation ? (
          <Pressable
            style={styles.logoutButton}
            onPress={() => setShowConfirmation(true)}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        ) : (
          <View style={styles.confirmationContainer}>
            <Text style={styles.confirmTitle}>Confirm Logout</Text>
            <Text style={styles.confirmMessage}>
              Are you sure you want to log out of TutorHub?
            </Text>

            <View style={styles.buttonRow}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setShowConfirmation(false);
                  setErrorMessage('');
                }}
                disabled={loggingOut}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={styles.confirmButton}
                onPress={() => void handleLogout()}
                disabled={loggingOut}
              >
                {loggingOut ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.logoutText}>Yes, Logout</Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FA',
  },
  header: {
    backgroundColor: '#432765',
    paddingHorizontal: 24,
    paddingTop: 55,
    paddingBottom: 35,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#E5DDF0',
    fontSize: 14,
    marginTop: 6,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 25,
    padding: 22,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  avatarContainer: {
    alignSelf: 'center',
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 105,
    height: 105,
    borderRadius: 53,
    backgroundColor: '#E9DDF5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 105,
    height: 105,
    borderRadius: 53,
    backgroundColor: '#E9DDF5',
  },
  avatarText: {
    color: '#432765',
    fontSize: 42,
    fontWeight: 'bold',
  },
  cameraIcon: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#432765',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  cameraIconText: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
    lineHeight: 25,
  },
  name: {
    color: '#292333',
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: '#81798C',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  changePictureButton: {
    backgroundColor: '#432765',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignSelf: 'center',
    marginTop: 17,
    minWidth: 180,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  changePictureText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  infoContainer: {
    backgroundColor: '#F8F6FA',
    padding: 16,
    borderRadius: 12,
    marginTop: 25,
  },
  label: {
    color: '#81798C',
    fontSize: 12,
    marginBottom: 5,
  },
  info: {
    color: '#292333',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 17,
  },
  errorText: {
    color: '#C62828',
    fontSize: 13,
    marginTop: 14,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: '#432765',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 22,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  confirmationContainer: {
    backgroundColor: '#F8F6FA',
    padding: 16,
    borderRadius: 12,
    marginTop: 22,
  },
  confirmTitle: {
    color: '#292333',
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confirmMessage: {
    color: '#81798C',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#E9E4EF',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: '#432765',
    fontWeight: 'bold',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#432765',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
});
