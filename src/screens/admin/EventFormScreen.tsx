import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Platform,
} from 'react-native';
import { createEvent, updateEvent } from '../../database/events';
import { Event, EventCategory } from '../../types';
import { COLORS, CATEGORY_COLORS, RADIUS, SHADOW } from '../../components/theme';

const CATEGORIES: EventCategory[] = ['Talk', 'Workshop', 'Club', 'Exam', 'Other'];

interface Props {
  navigation: any;
  route: { params: { event: Event | null } };
}

function toLocalDateTimeString(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseDateTime(str: string): string | null {
  const trimmed = str.trim();
  if (!trimmed) return null;
  // Accept YYYY-MM-DD HH:MM or YYYY-MM-DDTHH:MM
  const normalized = trimmed.replace(' ', 'T');
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function EventFormScreen({ navigation, route }: Props) {
  const existing = route.params?.event ?? null;
  const isEdit = existing !== null;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<EventCategory>(existing?.category ?? 'Talk');
  const [startDateTime, setStartDateTime] = useState(toLocalDateTimeString(existing?.startDateTime));
  const [endDateTime, setEndDateTime] = useState(toLocalDateTimeString(existing?.endDateTime));
  const [locationName, setLocationName] = useState(existing?.locationName ?? '');
  const [locationAddress, setLocationAddress] = useState(existing?.locationAddress ?? '');
  const [organizerName, setOrganizerName] = useState(existing?.organizerName ?? '');
  const [capacityStr, setCapacityStr] = useState(existing?.capacity?.toString() ?? '');
  const [tagsStr, setTagsStr] = useState(existing?.tags?.join(', ') ?? '');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) newErrors.title = 'Le titre est requis.';
    if (!description.trim()) newErrors.description = 'La description est requise.';
    if (!startDateTime.trim()) newErrors.startDateTime = 'La date de début est requise.';
    if (!locationName.trim()) newErrors.locationName = 'Le lieu est requis.';

    const parsedStart = parseDateTime(startDateTime);
    if (startDateTime.trim() && !parsedStart) {
      newErrors.startDateTime = 'Format invalide. Ex: 2025-05-15 10:00';
    }

    if (endDateTime.trim()) {
      const parsedEnd = parseDateTime(endDateTime);
      if (!parsedEnd) {
        newErrors.endDateTime = 'Format invalide. Ex: 2025-05-15 12:00';
      } else if (parsedStart && new Date(parsedEnd) <= new Date(parsedStart)) {
        newErrors.endDateTime = 'La date de fin doit être postérieure à la date de début.';
      }
    }

    if (capacityStr.trim()) {
      const cap = parseInt(capacityStr, 10);
      if (isNaN(cap) || cap <= 0) {
        newErrors.capacity = 'La capacité doit être un entier positif.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    setSaving(true);

    const parsedStart = parseDateTime(startDateTime)!;
    const parsedEnd = endDateTime.trim() ? parseDateTime(endDateTime) ?? undefined : undefined;
    const capacity = capacityStr.trim() ? parseInt(capacityStr, 10) : undefined;
    const tags = tagsStr.trim()
      ? tagsStr.split(',').map(t => t.trim()).filter(Boolean)
      : undefined;

    try {
      if (isEdit) {
        updateEvent(existing!.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          startDateTime: parsedStart,
          endDateTime: parsedEnd,
          locationName: locationName.trim(),
          locationAddress: locationAddress.trim() || undefined,
          organizerName: organizerName.trim(),
          capacity,
          tags,
        });
        Alert.alert('Succès', 'Événement modifié avec succès.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        createEvent({
          title: title.trim(),
          description: description.trim(),
          category,
          startDateTime: parsedStart,
          endDateTime: parsedEnd,
          locationName: locationName.trim(),
          locationAddress: locationAddress.trim() || undefined,
          organizerName: organizerName.trim(),
          capacity,
          tags,
        });
        Alert.alert('Succès', 'Événement créé avec succès.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'événement.');
    } finally {
      setSaving(false);
    }
  };

  const Field = ({
    label, value, onChangeText, placeholder, multiline, error, required, keyboardType,
  }: {
    label: string; value: string; onChangeText: (v: string) => void;
    placeholder?: string; multiline?: boolean; error?: string;
    required?: boolean; keyboardType?: any;
  }) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}{required && <Text style={styles.required}> *</Text>}
      </Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.disabled}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>
          {isEdit ? 'Modifier l\'événement' : 'Créer un événement'}
        </Text>
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? '...' : 'Sauvegarder'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
        <Field
          label="Titre" value={title} onChangeText={setTitle}
          placeholder="Titre de l'événement" required error={errors.title}
        />
        <Field
          label="Description" value={description} onChangeText={setDescription}
          placeholder="Décrivez l'événement..." required multiline error={errors.description}
        />

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Catégorie <Text style={styles.required}>*</Text></Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map(cat => {
              const color = CATEGORY_COLORS[cat];
              const selected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catChip,
                    { borderColor: color },
                    selected && { backgroundColor: color },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catChipText, { color: selected ? '#fff' : color }]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Field
          label="Date et heure de début" value={startDateTime} onChangeText={setStartDateTime}
          placeholder="YYYY-MM-DD HH:MM (ex: 2025-05-15 10:00)" required error={errors.startDateTime}
        />
        <Field
          label="Date et heure de fin" value={endDateTime} onChangeText={setEndDateTime}
          placeholder="YYYY-MM-DD HH:MM (optionnel)" error={errors.endDateTime}
        />
        <Field
          label="Lieu" value={locationName} onChangeText={setLocationName}
          placeholder="Salle, amphithéâtre..." required error={errors.locationName}
        />
        <Field
          label="Adresse du lieu" value={locationAddress} onChangeText={setLocationAddress}
          placeholder="Bâtiment, étage... (optionnel)"
        />
        <Field
          label="Organisateur" value={organizerName} onChangeText={setOrganizerName}
          placeholder="Club, département..."
        />
        <Field
          label="Capacité maximale" value={capacityStr} onChangeText={setCapacityStr}
          placeholder="Nombre de places (optionnel)" keyboardType="numeric" error={errors.capacity}
        />
        <Field
          label="Tags" value={tagsStr} onChangeText={setTagsStr}
          placeholder="python, IA, networking... (séparés par des virgules)"
        />

        <View style={{ height: 40 }} />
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
  screenTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#fff' },
  saveBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  form: { padding: 16 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  required: { color: COLORS.danger },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  multiline: { minHeight: 100, paddingTop: 12 },
  inputError: { borderColor: COLORS.danger },
  errorText: { fontSize: 12, color: COLORS.danger, marginTop: 4 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  catChipText: { fontSize: 13, fontWeight: '600' },
});
