export type AccountIssue = 'network' | 'conflict' | 'session' | 'differentAccount' |
  'googleUnavailable' | 'unavailable' | 'deletionPending' | 'generic';

export class AccountFailure extends Error {
  constructor(readonly issue: AccountIssue, readonly retryAt = 0) {
    super(issue);
  }
}

export function accountIssue(error: unknown): AccountIssue {
  if (error instanceof AccountFailure) return error.issue;
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case 'auth/network-request-failed': return 'network';
    case 'auth/account-exists-with-different-credential':
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use': return 'conflict';
    case 'auth/user-mismatch': return 'differentAccount';
    case 'auth/user-disabled':
    case 'auth/user-not-found':
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
    case 'auth/invalid-user-token': return 'session';
    case 'PLAY_SERVICES_NOT_AVAILABLE': return 'googleUnavailable';
    case 'DEVELOPER_ERROR':
    case 'auth/operation-not-allowed':
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/too-many-requests': return 'unavailable';
    default: return 'generic';
  }
}
