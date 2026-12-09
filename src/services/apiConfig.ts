/**
 * Backend integration configuration (prepared for v2).
 *
 * Production architecture:
 * - Cloudflare Workers: edge proxy & rate-limit shield (keeps all API keys server-side).
 * - API-Sports MMA: primary live fight, event & stat provider.
 * - Cito API: complementary fighter profiles & historical data.
 * - Supabase: cached snapshots, rankings & historical persistence.
 *
 * IMPORTANT: Never store private API keys inside the mobile bundle.
 */

export type DataProviderMode = 'mock' | 'worker';

export interface BackendEndpointsConfig {
  mode: DataProviderMode;
  workerBaseUrl: string;
  providers: {
    primary: 'api-sports-mma';
    secondary: 'cito-api';
    cache: 'supabase';
  };
  pollingIntervalMs: {
    normal: number;
    dataSaver: number;
  };
  cacheTtlSeconds: {
    events: number;
    rankings: number;
    fighters: number;
    liveStats: number;
  };
}

export const API_CONFIG: BackendEndpointsConfig = {
  mode: 'mock',
  workerBaseUrl: 'https://api.mmalive.example.workers.dev/v1',
  providers: {
    primary: 'api-sports-mma',
    secondary: 'cito-api',
    cache: 'supabase',
  },
  pollingIntervalMs: {
    normal: 5_000,
    dataSaver: 20_000,
  },
  cacheTtlSeconds: {
    events: 300,
    rankings: 3600,
    fighters: 86400,
    liveStats: 5,
  },
};
