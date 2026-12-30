import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpCache, RequestError } from '../src/services/httpCache.ts';
import { HttpMmaProvider } from '../src/services/httpMmaProvider.ts';
import { applyLiveEvent, isEventWindow, selectLive } from '../src/services/liveMma.ts';
import { formatClock, formatEventDate, formatEventTime, formatPct, formatValue, getMonthKey, sumRoundStats } from '../src/utils/formatters.ts';
import { fightComparisonRows, formatDivisionLimit } from '../src/utils/fighter-comparison.ts';
import { bustAspectRatio, pairedPortraitHeight, preferredStandingPortrait, ufcPortraitCdn } from '../src/components/fighters/portrait-source.ts';
import { getAndroidLabOrigin, matchesAndroidLabOrigin } from '../src/features/live-activities/android-lab-origin.ts';
import { fixtures, sampleTime } from './mma-fixtures.mjs';

const base = 'https://test.roundx.invalid';

test('Android FCM lab blocks a stale local bundle when launched for a hosted origin', () => {
  const hosted = 'https://fcm-pilot.example.com';
  const local = getAndroidLabOrigin('http://127.0.0.1:8787');
  assert.equal(local, 'http://127.0.0.1:8787');
  assert.equal(matchesAndroidLabOrigin(local, hosted), false);
  assert.equal(matchesAndroidLabOrigin(local, undefined), true);
  assert.equal(matchesAndroidLabOrigin(local, local), true);

  const remote = getAndroidLabOrigin(hosted + '/some-path');
  assert.equal(remote, hosted);
  assert.equal(matchesAndroidLabOrigin(remote, hosted), true);
  assert.equal(matchesAndroidLabOrigin(remote, [hosted, hosted]), false);
  assert.equal(matchesAndroidLabOrigin(remote, ''), false);

  for (const invalid of [undefined, 'invalid', 'http://fcm-pilot.example.com', 'http://127.0.0.1:9999', 'https://user@fcm-pilot.example.com']) {
    assert.equal(getAndroidLabOrigin(invalid), null);
  }
  assert.equal(matchesAndroidLabOrigin(null, hosted), false);
  assert.equal(matchesAndroidLabOrigin(null, undefined), false);
});

