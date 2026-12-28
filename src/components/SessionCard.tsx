
import React, { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  Platform,
} from 'react-native';

import type { TutorSession } from '../types/tutoring';

type SessionCardProps = {
  session: TutorSession;
  booked: boolean;
  conflict?: boolean;
  onPress: (session: TutorSession) => void;
};

function SessionCard({
  session,
  booked,
  conflict = false,
  onPress,
}: SessionCardProps) {
  return (
    <Pressable
      onPress={() => onPress(session)}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.subjectIcon,
            { backgroundColor: session.color || '#5B348A' },
          ]}
        >
          <Text style={styles.subjectLetter}>
            {session.subject.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.subjectInfo}>
          <Text style={styles.subject}>{session.subject}</Text>
          <Text style={styles.tutor}>{session.tutor}</Text>
        </View>

        <View style={styles.badges}>
          {booked && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Booked</Text>
            </View>
          )}

          {conflict && (
            <View style={styles.conflictBadge}>
              <Text style={styles.conflictBadgeText}>Conflict</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.categoryContainer}>
        <Text style={styles.category}>{session.category}</Text>
      </View>

      <View style={styles.details}>
        <Text style={styles.detailIcon}>◷</Text>
        <Text style={styles.schedule}>
          {session.day} · {session.start_time} - {session.end_time}
        </Text>
      </View>

      <View style={styles.details}>
        <Text style={styles.detailIcon}>⌖</Text>
        <Text style={styles.room}>{session.room}</Text>
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {session.description}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.seats}>
          {session.seats} seats available
        </Text>
        <Text style={styles.viewDetails}>View details →</Text>
      </View>
    </Pressable>
  );
}

export default memo(SessionCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginHorizontal: 2,
    marginVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E9E3F0',
    ...Platform.select({
      ios: {
        shadowColor: '#432765',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 7,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  subjectIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  subjectLetter: {
    color: '#FFFFFF',
    fontSize: 21,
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
  tutor: {
    fontSize: 12,
    color: '#887B96',
    marginTop: 4,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 5,
  },
  badge: {
    backgroundColor: '#EDE5F7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#5B348A',
    fontSize: 11,
    fontWeight: 'bold',
  },
  conflictBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  conflictBadgeText: {
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: 'bold',
  },
  categoryContainer: {
    alignSelf: 'flex-start',
    backgroundColor: '#F0EAF7',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  category: {
    color: '#5B348A',
    fontSize: 11,
    fontWeight: 'bold',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 7,
  },
  detailIcon: {
    color: '#76549A',
    fontSize: 17,
    width: 23,
  },
  schedule: {
    fontSize: 12,
    fontWeight: '600',
    color: '#49375A',
    flex: 1,
  },
  room: {
    fontSize: 12,
    color: '#6F627B',
    flex: 1,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    color: '#776B82',
    marginTop: 8,
    marginBottom: 13,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0ECF4',
    paddingTop: 12,
  },
  seats: {
    fontSize: 11,
    color: '#776B82',
    fontWeight: '600',
  },
  viewDetails: {
    fontSize: 11,
    color: '#5B348A',
    fontWeight: 'bold',
  },
});
