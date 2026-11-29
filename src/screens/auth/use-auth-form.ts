import { useState } from 'react';

import { AuthError, AuthField } from '@/store/auth';

/** Shared submit state for the sign-in and create-account forms on both platforms. */
export function useAuthForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<AuthField | null>(null);

  async function submit(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setErrorField(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Something went wrong. Please try again.');
      setErrorField(e instanceof AuthError ? (e.field ?? null) : null);
    } finally {
      setBusy(false);
    }
  }

  /** The error if it belongs to `field`. Errors with no field show on the last field (`fallback`). */
  const errorFor = (field: AuthField, fallback = false) =>
    error && (errorField === field || (fallback && !errorField)) ? error : null;

  return {
    busy,
    error,
    errorFor,
    clearError: () => {
      setError(null);
      setErrorField(null);
    },
    submit,
  };
}