function harness(payloads = fixtures) {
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
    return payloads[path] ? Response.json(payloads[path]) : new Response(null, { status: 404 });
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

test('fight comparison reuses persisted profiles and directory data without another request', async () => {
  const path = '/fighters/luna-reyes';
  const fightPath = '/fights/13579';
  const directory = fixtures['/fighters?page=1'];
  const h = harness({
    ...fixtures,
    [fightPath]: {
      ...fixtures[fightPath],
      data: {
        ...fixtures[fightPath].data,
        comparisonProfiles: [{ ...fixtures[path].data, heightCm: 180, age: 31 }],
      },
    },
    [path]: {
      ...fixtures[path],
      data: { ...fixtures[path].data, record: { wins: 0, losses: 0, draws: 0, noContests: 0 } },
    },
    '/fighters?page=1': {
      ...directory,
      data: { ...directory.data, fighters: [{ ...directory.data.fighters[0], reachCm: 170 }] },
    },
  });
  const warm = h.provider();
  await warm.getFighterById('luna-reyes');
  await warm.getFightersPage(1);
  const cold = h.provider();
  h.calls.length = 0;
  const { fight, comparisonProfiles } = await cold.getFightById('13579');
  const comparison = await cold.getCachedFightComparison([fight.redFighterId, fight.blueFighterId], comparisonProfiles);
  assert.equal(comparison['luna-reyes'].record.wins, 0);
  assert.equal(comparison['luna-reyes'].heightCm, 165.1);
  assert.equal(comparison['luna-reyes'].reachCm, 170);
  assert.equal(comparison['luna-reyes'].age, 31);
  assert.equal(comparison['maria-sol'].heightCm, null);
  assert.deepEqual(h.calls, ['/fights/13579']);
});

test('fight comparison loads both shared profiles on a clean launch without a profile request', async () => {
  const path = '/fights/13579';
  const red = fixtures['/fighters/luna-reyes'].data;
  const blue = { ...red, id: 'maria-sol', heightCm: 177.8, record: { wins: 0, losses: null, draws: null } };
  const h = harness({
    [path]: { ...fixtures[path], data: { ...fixtures[path].data, comparisonProfiles: [red, blue] } },
  });
  const api = h.provider();
  const { fight, comparisonProfiles } = await api.getFightById('13579');
  const comparison = await api.getCachedFightComparison([fight.redFighterId, fight.blueFighterId], comparisonProfiles);
  assert.equal(comparison['luna-reyes'].heightCm, red.heightCm);
  assert.equal(comparison['maria-sol'].heightCm, 177.8);
  assert.equal(comparison['maria-sol'].record.wins, 0);
  assert.equal(comparison['maria-sol'].record.losses, null);
  assert.deepEqual(h.calls, [path]);
});

test('fight comparison keeps a zero and a one-sided value, omitting rows that are unknown on both sides', async () => {
  const { translations } = await import('../src/i18n/translations.ts');
  const t = translations.es;
  const unknown = { record: { wins: null, losses: null, draws: null }, age: null, heightCm: null, reachCm: null, stance: '—' };
  assert.deepEqual(fightComparisonRows(unknown, unknown, 'es-PE', t), []);
  const rows = fightComparisonRows({ ...unknown, record: { ...unknown.record, wins: 0 }, heightCm: 165.1 }, unknown, 'es-PE', t);
  assert.deepEqual(rows.map(({ label, blue }) => [label, blue]), [[t.fight.record, '—'], [t.fight.height, '—']]);
  assert.match(rows[0].red, /^0-/);
  assert.equal(rows[1].redAdv, false);
  const measured = { ...unknown, heightCm: 182.88, reachCm: 177.8 };
  const metric = fightComparisonRows(measured, unknown, 'en-US', translations.en, 'metric');
  assert.deepEqual(metric.map(({ red }) => red), ['182.88 cm', '177.8 cm']);
  for (const system of ['us', 'uk']) {
    const imperial = fightComparisonRows(measured, unknown, 'en-US', translations.en, system);
    assert.deepEqual(imperial.map(({ red }) => red), ["6'0\"", '70"']);
  }
});

test('RAF weight limits use the device measurement system and preserve missing limits', () => {
  assert.equal(formatDivisionLimit(285, 'en-US', 'metric'), '129.3 kg');
  assert.equal(formatDivisionLimit(285, 'es-ES', 'metric'), '129,3 kg');
  assert.equal(formatDivisionLimit(285, 'es-PE', 'us'), '285 lb');
  assert.equal(formatDivisionLimit(null, 'en-US', 'metric'), null);
});

test('paired portraits keep standing photos large and fit the widest bust in a shared compact frame', () => {
  const standing = 'https://ufc.com/images/styles/athlete_bio_full_body/s3/standing.png';
  const headshot = 'https://ufc.com/images/styles/event_results_athlete_headshot/s3/headshot.png';
  assert.equal(preferredStandingPortrait({ photoUrl: headshot, standingPhotoUrl: standing }), standing);
  assert.equal(preferredStandingPortrait({ photoUrl: standing, standingPhotoUrl: 'another-standing.png' }), undefined);

  const full = bustAspectRatio(standing, 0.32);
  const bust = bustAspectRatio(headshot, 1.6);
  const wideBust = bustAspectRatio('https://photos.example/bust.png', 1.92);
  assert.equal(pairedPortraitHeight(222, 200, Math.max(full, full)), 222);
  assert.equal(pairedPortraitHeight(222, 200, Math.max(full, bust)), 127);
  assert.equal(pairedPortraitHeight(222, 200, Math.max(bust, wideBust)), 107);
});

test('fight cards retain an original standing portrait without replacing a known thumbnail', async () => {
  const headshot = 'https://ufc.com/images/styles/event_results_athlete_headshot/s3/fixture/headshot.png';
  const standing = 'https://ufc.com/images/styles/event_fight_card_upper_body_of_standing_athlete/s3/fixture/standing.png';
  const profilePath = '/fighters/luna-reyes';
  const detailPath = '/fights/13579';
  const detail = fixtures[detailPath];
  const api = harness({
    ...fixtures,
    [profilePath]: {
      ...fixtures[profilePath],
      data: { ...fixtures[profilePath].data, photoUrl: headshot },
    },
    [detailPath]: {
      ...detail,
      data: {
        ...detail.data,
        fight: {
          ...detail.data.fight,
          redFighter: { ...detail.data.fight.redFighter, photoUrl: standing },
        },
      },
    },
  }).provider();

  await api.getFighterById('luna-reyes');
  await api.getFightById('13579');
  const portrait = (await api.getFightersMap())['luna-reyes'];
  assert.equal(portrait.photoUrl, headshot);
  assert.equal(portrait.standingPhotoUrl, standing);

  const refreshed = await api.getFighterById('luna-reyes');
  assert.equal(refreshed.photoUrl, headshot);
  assert.equal(refreshed.standingPhotoUrl, standing);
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
  assert.equal(applyLiveEvent(event, { ...live, liveFights: [], events: [] }), event);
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

test('cleartext API addresses are restricted to explicitly enabled local replay', async () => {
  const { storage } = harness();
  const calls = [];
  const fetcher = async (url) => { calls.push(url); return Response.json({ data: [], meta: {} }); };
  const read = (url, local) => new HttpCache(url, storage, fetcher, Date.now, local).read('/events', 1000, false);
  const configuration = (error) => error instanceof RequestError && error.issue === 'configuration';
  await assert.rejects(read('http://192.168.1.92:8796', false), configuration);
  await assert.rejects(read('http://example.com', true), configuration);
  await assert.rejects(read('http://192.168.1.92@www.example.com', true), configuration);
  await read('http://192.168.1.92:8796/slow', true);
  assert.deepEqual(calls, ['http://192.168.1.92:8796/slow/v1/events']);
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

test('the language catalogs cover every message, placeholder and declared native locale', async () => {
  const { translations } = await import('../src/i18n/translations.ts');
  const { supportedLocales } = await import('../src/i18n/languages.ts');
  const { readFile } = await import('node:fs/promises');
  const app = JSON.parse(await readFile(new URL('../app.json', import.meta.url), 'utf8'));
  const [, localization] = app.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-localization');
  const keys = (obj, prefix = '') => Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : keys(value, prefix + key + '.'));
  const placeholders = (value) => [...value.matchAll(/\{\w+\}/g)].map((match) => match[0]).sort();
  const english = new Map(keys(translations.en));
  assert.equal(supportedLocales.length, 16);
  assert.deepEqual([...localization.supportedLocales].sort(), [...supportedLocales].sort());
  for (const locale of supportedLocales) {
    const catalog = new Map(keys(translations[locale]));
    assert.deepEqual([...catalog.keys()].sort(), [...english.keys()].sort(), locale);
    for (const [key, value] of catalog) {
      assert(value.trim(), `${locale} ${key}`);
      assert.deepEqual(placeholders(value), placeholders(english.get(key)), `${locale} ${key}`);
    }
    assert.equal(catalog.get('rankings.p4p'), 'PxP');
  }
});

test('device detection preserves supported regions and resolves both Chinese writing systems', async () => {
  const { resolveLocale, readLanguagePreference, supportedLocales } = await import('../src/i18n/languages.ts');
  for (const locale of supportedLocales) {
    assert.equal(readLanguagePreference(locale), locale);
    assert.equal(resolveLocale(locale, [{ languageTag: 'sv-SE' }]).locale, locale);
  }
  assert.deepEqual(resolveLocale('system', [{ languageTag: 'es', regionCode: 'PE' }]), { locale: 'es', formatLocale: 'es-PE' });
  assert.deepEqual(resolveLocale('system', [{ languageTag: 'pt-PT' }]), { locale: 'pt', formatLocale: 'pt-PT' });
  assert.deepEqual(resolveLocale('system', [{ languageTag: 'zh-HK' }]), { locale: 'zh-Hant', formatLocale: 'zh-HK' });
  assert.equal(resolveLocale('system', [{ languageTag: 'zh-Hans-TW' }]).locale, 'zh-Hans');
  assert.deepEqual(resolveLocale('system', [{ languageTag: 'zh-Hant', regionCode: 'HK' }]), { locale: 'zh-Hant', formatLocale: 'zh-Hant-HK' });
  assert.deepEqual(resolveLocale('system', [{ languageTag: 'invalid tag' }, { languageTag: 'in_ID' }]), { locale: 'id', formatLocale: 'id-ID' });
  assert.equal(resolveLocale('system', [{ languageTag: 'sv-SE' }]).locale, 'en');
  assert.equal(resolveLocale('system', []).locale, 'en');
  assert.equal(readLanguagePreference('constructor'), 'system');
  assert.equal(readLanguagePreference(undefined), 'system');
  assert.equal(resolveLocale('ar', [{ languageTag: 'es-PE' }]).locale, 'ar');
});

test('regional formatting uses the selected decimal mark and digits, preserving unknown values', async () => {
  const { formatNumber, formatPercent, formatDigits } = await import('../src/utils/formatters.ts');
  assert.equal(formatNumber(1.5, 'de-DE', 2), '1,50');
  assert.equal(formatPercent(62.07, 'fr-FR').replace(/\s/g, ''), '62,07%');
  assert.equal(formatDigits('R1 · 0:58', 'ar-EG'), '\u2066R١ \u200E·\u200E ٠:٥٨\u2069');
  assert.equal(formatNumber(null, 'ja-JP'), '—');
});

test('known MMA labels are translated without replacing unknown source data', async () => {
  const { translateApiLabel } = await import('../src/i18n/api-labels.ts');
  const { translations } = await import('../src/i18n/translations.ts');
  assert.equal(translateApiLabel('Catch Weight', translations.de), 'Vereinbartes Gewicht');
  assert.equal(translateApiLabel('Southpaw', translations.ar), 'وقفة يسارية');
  assert.equal(translateApiLabel('Technical decision', translations.ja), 'テクニカル判定');
  assert.equal(translateApiLabel('Armbar', translations.es), 'Palanca de brazo');
  assert.equal(translateApiLabel('Decision - Split', translations.pl), translations.pl.methods['S-DEC']);
  assert.equal(translateApiLabel('UFC Apex', translations.es), 'UFC Apex');
});

test('country names from backend payloads localize without Intl.DisplayNames', async () => {
  const { fighterCountry, localizeRegion } = await import('../src/i18n/regions.ts');
  const { translations } = await import('../src/i18n/translations.ts');
  const fighter = await harness().provider().getFighterById('luna-reyes');
  assert.equal(fighter.countryCode, undefined);
  assert.equal(fighterCountry(fighter, 'es'), 'Perú');
  assert.equal(fighterCountry(fighter, 'ja'), 'ペルー');
  assert.equal(localizeRegion(null, 'U.S.A.', 'es'), 'Estados Unidos');
  assert.equal(localizeRegion('br', null, 'ar'), 'البرازيل');
  assert.equal(localizeRegion(undefined, 'Unknown territory', 'pl'), 'Unknown territory');
  for (const locale of Object.keys(translations)) {
    assert(localizeRegion('GB', null, locale));
  }
});

test('plural and dual match counts follow the selected language', async () => {
  const { formatCount } = await import('../src/i18n/counts.ts');
  const { translations: t } = await import('../src/i18n/translations.ts');
  assert.equal(formatCount(1, 'bouts', 'es', 'es-PE', t.es), '1 combate');
  assert.equal(formatCount(21, 'fighters', 'ru', 'ru-RU', t.ru), '21 боец');
  assert.equal(formatCount(12, 'events', 'ru', 'ru-RU', t.ru), '12 турниров');
  assert.equal(formatCount(22, 'events', 'pl', 'pl-PL', t.pl), '22 gale');
  assert.equal(formatCount(2, 'bouts', 'ar', 'ar-EG', t.ar), 'نزالان');
  assert.equal(formatCount(3, 'bouts', 'ar', 'ar-EG', t.ar), '٣ نزالات');
  assert.equal(formatCount(3, 'bouts', 'ja', 'ja-JP', t.ja), '3試合');
});

test('RAF keeps isolated paths and reuses cached cards, including after restarting the provider', async () => {
  const { HttpRafProvider } = await import('../src/services/httpRafProvider.ts');
  const { fetchRafFixture, rafFixtureIds } = await import('../src/data/rafFixtures.ts');
  const h = harness();
  const calls = [];
  const fetcher = async (url, init) => {
    const path = new URL(url).pathname;
    calls.push(path);
    if (path.startsWith('/v1/raf/')) return fetchRafFixture(url, init);
    return Response.json(fixtures[path.slice(3)]);
  };
  const cache = new HttpCache(base, h.storage, fetcher);
  const raf = new HttpRafProvider(cache);
  const ufc = new HttpMmaProvider(cache);
  const id = rafFixtureIds;
  const [first, second, ufcProfile] = await Promise.all([
    raf.card(id.event, {}), raf.card(id.event, {}), ufc.getFighterById('luna-reyes'),
  ]);
  assert.deepEqual(first, second);
  assert.equal(first.organization, 'raf');
  assert.equal(first.discipline, 'freestyle_wrestling');
  assert.equal(ufcProfile.name, 'Luna Reyes');
  const fresh = new HttpRafProvider(new HttpCache(base, h.storage, fetcher));
  const bout = await fresh.bout(id.bout, id.event, {});
  assert.deepEqual(bout.periods, [{ period: 1, scores: [6, 0] }, { period: 2, scores: [4, 0] }]);
  assert.equal(bout.result.method, 'tech_fall');
  assert.equal(bout.athletes[1].takedowns, 0);
  assert.equal('roundStats' in bout, false);
  assert.deepEqual(calls.sort(), ['/v1/fighters/luna-reyes', '/v1/fighters/luna-reyes/history', '/v1/raf/events/raf13']);
});

test('RAF catalog, roster, title and division use fixture-backed HTTP routes', async () => {
  const { HttpRafProvider } = await import('../src/services/httpRafProvider.ts');
  const { fetchRafFixture, rafFixtureIds } = await import('../src/data/rafFixtures.ts');
  const calls = [];
  const raf = new HttpRafProvider(new HttpCache(base, harness().storage, (url, init) => {
    calls.push(url.slice(base.length));
    return fetchRafFixture(url, init);
  }));
  const catalog = await raf.events('all', {});
  const past = await raf.events('past', {});
  const upcoming = await raf.events('upcoming', {});
  assert.equal(past.length + upcoming.length, catalog.length);
  assert.deepEqual(calls, ['/v1/raf/events?filter=all']);
  const roster = await raf.directory(1, {});
  const search = await raf.search('colby', {});
  assert.equal(search[0].id, rafFixtureIds.athlete);
  assert.ok(roster.athletes.some(({ id }) => id === search[0].id));
  assert.equal((await raf.history(search[0].id, 1, {})).bouts[0].id, rafFixtureIds.bout);
  const titles = await raf.champions({});
  assert.ok(titles.some(({ vacant, champion }) => vacant && champion === null));
  assert.equal((await raf.division('men-heavyweight', {})).athletes.length, 2);
});

test('RAF reads photo rights without rewriting them and does not match UFC ids in its cache', async () => {
  const { HttpRafProvider } = await import('../src/services/httpRafProvider.ts');
  const photo = { url: 'https://images.test/original.webp', credit: '© Real American Freestyle',
    license: 'All rights reserved', attributionUrl: 'https://example.test/source', licenseUrl: null };
  const path = '/raf/athletes/luna-reyes';
  const h = harness();
  const fetcher = async (url) => {
    const path = new URL(url).pathname.slice(3);
    h.calls.push(path);
    return Response.json(path.startsWith('/raf') ? { data: { name: 'Fixture RAF', headshot: photo }, meta: {} }
      : fixtures[path]);
  };
  const cache = new HttpCache(base, h.storage, fetcher);
  const mma = new HttpMmaProvider(cache);
  const raf = new HttpRafProvider(cache);
  assert.equal((await mma.getFighterById('luna-reyes')).name, 'Luna Reyes');
  assert.deepEqual((await raf.athlete('luna-reyes', {})).headshot, photo);
  assert.deepEqual(h.calls, ['/fighters/luna-reyes', '/fighters/luna-reyes/history', path]);
});

test('organization preference defaults to UFC and RAF terminology covers all app locales', async () => {
  const { readOrganization } = await import('../src/types/organization.ts');
  const { rafCatalogs, rafLabels } = await import('../src/i18n/raf.ts');
  const { supportedLocales } = await import('../src/i18n/languages.ts');
  assert.equal(readOrganization(undefined), 'ufc');
  assert.equal(readOrganization('unknown'), 'ufc');
  assert.equal(readOrganization('raf'), 'raf');
  assert.deepEqual(Object.keys(rafCatalogs).sort(), [...supportedLocales].sort());
  assert.ok(Object.values(rafCatalogs).every((entries) => entries.length === 14 && entries.every(Boolean)));
  assert.equal(rafLabels('es').techFall, 'Superioridad técnica');
  assert.match(rafLabels('ar').wrestling, /\p{Script=Arabic}/u);
});

test('RAF rankings reuse paged directory profiles and only accept reliable matches', async () => {
  const { HttpRafProvider } = await import('../src/services/httpRafProvider.ts');
  const { matchRafProfile, rankedAthleteOnBoard } = await import('../src/utils/raf-ranking-profiles.ts');
  const ranked = { name: 'Lucía Núñez', officialSlug: 'lucia-nunez', profileId: null, wins: 4, losses: 1 };
  const found = { id: 'lucia-nunez', name: 'Lucia Nunez', headshot: { url: 'https://images.example.test/photo.jpg' } };
  const other = { id: 'lucia-nunez-other', name: 'Lucía Núñez' };
  assert.equal(matchRafProfile(ranked, [other], false), undefined);
  assert.equal(matchRafProfile(ranked, [other, { ...other, id: 'third' }], true), undefined);
  assert.equal(matchRafProfile(ranked, [{ ...found, name: 'Someone Else' }, other], true), undefined);
  assert.deepEqual(matchRafProfile(ranked, [found], false), found);

  const h = harness();
  const cache = new HttpCache(base, h.storage, async (url) => {
    const path = new URL(url).pathname + new URL(url).search;
    const page = path.endsWith('page=1') ? { athletes: [other], nextPage: 2 } : { athletes: [found], nextPage: null };
    h.calls.push(path);
    return Response.json({ data: page, meta: {} });
  });
  const provider = new HttpRafProvider(cache);
  const all = await provider.rankingsDirectory([ranked], {});
  assert.deepEqual(matchRafProfile(ranked, all.athletes, all.complete), found);
  await provider.rankingsDirectory([ranked], {});
  assert.deepEqual(h.calls, ['/v1/raf/athletes?page=1', '/v1/raf/athletes?page=2']);
  assert.equal(rankedAthleteOnBoard({ champion: null, entries: [{ rank: 3, athlete: ranked }] }, 'lucia-nunez').rank, 3);
});

test('favorites save local list snapshots, isolate shared IDs and restore without provider requests', async () => {
  const { createFavoritesStore, favoriteKey } = await import('../src/services/favoritesStore.ts');
  const h = harness();
  const provider = h.provider();
  const fighter = await provider.getFighterById('luna-reyes');
  const ufc = { organization: 'ufc', fighter };
  const raf = {
    organization: 'raf', fighter: { ...fighter, name: 'RAF fixture' }, profileId: fighter.id,
    headshot: { url: base + '/raf.jpg', credit: 'RAF fixture' },
  };

  const store = createFavoritesStore(h.storage);
  await store.load();
  store.toggle(ufc);
  store.toggle(raf);
  assert.notEqual(favoriteKey(ufc), favoriteKey(raf));
  assert.equal(store.getSnapshot().entries.length, 2);
  await store.save();

  h.calls.length = 0;
  h.setOffline();
  const restarted = createFavoritesStore(h.storage);
  await restarted.load();
  const [savedRaf, savedUfc] = restarted.getSnapshot().entries;
  assert.equal(savedRaf.fighter.name, 'RAF fixture');
  assert.deepEqual(savedRaf.headshot, raf.headshot);
  assert.deepEqual(savedUfc.fighter.record, fighter.record);
  assert.equal('history' in savedUfc.fighter, false);

  restarted.toggle(ufc);
  assert.deepEqual(restarted.getSnapshot().entries.map(({ organization }) => organization), ['raf']);
  await restarted.save();

  const reopened = createFavoritesStore(h.storage);
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().entries.map(({ organization }) => organization), ['raf']);
  assert.deepEqual(h.calls, []);
});

test('RAF ranking favorites share verified profile identities and ignore unlinked lookalikes', async () => {
  const { createFavoritesStore, isSameFavorite } = await import('../src/services/favoritesStore.ts');
  const h = harness();
  const fighter = await h.provider().getFighterById('luna-reyes');
  const ranking = {
    organization: 'raf', fighter,
    ranking: { boardId: 'champions', athleteKey: 'luna-reyes', officialSlug: 'luna-reyes', basic: true },
  };
  const profile = { organization: 'raf', fighter: { ...fighter, name: 'LÚNA REYES' }, profileId: fighter.id };
  assert.equal(isSameFavorite(ranking, profile), true);
  assert.equal(isSameFavorite(ranking, { ...profile, fighter: { ...fighter, name: 'Someone else' } }), false);
  assert.equal(isSameFavorite(ranking, { ...profile, profileId: 'another-profile' }), false);

  const store = createFavoritesStore(h.storage);
  await store.load();
  store.toggle(ranking);
  const otherBoard = { ...ranking, ranking: { ...ranking.ranking, boardId: 'contenders' } };
  assert.equal(isSameFavorite(store.getSnapshot().entries[0], otherBoard), true);
  store.toggle(profile);
  assert.deepEqual(store.getSnapshot().entries, []);
});

test('rapid favorite toggles persist in order and failed storage writes can be retried', async () => {
  const { createFavoritesStore } = await import('../src/services/favoritesStore.ts');
  const h = harness();
  const ufc = { organization: 'ufc', fighter: await h.provider().getFighterById('luna-reyes') };
  const entries = [];
  let fail = true;
  const store = createFavoritesStore({
    getItem: h.storage.getItem,
    async setItem(key, value) {
      if (fail) throw new Error('Storage unavailable');
      await new Promise((resolve) => setImmediate(resolve));
      entries.push(JSON.parse(value).length);
      await h.storage.setItem(key, value);
    },
  });

  await store.load();
  store.toggle(ufc);
  await store.save();
  assert.equal(store.getSnapshot().writeFailed, true);
  assert.equal(store.getSnapshot().entries.length, 1);

  fail = false;
  await store.save();
  assert.equal(store.getSnapshot().writeFailed, false);
  store.toggle(ufc);
  store.toggle(ufc);
  store.toggle(ufc);
  assert.deepEqual(store.getSnapshot().entries, []);
  await store.save();
  assert.deepEqual(entries, [1, 0, 1, 0, 0]);

  const restarted = createFavoritesStore(h.storage);
  await restarted.load();
  assert.deepEqual(restarted.getSnapshot().entries, []);
});

test('favorites have messages for all supported locales', async () => {
  const { favoriteLabels } = await import('../src/i18n/favorites.ts');
  const { supportedLocales } = await import('../src/i18n/languages.ts');
  assert.deepEqual(Object.keys(favoriteLabels).sort(), [...supportedLocales].sort());
  assert.ok(Object.values(favoriteLabels).every((labels) => Object.values(labels).every(Boolean)));
});

test('Android live tracking has notification, lab, and settings strings for every app locale', async () => {
  const { readFile } = await import('node:fs/promises');
  const { supportedLocales } = await import('../src/i18n/languages.ts');
  const { androidLiveUpdateStyleLabels } = await import('../src/i18n/android-live-updates.ts');
  const { androidLabLabels } = await import('../src/features/live-activities/android-lab-labels.ts');
  const res = new URL('../modules/roundx-android-live-updates/android/src/main/res/', import.meta.url);
  async function names(qualifier) {
    const xml = await readFile(new URL(`values${qualifier}/strings.xml`, res), 'utf8');
    return [...xml.matchAll(/<string name="([^"]+)">[^<]+<\/string>/g)].map((match) => match[1]).sort();
  }
  const baseline = await names('');
  const qualifiers = { id: '-in', 'zh-Hans': '-b+zh+Hans', 'zh-Hant': '-b+zh+Hant', en: '' };
  for (const locale of supportedLocales) {
    assert.deepEqual(await names(qualifiers[locale] ?? `-${locale}`), baseline, locale);
    assert.ok(androidLiveUpdateStyleLabels[locale].every((label) => label.trim()), locale);
    assert.ok(Object.values(androidLabLabels(locale)).every((label) => label?.trim()), locale);
  }
});

test('account actions and Firebase errors have labels in every supported locale', async () => {
  const { supportedLocales } = await import('../src/i18n/languages.ts');
  const { accountLabels } = await import('../src/i18n/account.ts');
  const { accountIssue } = await import('../src/features/accounts/errors.ts');
  const errors = {
    'auth/account-exists-with-different-credential': 'conflict',
    'auth/user-mismatch': 'differentAccount',
    'auth/user-token-expired': 'session',
    'auth/network-request-failed': 'network',
    PLAY_SERVICES_NOT_AVAILABLE: 'googleUnavailable',
  };
  for (const [code, issue] of Object.entries(errors)) assert.equal(accountIssue({ code }), issue);
  const keys = Object.keys(accountLabels.en);
  for (const locale of supportedLocales) {
    assert.deepEqual(Object.keys(accountLabels[locale]), keys, locale);
    assert.ok(Object.values(accountLabels[locale]).every((text) => text.trim()), locale);
  }
});

test('accounts respect Retry-After across sync and deletion without invalidating the session or replaying a request', async () => {
  const { createAccountRequest } = await import('../src/features/accounts/request.ts');
  const { accountIssue } = await import('../src/features/accounts/errors.ts');
  let now = Date.UTC(2026, 11, 30, 8);
  const calls = [];
  let issuedTokens = 0;
  const user = { getIdToken: async () => { issuedTokens++; return 'fixture-token'; } };
  const request = createAccountRequest('https://accounts.example.test/v1/account', async (_url, init) => {
    calls.push(init.method);
    assert.equal(init.headers.Authorization, 'Bearer fixture-token');
    if (calls.length === 1) return new Response(null, { status: 429, headers: { 'Retry-After': '17' } });
    if (calls.length === 2) return new Response(null, {
      status: 503, headers: { 'Retry-After': new Date(now + 9000).toUTCString() },
    });
    return new Response(null, { status: 204 });
  }, () => now);
  const send = (method) => request(user, method, new AbortController());

  await assert.rejects(send('PUT'), (error) => accountIssue(error) === 'unavailable' && error.retryAt === now + 17_000);
  now += 16_999;
  await assert.rejects(send('DELETE'), (error) => accountIssue(error) === 'unavailable' && error.retryAt === now + 1);
  assert.deepEqual(calls, ['PUT']);
  assert.equal(issuedTokens, 1);
  now++;
  await assert.rejects(send('PUT'), (error) => accountIssue(error) === 'unavailable' && error.retryAt === now + 9000);
  now += 9000;
  assert.equal((await send('DELETE')).status, 204);
  assert.deepEqual(calls, ['PUT', 'PUT', 'DELETE']);
  assert.equal(issuedTokens, 3);
});

test('an account request rechecks the cooldown after waiting for a token', async () => {
  const { createAccountRequest } = await import('../src/features/accounts/request.ts');
  let releaseToken;
  const slowToken = new Promise((resolve) => { releaseToken = resolve; });
  let fetches = 0;
  const request = createAccountRequest('https://accounts.example.test/v1/account', async () => {
    fetches++;
    return new Response(null, { status: 429, headers: { 'Retry-After': 'invalid' } });
  }, () => 10_000);
  const deletion = request({ getIdToken: () => slowToken }, 'DELETE', new AbortController());
  await assert.rejects(request({ getIdToken: async () => 'token' }, 'PUT', new AbortController()),
    (error) => error.issue === 'unavailable' && error.retryAt === 70_000);
  releaseToken('token');
  await assert.rejects(deletion, (error) => error.issue === 'unavailable' && error.retryAt === 70_000);
  assert.equal(fetches, 1);
});

test('an account cooldown survives a new client instance and is scoped to the API origin', async () => {
  const { createAccountRequest } = await import('../src/features/accounts/request.ts');
  const values = new Map();
  const storage = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
  };
  let now = 10_000;
  const user = { getIdToken: async () => 'fixture-token' };
  let calls = 0;
  const send = (request) => request(user, 'PUT', new AbortController());
  const fetch = async () => {
    calls++;
    return calls === 1 ? new Response(null, { status: 429, headers: { 'Retry-After': '10' } }) : new Response(null, { status: 200 });
  };
  const make = (host) => createAccountRequest(`https://${host}.example.test/v1/account`, fetch, () => now, storage);
  await assert.rejects(send(make('pilot')), (error) => error.retryAt === 20_000);
  const reopened = make('pilot');
  await assert.rejects(send(reopened), (error) => error.retryAt === 20_000);
  assert.equal(calls, 1);
  assert.equal((await send(make('other'))).status, 200);
  now = 20_000;
  assert.equal((await send(reopened)).status, 200);
});
