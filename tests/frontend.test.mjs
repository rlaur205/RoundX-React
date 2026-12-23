import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpCache, RequestError } from '../src/services/httpCache.ts';
import { HttpMmaProvider } from '../src/services/httpMmaProvider.ts';
import { applyLiveEvent, isEventWindow, selectLive } from '../src/services/liveMma.ts';
import { formatClock, formatEventDate, formatEventTime, formatPct, formatValue, getMonthKey, sumRoundStats } from '../src/utils/formatters.ts';
import { ufcPortraitCdn } from '../src/components/fighters/portrait-source.ts';
import { fixtures, sampleTime } from './mma-fixtures.mjs';

const base = 'https://test.roundx.invalid';
function harness() {
  const disk = new Map();
  const storage = {
    async getItem(key) { return disk.get(key) ?? null; },
    async setItem(key, value) { disk.set(key, value); },
  };
  const calls = [];
  let now = Date.parse(sampleTime);
  let offline = false;
  const fetcher = async (url) => {
    assert(url.startsWith(base + '/v1'));
    const path = url.slice((base + '/v1').length);
    calls.push(path);
    if (offline) throw new TypeError('Failed to fetch');
    return fixtures[path] ? Response.json(fixtures[path]) : new Response(null, { status: 404 });
  };
  const provider = () => new HttpMmaProvider(new HttpCache(base, storage, fetcher, () => now));
  return { calls, provider, storage, setOffline() { offline = true; }, advance(ms) { now += ms; } };
}

test('home, events and details reuse bundled references and expose missing cards', async () => {
  const h = harness();
  const api = h.provider();
  const home = await api.getHomeSnapshot();
  const upcoming = await api.getEvents('upcoming');
  const recent = await api.getEvents('past');
  const detail = await api.getEventById('ufc-900');
  const empty = await api.getEventById('ufc-901');
  const fight = await api.getFightById('13579');
  const result = await api.getFightById('13578');
  const map = await api.getFightersMap();
  assert.equal(home.nextCountdownEvent.id, upcoming[1].id);
  assert.equal(home.recentResults[0].id, recent[0].fights[0].id);
  assert.equal(detail.fights[0].id, fight.fight.id);
  assert.equal(detail.fights[0].isMainEvent, true);
  assert.equal(empty.cardAvailable, false);
  assert.equal(map[fight.fight.redFighterId].name, 'Luna Reyes');
  assert.equal(map[fight.fight.redFighterId].record.wins, null);
  assert.equal(result.fight.result.methodLabel, 'Technical decision');
  assert.equal(result.fight.result.round, null);
  assert.deepEqual(h.calls, ['/home', '/events?filter=upcoming', '/events?filter=past',
    '/events/ufc-900', '/events/ufc-901', '/fights/13579', '/fights/13578']);
});

test('rankings, paginated directory, normalized search and fighter history match contract', async () => {
  const h = harness();
  const api = h.provider();
  const [all, board] = await Promise.all([api.getRankings(), api.getRankings('women_flyweight')]);
  assert.equal(all.length, 3);
  assert.equal(board[0].championId, 'luna-reyes');
  assert.equal(h.calls.filter((path) => path === '/rankings').length, 1);
  assert.equal((await api.getFightersPage(1)).nextPage, 2);
  assert.equal((await api.getFightersPage(2)).fighters[0].id, 'maria-sol');
  assert.equal((await api.searchFighters('  LUNA  REYES ', 'women_flyweight'))[0].id, 'luna-reyes');
  assert.deepEqual(await api.searchFighters('luna reyes', 'heavyweight'), []);
  assert.deepEqual(await api.searchFighters('L'), []);
  const profile = await api.getFighterById('luna-reyes');
  assert.equal(profile.careerStats.strikingDefensePct, 0);
  assert.equal(profile.careerStats.sigStrikesLandedPerMin, null);
  assert.equal(profile.historyWindowDays, 30);
  assert.equal(profile.history[0].fightId, '13578');
  assert.equal(profile.history[0].methodDetail, 'Technical decision');
  assert.equal(h.calls.filter((path) => path.startsWith('/fighters/search')).length, 1);
});

