// Condensed fixtures from Cito's public demo and the UFC event pages, in official display order.
type BoutRow = [id: string, red: string, blue: string, championship?: "title" | "bmf"];

interface CardFixture {
	slug: string;
	citoSlug: string;
	citoStart: string;
	mainTime: string;
	positioned: boolean;
	status: "completed" | "scheduled";
	citoOrder: string[];
	sections: { id: string; time: string | null; bouts: BoutRow[] }[];
}

export const cards: CardFixture[] = [
	{
		slug: "ufc-300", citoSlug: "ufc-300-pereira-vs-hill", citoStart: "2024-04-12T22:00:00.000Z", mainTime: "1713060000",
		positioned: false, status: "completed",
		citoOrder: ["11190", "11206", "11132", "11133", "11207", "11262", "11131", "11165", "11160", "11170", "11144", "11234", "11169"],
		sections: [
			{ id: "main-card", time: null, bouts: [
				["11234", "Alex Pereira", "Jamahal Hill", "title"],
				["11160", "Zhang Weili", "Yan Xiaonan", "title"],
				["11169", "Justin Gaethje", "Max Holloway", "bmf"],
				["11144", "Charles Oliveira", "Arman Tsarukyan"],
				["11133", "Bo Nickal", "Cody Brundage"],
			] },
			{ id: "prelims-card", time: null, bouts: [
				["11131", "Jiří Procházka", "Aleksandar Rakić"],
				["11132", "Calvin Kattar", "Aljamain Sterling"],
				["11206", "Holly Holm", "Kayla Harrison"],
				["11207", "Sodiq Yusuff", "Diego Lopes"],
			] },
			{ id: "early-prelims", time: null, bouts: [
				["11262", "Jalin Turner", "Renato Moicano"],
				["11190", "Jéssica Andrade", "Marina Rodriguez"],
				["11170", "King Green", "Jim Miller"],
				["11165", "Deiveson Figueiredo", "Cody Garbrandt"],
			] },
		],
	},
	{
		slug: "ufc-229", citoSlug: "ufc-229-khabib-vs-mcgregor", citoStart: "2018-10-05T22:00:00.000Z", mainTime: "1538877600",
		positioned: false, status: "completed",
		citoOrder: ["7423", "7440", "7433", "7462", "7421", "7447", "7448", "7508", "7406", "7422", "7424", "7425"],
		sections: [
			{ id: "main-card", time: null, bouts: [
				["7406", "Khabib Nurmagomedov", "Conor McGregor", "title"],
				["7447", "Tony Ferguson", "Anthony Pettis"],
				["7424", "Ovince Saint Preux", "Dominick Reyes"],
				["7433", "Derrick Lewis", "Alexander Volkov"],
				["7425", "Michelle Waterson-Gomez", "Felice Herrig"],
			] },
			{ id: "prelims-card", time: null, bouts: [
				["7423", "Sergio Pettis", "Jussier Formiga"],
				["7508", "Vicente Luque", "Jalin Turner"],
				["7462", "Aspen Ladd", "Tonya Evinger"],
				["7448", "Scott Holtzman", "Alan Patrick"],
			] },
			{ id: "early-prelims", time: null, bouts: [
				["7422", "Lina Lansberg", "Yana Santos"],
				["7440", "Gray Maynard", "Nik Lentz"],
				["7421", "Ryan LaFlare", "Anthony Rocco Martin"],
			] },
		],
	},
	{
		slug: "ufc-335", citoSlug: "ufc-335", citoStart: "2026-12-12T22:00:00.000Z", mainTime: "1797127200",
		positioned: true, status: "completed",
		citoOrder: ["13207", "13208", "13219", "13311", "13308", "13269", "13305", "13306", "13223", "13288", "13309", "13310", "13289"],
		sections: [
			{ id: "main-card", time: "1797127200", bouts: [
				["13207", "Charles Oliveira", "Diego Lopes", "bmf"],
				["13208", "Alex Pereira", "Sergei Pavlovich"],
				["13219", "Brandon Moreno", "Charles Johnson"],
				["13311", "King Green", "Jared Gordon"],
				["13308", "Damian Pinas", "Chris Ewert"],
			] },
			{ id: "prelims-card", time: "1797120000", bouts: [
				["13269", "Kyler Phillips", "Ethyn Ewing"],
				["13305", "Chase Hooper", "Chris Padilla"],
				["13306", "Chris Gutierrez", "Cody Haddon"],
				["13223", "Quentin Pasley", "Junior Tafa"],
			] },
			{ id: "early-prelims", time: "1797112800", bouts: [
				["13288", "Jacqueline Cavalcanti", "Michelle Montague"],
				["13309", "Malcolm Wellmaker", "John Yannis"],
				["13310", "Angela Hill", "Shanelle Dyer"],
				["13289", "Roque Conceição", "Nilson Rojas"],
			] },
		],
	},
	{
		slug: "ufc-fight-night-january-16-2027", citoSlug: "ufc-fight-night-january-16-2027", citoStart: "2027-01-16T22:00:00.000Z", mainTime: "1800147600",
		positioned: true, status: "scheduled",
		citoOrder: ["13266", "13267", "13268", "13276", "13281", "13282", "13284", "13279", "13277", "13280", "13278", "13285", "13283"],
		sections: [
			{ id: "main-card", time: "1800147600", bouts: [
				["13266", "Yair Rodriguez", "Steve Garcia"],
				["13267", "Daniel Rodriguez", "Roberto Soldić"],
				["13268", "Chidi Njokuani", "Ignacio Bahamondes"],
				["13276", "Geoff Neal", "Chris Curtis"],
				["13281", "Diego Ferreira", "MarQuel Mederos"],
				["13282", "Magomed Zaynukov", "Piero Guaylupo"],
			] },
			{ id: "prelims-card", time: "1800136800", bouts: [
				["13284", "Steven Asplund", "Gokhan Saricam"],
				["13279", "Gilbert Urbina", "Robert Valentin"],
				["13277", "Ryan Spann", "Louie Sutherland"],
				["13280", "Alden Coria", "Michael Aljarouj"],
				["13278", "Kennedy Nzechukwu", "Elisha Ellison"],
				["13285", "Sam Hughes", "Karolina Kowalkiewicz"],
				["13283", "John Garza", "Toshiomi Kazama"],
			] },
			{ id: "early-prelims", time: null, bouts: [

			] },
		],
	},
];

