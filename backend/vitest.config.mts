// eslint-disable-next-line import/namespace -- ESLint cannot parse the bundled plugin dependency.
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: "./wrangler.jsonc" },
			miniflare: {
				bindings: { CITO_API_KEY: "fixture-key", RAF_RANKINGS_PRIVATE: "0", RAF_RANKINGS_FEED_URL: "https://rankings.example.test/raf" },
				outboundService: () => new Response("Unexpected external request in tests", { status: 599 }),
			},
		}),
	],
});
