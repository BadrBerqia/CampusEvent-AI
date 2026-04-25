import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllEvents } from '../../database/events';
import { isFavorite, addFavorite, removeFavorite } from '../../database/favorites';
import { Event, EventCategory } from '../../types';
import { EventCard } from '../../components/EventCard';
import { COLORS, RADIUS, SHADOW, CATEGORY_COLORS } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

const CATEGORIES: EventCategory[] = ['Talk', 'Workshop', 'Club', 'Exam', 'Other'];
type Period = 'all' | 'upcoming' | 'past';

interface Props {
  navigation: any;
}

export function EventCatalogScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | null>(null);
  const [period, setPeriod] = useState<Period>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const all = getAllEvents();
    setEvents(all);

    if (user) {
      const favSet = new Set(
        all.filter(e => isFavorite(e.id, user.id)).map(e => e.id)
      );
      setFavorites(favSet);
    }
    setLoading(false);
  }, [user]);

  useFocusEffect(load);

  const toggleFavorite = (event: Event) => {
    if (!user) return;
    if (favorites.has(event.id)) {
      removeFavorite(event.id, user.id);
      setFavorites(prev => { const s = new Set(prev); s.delete(event.id); return s; });
    } else {
      addFavorite(event.id, user.id);
      setFavorites(prev => new Set([...prev, event.id]));
    }
  };

  const now = new Date();
  const filtered = events.filter(e => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = !selectedCategory || e.category === selectedCategory;
    const isPast = new Date(e.startDateTime) < now;
    const matchPeriod =
      period === 'all' ||
      (period === 'upcoming' && !isPast) ||
      (period === 'past' && isPast);
    return matchSearch && matchCat && matchPeriod;
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.screenTitle}>Catalogue</Text>
        <Text style={styles.screenSubtitle}>{filtered.length} événement{filtered.length !== 1 ? 's' : ''}</Text>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher par titre..."
          placeholderTextColor={COLORS.disabled}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Period filter */}
      <View style={styles.periodRow}>
        {([['all', 'Tous'], ['upcoming', 'À venir'], ['past', 'Passés']] as [Period, string][]).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.periodChip, period === key && styles.periodChipActive]}
            onPress={() => setPeriod(key)}
          >
            <Text style={[styles.periodChipText, period === key && styles.periodChipTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Category chips */}
      <View style={styles.catRow}>
        <TouchableOpacity
          style={[styles.catChip, !selectedCategory && styles.catChipSelected]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.catChipText, !selectedCategory && styles.catChipTextSelected]}>
            Toutes
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map(cat => {
          const color = CATEGORY_COLORS[cat];
          const selected = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, { borderColor: color }, selected && { backgroundColor: color }]}
              onPress={() => setSelectedCategory(selected ? null : cat)}
            >
              <Text style={[styles.catChipText, { color: selected ? '#fff' : color }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator style={styles.centered} color={COLORS.primary} size="large" />
      ) : filtered.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🗓️</Text>
          <Text style={styles.emptyTitle}>Aucun événement</Text>
          <Text style={styles.emptyText}>
            Essayez de modifier vos filtres ou d'utiliser l'assistant IA pour une recherche sémantique.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <EventCard
              event={item}
              onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
              isFavorite={favorites.has(item.id)}
              onToggleFavorite={() => toggleFavorite(item)}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
  },
  screenTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  screenSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    ...SHADOW,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: { flex: 1, height: 42, fontSize: 14, color: COLORS.text },
  clearIcon: { fontSize: 14, color: COLORS.subtext, padding: 4 },
  periodRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  periodChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  periodChipText: { fontSize: 13, fontWeight: '600', color: COLORS.subtext },
  periodChipTextActive: { color: '#fff' },
  catRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    flexWrap: 'nowrap',
    marginBottom: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  catChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catChipText: { fontSize: 12, fontWeight: '600', color: COLORS.subtext },
  catChipTextSelected: { color: '#fff' },
  list: { paddingBottom: 20, paddingTop: 4 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyText: { fontSize: 14, color: COLORS.subtext, textAlign: 'center', lineHeight: 20 },
});
