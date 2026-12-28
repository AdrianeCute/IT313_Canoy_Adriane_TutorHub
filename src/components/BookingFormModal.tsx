
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import FormField from './FormField';

type BookingFormModalProps = {
  visible: boolean;
  sessionTitle: string;
  onClose: () => void;
  onSubmit: (studentId: string, topic: string) => Promise<boolean>;
  conflictMessage?: string;
};

export default function BookingFormModal({
  visible,
  sessionTitle,
  onClose,
  onSubmit,
  conflictMessage,
}: BookingFormModalProps) {
  const [studentId, setStudentId] = useState('');
  const [topic, setTopic] = useState('');
  const [studentIdError, setStudentIdError] = useState('');
  const [topicError, setTopicError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleBooking() {
    let valid = true;

    if (!/^\d{10}$/.test(studentId)) {
      setStudentIdError('Student ID must contain exactly 10 digits.');
      valid = false;
    } else {
      setStudentIdError('');
    }

    if (topic.trim().length < 5) {
      setTopicError('Topic must contain at least 5 characters.');
      valid = false;
    } else {
      setTopicError('');
    }

    if (!valid || submitting) {
      return;
    }

    try {
      setSubmitting(true);

      const saved = await onSubmit(studentId, topic.trim());

      if (saved) {
        setStudentId('');
        setTopic('');
        setStudentIdError('');
        setTopicError('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modal}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Book a Tutoring Session</Text>

            <Text style={styles.sessionTitle}>{sessionTitle}</Text>

            <FormField
              label="Student ID"
              placeholder="Enter your 10-digit Student ID"
              value={studentId}
              onChangeText={(value) => {
                setStudentId(value);
                setStudentIdError('');
              }}
              keyboardType="number-pad"
              maxLength={10}
              error={studentIdError}
            />

            <FormField
              label="Learning Topic"
              placeholder="What topic do you need help with?"
              value={topic}
              onChangeText={(value) => {
                setTopic(value);
                setTopicError('');
              }}
              multiline
              numberOfLines={3}
              error={topicError}
            />

            {conflictMessage ? (
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>
                  Schedule Conflict
                </Text>
                <Text style={styles.warningText}>
                  {conflictMessage}
                </Text>
                <Text style={styles.warningText}>
                  This session overlaps with your existing booking.
                  You may still continue if you wish.
                </Text>
              </View>
            ) : null}

            <Pressable
              style={[
                styles.submitButton,
                submitting && styles.disabledButton,
              ]}
              onPress={handleBooking}
              disabled={submitting}
            >
              <Text style={styles.submitText}>
                {submitting
                  ? 'Please wait...'
                  : conflictMessage
                    ? 'Book anyway'
                    : 'Confirm Booking'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    maxHeight: '90%',
  },
  title: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  sessionTitle: {
    fontSize: 14,
    color: '#2563EB',
    marginBottom: 22,
  },
  warningBox: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  warningTitle: {
    color: '#92400E',
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 6,
  },
  warningText: {
    color: '#78350F',
    fontSize: 13,
    marginBottom: 4,
  },
  submitButton: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  cancelButton: {
    padding: 13,
    alignItems: 'center',
  },
  cancelText: {
    color: '#6B7280',
    fontWeight: '600',
  },
});
