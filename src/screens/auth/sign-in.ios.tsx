import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { Group } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/store/auth';
import { colors, spacing } from '@/theme';

import { BrandMark } from './brand-mark';
import { IOSField, IOSLink } from './ios-field';
import { useAuthForm } from './use-auth-form';

/** Sign in, iPhone version: Apple HIG, inset grouped fields. */
export default function SignInScreen() {
  const { signIn, continueAsGuest } = useAuth();
  const { busy, error, clearError, submit } = useAuthForm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = email.trim().length > 0 && password.length > 0 && !busy;

  const onSubmit = () => canSubmit && submit(() => signIn(email, password));

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.xl }}>
        <BrandMark subtitle="Sign in to keep track of your garden." />

        <Group>
          <IOSField
            placeholder="Email"
            value={email}
            onChangeText={(t) => (setEmail(t), clearError())}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
          />
          <IOSField
            placeholder="Password"
            value={password}
            onChangeText={(t) => (setPassword(t), clearError())}
            secure
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
        </Group>

        {error && (
          <ThemedText variant="footnote" style={{ color: colors.warn, paddingHorizontal: spacing.lg, marginTop: -spacing.md }}>
            {error}
          </ThemedText>
        )}

        <View style={{ gap: spacing.sm }}>
          <Button title={busy ? 'Signing in…' : 'Sign in'} onPress={onSubmit} disabled={!canSubmit} />
          <IOSLink title="Create account" onPress={() => router.push('/create-account')} />
        </View>

        <IOSLink title="Continue without an account" muted onPress={continueAsGuest} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
