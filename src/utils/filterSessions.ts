import type { TutorSession } from '../types/tutoring';

export function filterSessions(
  sessions: TutorSession[],
  query: string,
  category: string
): TutorSession[] {
  const normalizedQuery = query.trim().toLowerCase();

  return sessions.filter((session) => {
    const matchesSearch =
      session.subject.toLowerCase().includes(normalizedQuery) ||
      session.tutor.toLowerCase().includes(normalizedQuery);

    const matchesCategory =
      category === '' || category === 'All' || session.category === category;

    return matchesSearch && matchesCategory;
  });
}