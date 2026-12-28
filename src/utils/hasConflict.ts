
import type { TutorSession } from '../types/tutoring';

export function hasConflict(
  candidate: TutorSession,
  bookedSessions: TutorSession[]
): TutorSession | null {
  const candidateStart = candidate.start_time;
  const candidateEnd = candidate.end_time;

  return (
    bookedSessions.find((booked) => {
      if (booked.day !== candidate.day) {
        return false;
      }

      return (
        candidateStart < booked.end_time &&
        candidateEnd > booked.start_time
      );
    }) ?? null
  );
}
