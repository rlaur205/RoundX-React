import type { RafRankings, RafRankingBoard } from '@/types/raf-rankings';
import type { RafAthlete, RafBout, RafCard, RafDivision, RafTitle } from '@/types/raf';

const identity = { organization: 'raf', discipline: 'freestyle_wrestling' } as const;
const women = 'female';
const men = 'male';

function athlete(id: string, name: string, gender: string, country: string, age: number, heightCm: number,
  club: string, wins: number, losses: number): RafAthlete {
  return {
    ...identity, id, name, gender, country, countryName: null, hometown: null, club, division: null, age,
    birthDate: null, heightCm, record: { wins, losses, draws: 0, bouts: wins + losses }, headshot: null, titles: [],
  };
}

const colby = athlete('colby-covington', 'Colby Covington', men, 'USA', 38, 180, 'MMA Masters', 5, 0);
const belal = athlete('belal-muhammad', 'Belal Muhammad', men, 'PSE', 38, 180, 'Chicago Fight Team', 0, 1);
const arman = athlete('arman-tsarukyan', 'Arman Tsarukyan', men, 'ARM', 30, 170, 'American Top Team', 10, 1);
const henry = athlete('henry-cejudo', 'Henry Cejudo', men, 'USA', 39, 163, 'Fight Ready', 2, 1);
const wyatt = athlete('wyatt-hendrickson', 'Wyatt Hendrickson', men, 'USA', 26, 188, 'WCAP', 4, 0);
const lucia = athlete('lucia-yepez', 'Lucía Yépez', women, 'ECU', 25, 153, 'Team Ecuador', 3, 0);
const kyle = athlete('kyle-snyder', 'Kyle Snyder', men, 'USA', 31, 180, 'Penn State NLWC', 5, 1);
const athletes = [colby, belal, arman, henry, wyatt, lucia, kyle];

// Optional local media server for fixture-only visual checks.
const portraitOrigin = process.env.EXPO_PUBLIC_ROUNDX_FIXTURE_PORTRAITS;
if (portraitOrigin) {
  for (const entry of [colby, belal, arman, henry]) {
    entry.headshot = {
      url: portraitOrigin + '/' + entry.id + '.webp', width: null, height: null, kind: 'official',
      credit: '© Real American Freestyle', license: 'All rights reserved by the rights holder.',
      licenseUrl: null, attributionUrl: null,
    };
  }
}

function division(id: string, name: string, gender: string, limitLb: number | null,
  champion: RafAthlete | null): RafDivision {
  return { ...identity, id, name, gender, limitLb, champion, vacant: !champion };
}

const divisions = [
  division('men-heavyweight', 'Heavyweight', men, 285, wyatt),
  division('men-light-heavyweight', 'Light Heavyweight', men, 215, kyle),
  division('crossover-cruiserweight', 'Cruiserweight Crossover', men, null, colby),
  division('women-flyweight', 'Flyweight', women, 125, lucia),
  division('women-featherweight', 'Featherweight', women, 138, null),
];

const titles: RafTitle[] = divisions.map(({ id, name, gender, champion, vacant }) => ({
  ...identity, id, name, gender, champion, vacant, type: 'undisputed', division: name,
  previousChampion: null, lastUpdatedAt: null,
}));
for (const entry of athletes) {
  entry.titles = titles.filter((title) => title.champion?.id === entry.id)
    .map(({ id, name, type }) => ({ id, name, type }));
}

function card(id: string, name: string, startsAt: string, headline: string, venue: string, city: string,
  status: string): RafCard {
  return {
    ...identity, id, name, startsAt, date: startsAt.slice(0, 10), headline, venue, city, status,
    timeZone: 'America/New_York', localTime: null, country: 'USA', lastUpdatedAt: null,
    boutCount: 0, completedBoutCount: 0, bouts: [],
  };
}

const start = new Date(Date.now() + 31 * 86_400_000 + 5 * 3_600_000).toISOString();
const upcoming = card('raf17', 'RAF 17', start, 'Tsarukyan vs Cejudo', 'Bojangles Coliseum', 'Charlotte', 'scheduled');
const previous = card('raf13', 'RAF 13', '2026-09-19T00:00:00.000Z', 'Covington vs Muhammad', 'Watsco Center', 'Miami', 'completed');
const older = card('raf01', 'RAF 01', '2025-08-31T00:00:00.000Z', 'Nickal vs Cardenas', 'Wolstein Center', 'Cleveland', 'completed');

