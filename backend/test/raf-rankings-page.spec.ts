import { expect, it } from "vitest";

import { parseRafRankingsPage } from "../src/providers/raf-rankings-page";

const board = (name: string, content: string) =>
	`<div class="div-block-553"><div class="text-block-106">${name}</div>${content}</div>`;
const section = (name: string, content: string) => `<div class="div-block-699"><h1>${name}</h1>${content}</div>`;
const ranked = (name: string, slug: string, rank: number | "INJ", change = "") =>
	`<a class="link-block-34" href="/athletes/${slug}"><div class="ranking-sort-value">${rank}</div>
	<div class="text-block-110-copy">${name}</div><div class="div-block-558-copy"><div>4</div><div>-</div><div>1</div></div>
	<div class="div-71">${change}</div></a>`;
const champion = (name: string, slug: string) =>
	`<a class="link-block-36" href="/athletes/${slug}"><div class="text-block-107">${name}</div>
	<div class="div-block-557"><div class="text-block-109">Champion</div></div>
	<div class="div-block-558">4-1</div><img src="https://photos.example.test/protected.jpg"></a>`;

it("extracts published ranks and explicit champions without inferring positions or copying images", async () => {
	const html = `<main><div class="section-32"><div class="text-block-82">As of December 23, 2026</div></div>
	${section("Pound-for-pound", [
		board("Men&#x27;s Pound-for-pound", ranked("Athlete Example", "athlete-example", 1)),
		board("Men&#x27;s Crossover Pound-for-pound", ranked("Cross Example", "cross-example", 4)),
		board("Women&#x27;s Pound-for-pound", ranked("Woman Example", "woman-example", 1)),
	].join(""))}
	${section("RAF rankings", board("Heavyweight", champion("New Champion", "new-champion")
		+ ranked("New Champion", "new-champion", 0)
		+ ranked("First Contender", "first-contender", 1, '<img src="/arrow_Down%20red.svg"><div class="text-block-174">2</div>')
		+ ranked("New Contender", "new-contender", 4, '<div class="text-block-174 nr">NR</div>')
		+ ranked("Injured Athlete", "injured-athlete", "INJ")))}
	${section("Crossover champions", board("Cruiserweight Crossover", champion("Cross Example", "cross-example")))}
	${section("Women champions", board("Women&#x27;s Middleweight", '<div class="div-block-557"><div class="text-block-109">Vacant</div></div>'))}
	</main>`;
	const publicationTime = Date.parse("2026-12-24");
	const data = await parseRafRankingsPage(new Response(html), publicationTime);
	expect(data.publishedAt).toBe("2026-12-23");
	expect(data.boards.find(({ id }) => id === "men-heavyweight")).toMatchObject({
		champion: { name: "New Champion", officialSlug: "new-champion", profileId: null, wins: 4, losses: 1 },
		entries: [{ rank: 1, delta: -2 }, { rank: 4, previouslyUnranked: true }, { rank: null }],
	});
	expect(data.boards.find(({ id }) => id === "women-middleweight")).toMatchObject({ champion: null, vacant: true });
	expect(JSON.stringify(data)).not.toContain("photos.example.test");
	await expect(parseRafRankingsPage(new Response(html.replace('href="/athletes/new-champion"', 'href="/athletes/other"')),
		publicationTime)).rejects.toThrow("invalid_upstream_data");
});
