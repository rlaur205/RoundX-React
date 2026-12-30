import Constants, { AppOwnership } from 'expo-constants';
import { Platform } from 'react-native';

import { API_CONFIG } from '@/services/apiConfig';

const iosFirebaseApiKey = process.env.EXPO_PUBLIC_FIREBASE_IOS_API_KEY?.trim();
const iosFirebaseAppId = process.env.EXPO_PUBLIC_FIREBASE_IOS_APP_ID?.trim();
export const firebaseApiKey = (Platform.OS === 'ios' ? iosFirebaseApiKey : undefined) ||
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim();
export const firebaseAppId = (Platform.OS === 'ios' ? iosFirebaseAppId : undefined) ||
  process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim();
export const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
export const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();

function accountEndpoint() {
  const baseUrl = process.env.EXPO_PUBLIC_ROUNDX_ACCOUNTS_API_URL?.trim() || API_CONFIG.workerBaseUrl;
  try {
    const url = new URL(baseUrl);
    const local = __DEV__ && url.protocol === 'http:' && ['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !local) || url.username || url.password || url.search || url.hash) return null;
    return `${baseUrl.replace(/\/+$/, '')}/v1/account`;
  } catch {
    return null;
  }
}

export const accountUrl = accountEndpoint();
export const isMobileAccountPlatform = Platform.OS === 'android' || Platform.OS === 'ios';
export const accountConfigured = Boolean(isMobileAccountPlatform && Constants.appOwnership !== AppOwnership.Expo &&
  firebaseApiKey && firebaseAppId && googleWebClientId && accountUrl &&
  (Platform.OS !== 'ios' || googleIosClientId));
