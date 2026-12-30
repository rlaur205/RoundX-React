import * as SecureStore from 'expo-secure-store';
import { getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';

import { firebaseProjectId } from '@/types/account';
import { firebaseApiKey, firebaseAppId } from './config';
import { AccountFailure } from './errors';

const appName = 'roundx-accounts';
const projectId = process.env.EXPO_PUBLIC_ROUNDX_FIREBASE_PROJECT_ID?.trim() || firebaseProjectId;
const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(storageKey(key)),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(storageKey(key), value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(storageKey(key)),
};

function storageKey(key: string) {
  // Firebase uses colons in its persistence keys. SecureStore accepts dots and underscores.
  return `roundx.auth.${key.replace(/_/g, '__').replace(/:/g, '_c')}`;
}

export async function initializeAccountAuth() {
  // Firebase exposes this API in the React Native entry point only.
  const { getReactNativePersistence } = firebaseAuth as typeof firebaseAuth & {
    getReactNativePersistence?: (storage: typeof secureStorage) => firebaseAuth.Persistence;
  };
  if (!getReactNativePersistence || !await SecureStore.isAvailableAsync()) {
    throw new AccountFailure('unavailable');
  }

  const existing = getApps().find((app) => app.name === appName);
  if (existing) return firebaseAuth.getAuth(existing);
  const app = initializeApp({
    apiKey: firebaseApiKey,
    appId: firebaseAppId,
    projectId,
    authDomain: `${projectId}.firebaseapp.com`,
  }, appName);
  return firebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(secureStorage) });
}
