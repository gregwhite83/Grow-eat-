import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';

import { Button } from '@/components/button';
import { Group } from '@/components/grouped';
import { ThemedText } from '@/components/themed-text';
import { MIN_PASSWORD, useAuth } from '@/store/auth';
import { colors, spacing } from '@/theme';

import { BrandMark } from './brand-mark';
import { IOSField, IOSLink } from './ios-field';
import { useAuthForm } from './use-auth-form';

/** Create account, iPhone version. */
export default function CreateAccountScreen() {
  const { createAccount } = useAuth();
  const { busy, error, clearError, submit } = useAuthForm();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = name.trim().length > 0 && email.trim().length > 0 && password.length > 0 && !busy;

  const onSubmit = () => canSubmit && submit(() => createAccount({ name, email, password }));

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.xl }}>
        <BrandMark subtitle="Create an account to save your garden." />

        <Group footer={error ? undefined : `Password needs at least ${MIN_PASSWORD} characters.`}>
          <IOSField
            placeholder="Name"
            value={name}
            onChangeText={(t) => (setName(t), clearError())}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
          />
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
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
        </Group>

        {error && (
          <ThemedText variant="footnote" style={{ color: colors.warn, paddingHorizontal: spacing.lg, marginTop: -spacing.md }}>
            {error}
          </ThemedText>
        )}

        <Button title={busy ? 'Creating account…' : 'Create account'} onPress={onSubmit} disabled={!canSubmit} />
        <IOSLink title="I already have an account" onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
