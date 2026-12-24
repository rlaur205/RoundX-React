import type { DataIssue, DataStatus, QueryOptions } from './mmaProvider';

export class RequestError extends Error {
  constructor(readonly issue: DataIssue, readonly retryAfterMs = 0) {
    super(issue);
  }
}

export interface ResponseMeta {
  stale: boolean;
  fetchedAt: string | null;
}

export interface ApiResponse<T> {
  data: T;
  meta: ResponseMeta;
}

interface CachedResponse extends ApiResponse<unknown> {
  receivedAt: number;
}

interface Flight {
  controller: AbortController;
  promise: Promise<CachedResponse>;
  subscribers: number;
}

export interface CacheStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

const MAX_CACHE_ENTRIES = 20;
const MAX_DISK_CHARS = 400_000;
const MAX_STALE_MS = 7 * 24 * 60 * 60_000;

export function checkCancelled(signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('aborted');
}

function isLocalHttpUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' || url.username || url.password || url.search || url.hash) return false;
  const host = url.hostname;
  return host === 'localhost' || host === '[::1]' || /^(127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(host);
}

export class HttpCache {
  private readonly entries = new Map<string, CachedResponse>();
  private readonly persistent = new Set<string>();
  private readonly flights = new Map<string, Flight>();
  private readonly retry = new Map<string, { until: number; error: RequestError }>();
  private load?: Promise<void>;
  private write = Promise.resolve();

  constructor(
    private readonly baseUrl: string,
    private readonly storage: CacheStorage,
    private readonly fetcher: typeof fetch = (...args) => globalThis.fetch(...args),
    private readonly now: () => number = Date.now,
    private readonly allowLocalHttp = false,
  ) {}

