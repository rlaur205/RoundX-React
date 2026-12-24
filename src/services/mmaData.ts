import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_CONFIG, useMockMmaData } from './apiConfig';
import { HttpCache } from './httpCache';
import { HttpRafProvider } from './httpRafProvider';
import { HttpMmaProvider } from './httpMmaProvider';
import type { MmaDataProvider } from './mmaProvider';

const cache = new HttpCache(API_CONFIG.workerBaseUrl.replace(/\/+$/, ''), AsyncStorage);
const http = new HttpMmaProvider(cache);
const raf = new HttpRafProvider(cache);
let demoRaf: Promise<HttpRafProvider> | undefined;

export async function getRafProvider(): Promise<HttpRafProvider> {
  if (__DEV__ && useMockMmaData) {
    demoRaf ??= import('../data/rafFixtures').then(({ fetchRafFixture }) =>
      new HttpRafProvider(new HttpCache('https://fixtures.roundx.invalid', AsyncStorage, fetchRafFixture)));
    return demoRaf;
  }
  return raf;
}

export async function getMmaProvider(): Promise<MmaDataProvider> {
  if (__DEV__ && useMockMmaData) {
    return (await import('./mockMmaProvider')).mmaProvider;
  }
  return http;
}
