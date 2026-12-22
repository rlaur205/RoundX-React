export const API_CONFIG = {
  workerBaseUrl: process.env.EXPO_PUBLIC_ROUNDX_API_URL?.trim() ?? '',
  liveRefreshMs: 6 * 60_000,
};

export const useMockMmaData =
  __DEV__ && process.env.EXPO_PUBLIC_ROUNDX_MOCK_DATA === '1';
