/**
 * LLM Service — CampusEvents AI
 *
 * Ce module centralise tous les appels à l'API Anthropic (Claude).
 * Chaque fonctionnalité IA dispose d'un prompt dédié, structuré avec :
 *   - Un rôle système explicite
 *   - Les données injectées en JSON (depuis SQLite)
 *   - Un format de sortie clairement spécifié
 *   - Une limite de taille de contexte (MAX_CONTEXT_CHARS)
 */

import { Event } from '../types';
import { getSetting } from '../database/settings';
import { saveLLMResult, getCachedResult } from '../database/llmResults';

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5-20251001'; // claude-haiku : rapide et économique, idéal pour les requêtes catalogue
const MAX_CONTEXT_CHARS = 6000;

// ─── Utilities ────────────────────────────────────────────────────────────────

function truncate(text: string, maxChars = MAX_CONTEXT_CHARS): string {
  if (text.length <= maxChars) return text;
  return text.substring(0, maxChars) + '... [tronqué]';
}

function serializeEvents(events: Event[]): string {
  const simplified = events.map(e => ({
    id: e.id,
    title: e.title,
    description: e.description.substring(0, 150),
    category: e.category,
    startDateTime: e.startDateTime,
    endDateTime: e.endDateTime ?? null,
    locationName: e.locationName,
    organizerName: e.organizerName,
    capacity: e.capacity ?? null,
    registeredCount: e.registeredCount,
    tags: e.tags ?? [],
  }));
  return JSON.stringify(simplified, null, 0);
}

async function callLLM(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = getSetting('api_key');
  if (!apiKey) {
    throw new Error(
      'Clé API non configurée. Appuyez sur l\'icône ⚙️ pour entrer votre clé API Anthropic.'
    );
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    let errorMsg = `Erreur API (${response.status})`;
    try {
      const err = await response.json();
      errorMsg = err.error?.message ?? errorMsg;
    } catch {}

    if (response.status === 401) throw new Error('Clé API invalide. Vérifiez votre clé API Anthropic.');
    if (response.status === 429) throw new Error('Quota dépassé. Veuillez réessayer dans quelques instants.');
    if (response.status === 400) throw new Error('Requête invalide. ' + errorMsg);
    throw new Error('Erreur réseau : ' + errorMsg);
  }

  const data = await response.json();
  return data.content[0].text as string;
}

// ─── PROMPT 1 : Recherche en Langage Naturel ─────────────────────────────────
//
// Rôle : Moteur de recherche sémantique sur le catalogue d'événements.
// Données transmises : requête utilisateur + catalogue complet sérialisé en JSON.
// Format de sortie : tableau JSON de { eventId, title, justification }.
// Contrainte : 5 résultats max, contexte limité à 5 000 chars de catalogue.
//
export async function naturalLanguageSearch(
  query: string,
  events: Event[],
  userId: string,
  useCache = true
): Promise<string> {
  if (useCache) {
    const cached = getCachedResult(userId, 'search', query);
    if (cached) return cached.outputText;
  }

  const systemPrompt = `Tu es un moteur de recherche sémantique pour un catalogue d'événements universitaires.
Ta mission : analyser une requête en langage naturel et identifier les événements les plus pertinents.

Règles strictes :
- Raisonne sur le SENS de la requête, pas uniquement les mots exacts
- Exemple : "quelque chose sur l'IA" correspond à "Machine Learning avec TensorFlow"
- Retourne entre 0 et 5 événements, seulement les plus pertinents
- Si aucun événement ne correspond, retourne un tableau vide []

Format de sortie STRICT — JSON uniquement, aucun autre texte :
[
  {
    "eventId": "id_exact_de_l_evenement",
    "title": "titre_exact",
    "justification": "1-2 phrases expliquant pourquoi cet événement correspond à la requête"
  }
]`;

  const eventsJson = truncate(serializeEvents(events), 5000);
  const userMessage = `Requête : "${query}"\n\nCatalogue :\n${eventsJson}`;

  const result = await callLLM(systemPrompt, userMessage);
  saveLLMResult({ userId, type: 'search', inputText: query, outputText: result });
  return result;
}

