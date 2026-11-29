import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/store/auth';
import { colors, spacing } from '@/theme';

import { FilledButton, MaterialAuthPage, OutlinedField, TextButton } from './material';
import { useAuthForm } from './use-auth-form';
import { step } from '@/lib/debug-step';

/** Sign in, Android version: Material 3 outlined fields and a pill button. */
export default function SignInScreen() {
  step('sign-in screen (android)');
  const { signIn, continueAsGuest } = useAuth();
  const { busy, error, clearError, submit } = useAuthForm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = email.trim().length > 0 && password.length > 0 && !busy;

  const onSubmit = () => canSubmit && submit(() => signIn(email, password));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.xl }}>
          <MaterialAuthPage headline="Sign in" body="Welcome back to Grow eat.">
            <View style={{ gap: spacing.lg }}>
              <OutlinedField
                label="Email"
                leadingIcon="account"
                value={email}
                onChangeText={(t) => (setEmail(t), clearError())}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                returnKeyType="next"
                error={!!error}
              />
              <OutlinedField
                label="Password"
                value={password}
                onChangeText={(t) => (setPassword(t), clearError())}
                secure
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                error={!!error}
                supporting={error ?? undefined}
              />
            </View>

            <View style={{ gap: spacing.sm }}>
              <FilledButton title={busy ? 'Signing in…' : 'Sign in'} onPress={onSubmit} disabled={!canSubmit} />
              <TextButton title="Create account" onPress={() => router.push('/create-account')} />
            </View>

            <TextButton title="Continue without an account" muted onPress={continueAsGuest} />
          </MaterialAuthPage>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
