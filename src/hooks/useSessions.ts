import { useQuery } from '@tanstack/react-query';
import { getSessions } from '../services/sessionsService';

export function useSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: getSessions,
    staleTime: 60_000,
  });
}