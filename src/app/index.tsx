import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

const MAINTENANCE_CASES_PATH = '/api/maintenance-cases?sort=date&order=asc';
const API_PORT = 5034;

function getMaintenanceCasesUrl() {
  if (Platform.OS === 'web') {
    return MAINTENANCE_CASES_PATH;
  }

  const devServerHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const apiHost = devServerHost ? devServerHost : 'localhost';
  return `http://${apiHost}:${API_PORT}${MAINTENANCE_CASES_PATH}`;
}

type MaintenanceCase = {
  id: number;
  name: string;
  date: string;
  description: string;
  address: string;
};

function formatCaseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('sv-SE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function HomeScreen() {
  const [cases, setCases] = useState<MaintenanceCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCases = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(getMaintenanceCasesUrl());
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = (await response.json()) as MaintenanceCase[];
      setCases(data);
    } catch {
      setError('Could not load maintenance issues.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <Image style={styles.glow} source={require('@/assets/images/Aura2.png')} />
          <ThemedText type="title" style={styles.title}>
            CHARGE AMPS Maintenance
          </ThemedText>
        </ThemedView>

        <ThemedText type="code" style={styles.code}>
          Maintenance Issues
        </ThemedText>

        {loading ? (
          <ActivityIndicator style={styles.status} />
        ) : error ? (
          <ThemedText style={styles.status}>{error}</ThemedText>
        ) : (
          <FlatList
            data={cases}
            keyExtractor={(item) => String(item.id)}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => void loadCases(true)} />
            }
            ListEmptyComponent={
              <ThemedText style={styles.status}>No maintenance issues.</ThemedText>
            }
            renderItem={({ item }) => (
              <ThemedView type="backgroundElement" style={styles.card}>
                <ThemedText type="smallBold">{item.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatCaseDate(item.date)}
                </ThemedText>
                <ThemedText type="small">{item.address}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {item.description}
                </ThemedText>
              </ThemedView>
            )}
          />
        )}

        {Platform.OS === 'web' && <WebBadge />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 36,
  },
  code: {
    textTransform: 'uppercase',
    alignSelf: 'flex-start',
  },
  list: {
    alignSelf: 'stretch',
    flex: 1,
  },
  listContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  card: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.four,
  },
  status: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  glow: {
    width: 96,
    height: 96,
  },
});
