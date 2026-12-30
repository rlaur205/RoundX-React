import type { User } from 'firebase/auth';

import { AccountFailure } from './errors';

function retryDeadline(header: string | null, now: number) {
  const value = header?.trim() ?? '';
  const deadline = /^\d+$/.test(value) ? now + Number(value) * 1000
    : /^[A-Za-z]{3}/.test(value) ? Date.parse(value) : NaN;
  return Number.isSafeInteger(deadline) ? Math.max(now, deadline) : now + 60_000;
}

export function createAccountRequest(
  url: string | null,
  request = (...args: Parameters<typeof fetch>) => fetch(...args),
  now = Date.now,
  storage?: { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> },
) {
  const retryKey = `@mma_live/account_retry_at:${url}`;
  let retryAt = 0;
  let restored: Promise<void> | undefined;

  return async (user: Pick<User, 'getIdToken'>, method: 'PUT' | 'DELETE', controller: AbortController) => {
    if (!url) throw new AccountFailure('unavailable');
    if (storage) {
      restored ??= storage.getItem(retryKey).then((value) => {
        const saved = Number(value);
        if (Number.isSafeInteger(saved)) retryAt = Math.max(retryAt, saved);
      }).catch(() => {});
      await restored;
    }
    if (retryAt > now()) throw new AccountFailure('unavailable', retryAt);
    const token = await user.getIdToken();
    if (retryAt > now()) throw new AccountFailure('unavailable', retryAt);

    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await request(url, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (response.ok) return response;
      const retryAfter = response.headers.get('Retry-After');
      if (response.status === 429 || (response.status === 503 && retryAfter !== null)) {
        retryAt = Math.max(retryAt, retryDeadline(retryAfter, now()));
        await storage?.setItem(retryKey, String(retryAt)).catch(() => {});
        throw new AccountFailure('unavailable', retryAt);
      }
      if (response.status === 401 || response.status === 403) throw new AccountFailure('session');
      if (response.status === 409) {
        const body = await response.json() as { error?: { code?: string } };
        throw new AccountFailure(body.error?.code === 'deletion_pending' ? 'deletionPending' : 'conflict');
      }
      throw new AccountFailure('unavailable');
    } catch (error) {
      if (error instanceof AccountFailure) throw error;
      throw new AccountFailure('network');
    } finally {
      clearTimeout(timeout);
    }
  };
}
