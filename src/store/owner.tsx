import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, Fragment, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Everything is kept on this phone, with no accounts. The garden, plan and hidden
 * crops are still saved under an "owner" name, because earlier versions had local
 * accounts and kept each one's data separately. This picks whose data to keep once,
 * then remembers it, so nobody loses their garden when sign-in went away.
 */
const OWNER_KEY = 'grow-eat/owner/v1';
const OLD_AUTH_KEY = 'grow-eat/auth/v1';
const DEFAULT_OWNER = 'guest';

type OldAuth = { accounts?: { email: string }[]; currentEmail?: string | null; guest?: boolean };

async function pickOwner(): Promise<string> {
  const saved = await AsyncStorage.getItem(OWNER_KEY);
  if (saved) return saved;

  let owner = DEFAULT_OWNER;
  const raw = await AsyncStorage.getItem(OLD_AUTH_KEY);
  if (raw) {
    const old = JSON.parse(raw) as OldAuth;
    const keys = await AsyncStorage.getAllKeys();
    const hasData = (o: string) =>
      keys.some((k) => k.endsWith(`/${o}`) && (k.startsWith('grow-eat/garden/') || k.startsWith('grow-eat/planner/') || k.startsWith('grow-eat/next-year/') || k.startsWith('grow-eat/hidden-crops/')));
    // Whoever was using the app last, then the guest garden, then any account that has a garden.
    const candidates = [old.currentEmail, old.guest ? DEFAULT_OWNER : null, DEFAULT_OWNER, ...(old.accounts ?? []).map((a) => a.email)];
    owner = candidates.find((c): c is string => !!c && hasData(c)) ?? old.currentEmail ?? DEFAULT_OWNER;
  }
  await AsyncStorage.setItem(OWNER_KEY, owner);
  // The old accounts (names, emails and password hashes) are no longer needed.
  await AsyncStorage.removeItem(OLD_AUTH_KEY);
  return owner;
}

const OwnerContext = createContext<{ owner: string | null; reload: () => void }>({ owner: null, reload: () => {} });

export function OwnerProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState<string | null>(null);
  // Bumped after a backup is restored, so every screen and store reads the saved data again.
  const [generation, setGeneration] = useState(0);
  const reload = useCallback(() => setGeneration((g) => g + 1), []);
  const value = useMemo(() => ({ owner, reload }), [owner, reload]);
  useEffect(() => {
    let cancelled = false;
    // Retry a storage hiccup rather than start with an empty garden.
    const load = (tries: number) =>
      pickOwner()
        .then((o) => !cancelled && setOwner(o))
        .catch(() => {
          if (cancelled) return;
          if (tries > 0) setTimeout(() => load(tries - 1), 300);
          else setOwner(DEFAULT_OWNER);
        });
    load(3);
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <OwnerContext.Provider value={value}>
      <Fragment key={generation}>{children}</Fragment>
    </OwnerContext.Provider>
  );
}

/** Whose saved data to use. Null until it has been read at launch. */
export function useOwner() {
  return useContext(OwnerContext).owner;
}

/** Start the app again from what's saved on the phone (after restoring a backup). */
export function useReloadSavedData() {
  return useContext(OwnerContext).reload;
}
