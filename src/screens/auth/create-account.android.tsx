import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MIN_PASSWORD, useAuth } from '@/store/auth';
import { colors, spacing } from '@/theme';

import { FilledButton, MaterialAuthPage, OutlinedField, TextButton } from './material';
import { useAuthForm } from './use-auth-form';

/** Create account, Android version. */
export default function CreateAccountScreen() {
  const { createAccount } = useAuth();
  const { busy, errorFor, clearError, submit } = useAuthForm();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = name.trim().length > 0 && email.trim().length > 0 && password.length > 0 && !busy;

  const onSubmit = () => canSubmit && submit(() => createAccount({ name, email, password }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.xl }}>
          <MaterialAuthPage headline="Create account" body="Save your garden and watering reminders.">
            <View style={{ gap: spacing.lg }}>
              <OutlinedField
                label="Name"
                value={name}
                onChangeText={(t) => (setName(t), clearError())}
                autoComplete="name"
                returnKeyType="next"
                error={!!errorFor('name')}
                supporting={errorFor('name') ?? undefined}
              />
              <OutlinedField
                label="Email"
                value={email}
                onChangeText={(t) => (setEmail(t), clearError())}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                returnKeyType="next"
                error={!!errorFor('email')}
                supporting={errorFor('email') ?? undefined}
              />
              <OutlinedField
                label="Password"
                value={password}
                onChangeText={(t) => (setPassword(t), clearError())}
                secure
                autoComplete="new-password"
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                error={!!errorFor('password', true)}
                supporting={errorFor('password', true) ?? `At least ${MIN_PASSWORD} characters`}
              />
            </View>

            <View style={{ gap: spacing.sm }}>
              <FilledButton title={busy ? 'Creating account…' : 'Create account'} onPress={onSubmit} disabled={!canSubmit} />
              <TextButton
                title="I already have an account"
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}
              />
            </View>
          </MaterialAuthPage>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
