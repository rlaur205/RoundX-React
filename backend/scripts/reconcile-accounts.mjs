import { ACCOUNT_DELETION_FENCE_MS } from '../src/accounts/deletion-policy.mjs';

const pageSize = 25;
const maxPages = 8;

export async function reconcileAccountDeletions(query, lookup, { apply = false, now = Date.now, after = '' } = {}) {
  const summary = { checked: 0, present: 0, absent: 0, finalized: 0, purged: 0 };
  let cursor = after;
  let hasMore = false;
  for (let page = 0; page < maxPages; page++) {
    const { results: pending } = await query(`
      SELECT subject_hash, pending_uid, pending_since FROM account_deletions
      WHERE expires_at IS NULL AND pending_uid IS NOT NULL AND subject_hash > ?
      ORDER BY subject_hash LIMIT ?
    `, [cursor, pageSize]);
    hasMore = pending.length === pageSize;
    if (!pending.length) break;
    const uids = pending.map((row) => row.pending_uid);
    const current = await lookup(uids);
    if (!(current instanceof Set) || [...current].some((uid) => !uids.includes(uid))) {
      throw new Error('Unexpected Firebase account lookup response.');
    }

    for (const row of pending) {
      summary.checked++;
      if (current.has(row.pending_uid)) {
        summary.present++;
        continue;
      }
      summary.absent++;
      if (!apply) continue;
      const result = await query(`
        UPDATE account_deletions SET expires_at = ?, pending_uid = NULL, pending_since = NULL
        WHERE subject_hash = ? AND pending_uid = ? AND pending_since = ? AND expires_at IS NULL
      `, [now() + ACCOUNT_DELETION_FENCE_MS, row.subject_hash, row.pending_uid, row.pending_since]);
      summary.finalized += result.meta.changes;
    }
    cursor = pending.at(-1).subject_hash;
    if (!hasMore) break;
  }

  if (apply) {
    const result = await query(`
      DELETE FROM account_deletions WHERE subject_hash IN (
        SELECT subject_hash FROM account_deletions WHERE expires_at <= ? ORDER BY expires_at LIMIT 200
      )
    `, [now()]);
    summary.purged = result.meta.changes;
  }

  const { results: [legacy] } = await query(`
    SELECT COUNT(*) AS count FROM account_deletions WHERE expires_at IS NULL AND pending_uid IS NULL
  `, []);
  return { ...summary, legacyPending: legacy.count, ...(hasMore ? { nextCursor: cursor } : {}) };
}

export async function lookupFirebaseAccounts(projectId, accessToken, uids, request = fetch) {
  const response = await request(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: uids }),
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('Firebase administrative lookup failed.');
  const body = await response.json();
  if (!body || (body.users === undefined && body.kind !== 'identitytoolkit#GetAccountInfoResponse')) {
    throw new Error('Unexpected Firebase account lookup response.');
  }
  const users = body.users === undefined ? [] : body.users;
  if (!Array.isArray(users) || users.some((user) => !uids.includes(user?.localId))) {
    throw new Error('Unexpected Firebase account lookup response.');
  }
  return new Set(users.map((user) => user.localId));
}

async function main() {
  const {
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_API_TOKEN: cloudflareToken,
    ROUNDX_ACCOUNTS_D1_ID: database,
    FIREBASE_RECONCILE_ACCESS_TOKEN: firebaseToken,
    ROUNDX_ACCOUNTS_RECONCILE_CURSOR: after = '',
  } = process.env;
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--apply') ||
      !/^[\da-f]{32}$/i.test(account ?? '') || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(database ?? '') ||
      !cloudflareToken || !firebaseToken || (after && !/^[A-Za-z0-9+/]{43}=$/.test(after))) {
    throw new Error('Check the reconciliation options and private credentials.');
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}`;
  async function cloudflare(path, body) {
    const response = await fetch(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${cloudflareToken}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error('Cloudflare D1 request failed.');
    const data = await response.json();
    if (!data.success) throw new Error('Cloudflare D1 request failed.');
    return data.result;
  }
  const target = await cloudflare('');
  if (target?.name !== 'roundx-accounts-prod' || target?.uuid !== database) {
    throw new Error('The target must be the dedicated RoundX production accounts database.');
  }
  const summary = await reconcileAccountDeletions(async (sql, params) => {
    const [result] = await cloudflare('/query', { sql, params: params.map(String) });
    if (!result?.success) throw new Error('Cloudflare D1 query failed.');
    return result;
  }, (uids) => lookupFirebaseAccounts('roundx-d330b', firebaseToken, uids), {
    apply: args.length === 1,
    after,
  });
  console.log(JSON.stringify(summary));
}

if (import.meta.main) {
  main().catch((error) => {
    // Report only errors defined here. Transport and JSON errors may include response details.
    const safe = new Set([
      'Check the reconciliation options and private credentials.',
      'The target must be the dedicated RoundX production accounts database.',
      'Cloudflare D1 request failed.',
      'Cloudflare D1 query failed.',
      'Firebase administrative lookup failed.',
      'Unexpected Firebase account lookup response.',
    ]);
    console.error(safe.has(error?.message) ? error.message : 'Account reconciliation stopped.');
    process.exitCode = 1;
  });
}