function bout(event: RafCard, order: number, first: RafAthlete, second: RafAthlete, weight: RafDivision,
  scores: number[][] | null): RafBout {
  const completed = scores !== null;
  const points = (index: number) => scores?.reduce((total, period) => total + period[index], 0) ?? null;
  return {
    ...identity, id: event.id + '--' + [first.id, second.id].sort().join('--'),
    event: { ...identity, id: event.id, name: event.name, date: event.date }, status: completed ? 'completed' : 'scheduled',
    order, slot: order === 1 ? 'MAIN EVENT' : null, titleFight: order === 1 ? 'championship' : null,
    weightClass: { id: weight.id, label: weight.name, limitLb: weight.limitLb, gender: weight.gender, crossover: weight.id.startsWith('crossover') },
    athletes: [first, second].map((entry, index) => ({
      ...identity, id: entry.id, name: entry.name, headshot: entry.headshot, score: points(index),
      takedowns: completed ? index === 0 ? 2 : 0 : null, result: completed ? index === 0 ? 'win' : 'loss' : null,
    })),
    winner: completed ? first : null,
    result: completed ? {
      method: points(0) === 10 && points(1) === 0 ? 'tech_fall' : 'decision',
      methodConfirmed: true, score: [points(0), points(1)].join('-'),
      winnerScore: points(0), loserScore: points(1), endPeriod: scores.length, endClock: '1:23', elapsedSeconds: null,
    } : null,
    periods: scores?.map((values, index) => ({ period: index + 1, scores: values })) ?? [],
    periodScoresReliable: completed, lastUpdatedAt: null,
  };
}

upcoming.bouts = [bout(upcoming, 1, arman, henry, divisions[2], null), bout(upcoming, 2, wyatt, kyle, divisions[0], null)];
previous.bouts = [bout(previous, 1, colby, belal, divisions[2], [[6, 0], [4, 0]]),
  bout(previous, 2, wyatt, kyle, divisions[0], [[3, 0], [0, 2], [2, 0]])];
const events = [upcoming, previous, older];
for (const event of events) {
  event.boutCount = event.bouts.length;
  event.completedBoutCount = event.bouts.filter(({ result }) => result).length;
}

export const rafFixtureIds = { event: previous.id, bout: previous.bouts[0].id, athlete: colby.id } as const;

// These fictional entries are served only by the development fixture provider.
const rankingFixture: RafRankings = {
  publishedAt: '2026-12-20',
  sourceUrl: 'https://www.realamericanfreestyle.com/rankings',
  boards: (['men', 'women', 'crossover'] as const).flatMap((group) => {
    const champion = { name: group === 'women' ? 'Camila Demo' : 'Alex Demo', profileId: null, wins: 5, losses: 1 };
    const contender = { name: 'Taylor Demo', profileId: null, wins: 4, losses: 2 };
    return [
      { id: group + '-p4p', name: 'PxP', group, kind: 'p4p', champion: null, vacant: false,
        entries: [{ rank: 1, athlete: champion }, { rank: 3, athlete: contender }] },
      { id: group === 'men' ? 'men-heavyweight' : group + '-division',
        name: group === 'men' ? 'Heavyweight' : group === 'women' ? 'Women’s Middleweight' : 'Cruiserweight Crossover',
        group, kind: 'division', champion: group === 'women' ? null : champion, vacant: group === 'women',
        entries: group === 'men' ? [{ rank: 1, athlete: contender }] : [] },
    ] satisfies RafRankingBoard[];
  }),
};

export const fetchRafFixture: typeof fetch = async (input) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  const [, , , resource, id, section] = url.pathname.split('/');
  const page = Number(url.searchParams.get('page') ?? 1);
  let data: unknown;
  switch (resource) {
    case 'events': {
      const filter = url.searchParams.get('filter');
      data = id ? events.find((event) => event.id === id)
        : events.filter((event) => filter === 'all' || (filter === 'past') === (event.status === 'completed'));
      break;
    }
    case 'bouts': data = events.flatMap((event) => event.bouts).find((bout) => bout.id === id); break;
    case 'athletes': {
      const profile = athletes.find((entry) => entry.id === id);
      data = !id ? { athletes: page === 1 ? athletes : [], nextPage: null } : section === 'history' && profile
        ? { bouts: previous.bouts.filter((bout) => bout.athletes.some((entry) => entry.id === id)), nextPage: null }
        : profile;
      break;
    }
    case 'search': {
      const query = url.searchParams.get('q') ?? '';
      data = athletes.filter(({ name }) => name.toLowerCase().includes(query)).map(({ id, name }) => ({ ...identity, id, name, type: 'athlete' }));
      break;
    }
    case 'divisions': {
      const selected = divisions.find((entry) => entry.id === id);
      data = !id ? divisions : selected && {
        ...selected, title: titles.find((title) => title.id === id), recentBouts: null,
        athletes: id === 'men-heavyweight' ? [wyatt, kyle] : selected.champion ? [selected.champion] : [],
      };
      break;
    }
    case 'rankings': data = rankingFixture; break;
    case 'champions': data = titles; break;
    case 'live': data = { ...identity, state: 'outside_event_window', recommendedPollSeconds: null, events: [] }; break;
  }
  const body = data === undefined ? { error: { code: 'not_found' } } : { data, meta: { fetchedAt: new Date().toISOString(), stale: resource === 'rankings' && process.env.EXPO_PUBLIC_ROUNDX_RANKINGS_DEMO_STALE === '1' } };
  return new Response(JSON.stringify(body), { status: data === undefined ? 404 : 200 });
};
