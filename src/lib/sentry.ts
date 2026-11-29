import * as Sentry from '@sentry/react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

export { Sentry };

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
    // Only published versions report crashes; testing from a computer (dev mode) sends nothing.
    enabled: !__DEV__,
    environment: __DEV__ ? 'development' : 'production',
    // Expo Go has no Sentry native module, so only JavaScript errors are reported there.
    enableNative: Constants.executionEnvironment !== ExecutionEnvironment.StoreClient,
  });
}