export function citoCard(fixture: CardFixture) {
	const sectionNames = ["Main Card", "Prelims", "Early Prelims"];
	const bouts = fixture.sections.flatMap(({ bouts }, section) => bouts.map(([id, red, blue], index) => {
		const sectionName = fixture.positioned ? sectionNames[section] : "Main Card";
		return {
			id: "bout-" + id,
			dataId: id,
			status: fixture.status,
			cardSection: sectionName,
			cardPosition: fixture.positioned ? sectionName + " " + (index + 1) : sectionName,
			cardSectionOrder: fixture.positioned ? section + 1 : null,
			boutOrder: fixture.positioned ? (section + 1) * 1000 + index + 1 : null,
			titleBout: false,
			fighters: [red, blue].map((name, corner) => ({
				fighterSlug: "fighter-" + id + "-" + corner,
				fighterName: name,
				corner: corner === 0 ? "red" : "blue",
			})),
			...(fixture.status === "completed" ? { method: "KO/TKO", resultRound: 1 } : {}),
		};
	}));
	return {
		slug: fixture.citoSlug, title: fixture.slug, startsAt: fixture.citoStart, status: fixture.status,
		eventTimeZone: "America/New_York",
		bouts: fixture.citoOrder.map((id) => bouts.find((bout) => bout.dataId === id)!),
	};
}

export function officialPages(fixture: CardFixture) {
	const resultsPath = "/news/" + fixture.slug + "-results";
	const sections = fixture.sections.map(({ id, time, bouts }) => {
		const broadcaster = '<div class="c-event-fight-card-broadcaster__time" data-timestamp="' + (time ?? "") + '"></div>';
		const fights = bouts.map(([boutId, red, blue, title]) =>
			'<div class="c-listing-fight" data-fmid="' + boutId + '">' +
			'<div class="c-listing-fight__corner-name--red"><a>' + red + '</a></div>' +
			'<div class="c-listing-fight__corner-name--blue"><a>' + blue + '</a></div>' +
			'<div class="c-listing-fight__class-text">Lightweight ' + (title === "title" ? "Title " : "") + 'Bout</div></div>'
		).join("");
		return '<section id="' + id + '">' + broadcaster + fights + '</section>';
	}).join("");
	const special = fixture.sections.flatMap(({ bouts }) => bouts.filter((bout) => bout[3] === "bmf"));
	const link = special.length
		? '<a href="/news/prelim-results-' + fixture.slug + '">Prelim Results</a>' +
			'<a href="https://www.ufc.com' + resultsPath + '">Results</a>'
		: "";
	const hero = '<div class="c-hero"><div class="c-hero__headline-suffix" data-timestamp="' +
		fixture.mainTime + '"></div>' + link + '</div>';
	const pages: [string, string][] = [["/event/" + fixture.slug, hero + sections]];
	if (special.length) {
		pages.push([resultsPath, '<div class="field--name-text">' + special.map(([, red, blue]) =>
			'<h3>' + red + ' defeats ' + blue + '</h3><p>The BMF title was on the line.</p>').join("") + '</div>']);
	}
	return pages;
}
