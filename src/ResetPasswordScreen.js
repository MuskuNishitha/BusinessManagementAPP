import React, { useState } from 'react';
import { Alert } from 'react-native';
import { AccountLayout, AccountLink, Action, ErrorMessage, Field } from './AccountUI';
import { requestError, useSession } from './Session';

export default function ResetPasswordScreen({ navigation, route }) {
  const { api } = useSession();
  const [phone, setPhone] = useState(route.params?.phone ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    if (password !== confirmation) return setError('Passwords do not match.');
    setError('');
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { phone: phone.trim(), code: code.trim(), password });
      navigation.goBack();
      Alert.alert('Password updated', 'Sign in with your new password.');
    } catch (failure) {
      setError(requestError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout
      title="Reset password"
      description="Ask your Business Manager support contact for a reset code. Enter it here to set a new password."
    >
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" editable={!busy} />
      <Field label="Reset code" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy} />
      <Field label="New password" value={password} onChangeText={setPassword} autoComplete="new-password" secureTextEntry editable={!busy} />
      <Field label="Confirm password" value={confirmation} onChangeText={setConfirmation} autoComplete="new-password" secureTextEntry editable={!busy} onSubmitEditing={submit} />
      <ErrorMessage message={error} />
      <Action label="Reset password" onPress={submit} loading={busy} />
      <AccountLink label="Back to sign in" onPress={() => navigation.goBack()} disabled={busy} />
    </AccountLayout>
  );
}
