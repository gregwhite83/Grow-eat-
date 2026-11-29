import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { sha256 } from '@/lib/sha256';

/**
 * Accounts are kept on this phone only for now (no server).
 * The screens call signIn / createAccount, so swapping in a real service later
 * only changes this file.
 */
const STORAGE_KEY = 'grow-eat/auth/v1';

type StoredAccount = { name: string; email: string; passwordHash: string };
type Stored = { accounts: StoredAccount[]; currentEmail: string | null; guest: boolean };

export type User = { name: string; email: string };

type AuthContextValue = {
  ready: boolean;
  user: User | null;
  guest: boolean;
  /** Signed in, or chose to carry on without an account. */
  canUseApp: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  createAccount: (input: { name: string; email: string; password: string }) => Promise<void>;
  continueAsGuest: () => void;
  signOut: () => void;
};

export type AuthField = 'name' | 'email' | 'password';

export class AuthError extends Error {
  /** The form field the problem is with, so the screen can show it there. */
  constructor(message: string, readonly field?: AuthField) {
    super(message);
  }
}

export const MIN_PASSWORD = 8;

const EMPTY: Stored = { accounts: [], currentEmail: null, guest: false };
const normalise = (email: string) => email.trim().toLowerCase();
const hash = async (email: string, password: string) => sha256(`grow-eat:${normalise(email)}:${password}`);

export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);
  // Only save once the saved accounts were read without error. Otherwise a storage
  // hiccup at launch would write an empty account list over the real one.
  const [loadedOk, setLoadedOk] = useState(false);
  const changed = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setStored({ ...EMPTY, ...(JSON.parse(raw) as Stored) });
        setLoadedOk(true);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    // After a failed read, save only once the person has actually changed something.
    if (!loadedOk && !changed.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored)).catch(() => {});
  }, [stored, ready, loadedOk]);

  const update = useCallback((fn: (s: Stored) => Stored) => {
    changed.current = true;
    setStored(fn);
  }, []);

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (email, password) => {
      const account = stored.accounts.find((a) => a.email === normalise(email));
      if (!account || account.passwordHash !== (await hash(email, password))) {
        throw new AuthError("That email or password doesn't match.");
      }
      update((s) => ({ ...s, currentEmail: account.email, guest: false }));
    },
    [stored.accounts, update],
  );

  const createAccount = useCallback<AuthContextValue['createAccount']>(
    async ({ name, email, password }) => {
      if (!name.trim()) throw new AuthError('Please add your name.', 'name');
      if (!looksLikeEmail(email)) throw new AuthError('That email address doesn’t look right.', 'email');
      if (password.length < MIN_PASSWORD) throw new AuthError(`Use at least ${MIN_PASSWORD} characters for your password.`, 'password');
      if (stored.accounts.some((a) => a.email === normalise(email))) {
        throw new AuthError('There’s already an account with that email. Try signing in.', 'email');
      }
      const account = { name: name.trim(), email: normalise(email), passwordHash: await hash(email, password) };
      update((s) => ({ accounts: [...s.accounts, account], currentEmail: account.email, guest: false }));
    },
    [stored.accounts, update],
  );

  const continueAsGuest = useCallback(() => update((s) => ({ ...s, currentEmail: null, guest: true })), [update]);
  const signOut = useCallback(() => update((s) => ({ ...s, currentEmail: null, guest: false })), [update]);

  const value = useMemo<AuthContextValue>(() => {
    const account = stored.accounts.find((a) => a.email === stored.currentEmail);
    const user = account ? { name: account.name, email: account.email } : null;
    return {
      ready,
      user,
      guest: stored.guest,
      canUseApp: !!user || stored.guest,
      signIn,
      createAccount,
      continueAsGuest,
      signOut,
    };
  }, [ready, stored, signIn, createAccount, continueAsGuest, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
