import type { CardSegment } from "../../../src/types/mma";
import type { EventSummary, Fight, MmaEvent } from "../mma";

const sections = [
	{ id: "main-card", segment: "main", start: 1000 },
	{ id: "prelims-card", segment: "prelims", start: 2000 },
	{ id: "early-prelims", segment: "early_prelims", start: 3000 },
] as const;
const ufc = "https://www.ufc.com";
const ufcSpanish = "https://www.ufcespanol.com";
const maxPageBytes = 2 * 1024 * 1024;

interface OfficialBout {
	id: string;
	segment: CardSegment;
	order: number;
	names: [string, string];
	title: boolean | null;
}

export interface OfficialCard {
	start: string | null;
	prelims?: string;
	early?: string;
	bouts: OfficialBout[];
}

export function officialSlug(id: string): string {
	const numbered = id.match(/(?:^|-)ufc-\d{1,4}(?=-|$)/);
	return numbered ? numbered[0].replace(/^-/, "") : id;
}

function normalize(value: string): string {
	return value.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function timestamp(value: string | null): string | null {
	if (!value || !/^\d{9,10}$/.test(value)) return null;
	return new Date(Number(value) * 1000).toISOString();
}

function collect(apply: (value: string) => void): HTMLRewriterElementContentHandlers {
	let value = "";
	return {
		element(element) {
			value = "";
			element.onEndTag(() => apply(value));
		},
		text(chunk) {
			value = (value + chunk.text).slice(0, 2000);
		},
	};
}

async function parsePage(response: Response, rewriter: HTMLRewriter): Promise<void> {
	const reader = rewriter.transform(response).body?.getReader();
	if (!reader) return;
	try {
		let bytes = 0;
		while (true) {
			const { done, value } = await reader.read();
			if (done) return;
			bytes += value.byteLength;
			if (bytes > maxPageBytes) throw new Error("UFC page exceeds size limit");
		}
	} finally {
		await reader.cancel();
	}
}

function newsUrl(href: string): URL | undefined {
	const url = URL.parse(href, ufc);
	if (!url || (url.origin !== ufc && url.origin !== ufcSpanish) || !/^\/news\/[a-z0-9-]{1,180}$/.test(url.pathname)) return;
	const slug = url.pathname.slice("/news/".length);
	if (!slug.includes("results") || /(?:^|-)prelims?(?:-|$)/.test(slug)) return;
	return new URL(url.pathname, ufcSpanish);
}

async function readCard(response: Response) {
	const card: OfficialCard = { start: null, bouts: [] };
	let article: URL | undefined;
	let mainSectionTime: string | null = null;
	const rewriter = new HTMLRewriter()
		.on(".c-hero__headline-suffix[data-timestamp]", {
			element(element) { card.start ??= timestamp(element.getAttribute("data-timestamp")); },
		})
		.on(".c-hero a[href]", {
			element(element) { article ??= newsUrl(element.getAttribute("href") ?? ""); },
		});

	for (const { id, segment, start } of sections) {
		const section = "#" + id;
		const fight = section + " .c-listing-fight[data-fmid]";
		let current: OfficialBout | undefined;
		let position = 0;
		rewriter
			.on(section + " .c-event-fight-card-broadcaster__time[data-timestamp]", {
				element(element) {
					const iso = timestamp(element.getAttribute("data-timestamp"));
					if (!iso) return;
					if (segment === "main") mainSectionTime ??= iso;
					else if (segment === "prelims") card.prelims ??= iso;
					else card.early ??= iso;
				},
			})
			.on(fight, {
				element(element) {
					const boutId = element.getAttribute("data-fmid") ?? "";
					position++;
					if (!/^\d{1,20}$/.test(boutId) || position > 40) return;
					current = { id: boutId, segment, order: start + position, names: ["", ""], title: null };
					card.bouts.push(current);
					element.onEndTag(() => { current = undefined; });
				},
			})
			.on(fight + " .c-listing-fight__corner-name--red", collect((name) => {
				if (current) current.names[0] = normalize(name);
			}))
			.on(fight + " .c-listing-fight__corner-name--blue", collect((name) => {
				if (current) current.names[1] = normalize(name);
			}))
			.on(fight + " .c-listing-fight__class-text", collect((label) => {
				if (current && label.trim()) {
					current.title = /\b(?:title (?:bout|fight)|championship bout|(?:pelea|combate) por el t[ií]tulo)\b/i.test(label);
				}
			}));
	}
	await parsePage(response, rewriter);
	card.start ??= mainSectionTime;
	return { card, article };
}

async function readSpecialTitles(response: Response, bouts: OfficialBout[]): Promise<void> {
	let match: OfficialBout | undefined;
	const container = ".field--name-text";
	const rewriter = new HTMLRewriter()
		.on(container + " h3", collect((text) => {
			const heading = normalize(text);
			match = bouts.find(({ names }) => names.every((name) => name && heading.includes(name)));
			if (match && /\bBMF\s+(?:title|championship|belt)\b/i.test(text)) match.title = true;
		}))
		.on(container + " p", collect((text) => {
			// The opening paragraph under the matched result may identify the symbolic BMF title.
			const awarded = /\b(?:new BMF champion|nuevo campe[oó]n BMF|(?:hold|wins?|claims?|captures?|retains?|defends?) the (?:UFC[’']s )?BMF (?:title|belt)|BMF (?:title|belt) (?:was|is) on the line)\b/i;
			if (match && awarded.test(text)) match.title = true;
			match = undefined;
		}));
	await parsePage(response, rewriter);
}

async function getPage(url: URL, signal: AbortSignal, request: typeof fetch): Promise<Response | undefined> {
	const response = await request(url, { signal, redirect: "manual", headers: { accept: "text/html" } });
	if (response.ok && response.headers.get("content-type")?.includes("text/html")) return response;
	await response.body?.cancel();
}

export async function loadOfficialCard(slug: string, request: typeof fetch = fetch): Promise<OfficialCard | undefined> {
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 128) return;
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 3500);
	try {
		const response = await getPage(new URL("/event/" + slug, ufcSpanish), controller.signal, request);
		if (!response) return;
		const { card, article } = await readCard(response);
		if (article && card.bouts.some((bout) => bout.segment === "main" && bout.title !== true)) {
			try {
				const results = await getPage(article, controller.signal, request);
				if (results) await readSpecialTitles(results, card.bouts.filter((bout) => bout.segment === "main"));
			} catch {
				// A missing article does not invalidate the published card.
			}
		}
		if (card.start || card.bouts.length) return card;
	} finally {
		clearTimeout(timeout);
	}
}

function matchBout(fight: Fight, card: OfficialCard): OfficialBout | undefined {
	const id = fight.providerBoutId ?? fight.id;
	const byId = card.bouts.filter((bout) => bout.id === id);
	if (byId.length === 1) return byId[0];
	const red = normalize(fight.redFighter?.name ?? "");
	const blue = normalize(fight.blueFighter?.name ?? "");
	if (!red || !blue) return;
	const byName = card.bouts.filter(({ names: [a, b] }) =>
		(a === red && b === blue) || (a === blue && b === red));
	if (byName.length === 1) return byName[0];
}

function applyBout(fight: Fight, bout: OfficialBout): Fight {
	return {
		...fight,
		segment: bout.segment,
		order: bout.order,
		isMainEvent: bout.order === 1001 && fight.status !== "cancelled",
		isCoMainEvent: bout.order === 1002 && fight.status !== "cancelled",
		isTitleFight: bout.title === true || fight.isTitleFight === true ? true : bout.title ?? fight.isTitleFight,
	};
}

export function applyFight(fight: Fight, card?: OfficialCard): Fight {
	const bout = card && matchBout(fight, card);
	if (bout) return applyBout(fight, bout);
	if (card?.bouts.some(({ order }) => order === fight.order)) {
		// A different fight occupies this slot on the official card.
		return { ...fight, segment: null, order: null, isMainEvent: false, isCoMainEvent: false };
	}
	if (fight.segment === "main" && fight.order === null && fight.isMainEvent === undefined) {
		// Older cached Cito entries had already accepted the generic Main Card label.
		return { ...fight, segment: null, isMainEvent: false, isCoMainEvent: false, isTitleFight: fight.isTitleFight || null };
	}
	return {
		...fight,
		isMainEvent: fight.segment === "main" && fight.order === 1001 && fight.status !== "cancelled",
		isCoMainEvent: fight.segment === "main" && fight.order === 1002 && fight.status !== "cancelled",
	};
}

export function applySchedule(event: EventSummary, card?: OfficialCard): EventSummary {
	if (!card?.start) return event;
	const early = card.early && card.early < (card.prelims ?? card.start) ? card.early : undefined;
	return {
		...event,
		dateIso: card.start,
		eventTimeZone: event.eventTimeZone ?? "America/New_York",
		prelimsDateIso: card.prelims && card.prelims < card.start ? card.prelims : undefined,
		earlyPrelimsDateIso: early && early < card.start ? early : undefined,
	};
}

export function applyCard(event: MmaEvent, card?: OfficialCard): MmaEvent {
	return {
		...applySchedule(event, card),
		fights: event.fights?.map((fight) => applyFight(fight, card))
			.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity)) ?? null,
	};
}
