import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getUserFavorites, removeFavorite } from '../../database/favorites';
import { getEventById } from '../../database/events';
import { Event } from '../../types';
import { EventCard } from '../../components/EventCard';
import { COLORS, RADIUS } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Props { navigation: any }

export function FavoritesScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [favoriteEvents, setFavoriteEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!user) return;
    setLoading(true);
    const favs = getUserFavorites(user.id);
    const events: Event[] = [];
    for (const fav of favs) {
      const e = getEventById(fav.eventId);
      if (e) events.push(e);
    }
    setFavoriteEvents(events);
    setLoading(false);
  }, [user]);

  useFocusEffect(load);

  const handleToggleFavorite = (event: Event) => {
    if (!user) return;
    removeFavorite(event.id, user.id);
    setFavoriteEvents(prev => prev.filter(e => e.id !== event.id));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.screenTitle}>Mes Favoris</Text>
        <Text style={styles.screenSubtitle}>
          {favoriteEvents.length} événement{favoriteEvents.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.centered} color={COLORS.primary} size="large" />
      ) : favoriteEvents.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🤍</Text>
          <Text style={styles.emptyTitle}>Aucun favori</Text>
          <Text style={styles.emptyText}>
            Parcourez le catalogue et appuyez sur le cœur pour ajouter des favoris.
          </Text>
        </View>
      ) : (
        <FlatList
          data={favoriteEvents}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <EventCard
              event={item}
              onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
              isFavorite={true}
              onToggleFavorite={() => handleToggleFavorite(item)}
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
  list: { paddingBottom: 20, paddingTop: 8 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyText: { fontSize: 14, color: COLORS.subtext, textAlign: 'center', lineHeight: 20 },
});
