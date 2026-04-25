import { createEvent } from '../database/events';
import { getEventsCount } from '../database/events';

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function setHour(date: Date, hour: number, minute = 0): Date {
  const d = new Date(date);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function seedDatabase() {
  if (getEventsCount() > 0) return; // Already seeded

  const base = new Date();
  base.setHours(0, 0, 0, 0);

  const events = [
    {
      title: 'Workshop : Introduction au Machine Learning avec TensorFlow',
      description:
        'Un atelier pratique pour apprendre les bases du machine learning. Vous implémenterez vos premiers modèles de classification et de régression avec TensorFlow et Keras. Apportez votre ordinateur portable.',
      category: 'Workshop' as const,
      startDateTime: setHour(addDays(base, 2), 10).toISOString(),
      endDateTime: setHour(addDays(base, 2), 13).toISOString(),
      locationName: 'Salle Informatique A201',
      locationAddress: 'Bâtiment A, 2ème étage',
      organizerName: 'Club IA & Data Science',
      capacity: 30,
      tags: ['machine learning', 'tensorflow', 'python', 'IA', 'data science'],
    },
    {
      title: 'Talk : Les métiers du Cloud Computing en 2025',
      description:
        'Un expert AWS vous présentera les opportunités de carrière dans le cloud : DevOps, architecte cloud, ingénieur MLOps. Session de questions-réponses prévue en fin de conférence.',
      category: 'Talk' as const,
      startDateTime: setHour(addDays(base, 3), 14).toISOString(),
      endDateTime: setHour(addDays(base, 3), 16).toISOString(),
      locationName: 'Amphithéâtre Ibn Khaldoun',
      locationAddress: 'Bâtiment principal',
      organizerName: 'Association des Informaticiens',
      capacity: 150,
      tags: ['cloud', 'AWS', 'carrière', 'DevOps'],
    },
    {
      title: 'Club de Débat : Intelligence Artificielle et Éthique',
      description:
        'Session mensuelle du club de débat autour du thème : "L\'IA doit-elle être réglementée par les États ?" Deux équipes s\'affronteront dans un débat structuré, ouvert à tous.',
      category: 'Club' as const,
      startDateTime: setHour(addDays(base, 4), 16).toISOString(),
      endDateTime: setHour(addDays(base, 4), 18).toISOString(),
      locationName: 'Salle de Conférence C105',
      organizerName: 'Club de Débat Universitaire',
      tags: ['débat', 'éthique', 'IA', 'philosophie'],
    },
    {
      title: 'Examen Partiel — Algorithmique Avancée',
      description:
        'Examen partiel du module Algorithmique Avancée (S5). Sujets couverts : complexité, arbres, graphes, programmation dynamique. Aucun document autorisé.',
      category: 'Exam' as const,
      startDateTime: setHour(addDays(base, 5), 8).toISOString(),
      endDateTime: setHour(addDays(base, 5), 11).toISOString(),
      locationName: 'Salle d\'Examen D001',
      organizerName: 'Département Informatique',
      tags: ['examen', 'algorithmique', 'S5'],
    },
    {
      title: 'Workshop : Développement Mobile avec React Native',
      description:
        'Atelier de 3 heures pour créer votre première application mobile multiplateforme avec Expo et React Native. Prérequis : bases de JavaScript/TypeScript.',
      category: 'Workshop' as const,
      startDateTime: setHour(addDays(base, 6), 9).toISOString(),
      endDateTime: setHour(addDays(base, 6), 12).toISOString(),
      locationName: 'Lab Mobile B302',
      locationAddress: 'Bâtiment B, 3ème étage',
      organizerName: 'Club Développement Web & Mobile',
      capacity: 25,
      tags: ['react native', 'mobile', 'expo', 'javascript', 'développement'],
    },
    {
      title: 'Journée Portes Ouvertes — Startups du Campus',
      description:
        'Venez rencontrer les 12 startups incubées à l\'université. Networking, démonstrations de produits et possibilités de stage/emploi. Un événement incontournable pour préparer votre insertion professionnelle.',
      category: 'Other' as const,
      startDateTime: setHour(addDays(base, 7), 10).toISOString(),
      endDateTime: setHour(addDays(base, 7), 17).toISOString(),
      locationName: 'Hall Central',
      locationAddress: 'Entrée principale du campus',
      organizerName: 'Incubateur Universitaire',
      capacity: 500,
      tags: ['startup', 'emploi', 'stage', 'networking', 'entrepreneuriat'],
    },
    {
      title: 'Talk : Préparation aux entretiens techniques Google & Meta',
      description:
        'Un ingénieur senior chez Google vous partagera ses conseils pour réussir les entretiens techniques des GAFAM : coding interviews, system design, et soft skills. Places limitées !',
      category: 'Talk' as const,
      startDateTime: setHour(addDays(base, 8), 15).toISOString(),
      endDateTime: setHour(addDays(base, 8), 17, 30).toISOString(),
      locationName: 'Salle de Conférence C201',
      organizerName: 'Association des Anciens Diplômés',
      capacity: 60,
      tags: ['entretien', 'Google', 'algorithmes', 'carrière', 'GAFAM'],
    },
    {
      title: 'Workshop : Sécurité Web — OWASP Top 10',
      description:
        'Formation pratique sur les 10 vulnérabilités web les plus critiques selon OWASP. Vous apprendrez à détecter et corriger des injections SQL, des failles XSS, et des mauvaises configurations.',
      category: 'Workshop' as const,
      startDateTime: setHour(addDays(base, 9), 14).toISOString(),
      endDateTime: setHour(addDays(base, 9), 17).toISOString(),
      locationName: 'Salle Sécurité B101',
      organizerName: 'Club Cybersécurité',
      capacity: 20,
      tags: ['sécurité', 'OWASP', 'web', 'hacking éthique', 'pentest'],
    },
    {
      title: 'Tournoi de Programmation — Code Challenge 2025',
      description:
        'Compétition de programmation ouverte à tous les étudiants. Résolvez un maximum de problèmes algorithmiques en 4 heures. Langages autorisés : Python, Java, C++, JavaScript. Prix pour les 3 premiers.',
      category: 'Other' as const,
      startDateTime: setHour(addDays(base, 10), 9).toISOString(),
      endDateTime: setHour(addDays(base, 10), 13).toISOString(),
      locationName: 'Salle Informatique A101',
      organizerName: 'Association Algorithmes & Compétition',
      capacity: 50,
      tags: ['compétition', 'algorithmique', 'python', 'programmation'],
    },
    {
      title: 'Séminaire : Introduction à la Blockchain et aux Smart Contracts',
      description:
        'Comprenez les fondamentaux de la blockchain, du Bitcoin à Ethereum. Démonstration en direct d\'un smart contract déployé sur un testnet Ethereum.',
      category: 'Talk' as const,
      startDateTime: setHour(addDays(base, 11), 11).toISOString(),
      endDateTime: setHour(addDays(base, 11), 13).toISOString(),
      locationName: 'Amphithéâtre Ibn Battuta',
      organizerName: 'Club FinTech & Blockchain',
      capacity: 100,
      tags: ['blockchain', 'ethereum', 'smart contracts', 'crypto', 'web3'],
    },
    {
      title: 'Club Photo : Technique Portrait en Studio',
      description:
        'Session pratique de photographie portrait avec éclairage studio. Matériel fourni. Ouvert aux débutants. Venez avec vos idées créatives !',
      category: 'Club' as const,
      startDateTime: setHour(addDays(base, 12), 16).toISOString(),
      endDateTime: setHour(addDays(base, 12), 18).toISOString(),
      locationName: 'Studio Photo B205',
      organizerName: 'Club Photographie',
      capacity: 15,
      tags: ['photo', 'art', 'créativité', 'studio'],
    },
    {
      title: 'Forum des Stages et Emplois — Entreprises Tech',
      description:
        'Plus de 30 entreprises tech seront présentes pour recruter des stagiaires et jeunes diplômés. Apportez votre CV et soyez prêts pour des entretiens sur place.',
      category: 'Other' as const,
      startDateTime: setHour(addDays(base, 14), 9).toISOString(),
      endDateTime: setHour(addDays(base, 14), 16).toISOString(),
      locationName: 'Grande Salle des Congrès',
      organizerName: 'Bureau des Relations Entreprises',
      capacity: 1000,
      tags: ['stage', 'emploi', 'recrutement', 'tech', 'networking', 'carrière'],
    },
  ];

  for (const event of events) {
    createEvent(event);
  }
}
