import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import test from 'node:test';

import { ApnsTransport, apnsPayload } from '../src/live-activities/apns.ts';
import { citoSnapshot } from '../src/live-activities/cito-source.ts';

const now = 1_800_000_000_000;
const fight = (id, order, status = 'upcoming') => ({
	id, order, status, eventId: 'test-event', scheduledRounds: 3, roundStats: [],
	redFighter: { name: `Red ${id}` }, blueFighter: { name: `Blue ${id}` },
});
const first = fight('ufc-1', 1002);
const second = fight('ufc-2', 1001);
const event = { id: 'test-event', status: 'upcoming', fights: [second, first] };
const board = (id, fields = {}) => ({ liveFights: [{
	fightId: id, eventId: event.id, status: 'live', currentRound: 1, clock: '2:00', ...fields,
}] });
const input = (fields = {}) => ({ event, cardAt: now, liveAt: now, remainingClock: true, ...fields });

test('a fresh event starts at the first confirmed card position', () => {
	const { snapshot } = citoSnapshot(input());
	assert.equal(snapshot.phase, 'upcoming');
	assert.equal(snapshot.bout.id, first.id);
	assert.equal(snapshot.nextBout.leftName, second.redFighter.name);
	assert.equal(snapshot.clock, undefined);
	assert.equal(snapshot.left, undefined);
});

test('a repeated clock does not move its anchor and an explicit pause freezes the sample', () => {
	const { snapshot: live } = citoSnapshot(input({ live: board(first.id) }));
	const { snapshot: repeated } = citoSnapshot(input({ live: board(first.id), liveAt: now + 60_000 }), live);
	assert.deepEqual(repeated.clock, live.clock);
	assert.equal(repeated.staleAtMs, live.staleAtMs);
	const { snapshot: paused } = citoSnapshot(input({
		live: board(first.id, { status: 'paused', clock: '1:10', stats: { red: { significant: 2 } } }),
		liveAt: now + 61_000,
	}), repeated);
	assert.deepEqual(paused.clock, { remainingSeconds: 70, running: false });
	assert.equal(paused.left.significant, 2);
	assert.equal(paused.left.knockdowns, undefined);
});

test('missing or unverified clocks remain absent and an old round is discarded', () => {
	const { snapshot } = citoSnapshot(input({
		remainingClock: false, live: board(first.id, { currentRound: 2, stats: { red: { knockdowns: 0 } } }),
	}));
	assert.equal(snapshot.clock, undefined);
	assert.equal(snapshot.left.knockdowns, 0);
	assert.equal(citoSnapshot(input({ live: board(first.id) }), snapshot), undefined);
	assert.equal(citoSnapshot(input(), snapshot), undefined);
});

test('a next live bout carries the confirmed previous winner and never inherits corner totals', () => {
	const { snapshot: live } = citoSnapshot(input({
		live: board(first.id, { stats: { red: { significant: 30 } } }),
	}));
	const completed = { ...first, status: 'completed', result: { winnerCorner: 'red', method: 'SUB', round: 1 } };
	const updated = { ...event, fights: [second, completed] };
	const { snapshot: next } = citoSnapshot(input({
		event: updated, live: board(second.id), liveAt: now + 60_000,
	}), live);
	assert.equal(next.bout.id, second.id);
	assert.equal(next.bout.order, live.bout.order + 1);
	assert.equal(next.lastBout.winner, 'left');
	assert.equal(next.left, undefined);
	const final = { ...second, status: 'completed', result: { winnerCorner: 'nc', round: 2 } };
	const end = citoSnapshot(input({
		event: { ...updated, status: 'completed', fights: [final, completed] }, cardAt: now + 120_000,
	}), next);
	assert.equal(end.end, true);
	assert.equal(end.snapshot.result.outcome, 'noContest');
	assert.equal(end.snapshot.nextBout, undefined);
});

test('APNs payload separates its Unix timestamp from the WidgetKit clock and expiry', () => {
	const snapshot = { phase: 'live', sampledAtMs: now, staleAtMs: now + 1_001 };
	const update = { timestamp: now / 1000, snapshot, end: false, important: false };
	assert.equal(apnsPayload(update).aps['stale-date'], now / 1000 + 2);
	assert.equal(apnsPayload(update).aps['content-state'].sampledAtMs, now);
	const ended = apnsPayload({ ...update, end: true }).aps;
	assert.equal(ended.event, 'end');
	assert.equal(ended['dismissal-date'], now / 1000 + 900);
	assert.equal(ended['stale-date'], undefined);
});

test('APNs uses a verifiable ES256 JWT, reuses it and classifies rejected tokens and limits', async () => {
	const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
	const env = {
		APNS_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }),
		APNS_KEY_ID: 'KEY1234567', APNS_TEAM_ID: 'TEAM123456', APNS_BUNDLE_ID: 'com.example.roundx',
		APNS_ENVIRONMENT: 'sandbox',
	};
	const token = 'aa'.repeat(32);
	const timestamp = Math.floor(Date.now() / 1000);
	const deliveries = [
		new Response(null, { status: 200 }),
		Response.json({ reason: 'BadDeviceToken' }, { status: 400 }),
		Response.json({ reason: 'TooManyRequests' }, { status: 429 }),
		Response.json({}, { status: 503 }),
	];
	let authorization;
	const calls = [];
	const transport = new ApnsTransport(env, async (url, options) => {
		calls.push(url);
		assert.equal(url, `https://api.sandbox.push.apple.com/3/device/${token}`);
		assert.equal(options.redirect, 'manual');
		assert.equal(options.headers['apns-topic'], 'com.example.roundx.push-type.liveactivity');
		assert.equal(options.headers['apns-push-type'], 'liveactivity');
		assert.equal(options.headers['apns-priority'], '5');
		const [header, body, signature] = options.headers.authorization.slice(7).split('.');
		assert.equal(JSON.parse(Buffer.from(header, 'base64url')).kid, env.APNS_KEY_ID);
		assert.equal(JSON.parse(Buffer.from(body, 'base64url')).iss, env.APNS_TEAM_ID);
		assert(verify('sha256', Buffer.from(`${header}.${body}`),
			{ key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
		authorization ??= options.headers.authorization;
		assert.equal(options.headers.authorization, authorization);
		return deliveries.shift();
	});
	const update = { timestamp, snapshot: { phase: 'live', sampledAtMs: timestamp * 1000 }, end: false, important: false };
	for (const expected of ['accepted', 'invalid', 'throttled', 'unavailable']) {
		assert.equal(await transport.send(token, update), expected);
	}
	assert.equal(await transport.send(token, { ...update, timestamp: timestamp - 360 }), 'rejected');
	assert.equal(calls.length, 4);
});
