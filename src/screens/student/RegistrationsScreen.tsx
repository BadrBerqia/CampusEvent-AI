import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getUserRegistrations, cancelRegistration } from '../../database/registrations';
import { getEventById } from '../../database/events';
import { Event } from '../../types';
import { COLORS, CATEGORY_COLORS, RADIUS, SHADOW } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Props { navigation: any }

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function RegistrationsScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [registeredEvents, setRegisteredEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!user) return;
    setLoading(true);
    const regs = getUserRegistrations(user.id);
    const events: Event[] = [];
    for (const reg of regs) {
      const e = getEventById(reg.eventId);
      if (e) events.push(e);
    }
    // Sort by date ascending
    events.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
    setRegisteredEvents(events);
    setLoading(false);
  }, [user]);

  useFocusEffect(load);

  const handleCancel = (event: Event) => {
    if (!user) return;
    Alert.alert(
      'Annuler l\'inscription',
      `Voulez-vous annuler votre inscription à "${event.title}" ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: () => {
            cancelRegistration(event.id, user.id);
            load();
          },
        },
      ]
    );
  };

  const upcoming = registeredEvents.filter(e => new Date(e.startDateTime) >= new Date());
  const past = registeredEvents.filter(e => new Date(e.startDateTime) < new Date());

  const renderEvent = ({ item, isPast }: { item: Event; isPast: boolean }) => {
    const catColor = CATEGORY_COLORS[item.category] ?? COLORS.subtext;
    return (
      <TouchableOpacity
        style={[styles.card, isPast && styles.pastCard]}
        onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '22' }]}>
            <Text style={[styles.catText, { color: catColor }]}>{item.category}</Text>
          </View>
          {isPast ? (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>⏰ Terminé</Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, styles.confirmedBadge]}>
              <Text style={[styles.statusText, styles.confirmedText]}>✓ Confirmé</Text>
            </View>
          )}
        </View>

        <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.eventDate}>📅 {formatDate(item.startDateTime)}</Text>
        <Text style={styles.eventLocation} numberOfLines={1}>📍 {item.locationName}</Text>

        {!isPast && (
          <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item)}>
            <Text style={styles.cancelBtnText}>Annuler l'inscription</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const allItems = [
    ...(upcoming.length > 0 ? [{ type: 'header', label: `À venir (${upcoming.length})` }, ...upcoming.map(e => ({ type: 'event', event: e, isPast: false }))] : []),
    ...(past.length > 0 ? [{ type: 'header', label: `Passés (${past.length})` }, ...past.map(e => ({ type: 'event', event: e, isPast: true }))] : []),
  ] as any[];

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.screenTitle}>Mes Inscriptions</Text>
        <Text style={styles.screenSubtitle}>
          {registeredEvents.length} inscription{registeredEvents.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.centered} color={COLORS.primary} size="large" />
      ) : registeredEvents.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Aucune inscription</Text>
          <Text style={styles.emptyText}>
            Inscrivez-vous à des événements depuis le catalogue ou les détails d'un événement.
          </Text>
        </View>
      ) : (
        <FlatList
          data={allItems}
          keyExtractor={(item, i) => item.type === 'header' ? `h-${i}` : item.event.id}
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return <Text style={styles.sectionHeader}>{item.label}</Text>;
            }
            return renderEvent({ item: item.event, isPast: item.isPast });
          }}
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
  list: { paddingBottom: 20, paddingTop: 4 },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.subtext,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 6,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 5,
    ...SHADOW,
  },
  pastCard: { opacity: 0.7 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.full },
  catText: { fontSize: 12, fontWeight: '600' },
  statusBadge: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  confirmedBadge: { backgroundColor: COLORS.secondary + '22' },
  statusText: { fontSize: 11, fontWeight: '600', color: COLORS.subtext },
  confirmedText: { color: COLORS.secondary },
  eventTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 6, lineHeight: 21 },
  eventDate: { fontSize: 13, color: COLORS.subtext, marginBottom: 3 },
  eventLocation: { fontSize: 13, color: COLORS.subtext, marginBottom: 8 },
  cancelBtn: {
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger + '44',
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginTop: 4,
  },
  cancelBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.danger },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyText: { fontSize: 14, color: COLORS.subtext, textAlign: 'center', lineHeight: 20 },
});
