// Fallback for web and for TypeScript. Phones load sign-in.ios.tsx or sign-in.android.tsx.
import Android from './sign-in.android';
import IOS from './sign-in.ios';

export default process.env.EXPO_PUBLIC_AUTH_PREVIEW === 'android' ? Android : IOS;
