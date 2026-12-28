
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import { distanceM } from '../utils/distanceM';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type TutoringSession = {
  id: number;
  subject: string;
  tutor: string;
  category: string;
  day: string;
  start_time: string;
  end_time: string;
  room: string;
  lat: number;
  lng: number;
};

type BookingRecord = {
  id: number;
  session_id: number;
  student_id: string;
  topic: string;
  checked_in: boolean;
  created_at: string;
};

type Booking = BookingRecord & {
  sessions: TutoringSession | null;
};

const CHECK_IN_RADIUS = 200;
const REMINDER_DELAY_SECONDS = 10;

export default function MyBookingsScreen() {
  const { session } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [message, setMessage] = useState('');

  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [checkingInId, setCheckingInId] = useState<number | null>(null);

  const [reminderIds, setReminderIds] = useState<Record<number, string>>({});
  const [remindingId, setRemindingId] = useState<number | null>(null);

  // Restore scheduled reminders.
  useEffect(() => {
    if (Platform.OS === 'web') return;

    async function loadScheduledReminders() {
      try {
        const scheduled =
          await Notifications.getAllScheduledNotificationsAsync();

        const restored: Record<number, string> = {};

        scheduled.forEach((notification) => {
          const bookingId = notification.content.data?.bookingId;

          if (typeof bookingId === 'number') {
            restored[bookingId] = notification.identifier;
          }
        });

        setReminderIds(restored);
      } catch (error) {
        console.log('Unable to load scheduled reminders:', error);
      }
    }

    void loadScheduledReminders();
  }, []);

  // LOAD BOOKINGS
  const loadBookings = useCallback(async () => {
    const user = session?.user;

    if (!user) {
      setBookings([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setErrorMessage('');

    try {
      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .select('id, session_id, student_id, topic, checked_in, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (bookingError) throw bookingError;

      const bookingRows = (bookingData ?? []) as BookingRecord[];

      if (bookingRows.length === 0) {
        setBookings([]);
        return;
      }

      const sessionIds = [
        ...new Set(bookingRows.map((booking) => booking.session_id)),
      ];

      const { data: sessionData, error: sessionError } = await supabase
        .from('sessions')
        .select(
          'id, subject, tutor, category, day, start_time, end_time, room, lat, lng'
        )
        .in('id', sessionIds);

      if (sessionError) throw sessionError;

      const sessionMap = new Map<number, TutoringSession>(
        ((sessionData ?? []) as TutoringSession[]).map((item) => [
          item.id,
          item,
        ])
      );

      setBookings(
        bookingRows.map((booking) => ({
          ...booking,
          sessions: sessionMap.get(booking.session_id) ?? null,
        }))
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load your bookings.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  // CHECK IN
  async function handleCheckIn(booking: Booking) {
    const user = session?.user;

    if (!user) {
      setMessage('Please log in before checking in.');
      return;
    }

    const tutoringSession = booking.sessions;

    if (!tutoringSession) {
      setMessage('The tutoring room location is unavailable.');
      return;
    }

    setCheckingInId(booking.id);
    setMessage('');

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setMessage(
          'Location permission was denied. Please allow location access to check in.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const distance = distanceM(
        position.coords.latitude,
        position.coords.longitude,
        tutoringSession.lat,
        tutoringSession.lng
      );

      if (distance > CHECK_IN_RADIUS) {
        setMessage(
          `Check-in not allowed. You are approximately ${Math.round(
            distance
          )} meters away. You must be within 200 meters of ${tutoringSession.room}.`
        );
        return;
      }

      const { data, error } = await supabase
        .from('bookings')
        .update({ checked_in: true })
        .eq('id', booking.id)
        .eq('user_id', user.id)
        .eq('checked_in', false)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          'Check-in was not saved. Please refresh and try again.'
        );
      }

      setBookings((previous) =>
        previous.map((item) =>
          item.id === booking.id
            ? { ...item, checked_in: true }
            : item
        )
      );

      setMessage(
        `Successfully checked in for ${tutoringSession.subject}!`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `Check-in failed: ${error.message}`
          : 'Unable to check in. Please try again.'
      );
    } finally {
      setCheckingInId(null);
    }
  }

  // REMINDER
  async function handleReminder(booking: Booking) {
    const tutoringSession = booking.sessions;

    if (!tutoringSession) {
      setMessage('Session information is unavailable.');
      return;
    }

    if (Platform.OS === 'web') {
      setMessage(
        'Local reminders must be tested using Expo Go on an Android or iOS device.'
      );
      return;
    }

    setRemindingId(booking.id);
    setMessage('');

    try {
      const existingReminder = reminderIds[booking.id];

      if (existingReminder) {
        await Notifications.cancelScheduledNotificationAsync(
          existingReminder
        );

        setReminderIds((previous) => {
          const updated = { ...previous };
          delete updated[booking.id];
          return updated;
        });

        setMessage(
          `Reminder cancelled for ${tutoringSession.subject}.`
        );
        return;
      }

      let permission = await Notifications.getPermissionsAsync();

      if (!permission.granted) {
        permission = await Notifications.requestPermissionsAsync();
      }

      if (!permission.granted) {
        setMessage(
          'Notification permission was denied. Please allow notifications in your device settings.'
        );
        return;
      }

      const notificationId =
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'TutorHub Session Reminder',
            body: `Reminder: ${tutoringSession.subject} tutoring session at ${tutoringSession.room}.`,
            data: {
              bookingId: booking.id,
              sessionId: booking.session_id,
            },
            sound: 'default',
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: REMINDER_DELAY_SECONDS,
          },
        });

      setReminderIds((previous) => ({
        ...previous,
        [booking.id]: notificationId,
      }));

      setMessage(
        `Reminder set for ${tutoringSession.subject}! You will receive a notification in 10 seconds.`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `Reminder failed: ${error.message}`
          : 'Unable to set the reminder. Please try again.'
      );
    } finally {
      setRemindingId(null);
    }
  }

  // CANCEL BOOKING
  async function cancelBooking(bookingId: number) {
    const user = session?.user;

    if (!user) {
      setMessage('Please log in before cancelling a booking.');
      return;
    }

    setCancellingId(bookingId);
    setMessage('');

    try {
      const reminderId = reminderIds[bookingId];

      if (reminderId && Platform.OS !== 'web') {
        await Notifications.cancelScheduledNotificationAsync(reminderId);

        setReminderIds((previous) => {
          const updated = { ...previous };
          delete updated[bookingId];
          return updated;
        });
      }

      const { data, error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId)
        .eq('user_id', user.id)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error('No booking was deleted. Please try again.');
      }

      setBookings((previous) =>
        previous.filter((booking) => booking.id !== bookingId)
      );

      setConfirmingId(null);
      setMessage('Your booking was successfully cancelled.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to cancel this booking.'
      );
    } finally {
      setCancellingId(null);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadBookings();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#5B348A" />
        <Text style={styles.loadingText}>Loading your bookings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>TUTORHUB</Text>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>
          View and manage your scheduled tutoring sessions.
        </Text>

        <View style={styles.headerCount}>
          <Text style={styles.headerCountNumber}>{bookings.length}</Text>
          <Text style={styles.headerCountText}>
            {bookings.length === 1 ? 'Scheduled session' : 'Scheduled sessions'}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        {message ? (
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => {
                setLoading(true);
                void loadBookings();
              }}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={bookings}
            keyExtractor={(item) => item.id.toString()}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#5B348A"
                colors={['#5B348A']}
              />
            }
            contentContainerStyle={
              bookings.length === 0
                ? styles.emptyContainer
                : styles.listContent
            }
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>▣</Text>
                <Text style={styles.emptyTitle}>No bookings yet</Text>
                <Text style={styles.emptyText}>
                  Choose a tutoring session and your bookings will appear here.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const tutoringSession = item.sessions;
              const isCancelling = cancellingId === item.id;
              const isCheckingIn = checkingInId === item.id;
              const isConfirming = confirmingId === item.id;
              const isReminding = remindingId === item.id;
              const hasReminder = Boolean(reminderIds[item.id]);

              return (
                <View style={styles.bookingCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.subjectIcon}>
                      <Text style={styles.subjectIconText}>
                        {(tutoringSession?.subject ?? 'T')
                          .charAt(0)
                          .toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.subjectInfo}>
                      <Text style={styles.subject}>
                        {tutoringSession?.subject ?? 'Tutoring Session'}
                      </Text>
                      <Text style={styles.category}>
                        {tutoringSession?.category ?? 'General'}
                      </Text>
                    </View>

                    <View style={styles.status}>
                      <Text style={styles.statusText}>BOOKED</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Tutor</Text>
                    <Text style={styles.detailValue}>
                      {tutoringSession?.tutor ?? 'Not available'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Schedule</Text>
                    <Text style={styles.detailValue}>
                      {tutoringSession
                        ? `${tutoringSession.day}, ${tutoringSession.start_time} - ${tutoringSession.end_time}`
                        : 'Not available'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Room</Text>
                    <Text style={styles.detailValue}>
                      {tutoringSession?.room ?? 'Not available'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Student ID</Text>
                    <Text style={styles.detailValue}>{item.student_id}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Learning Topic</Text>
                    <Text style={styles.detailValue}>{item.topic}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Check-in</Text>
                    <Text
                      style={[
                        styles.detailValue,
                        item.checked_in && styles.checkedInText,
                      ]}
                    >
                      {item.checked_in ? 'Checked in ✓' : 'Not checked in'}
                    </Text>
                  </View>

                  {!item.checked_in && (
                    <Pressable
                      style={[
                        styles.checkInButton,
                        isCheckingIn && styles.disabledButton,
                      ]}
                      disabled={
                        isCheckingIn || isCancelling || isReminding
                      }
                      onPress={() => void handleCheckIn(item)}
                    >
                      <Text style={styles.actionButtonText}>
                        {isCheckingIn ? 'Checking location...' : 'Check In'}
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    style={[
                      styles.reminderButton,
                      hasReminder && styles.reminderActiveButton,
                      isReminding && styles.disabledButton,
                    ]}
                    disabled={
                      isReminding ||
                      isCancelling ||
                      isCheckingIn ||
                      isConfirming
                    }
                    onPress={() => void handleReminder(item)}
                  >
                    <Text style={styles.actionButtonText}>
                      {isReminding
                        ? 'Processing...'
                        : hasReminder
                          ? 'Cancel Reminder'
                          : 'Remind Me'}
                    </Text>
                  </Pressable>

                  {isConfirming ? (
                    <View style={styles.confirmBox}>
                      <Text style={styles.confirmTitle}>
                        Cancel this booking?
                      </Text>
                      <Text style={styles.confirmDescription}>
                        Are you sure you want to cancel this tutoring session?
                      </Text>

                      <View style={styles.confirmButtons}>
                        <Pressable
                          style={styles.keepButton}
                          disabled={isCancelling}
                          onPress={() => setConfirmingId(null)}
                        >
                          <Text style={styles.keepButtonText}>
                            Keep Booking
                          </Text>
                        </Pressable>

                        <Pressable
                          style={[
                            styles.confirmCancelButton,
                            isCancelling && styles.disabledButton,
                          ]}
                          disabled={isCancelling}
                          onPress={() => void cancelBooking(item.id)}
                        >
                          <Text style={styles.actionButtonText}>
                            {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      style={styles.cancelButton}
                      disabled={
                        cancellingId !== null ||
                        checkingInId !== null ||
                        remindingId !== null
                      }
                      onPress={() => {
                        setMessage('');
                        setConfirmingId(item.id);
                      }}
                    >
                      <Text style={styles.actionButtonText}>
                        Cancel Booking
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            }}
          />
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
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 25,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerEyebrow: {
    color: '#D8C6ED',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    color: '#E2D8ED',
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
  },
  headerCount: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#56377A',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 17,
  },
  headerCountNumber: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    marginRight: 8,
  },
  headerCountText: {
    color: '#E8DDF2',
    fontSize: 12,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#776B82',
    marginTop: 12,
  },
  messageBox: {
    backgroundColor: '#EDE5F7',
    borderWidth: 1,
    borderColor: '#DCCCEB',
    borderRadius: 11,
    padding: 12,
    marginBottom: 12,
  },
  messageText: {
    color: '#4D2D70',
    lineHeight: 20,
    fontSize: 13,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E9E3F0',
    elevation: 2,
    shadowColor: '#432765',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  subjectIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#5B348A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectIconText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  subjectInfo: {
    flex: 1,
  },
  subject: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#30213F',
  },
  category: {
    color: '#80649C',
    marginTop: 4,
    fontSize: 12,
  },
  status: {
    backgroundColor: '#EDE5F7',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  statusText: {
    color: '#5B348A',
    fontSize: 10,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0ECF4',
    marginVertical: 15,
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 11,
    color: '#8B8095',
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 13,
    color: '#49375A',
    fontWeight: '600',
    lineHeight: 19,
  },
  checkedInText: {
    color: '#16804A',
  },
  checkInButton: {
    backgroundColor: '#5B348A',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 7,
  },
  reminderButton: {
    backgroundColor: '#76549A',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  reminderActiveButton: {
    backgroundColor: '#8A7A98',
  },
  cancelButton: {
    backgroundColor: '#B83245',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
  confirmBox: {
    backgroundColor: '#FBF5F6',
    borderWidth: 1,
    borderColor: '#F0D5D9',
    padding: 13,
    borderRadius: 11,
    marginTop: 15,
  },
  confirmTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#922C3B',
  },
  confirmDescription: {
    color: '#79545A',
    marginTop: 5,
    lineHeight: 20,
    fontSize: 12,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  keepButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#E9E3F0',
    alignItems: 'center',
  },
  keepButtonText: {
    color: '#49375A',
    fontWeight: 'bold',
    fontSize: 12,
  },
  confirmCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#B83245',
    alignItems: 'center',
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 30,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9E3F0',
  },
  emptyIcon: {
    color: '#76549A',
    fontSize: 38,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#49375A',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  emptyText: {
    textAlign: 'center',
    color: '#887B96',
    fontSize: 13,
    lineHeight: 21,
  },
  errorText: {
    color: '#B83245',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 15,
    padding: 10,
  },
  retryText: {
    color: '#5B348A',
    fontWeight: 'bold',
  },
  listContent: {
    paddingBottom: 25,
  },
});
