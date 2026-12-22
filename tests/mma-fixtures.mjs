export const sampleTime = '2026-12-22T20:00:00Z';
const red = { id: 'luna-reyes', name: 'Luna Reyes', photoUrl: null, countryName: 'Peru' };
const blue = { id: 'maria-sol', name: 'María Sol', photoUrl: null, countryName: null };

export const profile = {
  ...red, firstName: 'Luna', lastName: 'Reyes', nickname: null, division: 'women_flyweight',
  gender: 'women', isActive: true, age: null, heightCm: 165.1, reachCm: null,
  weightLbs: null, stance: null, team: null,
  record: { wins: 12, losses: 2, draws: null, noContests: 0 },
  winDistribution: { koWins: null, subWins: 4, decWins: 8 },
  careerStats: {
    sigStrikesLandedPerMin: null, strikingAccuracyPct: 52, sigStrikesAbsorbedPerMin: 2,
    strikingDefensePct: 0, takedownsAvgPer15Min: null, takedownAccuracyPct: null,
    takedownDefensePct: null, submissionsAvgPer15Min: null,
  },
};
const redRound = {
  sigStrikesLanded: 0, sigStrikesAttempted: 4, totalStrikesLanded: 3, totalStrikesAttempted: 6,
  takedownsLanded: null, takedownsAttempted: null, knockdowns: 0, subAttempts: null,
  controlTimeSeconds: null, sigStrikesTarget: { head: 0, body: null, leg: 0 },
};
export const fight = {
  id: '13579', eventId: 'ufc-900', liveTrackingId: 'ufc-13579',
  status: 'live', segment: 'main', order: 1001, weightClass: "Women's Flyweight",
  isMainEvent: true,
  division: 'women_flyweight', scheduledRounds: 3, isTitleFight: false,
  redFighter: red, blueFighter: blue,
  result: null, roundStats: [{ round: 2, red: redRound, blue: null }],
};
export const event = {
  id: 'ufc-900', name: 'UFC 900: Reyes vs Sol', shortName: 'UFC 900',
  promotion: 'UFC', status: 'live', dateIso: sampleTime, venue: null, city: 'Lima',
  countryName: 'Peru', posterUrl: null, fights: [fight],
};
export const past = {
  ...event, id: 'ufc-899', name: 'UFC 899', shortName: 'UFC 899', status: 'completed',
  dateIso: '2026-12-12T20:00:00Z',
  fights: [{ ...fight, id: '13578', eventId: 'ufc-899', status: 'completed',
    result: { winnerCorner: 'red', method: null, methodLabel: 'Technical decision', methodDetail: null, round: null, time: null },
  }],
};
export const upcoming = { ...event, id: 'ufc-901', name: 'UFC 901', shortName: 'UFC 901',
  status: 'upcoming', dateIso: '2027-01-01T20:00:00Z', fights: null };
export const live = {
  state: 'tracking', providerLagSeconds: 60, recommendedPollSeconds: 10,
  events: [{ eventId: event.id }],
  liveFights: [{
    fightId: 'ufc-13579', eventId: event.id, status: 'live', currentRound: 2, clock: '2:14',
    redName: 'Luna Reyes', blueName: 'María Sol',
  }],
};
const meta = { stale: false, fetchedAt: sampleTime };
export const fixtures = {
  '/home': {
    data: { featuredEvent: event, nextCountdownEvent: upcoming, recentResults: past.fights, live },
    meta: { upcoming: meta, recent: meta, live: meta },
  },
  '/events/search?q=ufc%20300': { data: [{
    ...past, id: 'ufc-300-pereira-vs-hill', title: 'UFC 300',
    name: 'UFC 300: Pereira vs Hill', shortName: 'UFC 300',
    dateIso: '2024-04-14T02:00:00Z', eventTimeZone: 'America/New_York', fights: null,
  }], meta },
  '/events/ufc-300-pereira-vs-hill': { data: {
    ...past, id: 'ufc-300-pereira-vs-hill', name: 'UFC 300: Pereira vs Hill',
    shortName: 'UFC 300', dateIso: '2024-04-14T02:00:00Z', eventTimeZone: 'America/New_York',
    fights: past.fights.map(fight => ({ ...fight, isMainEvent: undefined, roundStats: [] })),
  }, meta },
  '/events?filter=upcoming': { data: [event, upcoming], meta },
  '/events?filter=past': { data: [past], meta },
  '/events/ufc-900': { data: event, meta },
  '/events/ufc-901': { data: upcoming, meta },
  '/fights/13579': { data: { fight, event }, meta },
  '/fights/13578': { data: { fight: past.fights[0], event: past }, meta },
  '/rankings': {
    data: [
      { division: 'p4p_men', gender: 'men', champion: null,
        entries: [{ rank: 1, delta: null, fighter: { ...blue, id: 'victor-torres', name: 'Víctor Torres' } }] },
      { division: 'p4p_women', gender: 'women', champion: null, entries: [{ rank: 1, delta: null, fighter: red }] },
      { division: 'women_flyweight', gender: 'women',
        champion: { ...red, photoUrl: 'https://photos.example/luna.png' },
        entries: [{ rank: 1, delta: 0, fighter: blue }] },
    ], meta,
  },
  '/fighters?page=1': { data: { fighters: [profile], nextPage: 2 }, meta },
  '/fighters?page=2': { data: { fighters: [{ ...profile, ...blue, firstName: 'María', lastName: 'Sol' }], nextPage: null }, meta },
  '/fighters/search?q=luna%20reyes': { data: [profile], meta },
  '/fighters/luna-reyes': { data: profile, meta },
  '/fighters/luna-reyes/history': { data: {
    historyWindowDays: 30, hasMore: false,
    fights: [{ fightId: '13578', opponentName: 'María Sol', result: 'W', method: 'Technical decision',
      round: null, time: null, eventName: 'UFC 899', dateIso: '2026-12-12', isTitleFight: null }],
  }, meta },
  '/live': { data: live, meta },
};