test('only fresh tracking state marks an ID-linked fight live, with frozen clock sample', async () => {
  const api = harness().provider();
  const event = await api.getEventById('ufc-900');
  const live = await api.getLive();
  const now = Date.parse(sampleTime);
  assert.equal(event.fights[0].status, 'unknown');
  assert.equal(isEventWindow(event.dateIso, now), true);
  assert.equal(isEventWindow(event.dateIso, now + 9 * 60 * 60_000), false);
  const tracked = applyLiveEvent(event, selectLive(live, now + 100_000));
  assert.equal(tracked.fights[0].status, 'live');
  assert.equal(tracked.fights[0].clockSecondsRemaining, 134);
  assert.equal(tracked.fights[0].id, '13579');
  assert.equal(applyLiveEvent(event, selectLive(live, now + 360_000)).fights[0].status, 'unknown');
});

test('fighter photos enrich old summaries and survive later photo-less profiles and cards', async () => {
  const h = harness();
  const api = h.provider();
  const event = await api.getEventById('ufc-900');
  const id = event.fights[0].redFighterId;
  assert.equal((await api.getFightersMap())[id].photoUrl, undefined);
  await api.getRankings();
  const photo = 'https://photos.example/luna.png';
  assert.equal((await api.getFightersMap())[id].photoUrl, photo);
  assert.equal((await api.searchFighters('luna reyes'))[0].photoUrl, photo);
  assert.equal((await api.getFighterById(id)).photoUrl, photo);
  await api.getHomeSnapshot();
  assert.equal((await api.getFightersMap())[id].photoUrl, photo);
  assert.equal(h.calls.filter(path => path.startsWith('/fighters/' + id)).length, 2);
});

test('metrics keep null distinct from legitimate zero and incomplete totals stay unknown', async () => {
  const detail = await harness().provider().getFightById('13579');
  const totals = sumRoundStats(detail.fight.roundStats);
  assert.equal(totals.red.sigStrikesLanded, 0);
  assert.equal(totals.red.takedownsLanded, null);
  assert.equal(totals.blue.knockdowns, null);
  assert.equal(totals.red.sigStrikesTarget.body, null);
  assert.equal(sumRoundStats([...detail.fight.roundStats, { round: 3, red: null, blue: null }]).red.sigStrikesLanded, null);
  assert.equal(formatPct(0, 4), 0);
  assert.equal(formatPct(null, 4), null);
  assert.equal(formatClock(undefined), '—');
  assert.equal(formatValue(0), '0');
});

test('disk cache provides stale offline data and reports initial connection failure', async () => {
  const h = harness();
  const online = h.provider();
  await online.getEvents('past');
  h.advance(6 * 60_000);
  h.setOffline();
  const offline = h.provider();
  const statuses = [];
  assert.equal((await offline.getEvents('past', { onStatus: (state) => statuses.push(state) }))[0].id, 'ufc-899');
  assert.deepEqual(statuses, [{ stale: true, issue: 'network' }]);
  await assert.rejects(offline.getRankings(), { issue: 'network' });
});

test('cancellation is per subscriber and aborts the transport after the last subscriber leaves', async () => {
  const store = harness().storage;
  let start;
  let finish;
  let calls = 0;
  let transport;
  let started = new Promise((resolve) => { start = resolve; });
  const fetcher = (_url, { signal }) => {
    calls++;
    transport = signal;
    return new Promise((resolve, reject) => {
      finish = () => resolve(Response.json(fixtures['/rankings']));
      signal.addEventListener('abort', () => reject(new Error('cancelled')), { once: true });
      start();
    });
  };
  const http = new HttpCache(base, store, fetcher);
  const a = new AbortController();
  const b = new AbortController();
  const first = http.read('/rankings', 1000, false, { signal: a.signal });
  const second = http.read('/rankings', 1000, false, { signal: b.signal });
  const rejected = assert.rejects(first, /aborted/);
  await started;
  a.abort();
  await rejected;
  assert.equal(transport.aborted, false);
  finish();
  await second;
  assert.equal(calls, 1);

  started = new Promise((resolve) => { start = resolve; });
  const c = new AbortController();
  const third = http.read('/rankings', 1000, false, { signal: c.signal, force: true });
  const aborted = assert.rejects(third, /aborted/);
  await started;
  c.abort();
  await aborted;
  assert.equal(transport.aborted, true);
});

