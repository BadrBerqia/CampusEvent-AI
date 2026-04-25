import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Modal,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllEvents, getUpcomingEvents, getWeekEvents } from '../../database/events';
import { getUserFavorites } from '../../database/favorites';
import { getUserRegistrations } from '../../database/registrations';
import { getEventById } from '../../database/events';
import { clearUserLLMCache } from '../../database/llmResults';
import { getSetting, setSetting } from '../../database/settings';
import {
  naturalLanguageSearch,
  getRecommendations,
  planWeek,
  answerCatalogQuestion,
} from '../../services/llm';
import { Event } from '../../types';
import { COLORS, RADIUS, SHADOW } from '../../components/theme';
import { useAuth } from '../../contexts/AuthContext';

type Tab = 'search' | 'recommendations' | 'planning' | 'qa';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'search', label: 'Recherche', icon: '🔍' },
  { key: 'recommendations', label: 'Pour moi', icon: '🎯' },
  { key: 'planning', label: 'Planning', icon: '🗓️' },
  { key: 'qa', label: 'Q&R', icon: '💬' },
];

interface SearchResult {
  eventId: string;
  title: string;
  justification: string;
}

interface PlanItem {
  eventId: string;
  title: string;
  startDateTime: string;
  endDateTime?: string;
  locationName: string;
  reason: string;
}

interface PlanResult {
  planning: PlanItem[];
  note?: string;
}

interface Props { navigation: any }

