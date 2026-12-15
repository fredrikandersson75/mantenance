import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MaintenanceCaseModal } from '@/components/maintenance-case-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  formatCaseDate,
  getMaintenanceCasesUrl,
  matchesSearch,
  type MaintenanceCase,
} from '@/lib/maintenance-api';

function sortByDate(items: MaintenanceCase[]) {
  return [...items].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export default function HomeScreen() {
  const theme = useTheme();
  const [cases, setCases] = useState<MaintenanceCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCase, setSelectedCase] = useState<MaintenanceCase | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');

  const filteredCases = cases.filter((item) => matchesSearch(item, search));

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
            CHARGE AMPS
          </ThemedText>
        </ThemedView>

        <ThemedText type="code" style={styles.code}>
          Maintenance Issues
        </ThemedText>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Filtrera på namn, datum, adress eller beskrivning"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Filtrera ärenden"
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          style={[
            styles.searchInput,
            { color: theme.text, backgroundColor: theme.backgroundElement },
          ]}
        />

        {loading ? (
          <ActivityIndicator style={styles.status} />
        ) : error ? (
          <ThemedText style={styles.status}>{error}</ThemedText>
        ) : (
          <FlatList
            data={filteredCases}
            keyExtractor={(item) => String(item.id)}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => void loadCases(true)} />
            }
            ListEmptyComponent={
              <ThemedText style={styles.status}>
                {cases.length === 0 ? 'No maintenance issues.' : 'Inga ärenden matchar sökningen.'}
              </ThemedText>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setCreating(false);
                  setSelectedCase(item);
                }}
                style={({ pressed }) => [pressed && styles.cardPressed]}>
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
              </Pressable>
            )}
          />
        )}

        <Pressable
          accessibilityRole="button"
          style={[styles.createButton, { backgroundColor: theme.text }]}
          onPress={() => {
            setSelectedCase(null);
            setCreating(true);
          }}>
          <ThemedText type="smallBold" style={{ color: theme.background }}>
            Nytt ärende
          </ThemedText>
        </Pressable>

        <MaintenanceCaseModal
          maintenanceCase={selectedCase}
          creating={creating}
          onClose={() => {
            setSelectedCase(null);
            setCreating(false);
          }}
          onSaved={(saved) => {
            setCases((current) =>
              sortByDate(
                current.some((item) => item.id === saved.id)
                  ? current.map((item) => (item.id === saved.id ? saved : item))
                  : [...current, saved],
              ),
            );
            setSelectedCase(null);
            setCreating(false);
          }}
          onDeleted={(id) => {
            setCases((current) => current.filter((item) => item.id !== id));
            setSelectedCase(null);
            setCreating(false);
          }}
        />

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
  searchInput: {
    alignSelf: 'stretch',
    minHeight: 44,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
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
  cardPressed: {
    opacity: 0.7,
  },
  createButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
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
