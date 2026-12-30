import type { User } from 'firebase/auth';

import type { RoundXAccount } from '@/types/account';
import { accountUrl } from './config';
import { AccountFailure } from './errors';

async function accountRequest(user: User, method: 'PUT' | 'DELETE', controller: AbortController) {
  if (!accountUrl) throw new AccountFailure('unavailable');
  const token = await user.getIdToken();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(accountUrl, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    if (response.ok) return response;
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
}

export async function loadAccount(user: User, controller: AbortController) {
  const response = await accountRequest(user, 'PUT', controller);
  const { data } = await response.json() as { data?: RoundXAccount };
  if (!data?.id) throw new AccountFailure('unavailable');
  return data;
}

export async function deleteAccount(user: User) {
  const response = await accountRequest(user, 'DELETE', new AbortController());
  if (response.status !== 204) throw new AccountFailure('unavailable');
}
