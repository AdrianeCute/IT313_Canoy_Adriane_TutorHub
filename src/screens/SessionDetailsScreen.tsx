
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { TutorSession } from '../types/tutoring';
import BookingFormModal from '../components/BookingFormModal';
import { useAuth } from '../context/AuthContext';
import {
  createBooking,
  getBookedSessions,
} from '../services/bookingService';
import { hasConflict } from '../utils/hasConflict';

type SessionDetailsScreenProps = {
  route: {
    params: {
      session: TutorSession;
    };
  };
};

export default function SessionDetailsScreen({
  route,
}: SessionDetailsScreenProps) {
  const { session } = route.params;
  const { session: authSession } = useAuth();

  const [bookingVisible, setBookingVisible] = useState(false);
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingError, setBookingError] = useState(false);
  const [conflictMessage, setConflictMessage] = useState('');

  async function handleBooking(
    studentId: string,
    topic: string
  ): Promise<boolean> {
    const user = authSession?.user;

    if (!user) {
      setBookingError(true);
      setBookingMessage('Please log in before booking a session.');
      return false;
    }

    try {
      setBookingMessage('');
      setBookingError(false);

      // If a conflict warning is already showing,
      // the user has chosen to book anyway.
      if (!conflictMessage) {
        const bookedSessions = await getBookedSessions(user.id);

        const otherBookings = bookedSessions.filter(
          (bookedSession) => bookedSession.id !== session.id
        );

        const conflictingSession = hasConflict(
          session,
          otherBookings
        );

        if (conflictingSession) {
          setConflictMessage(
            `${conflictingSession.subject}: ${conflictingSession.day}, ` +
            `${conflictingSession.start_time} - ${conflictingSession.end_time}.`
          );

          return false;
        }
      }

      await createBooking(
        user.id,
        session.id,
        studentId,
        topic
      );

      setBookingVisible(false);
      setConflictMessage('');
      setBookingError(false);
      setBookingMessage(
        'Your booking was successfully saved! Check My Bookings.'
      );

      return true;
    } catch (error) {
      setBookingError(true);
      setBookingMessage(
        error instanceof Error
          ? error.message
          : 'Unable to save your booking. Please try again.'
      );

      return false;
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <View style={styles.hero}>
        <View
          style={[
            styles.icon,
            { backgroundColor: session.color || '#5B348A' },
          ]}
        >
          <Text style={styles.iconText}>
            {session.subject.charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text style={styles.title}>{session.subject}</Text>

        <View style={styles.categoryBadge}>
          <Text style={styles.category}>{session.category}</Text>
        </View>

        <Text style={styles.heroSubtitle}>
          Tutoring Session Details
        </Text>
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.sectionTitle}>Session Information</Text>

        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Text style={styles.detailIconText}>T</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.label}>Tutor</Text>
            <Text style={styles.value}>{session.tutor}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Text style={styles.detailIconText}>D</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.label}>Description</Text>
            <Text style={styles.value}>{session.description}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Text style={styles.detailIconText}>S</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.label}>Schedule</Text>
            <Text style={styles.value}>
              {session.day}, {session.start_time} - {session.end_time}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Text style={styles.detailIconText}>R</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.label}>Room</Text>
            <Text style={styles.value}>{session.room}</Text>
          </View>
        </View>

        <View style={[styles.detailRow, styles.lastDetailRow]}>
          <View style={styles.detailIcon}>
            <Text style={styles.detailIconText}>A</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.label}>Available Seats</Text>
            <Text style={styles.value}>
              {session.seats} {session.seats === 1 ? 'seat' : 'seats'}
            </Text>
          </View>
        </View>
      </View>

      {bookingMessage ? (
        <View
          style={[
            styles.message,
            bookingError ? styles.errorMessage : styles.successMessage,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              bookingError ? styles.errorText : styles.successText,
            ]}
          >
            {bookingMessage}
          </Text>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.bookButton,
          session.seats <= 0 && styles.disabledButton,
          pressed && session.seats > 0 && styles.buttonPressed,
        ]}
        disabled={session.seats <= 0}
        onPress={() => {
          setBookingMessage('');
          setConflictMessage('');
          setBookingVisible(true);
        }}
      >
        <Text style={styles.bookButtonText}>
          {session.seats <= 0
            ? 'No Seats Available'
            : 'Book This Session'}
        </Text>
      </Pressable>

      <Text style={styles.bottomNote}>
        Make the most of your learning experience with TutorHub.
      </Text>

      <BookingFormModal
        visible={bookingVisible}
        sessionTitle={session.subject}
        conflictMessage={conflictMessage}
        onClose={() => {
          setBookingVisible(false);
          setConflictMessage('');
        }}
        onSubmit={handleBooking}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F5FA',
  },
  container: {
    flexGrow: 1,
    paddingBottom: 25,
  },
  hero: {
    backgroundColor: '#432765',
    alignItems: 'center',
    paddingTop: 35,
    paddingBottom: 45,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  icon: {
    width: 75,
    height: 75,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  iconText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  categoryBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },
  category: {
    color: '#5B348A',
    fontSize: 12,
    fontWeight: 'bold',
  },
  heroSubtitle: {
    color: '#E5D9F0',
    fontSize: 12,
    marginTop: 12,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: -22,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9E3F0',
    elevation: 3,
    shadowColor: '#432765',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#30213F',
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  lastDetailRow: {
    marginBottom: 0,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#F0EAF7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  detailIconText: {
    color: '#5B348A',
    fontSize: 15,
    fontWeight: 'bold',
  },
  detailContent: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#887B96',
    marginBottom: 5,
  },
  value: {
    fontSize: 14,
    color: '#30213F',
    lineHeight: 21,
  },
  message: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 14,
    borderRadius: 12,
  },
  messageText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  successMessage: {
    backgroundColor: '#E8F5EC',
  },
  successText: {
    color: '#166534',
  },
  errorMessage: {
    backgroundColor: '#FEECEC',
  },
  errorText: {
    color: '#991B1B',
  },
  bookButton: {
    backgroundColor: '#5B348A',
    padding: 17,
    borderRadius: 13,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 25,
  },
  disabledButton: {
    backgroundColor: '#A69AAF',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  bottomNote: {
    textAlign: 'center',
    color: '#9A8DA6',
    fontSize: 11,
    marginHorizontal: 25,
    marginTop: 16,
  },
});
