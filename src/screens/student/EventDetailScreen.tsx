import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getEventById } from '../../database/events';
import { isRegistered, registerForEvent, cancelRegistration } from '../../database/registrations';
import { isFavorite, addFavorite, removeFavorite } from '../../database/favorites';
import { Event } from '../../types';
import { COLORS, CATEGORY_COLORS, RADIUS, SHADOW } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
  navigation: any;
  route: { params: { eventId: string } };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function EventDetailScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const { eventId } = route.params;

  const [event, setEvent] = useState<Event | null>(null);
  const [registered, setRegistered] = useState(false);
  const [favorite, setFavorite] = useState(false);

  const load = useCallback(() => {
    const e = getEventById(eventId);
    setEvent(e);
    if (e && user) {
      setRegistered(isRegistered(e.id, user.id));
      setFavorite(isFavorite(e.id, user.id));
    }
  }, [eventId, user]);

  useFocusEffect(load);

  if (!event) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFoundText}>Événement introuvable.</Text>
      </View>
    );
  }

  const isPast = new Date(event.startDateTime) < new Date();
  const isFull = event.capacity != null && event.registeredCount >= event.capacity;
  const catColor = CATEGORY_COLORS[event.category] ?? COLORS.subtext;

  const handleRegister = () => {
    if (!user) return;
    if (isPast) { Alert.alert('Action impossible', 'Cet événement est déjà passé.'); return; }
    if (isFull && !registered) { Alert.alert('Complet', 'Plus de places disponibles.'); return; }

    if (registered) {
      Alert.alert(
        'Annuler l\'inscription',
        'Voulez-vous annuler votre inscription à cet événement ?',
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
    } else {
      registerForEvent(event.id, user.id);
      load();
      Alert.alert('Inscription confirmée !', `Vous êtes inscrit à "${event.title}".`);
    }
  };

  const handleFavorite = () => {
    if (!user) return;
    if (favorite) {
      removeFavorite(event.id, user.id);
    } else {
      addFavorite(event.id, user.id);
    }
    setFavorite(!favorite);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Détails</Text>
        <TouchableOpacity onPress={handleFavorite} style={styles.favBtn}>
          <Text style={styles.favIcon}>{favorite ? '❤️' : '🤍'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Category + status badges */}
        <View style={styles.badgeRow}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '22' }]}>
            <Text style={[styles.catText, { color: catColor }]}>{event.category}</Text>
          </View>
          {isPast && <View style={styles.pastBadge}><Text style={styles.pastText}>Terminé</Text></View>}
          {isFull && !isPast && <View style={styles.fullBadge}><Text style={styles.fullText}>Complet</Text></View>}
        </View>

        <Text style={styles.title}>{event.title}</Text>

        {/* Info cards */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📅</Text>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Date et heure</Text>
              <Text style={styles.infoValue}>{formatDate(event.startDateTime)}</Text>
              {event.endDateTime && (
                <Text style={styles.infoSubValue}>→ {formatTime(event.endDateTime)}</Text>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📍</Text>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Lieu</Text>
              <Text style={styles.infoValue}>{event.locationName}</Text>
              {event.locationAddress && (
                <Text style={styles.infoSubValue}>{event.locationAddress}</Text>
              )}
            </View>
          </View>

          {event.organizerName ? (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>👤</Text>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Organisateur</Text>
                  <Text style={styles.infoValue}>{event.organizerName}</Text>
                </View>
              </View>
            </>
          ) : null}

          {event.capacity != null && (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>👥</Text>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Inscriptions</Text>
                  <Text style={styles.infoValue}>
                    {event.registeredCount} / {event.capacity} places
                  </Text>
                  <View style={styles.capacityBar}>
                    <View
                      style={[
                        styles.capacityFill,
                        {
                          width: `${Math.min(100, (event.registeredCount / event.capacity) * 100)}%`,
                          backgroundColor: isFull ? COLORS.danger : COLORS.secondary,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        {/* Tags */}
        {event.tags && event.tags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tags</Text>
            <View style={styles.tagsRow}>
              {event.tags.map(tag => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Registration button */}
        <TouchableOpacity
          style={[
            styles.registerBtn,
            registered && styles.cancelBtn,
            (isPast || (isFull && !registered)) && styles.disabledBtn,
          ]}
          onPress={handleRegister}
          disabled={isPast || (isFull && !registered)}
        >
          <Text style={[styles.registerBtnText, registered && styles.cancelBtnText]}>
            {isPast
              ? '⏰ Événement passé'
              : registered
              ? '✓ Annuler mon inscription'
              : isFull
              ? '🚫 Complet'
              : '✅ S\'inscrire à cet événement'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
    gap: 8,
  },
  backBtn: { padding: 4 },
  backIcon: { fontSize: 22, color: '#fff' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#fff' },
  favBtn: { padding: 4 },
  favIcon: { fontSize: 22 },
  content: { padding: 16 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  catBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.full },
  catText: { fontSize: 13, fontWeight: '600' },
  pastBadge: { backgroundColor: '#94A3B8', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  pastText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  fullBadge: { backgroundColor: COLORS.danger + '22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  fullText: { color: COLORS.danger, fontSize: 12, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, lineHeight: 30, marginBottom: 16 },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 16,
    ...SHADOW,
  },
  infoRow: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  infoIcon: { fontSize: 20, width: 28 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: '600', color: COLORS.subtext, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  infoValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  infoSubValue: { fontSize: 13, color: COLORS.subtext, marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.border },
  capacityBar: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    marginTop: 8,
  },
  capacityFill: { height: '100%', borderRadius: RADIUS.full },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  description: { fontSize: 15, color: COLORS.text, lineHeight: 24 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    backgroundColor: COLORS.primaryLight + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  tagText: { fontSize: 13, color: COLORS.primaryLight },
  registerBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelBtn: { backgroundColor: COLORS.danger + '18', borderWidth: 1.5, borderColor: COLORS.danger },
  disabledBtn: { backgroundColor: COLORS.disabled, opacity: 0.7 },
  registerBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cancelBtnText: { color: COLORS.danger },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFoundText: { fontSize: 16, color: COLORS.subtext },
});
