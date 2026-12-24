import { router } from 'expo-router';

import type { EventCardData } from '@/components/events/event-title';
import type { Fight, Fighter, FightStatus } from '@/types/mma';
import type { RafAthlete, RafAthleteRef, RafBout, RafEvent, RafHeadshot } from '@/types/raf';

export function athletePortrait(athlete: RafAthleteRef & Partial<RafAthlete>, photo?: RafHeadshot | null): Fighter {
  return {
    id: athlete.id,
    name: athlete.name,
    firstName: '',
    lastName: '',
    photoUrl: (photo ?? athlete.headshot)?.url,
    countryCode: athlete.country ?? undefined,
    countryName: { en: athlete.countryName ?? null, es: athlete.countryName ?? null },
    isChampion: athlete.titles ? athlete.titles.length > 0 : undefined,
    division: null, gender: null, weightLbs: null, reachCm: null, stance: null,
    age: athlete.age ?? null,
    heightCm: athlete.heightCm ?? null,
    team: athlete.club ?? undefined,
    record: {
      wins: athlete.record?.wins ?? null, losses: athlete.record?.losses ?? null, draws: athlete.record?.draws ?? null,
      koWins: null, subWins: null, decWins: null,
    },
    careerStats: null,
    history: [],
  };
}

function status(value: string | null): FightStatus {
  switch (value) {
    case 'scheduled': return 'upcoming';
    case 'completed': case 'live': case 'cancelled': return value;
    default: return 'unknown';
  }
}

export function eventPresentation(event: RafEvent, bout?: RafBout): EventCardData {
  return {
    name: event.name,
    shortName: event.name,
    subtitle: event.headline ?? '',
    promotion: 'RAF',
    status: status(event.status),
    dateIso: event.startsAt ?? event.date,
    eventTimeZone: event.startsAt ? event.timeZone ?? undefined : 'UTC',
    venue: event.venue ?? '',
    city: event.city ?? '',
    fights: bout ? [boutPresentation(bout, true)] : [],
  };
}

export function featuredBout(bouts: RafBout[] | undefined) {
  return bouts?.find(({ slot }) => slot?.trim().toUpperCase() === 'MAIN EVENT')
    ?? bouts?.find(({ order }) => order === 1);
}

export function boutPresentation(bout: RafBout, main = featuredBout([bout]) === bout): Fight {
  const [red, blue] = bout.athletes;
  const winner = bout.winner?.id;
  const result = bout.result;
  return {
    id: bout.id,
    eventId: bout.event.id,
    status: status(bout.status),
    order: bout.order, segment: null, division: null, scheduledRounds: null,
    isMainEvent: main, isTitleFight: !!bout.titleFight,
    redFighterId: red?.id ?? '', blueFighterId: blue?.id ?? '',
    roundStats: [],
    result: result || winner ? {
      winnerCorner: winner && winner === red?.id ? 'red' : winner && winner === blue?.id ? 'blue' : null,
      method: null, methodDetail: { en: '', es: '' }, round: null, time: null,
    } : undefined,
  };
}

export function openRafEvent(id: string) {
  router.push({ pathname: '/raf/event/[id]', params: { id } });
}

export function openRafBout(bout: RafBout) {
  router.push({ pathname: '/raf/bout/[id]', params: { id: bout.id, event: bout.event.id } });
}

export function openRafAthlete(id: string) {
  router.push({ pathname: '/raf/athlete/[id]', params: { id } });
}
