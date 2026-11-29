import * as Sentry from '@sentry/react-native';

/**
 * Crash reporting. The DSN only lets the app send errors in, so it is safe to keep in the code.
 * Set EXPO_PUBLIC_SENTRY_DSN, or paste the DSN below. With no DSN, nothing is sent.
 */
const DSN =
  process.env.EXPO_PUBLIC_SENTRY_DSN ||
  'https://f89f59e6313ae54d575474f5a98ef428@o4512512101842944.ingest.de.sentry.io/4512512117964880';

export function initSentry() {
  if (!DSN) return;
  Sentry.init({
    dsn: DSN,
    sendDefaultPii: false,
    environment: __DEV__ ? 'development' : 'preview',
    // Expo Go has no Sentry native module; this keeps it to JavaScript errors there.
    enableNative: true,
  });
}

export function reportError(error: unknown) {
  if (DSN) Sentry.captureException(error);
}
