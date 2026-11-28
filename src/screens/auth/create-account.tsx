// Fallback for web and for TypeScript. Phones load create-account.ios.tsx or create-account.android.tsx.
import Android from './create-account.android';
import IOS from './create-account.ios';

export default process.env.EXPO_PUBLIC_AUTH_PREVIEW === 'android' ? Android : IOS;
