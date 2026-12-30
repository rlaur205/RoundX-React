import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';

import type { RoundXAccount } from '@/types/account';
import { accountUrl } from './config';
import { AccountFailure } from './errors';
import { createAccountRequest } from './request';

const accountRequest = createAccountRequest(accountUrl, undefined, undefined, AsyncStorage);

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
