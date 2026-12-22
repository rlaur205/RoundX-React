import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_CONFIG, useMockMmaData } from './apiConfig';
import { HttpCache } from './httpCache';
import { HttpMmaProvider } from './httpMmaProvider';
import type { MmaDataProvider } from './mmaProvider';

const http = new HttpMmaProvider(new HttpCache(API_CONFIG.workerBaseUrl.replace(/\/+$/, ''), AsyncStorage));

export async function getMmaProvider(): Promise<MmaDataProvider> {
  if (__DEV__ && useMockMmaData) {
    return (await import('./mockMmaProvider')).mmaProvider;
  }
  return http;
}