// ─── PROMPT 2 : Recommandation Personnalisée ──────────────────────────────────
//
// Rôle : Système de recommandation basé sur l'historique de l'étudiant.
// Données transmises : favoris + inscriptions (titre, catégorie, tags)
//                    + catalogue des événements à venir.
// Format de sortie : tableau JSON de 3 { eventId, title, justification }.
// Contrainte : uniquement les événements à venir non encore consultés.
//
export async function getRecommendations(
  userHistory: { favorites: Event[]; registrations: Event[] },
  upcomingEvents: Event[],
  userId: string,
  useCache = true
): Promise<string> {
  const inputKey = JSON.stringify({
    favIds: userHistory.favorites.map(e => e.id).sort(),
    regIds: userHistory.registrations.map(e => e.id).sort(),
  });

  if (useCache) {
    const cached = getCachedResult(userId, 'recommendation', inputKey);
    if (cached) return cached.outputText;
  }

  const systemPrompt = `Tu es un système de recommandation pour une application d'événements universitaires.
Ta mission : analyser l'historique d'un étudiant et suggérer exactement 3 événements à venir pertinents.

Règles :
- Identifie les patterns d'intérêt (catégories, thèmes, tags récurrents)
- Suggère des événements qui n'apparaissent pas déjà dans l'historique
- Chaque suggestion doit être justifiée par rapport à l'historique
- Si l'historique est vide, suggère 3 événements variés et populaires
- Si moins de 3 événements sont disponibles, suggère-les tous

Format de sortie STRICT — JSON uniquement :
[
  {
    "eventId": "id_exact",
    "title": "titre_exact",
    "justification": "lien avec le profil de l'étudiant (1-2 phrases)"
  }
]`;

  const historyData = {
    favoris: userHistory.favorites.map(e => ({
      title: e.title, category: e.category, tags: e.tags ?? [],
    })),
    inscriptions: userHistory.registrations.map(e => ({
      title: e.title, category: e.category, tags: e.tags ?? [],
    })),
  };

  const upcomingJson = truncate(serializeEvents(upcomingEvents), 4000);
  const userMessage = `Historique de l'étudiant :\n${JSON.stringify(historyData)}\n\nÉvénements à venir :\n${upcomingJson}`;

  const result = await callLLM(systemPrompt, userMessage);
  saveLLMResult({ userId, type: 'recommendation', inputText: inputKey, outputText: result });
  return result;
}

// ─── PROMPT 3 : Assistant de Planification ────────────────────────────────────
//
// Rôle : Planificateur de semaine sans conflit horaire.
// Données transmises : contraintes saisies en langage naturel
//                    + événements de la semaine filtrés depuis SQLite.
// Format de sortie : JSON { planning: [...], note: "..." }
// Contrainte : aucun conflit, aucun chevauchement avec les contraintes déclarées.
//
export async function planWeek(
  constraints: string,
  weekEvents: Event[],
  userId: string,
  useCache = true
): Promise<string> {
  if (useCache) {
    const cached = getCachedResult(userId, 'planning', constraints);
    if (cached) return cached.outputText;
  }

  const systemPrompt = `Tu es un assistant de planification pour étudiants universitaires.
Ta mission : créer un planning de participation aux événements sur la semaine, sans conflit horaire.

Règles :
- Ne propose JAMAIS d'événements qui chevauchent les contraintes déclarées
- Ne propose JAMAIS deux événements simultanés
- Justifie brièvement chaque événement sélectionné
- Si aucun événement n'est compatible, explique pourquoi dans la note
- Les dates sont en ISO 8601

Format de sortie STRICT — JSON uniquement :
{
  "planning": [
    {
      "eventId": "id_exact",
      "title": "titre_exact",
      "startDateTime": "2025-...",
      "endDateTime": "2025-... ou null",
      "locationName": "lieu",
      "reason": "pourquoi cet événement est recommandé (1 phrase)"
    }
  ],
  "note": "message général ou explication des conflits détectés (peut être null)"
}`;

  const eventsJson = truncate(serializeEvents(weekEvents), 4000);
  const userMessage = `Contraintes de l'étudiant : "${constraints}"\n\nÉvénements disponibles cette semaine :\n${eventsJson}`;

  const result = await callLLM(systemPrompt, userMessage);
  saveLLMResult({ userId, type: 'planning', inputText: constraints, outputText: result });
  return result;
}

// ─── PROMPT 4 : Questions sur le Catalogue Global ────────────────────────────
//
// Rôle : Assistant Q&R sur l'ensemble du catalogue d'événements.
// Données transmises : question utilisateur + catalogue complet en JSON.
// Format de sortie : réponse textuelle structurée en français.
// Contrainte : répondre uniquement sur la base des données du catalogue.
//
export async function answerCatalogQuestion(
  question: string,
  events: Event[],
  userId: string,
  useCache = true
): Promise<string> {
  if (useCache) {
    const cached = getCachedResult(userId, 'qa', question);
    if (cached) return cached.outputText;
  }

  const systemPrompt = `Tu es un assistant qui répond aux questions des étudiants sur le catalogue d'événements universitaires.
Ta mission : répondre avec précision aux questions transversales sur l'ensemble des événements.

Règles :
- Base-toi UNIQUEMENT sur les données du catalogue fourni
- Si la réponse n'est pas dans le catalogue, dis-le clairement
- Réponds en français, de manière concise (2-5 phrases sauf listing)
- Pour les listings, utilise un format structuré et lisible
- Ne jamais inventer ou supposer des informations absentes du catalogue`;

  const eventsJson = truncate(serializeEvents(events), 5000);
  const userMessage = `Question : "${question}"\n\nCatalogue des événements :\n${eventsJson}`;

  const result = await callLLM(systemPrompt, userMessage);
  saveLLMResult({ userId, type: 'qa', inputText: question, outputText: result });
  return result;
}
