import { reset, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, expect, it, vi } from "vitest";

import { completedFight, scheduledEvent, upstream } from "./fixtures";

const event = "ufc-901";
const upcoming = "/api/v1/ufc/events/upcoming?includeBouts=true&limit=12";
const board = "/api/v1/ufc/live";
const invalid = "01".repeat(32);
const subscriber = (number: string) => number.repeat(32);
const store = () => env.MMA_DATA.getByName("cito-ufc-v1");
const object = () => env.LIVE_ACTIVITY_EVENTS.getByName(event);
const quota = () => runInDurableObject(store(), (_object, state) => state.storage.kv.get("quota") ?? null);

async function subscribe(owner: string, token: string) {
	return exports.default.fetch(`https://roundx.test/v1/live-activities/${event}/subscription`, {
		method: "PUT",
		headers: {
			"CF-Connecting-IP": "192.0.2.48", "Authorization": `Bearer ${owner}`, "Content-Type": "application/json",
		},
		body: JSON.stringify({ token, version: Date.now() }),
	});
}

afterEach(async () => {
	await reset();
	vi.unstubAllGlobals();
});

it("starts polling only after APNs verifies a token and shares one Cito refresh across devices", async () => {
	const cito: string[] = [];
	const pushes: string[] = [];
	const card = {
		...scheduledEvent(Date.now() - 60_000),
		bouts: [{ ...completedFight, status: "scheduled", eventSlug: event, winnerFighterSlug: null, method: null }],
	};
	vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
		const request = new Request(input, init);
		const url = new URL(request.url);
		if (url.host === "api.sandbox.push.apple.com") {
			const token = url.pathname.split("/").at(-1)!;
			pushes.push(token);
			return token === invalid ? Response.json({ reason: "BadDeviceToken" }, { status: 400 }) : new Response(null);
		}
		if (url.host === "www.ufc.com" || url.host === "www.ufcespanol.com") return new Response(null, { status: 404 });
		expect(url.host).toBe("api.citoapi.com");
		expect(request.headers.get("x-api-key")).toBe("fixture-key");
		cito.push(url.pathname + url.search);
		if (cito.at(-1) === upcoming) return upstream([card]);
		if (cito.at(-1) === board) return upstream({
			events: [], liveBouts: [{ boutId: "ufc-13579", currentRound: 1, currentTime: "2:50", status: "live" }],
		});
		throw new Error("Unexpected Cito fixture request");
	});

	expect((await exports.default.fetch("https://roundx.test/v1/events?filter=upcoming")).status).toBe(200);
	const quotaBefore = await quota();
	expect(cito).toEqual([upcoming]);
	expect((await subscribe(subscriber("11"), invalid)).status).toBe(200);
	expect(await runDurableObjectAlarm(object())).toBe(true);
	expect(cito).toEqual([upcoming]);
	expect(await quota()).toEqual(quotaBefore);

	const one = "02".repeat(32);
	const two = "03".repeat(32);
	for (const [owner, token] of [["11", one], ["22", two]]) {
		expect((await subscribe(subscriber(owner), token)).status).toBe(200);
	}
	expect(await runDurableObjectAlarm(object())).toBe(true);
	expect(cito).toEqual([upcoming]);
	expect(pushes).toEqual([invalid, one, two]);
	expect(await runDurableObjectAlarm(object())).toBe(true);
	expect(cito).toEqual([upcoming, board]);
	expect(pushes).toEqual([invalid, one, two, one, two]);
});
