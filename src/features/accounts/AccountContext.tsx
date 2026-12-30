import { onAuthStateChanged, reauthenticateWithCredential, signInWithCredential, signOut, type Auth, type User } from 'firebase/auth';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { RoundXAccount } from '@/types/account';
import { deleteAccount, loadAccount } from './api';
import { accountConfigured } from './config';
import { AccountFailure, accountIssue, type AccountIssue } from './errors';
import { initializeAccountAuth } from './firebase';
import { clearGoogleSession, getGoogleCredential } from './google';

type Operation = 'signIn' | 'signOut' | 'delete';

interface AccountContextValue {
  available: boolean;
  restoring: boolean;
  user: User | null;
  account: RoundXAccount | null;
  syncing: boolean;
  pending: Operation | null;
  issue: AccountIssue | null;
  syncIssue: AccountIssue | null;
  waitingToRetry: boolean;
  signInWithGoogle: () => Promise<void>;
  endSession: () => Promise<void>;
  deleteCurrentAccount: () => Promise<void>;
  retry: () => void;
}

type AccountLoad = { user: User; attempt: number; account?: RoundXAccount; issue?: AccountIssue };

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [restoring, setRestoring] = useState(accountConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [remote, setRemote] = useState<AccountLoad | null>(null);
  const [issue, setIssue] = useState<AccountIssue | null>(null);
  const [pending, setPending] = useState<Operation | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  const running = useRef(false);

  useEffect(() => {
    if (!retryAt) return;
    let timeout: ReturnType<typeof setTimeout>;
    function wait() {
      const remaining = retryAt - Date.now();
      if (remaining <= 0) setRetryAt(0);
      else timeout = setTimeout(wait, Math.min(remaining, 2_147_483_647));
    }
    wait();
    return () => clearTimeout(timeout);
  }, [retryAt]);

  useEffect(() => {
    if (!accountConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void initializeAccountAuth().then((instance) => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(instance, (current) => {
        if (!current) setRemote(null);
        setAuth(instance);
        setUser(current);
        setRestoring(false);
      });
    }).catch(() => {
      if (active) {
        setIssue('unavailable');
        setRestoring(false);
      }
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!user || !auth) return;

    let active = true;
    const controller = new AbortController();
    void loadAccount(user, controller).then((account) => {
      if (active) setRemote({ user, attempt, account });
    }).catch(async (error: unknown) => {
      if (!active) return;
      const failure = accountIssue(error);
      if (error instanceof AccountFailure && error.retryAt) setRetryAt((current) => Math.max(current, error.retryAt));
      setRemote((previous) => ({ user, attempt, issue: failure, account: previous?.user === user ? previous.account : undefined }));
      if (failure === 'session' && auth.currentUser?.uid === user.uid) {
        setIssue(failure);
        await signOut(auth).catch(() => {});
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, auth, user]);

  async function perform(operation: Operation, action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setPending(operation);
    setIssue(null);
    try {
      await action();
    } catch (error) {
      if (error instanceof AccountFailure && error.retryAt) setRetryAt((current) => Math.max(current, error.retryAt));
      setIssue(accountIssue(error));
    } finally {
      setPending(null);
      running.current = false;
    }
  }

  async function leaveSession(instance: Auth) {
    await signOut(instance);
    await clearGoogleSession().catch(() => {});
  }

  const loaded = remote?.user === user && remote.attempt === attempt ? remote : null;
  const value: AccountContextValue = {
    available: auth !== null,
    restoring,
    user,
    account: remote?.user === user ? remote.account ?? null : null,
    syncing: Boolean(user && !loaded),
    pending,
    issue,
    syncIssue: loaded?.issue ?? null,
    waitingToRetry: retryAt > Date.now(),
    signInWithGoogle: () => perform('signIn', async () => {
      if (!auth || auth.currentUser) return;
      const credential = await getGoogleCredential();
      if (credential) await signInWithCredential(auth, credential);
    }),
    endSession: () => perform('signOut', async () => {
      if (auth) await leaveSession(auth);
    }),
    deleteCurrentAccount: () => perform('delete', async () => {
      if (!auth || !user || auth.currentUser?.uid !== user.uid || retryAt > Date.now()) return;
      const credential = await getGoogleCredential();
      if (!credential) return;
      const confirmed = await reauthenticateWithCredential(user, credential);
      await deleteAccount(confirmed.user);
      await leaveSession(auth);
    }),
    retry: () => {
      if (retryAt > Date.now()) return;
      setIssue(null);
      setAttempt((current) => current + 1);
    },
  };

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error('useAccount requires AccountProvider');
  return context;
}