  async read<T>(
    path: string, ttl: number, persist: boolean, options: QueryOptions = {},
  ): Promise<ApiResponse<T>> {
    const { signal, force, onStatus } = options;
    checkCancelled(signal);
    if (!/^https:\/\/[^/?#]+$/i.test(this.baseUrl) && !(this.allowLocalHttp && isLocalHttpUrl(this.baseUrl))) {
      throw new RequestError('configuration');
    }
    this.load ??= this.loadDisk();
    await this.load;
    checkCancelled(signal);

    const saved = this.entries.get(path);
    const report = (response: CachedResponse, status: DataStatus) => {
      onStatus?.(status);
      return response as ApiResponse<T>;
    };
    if (!force && saved && this.now() - saved.receivedAt < ttl) {
      return report(saved, { stale: saved.meta.stale });
    }

    try {
      const retry = this.retry.get(path);
      if (retry && retry.until > this.now()) throw retry.error;
      const response = await this.subscribe(path, persist, signal);
      return report(response, { stale: response.meta.stale });
    } catch (error) {
      checkCancelled(signal);
      const issue = error instanceof RequestError ? error.issue : 'server';
      if (saved && issue !== 'not_found' && this.now() - saved.receivedAt <= MAX_STALE_MS) {
        return report({ ...saved, meta: { ...saved.meta, stale: true } }, { stale: true, issue });
      }
      throw error;
    }
  }

  async cachedEntries(prefix: string): Promise<[string, unknown][]> {
    this.load ??= this.loadDisk();
    await this.load;
    const now = this.now();
    return [...this.entries].reverse().flatMap(([path, entry]) =>
      path.startsWith(prefix) && now - entry.receivedAt <= MAX_STALE_MS ? [[path, entry.data]] : []);
  }

  async freshData<T>(path: string, ttl: number): Promise<T | undefined> {
    this.load ??= this.loadDisk();
    await this.load;
    const entry = this.entries.get(path);
    return entry && !entry.meta.stale && this.now() - entry.receivedAt < ttl ? entry.data as T : undefined;
  }

  private subscribe(path: string, persist: boolean, signal?: AbortSignal): Promise<CachedResponse> {
    checkCancelled(signal);
    let flight = this.flights.get(path);
    if (!flight || flight.controller.signal.aborted) {
      const controller = new AbortController();
      const promise = this.request(path, controller.signal)
        .then((response) => {
          checkCancelled(controller.signal);
          this.retry.delete(path);
          this.entries.delete(path);
          this.entries.set(path, response);
          if (persist) this.persistent.add(path);
          while (this.entries.size > MAX_CACHE_ENTRIES) {
            const oldest = this.entries.keys().next().value;
            if (oldest === undefined) break;
            this.entries.delete(oldest);
            this.persistent.delete(oldest);
          }
          if (persist) this.saveDisk();
          return response;
        })
        .catch((error) => {
          if (error instanceof RequestError) {
            if (error.retryAfterMs > 0 || error.issue === 'not_found') {
              if (this.retry.size >= MAX_CACHE_ENTRIES) {
                this.retry.delete(this.retry.keys().next().value ?? '');
              }
              this.retry.set(path, { until: this.now() + Math.max(30_000, error.retryAfterMs), error });
            }
            if (error.issue === 'not_found' && this.entries.delete(path)) {
              this.persistent.delete(path);
              this.saveDisk();
            }
          }
          throw error;
        })
        .finally(() => {
          if (this.flights.get(path)?.controller === controller) this.flights.delete(path);
        });
      flight = { controller, promise, subscribers: 0 };
      this.flights.set(path, flight);
    }

    const shared = flight;
    shared.subscribers++;
    return new Promise((resolve, reject) => {
      const done = () => {
        signal?.removeEventListener('abort', abort);
        shared.subscribers--;
      };
      const abort = () => {
        done();
        if (shared.subscribers === 0) shared.controller.abort();
        reject(new Error('aborted'));
      };
      signal?.addEventListener('abort', abort, { once: true });
      shared.promise.then(
        (result) => { if (!signal?.aborted) { done(); resolve(result); } },
        (error: unknown) => { if (!signal?.aborted) { done(); reject(error); } },
      );
    });
  }

  private async request(path: string, signal: AbortSignal): Promise<CachedResponse> {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      abort();
    }, 12_000);
    try {
      const url = this.baseUrl + '/v1' + path;
      let response;
      try {
        response = await this.fetcher(url, {
          signal: controller.signal, headers: { Accept: 'application/json' },
        });
      } catch {
        checkCancelled(signal);
        throw new RequestError(timedOut ? 'timeout' : 'network');
      }
      if (!response.ok) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        const body = response.status === 503 ? await response.json().catch(() => null) : null;
        const issue = response.status === 404 ? 'not_found'
          : body?.error?.code === 'coverage_unavailable' ? 'coverage' : 'server';
        throw new RequestError(issue,
          Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0);
      }
      const body: Partial<ApiResponse<unknown>> = await response.json();
      if (body?.data == null || !body.meta || typeof body.meta !== 'object') {
        throw new RequestError('server');
      }
      checkCancelled(signal);
      return { data: body.data, meta: body.meta, receivedAt: this.now() };
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
    }
  }

  private get storageKey() {
    return '@roundx/http-v1:' + this.baseUrl;
  }

  private async loadDisk() {
    try {
      const value = await this.storage.getItem(this.storageKey);
      if (!value) return;
      const entries = JSON.parse(value) as [string, CachedResponse][];
      for (const [path, entry] of entries.slice(-MAX_CACHE_ENTRIES)) {
        if (entry?.data != null && entry.meta && this.now() - entry.receivedAt <= MAX_STALE_MS) {
          this.entries.set(path, entry);
          this.persistent.add(path);
        }
      }
    } catch {
      // Storage is optional for the online client.
    }
  }

  private saveDisk() {
    const entries: string[] = [];
    let size = 0;
    for (const item of [...this.entries].reverse()) {
      if (!this.persistent.has(item[0])) continue;
      const json = JSON.stringify(item);
      if (size + json.length > MAX_DISK_CHARS) continue;
      size += json.length;
      entries.unshift(json);
    }
    this.write = this.write.then(() =>
      this.storage.setItem(this.storageKey, '[' + entries.join(',') + ']')).catch(() => {});
  }
}
