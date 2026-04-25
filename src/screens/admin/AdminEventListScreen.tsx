import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, TextInput, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllEvents, deleteEvent } from '../../database/events';
import { Event } from '../../types';
import { COLORS, CATEGORY_COLORS, RADIUS, SHADOW } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
  navigation: any;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function AdminEventListScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const all = getAllEvents();
    setEvents(all);
    setLoading(false);
  }, []);

  useFocusEffect(load);

  const confirmDelete = (event: Event) => {
    Alert.alert(
      'Supprimer cet événement',
      `"${event.title}" sera supprimé définitivement, ainsi que toutes les inscriptions et favoris associés.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deleteEvent(event.id);
            load();
          },
        },
      ]
    );
  };

  const filtered = events.filter(e =>
    e.title.toLowerCase().includes(search.toLowerCase())
  );

  const renderEvent = ({ item }: { item: Event }) => {
    const isPast = new Date(item.startDateTime) < new Date();
    const catColor = CATEGORY_COLORS[item.category] ?? COLORS.subtext;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '22' }]}>
            <Text style={[styles.catText, { color: catColor }]}>{item.category}</Text>
          </View>
          {isPast && <Text style={styles.pastLabel}>Passé</Text>}
        </View>
        <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.eventDate}>📅 {formatDate(item.startDateTime)}</Text>
        <Text style={styles.eventLocation} numberOfLines={1}>📍 {item.locationName}</Text>
        {item.capacity != null && (
          <Text style={styles.eventCapacity}>
            👥 {item.registeredCount}/{item.capacity} inscrits
          </Text>
        )}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('EventForm', { event: item })}
          >
            <Text style={styles.editBtnText}>✏️ Modifier</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => confirmDelete(item)}
          >
            <Text style={styles.deleteBtnText}>🗑️ Supprimer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.screenTitle}>Gestion des Événements</Text>
          <Text style={styles.screenSubtitle}>{events.length} événement{events.length !== 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [{ text: 'Annuler', style: 'cancel' }, { text: 'Déconnexion', style: 'destructive', onPress: logout }])}>
          <Text style={styles.logoutIcon}>↩️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un événement..."
            placeholderTextColor={COLORS.disabled}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => navigation.navigate('EventForm', { event: null })}
        >
          <Text style={styles.createBtnText}>+ Créer</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.centered} color={COLORS.primary} size="large" />
      ) : filtered.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>
            {search ? 'Aucun résultat' : 'Aucun événement'}
          </Text>
          <Text style={styles.emptyText}>
            {search ? 'Essayez un autre terme de recherche.' : 'Créez votre premier événement.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
  },
  screenTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  screenSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  logoutBtn: { padding: 8 },
  logoutIcon: { fontSize: 22 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    ...SHADOW,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: { flex: 1, height: 42, fontSize: 14, color: COLORS.text },
  createBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    ...SHADOW,
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  list: { paddingBottom: 20 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    ...SHADOW,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.full },
  catText: { fontSize: 12, fontWeight: '600' },
  pastLabel: { fontSize: 11, color: COLORS.subtext, fontStyle: 'italic' },
  eventTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 6, lineHeight: 21 },
  eventDate: { fontSize: 13, color: COLORS.subtext, marginBottom: 3 },
  eventLocation: { fontSize: 13, color: COLORS.subtext, marginBottom: 3 },
  eventCapacity: { fontSize: 13, color: COLORS.subtext, marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  editBtn: {
    flex: 1,
    backgroundColor: COLORS.primaryLight + '18',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  editBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.primaryLight },
  deleteBtn: {
    flex: 1,
    backgroundColor: COLORS.danger + '18',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  deleteBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.danger },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyText: { fontSize: 14, color: COLORS.subtext, textAlign: 'center' },
});
