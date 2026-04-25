import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Event } from '../types';
import { COLORS, CATEGORY_COLORS, RADIUS, SHADOW } from './theme';

interface Props {
  event: Event;
  onPress: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  showActions?: boolean;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function EventCard({ event, onPress, isFavorite, onToggleFavorite, showActions = true }: Props) {
  const categoryColor = CATEGORY_COLORS[event.category] ?? COLORS.subtext;
  const isPast = new Date(event.startDateTime) < new Date();
  const isFull = event.capacity != null && event.registeredCount >= event.capacity;

  return (
    <TouchableOpacity style={[styles.card, isPast && styles.pastCard]} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <View style={[styles.categoryBadge, { backgroundColor: categoryColor + '22' }]}>
          <Text style={[styles.categoryText, { color: categoryColor }]}>{event.category}</Text>
        </View>
        <View style={styles.headerRight}>
          {isPast && <View style={styles.pastBadge}><Text style={styles.pastText}>Terminé</Text></View>}
          {isFull && !isPast && <View style={styles.fullBadge}><Text style={styles.fullText}>Complet</Text></View>}
          {showActions && onToggleFavorite && (
            <TouchableOpacity onPress={onToggleFavorite} style={styles.favBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.favIcon}>{isFavorite ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>{event.title}</Text>

      <View style={styles.metaRow}>
        <Text style={styles.metaIcon}>📅</Text>
        <Text style={styles.metaText}>{formatDate(event.startDateTime)}</Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaIcon}>📍</Text>
        <Text style={styles.metaText} numberOfLines={1}>{event.locationName}</Text>
      </View>

      {event.organizerName ? (
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>👤</Text>
          <Text style={styles.metaText} numberOfLines={1}>{event.organizerName}</Text>
        </View>
      ) : null}

      {event.capacity != null && (
        <View style={styles.capacityRow}>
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
          <Text style={styles.capacityText}>
            {event.registeredCount}/{event.capacity} inscrits
          </Text>
        </View>
      )}

      {event.tags && event.tags.length > 0 && (
        <View style={styles.tagsRow}>
          {event.tags.slice(0, 3).map(tag => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>#{tag}</Text>
            </View>
          ))}
          {event.tags.length > 3 && (
            <Text style={styles.moreTagsText}>+{event.tags.length - 3}</Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    ...SHADOW,
  },
  pastCard: {
    opacity: 0.7,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pastBadge: {
    backgroundColor: '#94A3B8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  pastText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  fullBadge: {
    backgroundColor: COLORS.danger + '22',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  fullText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '600',
  },
  favBtn: {
    padding: 2,
  },
  favIcon: {
    fontSize: 18,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  metaIcon: {
    fontSize: 13,
    width: 18,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.subtext,
    flex: 1,
  },
  capacityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  capacityBar: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  capacityFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  capacityText: {
    fontSize: 11,
    color: COLORS.subtext,
    minWidth: 80,
    textAlign: 'right',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  tag: {
    backgroundColor: COLORS.primaryLight + '15',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  tagText: {
    fontSize: 11,
    color: COLORS.primaryLight,
  },
  moreTagsText: {
    fontSize: 11,
    color: COLORS.subtext,
    alignSelf: 'center',
  },
});
