import { generateKeyPairSync } from "node:crypto";

// eslint-disable-next-line import/namespace -- ESLint cannot parse the bundled plugin dependency.
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const key = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey;
const apns = {
	APNS_PRIVATE_KEY: key.export({ type: "pkcs8", format: "pem" }),
	APNS_KEY_ID: "fixture-key",
	APNS_TEAM_ID: "fixture-team",
	APNS_BUNDLE_ID: "com.roundx.fixture",
};
const outboundService = () => new Response("Unexpected external request in tests", { status: 599 });

export default defineConfig({
	test: {
		projects: [
			{
				plugins: [cloudflareTest({
					wrangler: { configPath: "./wrangler.jsonc" },
					remoteBindings: false,
					miniflare: {
						bindings: {
							...apns, CITO_API_KEY: "fixture-key", LIVE_ACTIVITIES_MODE: "cito",
							APNS_ENVIRONMENT: "sandbox", RAF_RANKINGS_PRIVATE: "0", RAF_RANKINGS_FEED_URL: "https://rankings.example.test/raf",
						},
						outboundService,
					},
				})],
				test: { name: "api", include: ["test/**/*.spec.ts"], exclude: ["test/activity-lab.spec.ts"] },
			},
			{
				plugins: [cloudflareTest({
					wrangler: { configPath: "./wrangler.jsonc", environment: "activity-lab" },
					remoteBindings: false,
					miniflare: {
						bindings: { ...apns, LIVE_ACTIVITIES_DEMO_KEY: "a".repeat(64) },
						outboundService,
					},
				})],
				test: { name: "activity-lab", include: ["test/activity-lab.spec.ts"] },
			},
		],
	},
});
