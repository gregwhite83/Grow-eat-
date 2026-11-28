import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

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

export class AuthError extends Error {}

export const MIN_PASSWORD = 8;

const EMPTY: Stored = { accounts: [], currentEmail: null, guest: false };
const normalise = (email: string) => email.trim().toLowerCase();
const hash = (email: string, password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `grow-eat:${normalise(email)}:${password}`);

export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setStored({ ...EMPTY, ...(JSON.parse(raw) as Stored) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored)).catch(() => {});
  }, [stored, ready]);

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (email, password) => {
      const account = stored.accounts.find((a) => a.email === normalise(email));
      if (!account || account.passwordHash !== (await hash(email, password))) {
        throw new AuthError("That email or password doesn't match.");
      }
      setStored((s) => ({ ...s, currentEmail: account.email, guest: false }));
    },
    [stored.accounts],
  );

  const createAccount = useCallback<AuthContextValue['createAccount']>(
    async ({ name, email, password }) => {
      if (!name.trim()) throw new AuthError('Please add your name.');
      if (!looksLikeEmail(email)) throw new AuthError('That email address doesn’t look right.');
      if (password.length < MIN_PASSWORD) throw new AuthError(`Use at least ${MIN_PASSWORD} characters for your password.`);
      if (stored.accounts.some((a) => a.email === normalise(email))) {
        throw new AuthError('There’s already an account with that email. Try signing in.');
      }
      const account = { name: name.trim(), email: normalise(email), passwordHash: await hash(email, password) };
      setStored((s) => ({ accounts: [...s.accounts, account], currentEmail: account.email, guest: false }));
    },
    [stored.accounts],
  );

  const continueAsGuest = useCallback(() => setStored((s) => ({ ...s, currentEmail: null, guest: true })), []);
  const signOut = useCallback(() => setStored((s) => ({ ...s, currentEmail: null, guest: false })), []);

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