export function AssistantScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('search');
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState('');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [searchError, setSearchError] = useState('');

  // Recommendations state
  const [recommendations, setRecommendations] = useState<SearchResult[] | null>(null);
  const [recoError, setRecoError] = useState('');

  // Planning state
  const [planConstraints, setPlanConstraints] = useState('');
  const [planResult, setPlanResult] = useState<PlanResult | null>(null);
  const [planError, setPlanError] = useState('');

  // Q&A state
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState('');
  const [qaError, setQaError] = useState('');

  useFocusEffect(
    useCallback(() => {
      const stored = getSetting('api_key');
      if (stored) setApiKey(stored);
    }, [])
  );

  const saveApiKey = () => {
    const key = tempKey.trim();
    if (!key) { Alert.alert('Erreur', 'Veuillez entrer une clé API valide.'); return; }
    setSetting('api_key', key);
    setApiKey(key);
    setShowApiKeyModal(false);
    setTempKey('');
  };

  const parseJSON = <T,>(text: string): T | null => {
    try {
      // Try to extract JSON from the response (model may add extra text)
      const jsonMatch = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]) as T;
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  };

  // ── Search ──────────────────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setSearchError('');
    setSearchResults(null);
    try {
      const events = getAllEvents();
      const raw = await naturalLanguageSearch(searchQuery, events, user!.id);
      const results = parseJSON<SearchResult[]>(raw);
      if (!results) throw new Error('Réponse invalide de l\'assistant. Veuillez réessayer.');
      setSearchResults(results);
    } catch (e: any) {
      setSearchError(e.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const retrySearch = () => {
    if (user) clearUserLLMCache(user.id, 'search');
    handleSearch();
  };

  // ── Recommendations ─────────────────────────────────────────────────────────
  const handleRecommendations = async (useCache = true) => {
    if (!user) return;
    setLoading(true);
    setRecoError('');
    setRecommendations(null);
    try {
      const favs = getUserFavorites(user.id).map(f => getEventById(f.eventId)).filter(Boolean) as Event[];
      const regs = getUserRegistrations(user.id).map(r => getEventById(r.eventId)).filter(Boolean) as Event[];
      const upcoming = getUpcomingEvents();
      const raw = await getRecommendations({ favorites: favs, registrations: regs }, upcoming, user.id, useCache);
      const results = parseJSON<SearchResult[]>(raw);
      if (!results) throw new Error('Réponse invalide. Veuillez réessayer.');
      setRecommendations(results);
    } catch (e: any) {
      setRecoError(e.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const retryRecommendations = () => {
    if (user) clearUserLLMCache(user.id, 'recommendation');
    handleRecommendations(false);
  };

  // ── Planning ─────────────────────────────────────────────────────────────────
  const handlePlan = async () => {
    if (!planConstraints.trim()) return;
    setLoading(true);
    setPlanError('');
    setPlanResult(null);
    try {
      const weekEvts = getWeekEvents();
      const raw = await planWeek(planConstraints, weekEvts, user!.id);
      const result = parseJSON<PlanResult>(raw);
      if (!result || !Array.isArray(result.planning)) {
        throw new Error('Réponse invalide. Veuillez réessayer.');
      }
      setPlanResult(result);
    } catch (e: any) {
      setPlanError(e.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const retryPlan = () => {
    if (user) clearUserLLMCache(user.id, 'planning');
    handlePlan();
  };

  // ── Q&A ──────────────────────────────────────────────────────────────────────
  const handleQA = async () => {
    if (!qaQuestion.trim()) return;
    setLoading(true);
    setQaError('');
    setQaAnswer('');
    try {
      const events = getAllEvents();
      const answer = await answerCatalogQuestion(qaQuestion, events, user!.id);
      setQaAnswer(answer);
    } catch (e: any) {
      setQaError(e.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const retryQA = () => {
    if (user) clearUserLLMCache(user.id, 'qa');
    handleQA();
  };

  function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  }

  const ErrorBlock = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
    <View style={styles.errorBlock}>
      <Text style={styles.errorIcon}>⚠️</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <TouchableOpacity style={styles.retryBtn} onPress={onRetry} disabled={loading}>
        <Text style={styles.retryBtnText}>Réessayer</Text>
      </TouchableOpacity>
    </View>
  );

  const LoadingBlock = () => (
    <View style={styles.loadingBlock}>
      <ActivityIndicator color={COLORS.primary} size="large" />
      <Text style={styles.loadingText}>L'assistant analyse le catalogue...</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerBar}>
        <View style={styles.headerLeft}>
          <Text style={styles.screenTitle}>Assistant IA</Text>
          <Text style={styles.screenSubtitle}>Propulsé par Claude (Anthropic)</Text>
        </View>
        <TouchableOpacity
          style={[styles.apiKeyBtn, apiKey ? styles.apiKeyBtnSet : styles.apiKeyBtnUnset]}
          onPress={() => { setTempKey(apiKey); setShowApiKeyModal(true); }}
        >
          <Text style={styles.apiKeyBtnText}>{apiKey ? '🔑' : '⚙️'}</Text>
        </TouchableOpacity>
      </View>

      {/* Security warning */}
      <View style={styles.securityBanner}>
        <Text style={styles.securityText}>
          ⚠️ Ne soumettez pas de données personnelles ou sensibles à l'assistant.
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* ── SEARCH TAB ── */}
        {activeTab === 'search' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Recherche sémantique</Text>
            <Text style={styles.tabDesc}>
              Décrivez ce que vous cherchez en langage naturel. L'assistant trouve les événements pertinents même sans correspondance exacte.
            </Text>
            <View style={styles.examplesRow}>
              {['"quelque chose sur l\'IA"', '"atelier pratique le matin"', '"préparer un stage"'].map(ex => (
                <TouchableOpacity key={ex} style={styles.exampleChip} onPress={() => setSearchQuery(ex.replace(/"/g, ''))}>
                  <Text style={styles.exampleText}>{ex}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.queryInput}
                placeholder="Décrivez ce que vous cherchez..."
                placeholderTextColor={COLORS.disabled}
                value={searchQuery}
                onChangeText={setSearchQuery}
                multiline
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!searchQuery.trim() || loading) && styles.sendBtnDisabled]}
                onPress={handleSearch}
                disabled={!searchQuery.trim() || loading}
              >
                <Text style={styles.sendBtnText}>→</Text>
              </TouchableOpacity>
            </View>

            {loading && <LoadingBlock />}
            {searchError ? <ErrorBlock message={searchError} onRetry={retrySearch} /> : null}
            {searchResults !== null && !loading && (
              <View>
                {searchResults.length === 0 ? (
                  <View style={styles.emptyResult}>
                    <Text style={styles.emptyResultIcon}>🤷</Text>
                    <Text style={styles.emptyResultText}>
                      Aucun événement ne correspond à votre recherche. Essayez d'autres termes.
                    </Text>
                  </View>
                ) : (
                  searchResults.map(r => (
                    <TouchableOpacity
                      key={r.eventId}
                      style={styles.resultCard}
                      onPress={() => navigation.navigate('EventDetail', { eventId: r.eventId })}
                    >
                      <Text style={styles.resultTitle}>{r.title}</Text>
                      <Text style={styles.resultJustification}>💡 {r.justification}</Text>
                      <Text style={styles.resultLink}>Voir les détails →</Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}
          </View>
        )}

        {/* ── RECOMMENDATIONS TAB ── */}
        {activeTab === 'recommendations' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Recommandations personnalisées</Text>
            <Text style={styles.tabDesc}>
              Basées sur vos favoris et inscriptions, l'assistant suggère 3 événements à venir qui vous correspondent.
            </Text>
            <TouchableOpacity
              style={[styles.actionBtn, loading && styles.actionBtnDisabled]}
              onPress={() => handleRecommendations(true)}
              disabled={loading}
            >
              <Text style={styles.actionBtnText}>🎯 Obtenir mes recommandations</Text>
            </TouchableOpacity>

            {loading && <LoadingBlock />}
            {recoError ? <ErrorBlock message={recoError} onRetry={retryRecommendations} /> : null}
            {recommendations !== null && !loading && (
              <View>
                {recommendations.length === 0 ? (
                  <View style={styles.emptyResult}>
                    <Text style={styles.emptyResultIcon}>📭</Text>
                    <Text style={styles.emptyResultText}>
                      Pas assez de données pour personnaliser. Commencez par ajouter des favoris !
                    </Text>
                  </View>
                ) : (
                  recommendations.map((r, i) => (
                    <TouchableOpacity
                      key={r.eventId}
                      style={styles.resultCard}
                      onPress={() => navigation.navigate('EventDetail', { eventId: r.eventId })}
                    >
                      <View style={styles.resultNumRow}>
                        <View style={styles.resultNum}><Text style={styles.resultNumText}>{i + 1}</Text></View>
                        <Text style={styles.resultTitle} numberOfLines={2}>{r.title}</Text>
                      </View>
                      <Text style={styles.resultJustification}>💡 {r.justification}</Text>
                      <Text style={styles.resultLink}>Voir les détails →</Text>
                    </TouchableOpacity>
                  ))
                )}
                <TouchableOpacity style={styles.refreshBtn} onPress={retryRecommendations} disabled={loading}>
                  <Text style={styles.refreshBtnText}>🔄 Actualiser</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ── PLANNING TAB ── */}
        {activeTab === 'planning' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Planning de semaine</Text>
            <Text style={styles.tabDesc}>
              Décrivez vos contraintes horaires. L'assistant crée un planning sans conflit pour cette semaine.
            </Text>
            <View style={styles.examplesRow}>
              {['"Cours lundi et mercredi matin"', '"Exam jeudi toute la journée"'].map(ex => (
                <TouchableOpacity key={ex} style={styles.exampleChip} onPress={() => setPlanConstraints(ex.replace(/"/g, ''))}>
                  <Text style={styles.exampleText}>{ex}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.textArea}
              placeholder="Ex: J'ai cours lundi et mercredi matin, un exam jeudi. Aide-moi à planifier ma semaine."
              placeholderTextColor={COLORS.disabled}
              value={planConstraints}
              onChangeText={setPlanConstraints}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[styles.actionBtn, (!planConstraints.trim() || loading) && styles.actionBtnDisabled]}
              onPress={handlePlan}
              disabled={!planConstraints.trim() || loading}
            >
              <Text style={styles.actionBtnText}>🗓️ Créer mon planning</Text>
            </TouchableOpacity>

            {loading && <LoadingBlock />}
            {planError ? <ErrorBlock message={planError} onRetry={retryPlan} /> : null}
            {planResult !== null && !loading && (
              <View>
                {planResult.note ? (
                  <View style={styles.noteBlock}>
                    <Text style={styles.noteText}>ℹ️ {planResult.note}</Text>
                  </View>
                ) : null}
                {planResult.planning.length === 0 ? (
                  <View style={styles.emptyResult}>
                    <Text style={styles.emptyResultIcon}>😕</Text>
                    <Text style={styles.emptyResultText}>
                      Aucun événement compatible avec vos contraintes cette semaine.
                    </Text>
                  </View>
                ) : (
                  planResult.planning.map((item, i) => (
                    <TouchableOpacity
                      key={item.eventId + i}
                      style={styles.planCard}
                      onPress={() => navigation.navigate('EventDetail', { eventId: item.eventId })}
                    >
                      <View style={styles.planTimeBlock}>
                        <Text style={styles.planTime}>{formatDateTime(item.startDateTime)}</Text>
                        {item.endDateTime && (
                          <Text style={styles.planTimeEnd}>
                            → {new Date(item.endDateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        )}
                      </View>
                      <Text style={styles.planTitle}>{item.title}</Text>
                      <Text style={styles.planLocation}>📍 {item.locationName}</Text>
                      <Text style={styles.planReason}>💡 {item.reason}</Text>
                    </TouchableOpacity>
                  ))
                )}
                <TouchableOpacity style={styles.refreshBtn} onPress={retryPlan} disabled={loading}>
                  <Text style={styles.refreshBtnText}>🔄 Recalculer</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ── Q&A TAB ── */}
        {activeTab === 'qa' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Questions sur le catalogue</Text>
            <Text style={styles.tabDesc}>
              Posez une question ouverte sur l'ensemble des événements du campus.
            </Text>
            <View style={styles.examplesRow}>
              {['"Clubs actifs ce mois-ci ?"', '"Événements utiles en data ?"', '"Quels événements ont des places ?"'].map(ex => (
                <TouchableOpacity key={ex} style={styles.exampleChip} onPress={() => setQaQuestion(ex.replace(/"/g, ''))}>
                  <Text style={styles.exampleText}>{ex}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.queryInput}
                placeholder="Posez votre question..."
                placeholderTextColor={COLORS.disabled}
                value={qaQuestion}
                onChangeText={setQaQuestion}
                multiline
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!qaQuestion.trim() || loading) && styles.sendBtnDisabled]}
                onPress={handleQA}
                disabled={!qaQuestion.trim() || loading}
              >
                <Text style={styles.sendBtnText}>→</Text>
              </TouchableOpacity>
            </View>

            {loading && <LoadingBlock />}
            {qaError ? <ErrorBlock message={qaError} onRetry={retryQA} /> : null}
            {qaAnswer && !loading && (
              <View style={styles.answerCard}>
                <View style={styles.answerHeader}>
                  <Text style={styles.answerHeaderIcon}>🤖</Text>
                  <Text style={styles.answerHeaderText}>Réponse de l'assistant</Text>
                </View>
                <Text style={styles.answerText}>{qaAnswer}</Text>
                <TouchableOpacity style={styles.refreshBtn} onPress={retryQA} disabled={loading}>
                  <Text style={styles.refreshBtnText}>🔄 Nouvelle réponse</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* API Key Modal */}
      <Modal visible={showApiKeyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Clé API Anthropic</Text>
            <Text style={styles.modalDesc}>
              Entrez votre clé API Anthropic (Claude) pour activer l'assistant IA.
              La clé est stockée localement sur l'appareil uniquement.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="sk-ant-..."
              placeholderTextColor={COLORS.disabled}
              value={tempKey}
              onChangeText={setTempKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setShowApiKeyModal(false); setTempKey(''); }}
              >
                <Text style={styles.modalCancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={saveApiKey}>
                <Text style={styles.modalSaveBtnText}>Sauvegarder</Text>
              </TouchableOpacity>
            </View>
            {apiKey ? (
              <TouchableOpacity
                style={styles.clearKeyBtn}
                onPress={() => {
                  setSetting('api_key', '');
                  setApiKey('');
                  setShowApiKeyModal(false);
                  setTempKey('');
                }}
              >
                <Text style={styles.clearKeyBtnText}>Effacer la clé</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
  },
  headerLeft: { flex: 1 },
  screenTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  screenSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  apiKeyBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  apiKeyBtnSet: { backgroundColor: 'rgba(255,255,255,0.2)' },
  apiKeyBtnUnset: { backgroundColor: COLORS.warning + 'AA' },
  apiKeyBtnText: { fontSize: 20 },
  securityBanner: {
    backgroundColor: COLORS.warning + '22',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.warning + '44',
  },
  securityText: { fontSize: 12, color: '#92400E', textAlign: 'center' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabIcon: { fontSize: 16, marginBottom: 2 },
  tabLabel: { fontSize: 11, fontWeight: '500', color: COLORS.subtext },
  tabLabelActive: { color: COLORS.primary, fontWeight: '700' },
  content: { flex: 1 },
  tabContent: { padding: 16 },
  tabTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  tabDesc: { fontSize: 13, color: COLORS.subtext, lineHeight: 19, marginBottom: 14 },
  examplesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  exampleChip: {
    backgroundColor: COLORS.primaryLight + '15',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  exampleText: { fontSize: 12, color: COLORS.primaryLight },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'flex-end' },
  queryInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.card,
    maxHeight: 100,
  },
  sendBtn: {
    width: 46,
    height: 46,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  textArea: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.card,
    minHeight: 100,
    marginBottom: 12,
  },
  actionBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  actionBtnDisabled: { opacity: 0.4 },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  loadingBlock: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  loadingText: { fontSize: 14, color: COLORS.subtext },
  errorBlock: {
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger + '44',
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  errorIcon: { fontSize: 28 },
  errorMessage: { fontSize: 14, color: COLORS.danger, textAlign: 'center', lineHeight: 20 },
  retryBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  resultCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 10,
    ...SHADOW,
  },
  resultNumRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 6 },
  resultNum: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  resultNumText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  resultTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, flex: 1, marginBottom: 6 },
  resultJustification: { fontSize: 13, color: COLORS.subtext, lineHeight: 19, marginBottom: 8 },
  resultLink: { fontSize: 13, color: COLORS.primaryLight, fontWeight: '600' },
  refreshBtn: {
    backgroundColor: COLORS.primaryLight + '15',
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  refreshBtnText: { fontSize: 13, color: COLORS.primaryLight, fontWeight: '600' },
  emptyResult: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    ...SHADOW,
  },
  emptyResultIcon: { fontSize: 36, marginBottom: 8 },
  emptyResultText: { fontSize: 14, color: COLORS.subtext, textAlign: 'center', lineHeight: 20 },
  noteBlock: {
    backgroundColor: COLORS.primaryLight + '15',
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 12,
  },
  noteText: { fontSize: 13, color: COLORS.primary, lineHeight: 19 },
  planCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primaryLight,
    ...SHADOW,
  },
  planTimeBlock: { marginBottom: 4 },
  planTime: { fontSize: 12, fontWeight: '700', color: COLORS.primaryLight, textTransform: 'uppercase' },
  planTimeEnd: { fontSize: 12, color: COLORS.subtext },
  planTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  planLocation: { fontSize: 12, color: COLORS.subtext, marginBottom: 6 },
  planReason: { fontSize: 13, color: COLORS.subtext, lineHeight: 18, fontStyle: 'italic' },
  answerCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    ...SHADOW,
  },
  answerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  answerHeaderIcon: { fontSize: 18 },
  answerHeaderText: { fontSize: 13, fontWeight: '700', color: COLORS.subtext, textTransform: 'uppercase', letterSpacing: 0.5 },
  answerText: { fontSize: 15, color: COLORS.text, lineHeight: 24, marginBottom: 12 },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  modalDesc: { fontSize: 13, color: COLORS.subtext, lineHeight: 19, marginBottom: 16 },
  modalInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalSaveBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  clearKeyBtn: { marginTop: 12, alignItems: 'center' },
  clearKeyBtnText: { fontSize: 13, color: COLORS.danger },
});
