
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { jest, describe, test, expect, beforeEach } from '@jest/globals';

import { sessions } from '../data/sessions';
import { filterSessions } from '../utils/filterSessions';
import { hasConflict } from '../utils/hasConflict';
import { distanceM } from '../utils/distanceM';
import SessionCard from '../components/SessionCard';
import SessionsScreen from '../screens/SessionsScreen';
import { useSessions } from '../hooks/useSessions';

jest.mock('../hooks/useSessions', () => ({
  useSessions: jest.fn(),
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'test-user',
      },
    },
  }),
}));

jest.mock('../services/bookingService', () => ({
  getBookedSessions: jest.fn(async () => []),
  createBooking: jest.fn(async () => undefined),
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(() => ({
    data: [],
    isLoading: false,
    isError: false,
  })),
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

const mockedUseSessions = jest.mocked(useSessions);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('filterSessions', () => {
  test('returns all sessions when filters are empty', () => {
    expect(filterSessions(sessions, '', '')).toHaveLength(sessions.length);
  });

  test('searches by subject', () => {
    const result = filterSessions(sessions, 'Data Structures', '');

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].subject).toBe('Data Structures');
  });

  test('searches by tutor name', () => {
    const result = filterSessions(sessions, 'Ana Cruz', '');

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].tutor).toContain('Ana Cruz');
  });

  test('filters by category', () => {
    const result = filterSessions(sessions, '', 'Programming');

    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.category === 'Programming')).toBe(true);
  });
});

describe('distanceM', () => {
  test('returns zero for identical coordinates', () => {
    expect(distanceM(8.4542, 124.6319, 8.4542, 124.6319)).toBe(0);
  });

  test('calculates distance between different coordinates', () => {
    const distance = distanceM(8.4542, 124.6319, 8.4552, 124.6319);

    expect(distance).toBeGreaterThan(100);
    expect(distance).toBeLessThan(120);
  });
});

describe('hasConflict', () => {
  test('detects overlapping sessions on the same day', () => {
    expect(hasConflict(sessions[0], [sessions[1]])).not.toBeNull();
  });

  test('does not detect sessions on different days', () => {
    expect(hasConflict(sessions[0], [sessions[2]])).toBeNull();
  });

  test('does not detect sessions that only touch at the end time', () => {
    const candidate = {
      ...sessions[0],
      start_time: '15:00',
      end_time: '16:00',
    };

    const booked = [{
      ...sessions[0],
      start_time: '16:00',
      end_time: '17:00',
    }];

    expect(hasConflict(candidate, booked)).toBeNull();
  });

  test('returns null when there are no booked sessions', () => {
    expect(hasConflict(sessions[0], [])).toBeNull();
  });
});

describe('SessionCard component', () => {
  test('displays session information', async () => {
    const { getByText } = await render(
      <SessionCard
        session={sessions[0]}
        booked={false}
        onPress={() => {}}
      />
    );

    expect(getByText(sessions[0].subject)).toBeTruthy();
    expect(getByText(sessions[0].tutor)).toBeTruthy();
  });

  test('displays Booked when the session is booked', async () => {
    const { getByText } = await render(
      <SessionCard
        session={sessions[0]}
        booked={true}
        onPress={() => {}}
      />
    );

    expect(getByText('Booked')).toBeTruthy();
  });

  test('displays Conflict when the session has a schedule conflict', async () => {
    const { getByText } = await render(
      <SessionCard
        session={sessions[0]}
        booked={false}
        conflict={true}
        onPress={() => {}}
      />
    );

    expect(getByText('Conflict')).toBeTruthy();
  });

  test('calls onPress when the card is pressed', async () => {
    const onPress = jest.fn();

    const { getByText } = await render(
      <SessionCard
        session={sessions[0]}
        booked={false}
        onPress={onPress}
      />
    );

    await fireEvent.press(getByText(sessions[0].subject));

    expect(onPress).toHaveBeenCalled();
  });
});

describe('SessionsScreen', () => {
  test('displays sessions when data is loaded', async () => {
    mockedUseSessions.mockReturnValue({
      data: sessions,
      isLoading: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    } as unknown as ReturnType<typeof useSessions>);

    const { getByText } = await render(<SessionsScreen />);

    expect(getByText(sessions[0].subject)).toBeTruthy();
  }, 15000);

  test('displays an error message when loading fails', async () => {
    mockedUseSessions.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Unable to connect to server'),
      refetch: jest.fn(),
      isRefetching: false,
    } as unknown as ReturnType<typeof useSessions>);

    const { getByText } = await render(<SessionsScreen />);

    expect(getByText('Unable to connect to server')).toBeTruthy();
    expect(getByText('Tap to retry')).toBeTruthy();
  }, 15000);
});
