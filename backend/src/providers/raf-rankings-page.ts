import type { RafRankedAthlete, RafRankingBoard } from "../../../src/types/raf-rankings";
import { invalidData } from "./cito-decode";
import { decodeRafRankings, rafRankingsSourceUrl } from "./raf-rankings";

interface AthleteText {
	slug?: string;
	name: string;
	record: string;
}

interface RowText extends AthleteText {
	rank: string;
	change: string;
	direction?: 1 | -1;
}

interface BoardText {
	section: string;
	name: string;
	titleStatus: string;
	hero: AthleteText;
	rows: RowText[];
}

function athleteText(): AthleteText {
	return { name: "", record: "" };
}

function htmlText(value: string): string {
	const entities: Record<string, string> = { amp: "&", apos: "'", quot: '"', nbsp: " ", lt: "<", gt: ">" };
	return value.replace(/&(#x[\da-f]+|#\d+|amp|apos|quot|nbsp|lt|gt);/gi, (whole, entity: string) => {
		if (!entity.startsWith("#")) return entities[entity.toLowerCase()] ?? whole;
		const code = entity[1]?.toLowerCase() === "x" ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1));
		return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : whole;
	}).trim();
}

function athlete(value: AthleteText): RafRankedAthlete {
	const record = htmlText(value.record).match(/^(\d+)\s*-\s*(\d+)(?:\s*-\s*\d+)?$/);
	if (!value.slug || !htmlText(value.name)) invalidData();
	return {
		name: htmlText(value.name), officialSlug: value.slug, profileId: null,
		wins: record ? Number(record[1]) : null,
		losses: record ? Number(record[2]) : null,
	};
}

function athleteSlug(href: string | null): string | undefined {
	return href?.match(/^\/athletes\/([a-z0-9][a-z0-9-]{0,127})\/?$/)?.[1];
}

function rankingBoard(raw: BoardText): RafRankingBoard {
	const name = htmlText(raw.name);
	const kind = raw.section === "pound-for-pound" ? "p4p" : "division";
	const group = /^women\b/i.test(raw.section) || /^women['’]s /i.test(name)
		? "women" : /crossover/i.test(raw.section) || /crossover/i.test(name) ? "crossover" : "men";
	const weight = name.replace(/^women['’]s\s+|\s+crossover$/gi, "").trim().toLowerCase().replace(/\s+/g, "-");
	const status = htmlText(raw.titleStatus).toLowerCase();
	const vacant = kind === "division" && status === "vacant";
	const championRows = raw.rows.filter((row) => row.rank.trim() === "0");
	const [championRow] = championRows;
	if (championRows.length > 1 || (championRow && (status !== "champion" || championRow.slug !== raw.hero.slug))) invalidData();
	const champion = status === "champion"
		? athlete({ ...raw.hero, record: raw.hero.record.trim() || championRow?.record || "" })
		: null;
	if (kind === "p4p" && !raw.rows.length) invalidData();

	const entries = raw.rows.filter((row) => row.rank.trim() !== "0").map((row) => {
		const publishedRank = row.rank.trim();
		if (publishedRank !== "INJ" && !/^[1-9]\d*$/.test(publishedRank)) invalidData();
		const change = row.change.trim();
		if (change && change !== "NR" && (!/^\d+$/.test(change) || !row.direction)) invalidData();
		return {
			athlete: athlete(row),
			rank: publishedRank === "INJ" ? null : Number(publishedRank),
			delta: row.direction && /^\d+$/.test(change) ? row.direction * Number(change) : null,
			previouslyUnranked: change === "NR",
		};
	});
	return {
		id: `${group}-${kind === "p4p" ? "p4p" : weight}`, name, kind, group, champion, vacant, entries,
	};
}

export async function parseRafRankingsPage(response: Response, now: number) {
	let dateLabel = "";
	let section = "";
	let board: BoardText | undefined;
	let row: RowText | undefined;
	const boards: BoardText[] = [];
	const rewriter = new HTMLRewriter()
		.on("main .section-32 .text-block-82", { text(chunk) { dateLabel += chunk.text; } })
		.on("main .div-block-699", { element() { section = ""; } })
		.on("main .div-block-699 h1", { text(chunk) { section += chunk.text; } })
		.on("main .div-block-699 .div-block-553", { element(element) {
			const heading = section.trim().toLowerCase();
			if (!["pound-for-pound", "raf rankings", "crossover champions", "women champions"].includes(heading)) invalidData();
			board = { section: heading, name: "", titleStatus: "", hero: athleteText(), rows: [] };
			boards.push(board);
			element.onEndTag(() => { board = undefined; });
		} })
		.on("main .div-block-553 .text-block-106", { text(chunk) { if (board) board.name += chunk.text; } })
		.on("main .div-block-553 > a:not(.link-block-34)", { element(element) { if (board) board.hero.slug = athleteSlug(element.getAttribute("href")); } })
		.on("main .div-block-553 a.link-block-36", { element(element) { if (board) board.hero.slug = athleteSlug(element.getAttribute("href")); } })
		.on("main .div-block-553 .text-block-107", { text(chunk) { if (board) board.hero.name += chunk.text; } })
		.on("main .div-block-553 .div-block-557 .text-block-109", { text(chunk) { if (board) board.titleStatus += chunk.text; } })
		.on("main .div-block-553 .div-block-558", { text(chunk) { if (board) board.hero.record += chunk.text; } })
		.on("main .div-block-553 a.link-block-34", { element(element) {
			row = { ...athleteText(), rank: "", change: "", slug: athleteSlug(element.getAttribute("href")) };
			board?.rows.push(row);
			element.onEndTag(() => { row = undefined; });
		} })
		.on("main .link-block-34 .ranking-sort-value", { text(chunk) { if (row) row.rank += chunk.text; } })
		.on("main .link-block-34 .text-block-110-copy", { text(chunk) { if (row) row.name += chunk.text; } })
		.on("main .link-block-34 .div-block-558-copy", { text(chunk) { if (row) row.record += chunk.text; } })
		.on("main .link-block-34 .text-block-174", { text(chunk) { if (row) row.change += chunk.text; } })
		.on("main .link-block-34 .div-71 img", { element(element) {
			const src = element.getAttribute("src");
			if (!row || !src) return;
			if (/_Green%20Up\.svg$/i.test(src)) row.direction = 1;
			if (/_Down%20red\.svg$/i.test(src)) row.direction = -1;
		} });

	await rewriter.transform(response).arrayBuffer();
	const label = htmlText(dateLabel).match(/^As of ([A-Z][a-z]+ \d{1,2}, \d{4})$/);
	const timestamp = label ? Date.parse(label[1] + " UTC") : NaN;
	if (!Number.isFinite(timestamp)) invalidData();
	return decodeRafRankings({
		publishedAt: new Date(timestamp).toISOString().slice(0, 10),
		sourceUrl: rafRankingsSourceUrl,
		boards: boards.map(rankingBoard),
	}, now);
}

export async function loadRafRankingsPage() {
	const response = await fetch(rafRankingsSourceUrl, {
		headers: { accept: "text/html" },
		redirect: "manual",
		signal: AbortSignal.timeout(5_000),
	});
	if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) invalidData();
	return parseRafRankingsPage(response, Date.now());
}
