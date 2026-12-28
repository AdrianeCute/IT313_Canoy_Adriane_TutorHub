
import { useCallback, useMemo } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
  StatusBar,
} from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';

import SessionCard from '../components/SessionCard';
import { useSessions } from '../hooks/useSessions';
import { useAuth } from '../context/AuthContext';
import { getBookedSessions } from '../services/bookingService';
import { filterSessions } from '../utils/filterSessions';
import { hasConflict } from '../utils/hasConflict';
import { useFilterStore } from '../store/useFilterStore';
import type { Category, TutorSession } from '../types/tutoring';
import type { RootStackParamList } from '../navigation/RootNavigator';

type SessionsNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'MainTabs'
>;

const categories: Array<Category | 'All'> = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

export default function SessionsScreen() {
  const navigation = useNavigation<SessionsNavigationProp>();
  const { session: authSession } = useAuth();
  const userId = authSession?.user?.id;

  const search = useFilterStore((state) => state.search);
  const category = useFilterStore((state) => state.category);
  const setSearch = useFilterStore((state) => state.setSearch);
  const setCategory = useFilterStore((state) => state.setCategory);

  const {
    data: sessions = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useSessions();

  const {
    data: bookedSessions = [],
  } = useQuery({
    queryKey: ['bookedSessions', userId],
    queryFn: () => getBookedSessions(userId!),
    enabled: !!userId,
  });

  const filteredSessions = useMemo(
    () => filterSessions(sessions, search, category),
    [sessions, search, category]
  );

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleCategoryChange = useCallback(
    (item: Category | 'All') => {
      setCategory(item === 'All' ? '' : item);
    },
    [setCategory]
  );

  const handleSessionPress = useCallback(
    (session: TutorSession) => {
      navigation.navigate('SessionDetails', { session });
    },
    [navigation]
  );

  const renderSession = useCallback(
    ({ item }: ListRenderItemInfo<TutorSession>) => {
      const otherBookings = bookedSessions.filter(
        (bookedSession) => bookedSession.id !== item.id
      );

      const conflict = hasConflict(item, otherBookings) !== null;

      return (
        <SessionCard
          session={item}
          booked={false}
          conflict={conflict}
          onPress={handleSessionPress}
        />
      );
    },
    [handleSessionPress, bookedSessions]
  );

  const keyExtractor = useCallback(
    (item: TutorSession) => item.id.toString(),
    []
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>
          LEARN SOMETHING NEW
        </Text>

        <Text style={styles.title}>
          TutorHub Sessions
        </Text>

        <Text style={styles.headerDescription}>
          Find the right tutor for your learning journey.
        </Text>

        <View style={styles.countBadge}>
          <Text style={styles.count}>
            {filteredSessions.length} sessions available
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search subject or tutor..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <Text style={styles.sectionTitle}>
          Browse Categories
        </Text>

        <View style={styles.categoryContainer}>
          {categories.map((item) => {
            const selected =
              category === item ||
              (item === 'All' && category === '');

            return (
              <Pressable
                key={item}
                onPress={() => handleCategoryChange(item)}
                style={[
                  styles.categoryButton,
                  selected && styles.selectedCategory,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selected && styles.selectedCategoryText,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sessionHeading}>
          <Text style={styles.sectionTitle}>
            Available Sessions
          </Text>

          <Text style={styles.sessionCount}>
            {filteredSessions.length} found
          </Text>
        </View>

        {isLoading ? (
          <Text style={styles.emptyText}>
            Loading sessions...
          </Text>
        ) : isError ? (
          <View>
            <Text style={styles.emptyText}>
              {error instanceof Error
                ? error.message
                : 'Unable to load sessions.'}
            </Text>

            <Pressable
              onPress={handleRetry}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>
                Tap to retry
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={filteredSessions}
            keyExtractor={keyExtractor}
            renderItem={renderSession}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                No sessions match your search.
              </Text>
            }
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={handleRefresh}
                tintColor="#5B348A"
              />
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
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
    paddingTop: 25,
    paddingHorizontal: 20,
    paddingBottom: 25,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerSubtitle: {
    color: '#D8C8ED',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerDescription: {
    color: '#E6DCEF',
    fontSize: 13,
    marginTop: 7,
  },
  countBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#5B3A7C',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 17,
  },
  count: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingTop: 18,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E9E3F0',
    marginBottom: 20,
  },
  searchIcon: {
    fontSize: 25,
    color: '#76549A',
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14,
    color: '#292033',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#30213F',
    marginHorizontal: 16,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginTop: 10,
    marginBottom: 15,
  },
  categoryButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#EEE8F5',
    margin: 4,
  },
  selectedCategory: {
    backgroundColor: '#5B348A',
  },
  categoryText: {
    fontSize: 12,
    color: '#59476B',
    fontWeight: '600',
  },
  selectedCategoryText: {
    color: '#FFFFFF',
  },
  sessionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sessionCount: {
    fontSize: 12,
    color: '#887B96',
    marginRight: 16,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 25,
  },
  emptyText: {
    textAlign: 'center',
    color: '#776B82',
    marginTop: 35,
    fontSize: 14,
    marginHorizontal: 16,
  },
  retryButton: {
    alignSelf: 'center',
    backgroundColor: '#5B348A',
    paddingHorizontal: 25,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 15,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
