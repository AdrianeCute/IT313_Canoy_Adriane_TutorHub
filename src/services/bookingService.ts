
import { supabase } from './supabase';
import type { TutorSession } from '../types/tutoring';

export async function createBooking(
  userId: string,
  sessionId: number,
  studentId: string,
  topic: string
): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .insert({
      user_id: userId,
      session_id: sessionId,
      student_id: studentId,
      topic,
    });

  if (error) {
    throw error;
  }
}

export async function getBookedSessions(
  userId: string
): Promise<TutorSession[]> {
  const { data: bookings, error: bookingError } = await supabase
    .from('bookings')
    .select('session_id')
    .eq('user_id', userId);

  if (bookingError) {
    throw bookingError;
  }

  const sessionIds = (bookings ?? []).map(
    (booking) => booking.session_id
  );

  if (sessionIds.length === 0) {
    return [];
  }

  const { data: sessions, error: sessionError } = await supabase
    .from('sessions')
    .select('*')
    .in('id', sessionIds);

  if (sessionError) {
    throw sessionError;
  }

  return (sessions ?? []) as TutorSession[];
}
