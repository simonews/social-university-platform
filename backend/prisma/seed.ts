/**
 * Seed script — realistic mock data for local development.
 *
 * Idempotent: clears all tables (in FK-safe order) and re-creates the
 * dataset from scratch on every run.
 *
 * Internal consistency rules the data respects:
 *  - every user's reliabilityScore == 100 + sum of their history deltas
 *  - every tag's usageCount == event links + interest links
 *  - participation statuses match event status (ATTENDED/NO_SHOW only on
 *    the COMPLETED event), and the unique (eventId, userId) constraint holds
 */
import {
  EventStatus,
  EventVisibility,
  ParticipationStatus,
  PrismaClient,
  ReliabilityAction,
  TagCategory,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcryptjs';

// Single source of truth for tag normalization, shared with the Tags module.
import { normalizeTagName } from '../src/common/utils/normalize-tag';

const prisma = new PrismaClient();

/**
 * All seeded users share this development password (hashed below). Documented
 * in the README. NEVER use this in production.
 */
const DEV_PASSWORD = 'Password123!';

function daysFromNow(days: number, hour = 18, minutes = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minutes, 0, 0);
  return date;
}

function hoursAfter(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

async function main(): Promise<void> {
  // ---- Clean slate (children first, parents last) -------------------------
  await prisma.reliabilityHistory.deleteMany();
  await prisma.eventTag.deleteMany();
  await prisma.userInterest.deleteMany();
  await prisma.eventParticipant.deleteMany();
  await prisma.event.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.user.deleteMany();

  // ---- Users (5) -----------------------------------------------------------
  // reliabilityScore is precomputed to equal 100 + sum(history deltas) below.
  const simone = {
    id: randomUUID(),
    email: 'simone.greco@studenti.polito.it',
    username: 'simonegreco',
    displayName: 'Simone Greco',
    bio: 'Ing. Informatica — sempre in cerca di gruppi studio e partite a calcetto.',
    university: 'Università degli Studi di Torino',
    course: 'Ingegneria Informatica',
    reliabilityScore: 97, // 100 - 5 (CANCELLED_LATE) + 2 (ATTENDED_EVENT)
  };
  const giulia = {
    id: randomUUID(),
    email: 'giulia.rossi@studio.unibo.it',
    username: 'giuliarossi',
    displayName: 'Giulia Rossi',
    avatarUrl: 'https://i.pravatar.cc/150?u=giuliarossi',
    bio: 'Matematica @ UniBo. Organizzo sessioni di studio collettive.',
    university: 'Alma Mater Studiorum - Università di Bologna',
    course: 'Matematica',
    reliabilityScore: 100, // 100 - 2 (CANCELLED_EARLY) + 2 (ATTENDED_EVENT)
  };
  const marco = {
    id: randomUUID(),
    email: 'marco.bianchi@mail.polimi.it',
    username: 'marcobianchi',
    displayName: 'Marco Bianchi',
    avatarUrl: 'https://i.pravatar.cc/150?u=marcobianchi',
    university: 'Politecnico di Milano',
    course: 'Design & Engineering',
    reliabilityScore: 90, // 100 - 15 (NO_SHOW) + 5 (MANUAL_ADJUSTMENT)
  };
  const elena = {
    id: randomUUID(),
    email: 'elena.ferrari@studio.unibo.it',
    username: 'elenaferrari',
    displayName: 'Elena Ferrari',
    bio: 'Erasmus coordinator wannabe. Padel addict.',
    university: 'Alma Mater Studiorum - Università di Bologna',
    course: 'Economia',
    reliabilityScore: 98, // 100 - 2 (CANCELLED_EARLY)
  };
  const luca = {
    id: randomUUID(),
    email: 'luca.moretti@studenti.polito.it',
    username: 'lucamoretti',
    displayName: 'Luca Moretti',
    bio: 'Startup, hackathon e troppi caffè.',
    university: 'Università degli Studi di Torino',
    reliabilityScore: 88, // 100 - 15 (NO_SHOW) + 3 (ORGANIZER_BONUS)
  };
  const users = [simone, giulia, marco, elena, luca];
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);
  await prisma.user.createMany({ data: users.map((user) => ({ ...user, passwordHash })) });

  // ---- Tags (8) ------------------------------------------------------------
  const tagDefs: Array<{ name: string; category: TagCategory; createdById: string | null }> = [
    { name: 'Analisi 2', category: TagCategory.STUDY, createdById: giulia.id },
    { name: 'Programmazione', category: TagCategory.STUDY, createdById: simone.id },
    { name: 'Calcetto', category: TagCategory.SPORT, createdById: marco.id },
    { name: 'Padel', category: TagCategory.SPORT, createdById: elena.id },
    { name: 'AI', category: TagCategory.TECH, createdById: simone.id },
    { name: 'Gaming', category: TagCategory.GAMING, createdById: marco.id },
    { name: 'Erasmus', category: TagCategory.SOCIAL, createdById: elena.id },
    // Exercises the optional creator relation (e.g. a pre-seeded platform tag).
    { name: 'Startup', category: TagCategory.TECH, createdById: null },
  ];

  const tags = tagDefs.map((def) => ({
    id: randomUUID(),
    name: def.name,
    normalizedName: normalizeTagName(def.name),
    category: def.category,
    createdById: def.createdById,
  }));
  await prisma.tag.createMany({ data: tags });

  const tagId = (name: string): string => {
    const tag = tags.find((t) => t.normalizedName === normalizeTagName(name));
    if (!tag) throw new Error(`Unknown tag in seed: ${name}`);
    return tag.id;
  };

  // ---- Events (6) -----------------------------------------------------------
  // 5 upcoming ACTIVE (one PRIVATE) + 1 past COMPLETED used for the
  // reliability history examples.
  const studioAnalisi = {
    id: randomUUID(),
    creatorId: giulia.id,
    title: 'Studio Analisi 2',
    description: 'Ripasso integrali multipli e serie di funzioni. Portate gli esercizi del prof.',
    locationName: 'Biblioteca Centrale — Sala 3',
    latitude: 44.4949,
    longitude: 11.3426,
    startTime: daysFromNow(2, 15),
    endTime: hoursAfter(daysFromNow(2, 15), 3),
    maxParticipants: 8,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.ACTIVE,
  };
  const calcettoSerale = {
    id: randomUUID(),
    creatorId: marco.id,
    title: 'Calcetto serale',
    description: 'Partita 5 vs 5, livello amatoriale. Campo già prenotato, si divide la quota.',
    locationName: 'Centro Sportivo Giuriati',
    latitude: 45.4768,
    longitude: 9.2266,
    startTime: daysFromNow(3, 20, 30),
    endTime: hoursAfter(daysFromNow(3, 20, 30), 1),
    maxParticipants: 10,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.ACTIVE,
  };
  const gruppoAI = {
    id: randomUUID(),
    creatorId: simone.id,
    title: 'Gruppo progetto AI',
    description: 'Team per il progetto del corso di Machine Learning. Solo gente motivata.',
    locationName: 'Aula studio Lingotto',
    latitude: 45.0317,
    longitude: 7.6647,
    startTime: daysFromNow(5, 17),
    endTime: hoursAfter(daysFromNow(5, 17), 2),
    maxParticipants: 5,
    visibility: EventVisibility.PRIVATE,
    status: EventStatus.ACTIVE,
  };
  const padelBeginner = {
    id: randomUUID(),
    creatorId: elena.id,
    title: 'Padel beginner',
    description: 'Prima volta? Perfetto, lo siamo tutti. Racchette a noleggio in loco.',
    locationName: 'Padel Club Bologna',
    latitude: 44.5075,
    longitude: 11.3514,
    startTime: daysFromNow(4, 19),
    endTime: hoursAfter(daysFromNow(4, 19), 1.5),
    maxParticipants: 4,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.ACTIVE,
  };
  const aperitivoErasmus = {
    id: randomUUID(),
    creatorId: elena.id,
    title: 'Aperitivo Erasmus',
    description: 'Welcome aperitivo per gli incoming del semestre. Tutti benvenuti, no limiti.',
    locationName: 'Piazza Verdi',
    latitude: 44.4961,
    longitude: 11.3505,
    startTime: daysFromNow(6, 19),
    maxParticipants: null, // unlimited
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.ACTIVE,
  };
  const hackathonPrep = {
    id: randomUUID(),
    creatorId: luca.id,
    title: 'Hackathon prep',
    description: 'Sessione di preparazione: pitch, stack e divisione ruoli per la hackathon.',
    locationName: 'I3P — Incubatore del Politecnico',
    latitude: 45.0625,
    longitude: 7.6623,
    startTime: daysFromNow(-10, 18),
    endTime: hoursAfter(daysFromNow(-10, 18), 4),
    maxParticipants: 6,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.COMPLETED,
  };
  const events = [
    studioAnalisi,
    calcettoSerale,
    gruppoAI,
    padelBeginner,
    aperitivoErasmus,
    hackathonPrep,
  ];
  await prisma.event.createMany({ data: events });

  // ---- Event tags ------------------------------------------------------------
  const eventTags = [
    { eventId: studioAnalisi.id, tagId: tagId('Analisi 2') },
    { eventId: calcettoSerale.id, tagId: tagId('Calcetto') },
    { eventId: gruppoAI.id, tagId: tagId('AI') },
    { eventId: gruppoAI.id, tagId: tagId('Programmazione') },
    { eventId: padelBeginner.id, tagId: tagId('Padel') },
    { eventId: aperitivoErasmus.id, tagId: tagId('Erasmus') },
    { eventId: hackathonPrep.id, tagId: tagId('Startup') },
    { eventId: hackathonPrep.id, tagId: tagId('Programmazione') },
    { eventId: hackathonPrep.id, tagId: tagId('AI') },
  ];
  await prisma.eventTag.createMany({ data: eventTags });

  // ---- User interests ---------------------------------------------------------
  const userInterests = [
    { userId: simone.id, tagId: tagId('Programmazione') },
    { userId: simone.id, tagId: tagId('AI') },
    { userId: simone.id, tagId: tagId('Calcetto') },
    { userId: giulia.id, tagId: tagId('Analisi 2') },
    { userId: giulia.id, tagId: tagId('Erasmus') },
    { userId: marco.id, tagId: tagId('Calcetto') },
    { userId: marco.id, tagId: tagId('Gaming') },
    { userId: elena.id, tagId: tagId('Padel') },
    { userId: elena.id, tagId: tagId('Erasmus') },
    { userId: luca.id, tagId: tagId('Startup') },
    { userId: luca.id, tagId: tagId('AI') },
  ];
  await prisma.userInterest.createMany({ data: userInterests });

  // Keep the denormalized counter consistent: event links + interest links.
  for (const tag of tags) {
    const usageCount =
      eventTags.filter((link) => link.tagId === tag.id).length +
      userInterests.filter((link) => link.tagId === tag.id).length;
    await prisma.tag.update({ where: { id: tag.id }, data: { usageCount } });
  }

  // ---- Participations -----------------------------------------------------------
  await prisma.eventParticipant.createMany({
    data: [
      // Studio Analisi 2 (upcoming)
      { eventId: studioAnalisi.id, userId: giulia.id, status: ParticipationStatus.JOINED },
      { eventId: studioAnalisi.id, userId: simone.id, status: ParticipationStatus.JOINED },
      { eventId: studioAnalisi.id, userId: elena.id, status: ParticipationStatus.JOINED },

      // Calcetto serale (upcoming, one cancellation)
      { eventId: calcettoSerale.id, userId: marco.id, status: ParticipationStatus.JOINED },
      { eventId: calcettoSerale.id, userId: simone.id, status: ParticipationStatus.JOINED },
      { eventId: calcettoSerale.id, userId: luca.id, status: ParticipationStatus.CANCELLED },

      // Gruppo progetto AI (private, upcoming)
      { eventId: gruppoAI.id, userId: simone.id, status: ParticipationStatus.JOINED },
      { eventId: gruppoAI.id, userId: luca.id, status: ParticipationStatus.JOINED },

      // Padel beginner (capacity 4 -> full, fifth user waitlisted)
      { eventId: padelBeginner.id, userId: elena.id, status: ParticipationStatus.JOINED },
      { eventId: padelBeginner.id, userId: simone.id, status: ParticipationStatus.JOINED },
      { eventId: padelBeginner.id, userId: giulia.id, status: ParticipationStatus.JOINED },
      { eventId: padelBeginner.id, userId: marco.id, status: ParticipationStatus.JOINED },
      { eventId: padelBeginner.id, userId: luca.id, status: ParticipationStatus.WAITLISTED },

      // Aperitivo Erasmus (unlimited)
      { eventId: aperitivoErasmus.id, userId: elena.id, status: ParticipationStatus.JOINED },
      { eventId: aperitivoErasmus.id, userId: giulia.id, status: ParticipationStatus.JOINED },

      // Hackathon prep (COMPLETED -> final statuses)
      { eventId: hackathonPrep.id, userId: luca.id, status: ParticipationStatus.ATTENDED },
      { eventId: hackathonPrep.id, userId: simone.id, status: ParticipationStatus.ATTENDED },
      { eventId: hackathonPrep.id, userId: giulia.id, status: ParticipationStatus.ATTENDED },
      { eventId: hackathonPrep.id, userId: marco.id, status: ParticipationStatus.NO_SHOW },
      { eventId: hackathonPrep.id, userId: elena.id, status: ParticipationStatus.CANCELLED },
    ],
  });

  // ---- Reliability history ----------------------------------------------------
  // Deltas sum to (reliabilityScore - 100) for each user. The actual scoring
  // algorithm is a later phase; these are storage examples only.
  await prisma.reliabilityHistory.createMany({
    data: [
      // Simone: 100 - 5 + 2 = 97
      {
        userId: simone.id,
        eventId: null,
        action: ReliabilityAction.CANCELLED_LATE,
        scoreDelta: -5,
        reason: 'Cancellazione a meno di 24h dall’evento (evento poi eliminato)',
        createdAt: daysFromNow(-20),
      },
      {
        userId: simone.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.ATTENDED_EVENT,
        scoreDelta: 2,
        createdAt: daysFromNow(-10, 23),
      },
      // Giulia: 100 - 2 + 2 = 100
      {
        userId: giulia.id,
        eventId: null,
        action: ReliabilityAction.CANCELLED_EARLY,
        scoreDelta: -2,
        reason: 'Cancellazione con largo anticipo',
        createdAt: daysFromNow(-25),
      },
      {
        userId: giulia.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.ATTENDED_EVENT,
        scoreDelta: 2,
        createdAt: daysFromNow(-10, 23),
      },
      // Marco: 100 - 15 + 5 = 90
      {
        userId: marco.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.NO_SHOW,
        scoreDelta: -15,
        reason: 'Iscritto ma non presentato',
        createdAt: daysFromNow(-10, 23),
      },
      {
        userId: marco.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.MANUAL_ADJUSTMENT,
        scoreDelta: 5,
        reason: 'Parzialmente giustificato: certificato medico',
        createdAt: daysFromNow(-8),
      },
      // Elena: 100 - 2 = 98
      {
        userId: elena.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.CANCELLED_EARLY,
        scoreDelta: -2,
        reason: 'Cancellata 3 giorni prima',
        createdAt: daysFromNow(-13),
      },
      // Luca: 100 - 15 + 3 = 88
      {
        userId: luca.id,
        eventId: null,
        action: ReliabilityAction.NO_SHOW,
        scoreDelta: -15,
        reason: 'No-show su evento precedente (evento eliminato)',
        createdAt: daysFromNow(-30),
      },
      {
        userId: luca.id,
        eventId: hackathonPrep.id,
        action: ReliabilityAction.ORGANIZER_BONUS,
        scoreDelta: 3,
        reason: 'Evento organizzato e completato con successo',
        createdAt: daysFromNow(-10, 23),
      },
    ],
  });

  // ---- Verification -------------------------------------------------------------
  const [userCount, tagCount, eventCount, participantCount, interestCount, historyCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.tag.count(),
      prisma.event.count(),
      prisma.eventParticipant.count(),
      prisma.userInterest.count(),
      prisma.reliabilityHistory.count(),
    ]);

  console.log('Seed completed:');
  console.log(`  users: ${userCount}, tags: ${tagCount}, events: ${eventCount}`);
  console.log(
    `  participations: ${participantCount}, interests: ${interestCount}, reliability entries: ${historyCount}`,
  );

  // Sample relational query — proves joins, ordering and counts work end-to-end.
  const upcoming = await prisma.event.findMany({
    where: { status: EventStatus.ACTIVE },
    orderBy: { startTime: 'asc' },
    include: {
      tags: { include: { tag: true } },
      _count: { select: { participants: true } },
    },
  });

  console.log('\nUpcoming events:');
  for (const event of upcoming) {
    const tagList = event.tags.map((link) => `#${link.tag.normalizedName}`).join(' ');
    const capacity = event.maxParticipants ?? '∞';
    console.log(
      `  - ${event.title} (${event._count.participants}/${capacity}) ${tagList}`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
