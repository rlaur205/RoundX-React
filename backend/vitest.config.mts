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
const fcm = {
	FCM_PROJECT_ID: "roundx-fcm-fixture",
	FCM_CLIENT_EMAIL: "sender@roundx-fcm-fixture.iam.gserviceaccount.com",
	FCM_PRIVATE_KEY: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }),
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
							...apns, ...fcm, CITO_API_KEY: "fixture-key", LIVE_ACTIVITIES_MODE: "cito", LIVE_ACTIVITIES_ANDROID_ENABLED: "1",
							APNS_ENVIRONMENT: "sandbox", RAF_RANKINGS_PRIVATE: "0", RAF_RANKINGS_FEED_URL: "https://rankings.example.test/raf",
						},
						outboundService,
					},
				})],
				test: { name: "api", include: ["test/**/*.spec.ts"], exclude: ["test/activity-lab.spec.ts", "test/android-activity-lab.spec.ts", "test/accounts.spec.ts"] },
			},
			{
				plugins: [cloudflareTest({
					wrangler: { configPath: "./wrangler.jsonc", environment: "accounts-local" },
					remoteBindings: false,
					miniflare: { bindings: { FIREBASE_AUTH_API_KEY: "firebase-test-key" }, outboundService },
				})],
				test: { name: "accounts", include: ["test/accounts.spec.ts"] },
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
			{
				plugins: [cloudflareTest({
					wrangler: { configPath: "./wrangler.jsonc", environment: "android-activity-lab" },
					remoteBindings: false,
					miniflare: {
						bindings: { ...fcm, LIVE_ACTIVITIES_DEMO_KEY: "a".repeat(64) },
						outboundService,
					},
				})],
				test: { name: "android-activity-lab", include: ["test/android-activity-lab.spec.ts"] },
			},
			{
				plugins: [cloudflareTest({
					wrangler: { configPath: "./wrangler.jsonc", environment: "android-activity-pilot" },
					remoteBindings: false,
					miniflare: {
						bindings: {
							...fcm, LIVE_ACTIVITIES_DEMO_KEY: "a".repeat(64),
							FCM_PILOT_ALLOWED_IPS: "192.0.2.61, 2001:db8::1",
						},
						outboundService,
					},
				})],
				test: { name: "android-activity-pilot", include: ["test/android-activity-lab.spec.ts"] },
			},
		],
	},
});
