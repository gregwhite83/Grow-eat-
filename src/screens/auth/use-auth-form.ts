import { useState } from 'react';

import { AuthError } from '@/store/auth';

/** Shared submit state for the sign-in and create-account forms on both platforms. */
export function useAuthForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, clearError: () => setError(null), submit };
}