test('not found and Retry-After block duplicate traffic', async () => {
  const h = harness();
  const api = h.provider();
  assert.equal(await api.getFightById('missing'), null);
  assert.equal(await api.getFightById('missing'), null);
  assert.deepEqual(h.calls, ['/fights/missing']);

  let calls = 0;
  const cache = new HttpCache(base, h.storage, async () => {
    calls++;
    return new Response(null, { status: 503, headers: { 'Retry-After': '60' } });
  });
  await assert.rejects(cache.read('/live', 1000, false), RequestError);
  await assert.rejects(cache.read('/live', 1000, false, { force: true }), RequestError);
  assert.equal(calls, 1);
});

test('historical search normalizes terms, persists matches and opens cards without round stats', async () => {
  const h = harness();
  const api = h.provider();
  assert.deepEqual(await api.searchEvents('u'), []);
  const [first, second] = await Promise.all([
    api.searchEvents('  UFC  300 '), api.searchEvents('ufc 300'),
  ]);
  assert.deepEqual(first, second);
  assert.equal(first[0].cardAvailable, false);
  const event = await api.getEventById(first[0].id);
  assert.equal(event.cardAvailable, true);
  assert.equal(event.fights[0].isMainEvent, undefined);
  assert.equal(event.fights[0].result.winnerCorner, 'red');
  assert.deepEqual(event.fights[0].roundStats, []);
  assert.deepEqual(h.calls, ['/events/search?q=ufc%20300', '/events/ufc-300-pereira-vs-hill']);

  h.advance(7 * 60 * 60_000);
  h.setOffline();
  const statuses = [];
  const saved = await h.provider().searchEvents('UFC 300', { onStatus: state => statuses.push(state) });
  assert.deepEqual(saved, first);
  assert.deepEqual(statuses, [{ stale: true, issue: 'network' }]);
});

test('event displays the published time zone across UTC day and month boundaries', () => {
  const zone = 'America/New_York';
  assert.equal(formatEventDate('2024-04-14T02:00:00Z', 'en', zone), 'Sat, Apr 13');
  assert.match(formatEventTime('2024-04-14T02:00:00Z', 'en', zone), /10:00\sPM EDT/);
  assert.equal(getMonthKey('2024-05-01T02:00:00Z', zone), '2024-04');
});

test('UFC portraits use the equivalent CDN size and preserve encoded asset keys', () => {
  const path = '/styles/event_results_athlete_headshot/s3/2022-06/id%252Fathlete.png';
  const cdn = 'https://dmxg5wxfqgb4u.cloudfront.net';
  assert.equal(ufcPortraitCdn('https://ufc.com/images' + path + '?itok=x'), cdn + path);
  assert.equal(ufcPortraitCdn('https://www.ufcespanol.com/images' + path), cdn + path);
  assert.equal(ufcPortraitCdn(cdn + path), undefined);
  assert.equal(ufcPortraitCdn('https://ufc.com.example.org/images' + path), undefined);
  assert.equal(ufcPortraitCdn('http://ufc.com/images' + path), undefined);
  assert.equal(ufcPortraitCdn('https://ufc.com/images/banner.png'), undefined);
  assert.equal(ufcPortraitCdn('https://ufc.com/images/styles/teaser/s3/'), undefined);
});
