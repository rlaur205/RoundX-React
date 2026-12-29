export function getAndroidLabOrigin(configuredUrl: string | undefined): string | null {
  if (!configuredUrl) return null;
  try {
    const url = new URL(configuredUrl);
    if (url.username || url.password) return null;
    return url.protocol === 'https:' || url.origin === 'http://127.0.0.1:8787' ? url.origin : null;
  } catch {
    return null;
  }
}

export function matchesAndroidLabOrigin(origin: string | null, expected: string | string[] | undefined): boolean {
  return origin !== null && (expected === undefined || expected === origin);
}
