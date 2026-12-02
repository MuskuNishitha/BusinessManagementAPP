import React, { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react-native';
import {
  AccountLayout,
  AccountLink,
  Action,
  ErrorMessage,
  Field,
} from './AccountUI';
import { requestError, useSession } from './Session';

export default function CredentialsForm({
  illustration,
  registration = false,
  onSwitchScreen,
  onResetPassword,
}) {
  const { authenticate } = useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const title = registration ? 'Create account' : 'Sign in';

  function updateField(field, setValue, value) {
    setValue(value);
    if (fieldError?.field === field) setFieldError(null);
    if (error) setError('');
  }

  async function submit() {
    if (busy) return;
    setError('');
    const normalizedPhone = phone.trim();
    if (registration && !name.trim())
      return setFieldError({ field: 'name', message: 'Enter your name.' });
    if (!/^\+?[1-9]\d{9,14}$/.test(normalizedPhone))
      return setFieldError({
        field: 'phone',
        message: 'Enter 10 to 15 digits, optionally starting with +.',
      });
    if (registration && password.length < 8)
      return setFieldError({
        field: 'password',
        message: 'Enter a password with at least 8 characters.',
      });
    if (!password)
      return setFieldError({ field: 'password', message: 'Enter your password.' });
    setBusy(true);
    setFieldError(null);
    const fields = { phone: normalizedPhone, password };
    if (registration) fields.name = name.trim();
    try {
      await authenticate(registration ? 'register' : 'login', fields);
    } catch (failure) {
      setError(requestError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout
      illustration={illustration}
      title={title}
      description={
        registration
          ? 'Set up your Business Manager account.'
          : 'Manage your businesses in one place.'
      }
    >
      {registration && (
        <Field
          label="Name"
          value={name}
          onChangeText={value => updateField('name', setName, value)}
          error={fieldError?.field === 'name' ? fieldError.message : undefined}
          maxLength={100}
          autoComplete="name"
          editable={!busy}
        />
      )}
      <Field
        label="Phone number"
        value={phone}
        onChangeText={value => updateField('phone', setPhone, value)}
        error={fieldError?.field === 'phone' ? fieldError.message : undefined}
        keyboardType="phone-pad"
        autoComplete="tel"
        editable={!busy}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={value => updateField('password', setPassword, value)}
        error={fieldError?.field === 'password' ? fieldError.message : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={registration ? 'new-password' : 'current-password'}
        editable={!busy}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <ErrorMessage message={error} />
      <Action
        icon={registration ? UserPlus : LogIn}
        label={title}
        onPress={submit}
        loading={busy}
      />
      {onResetPassword && (
        <AccountLink
          label="Forgot password?"
          disabled={busy}
          onPress={() => onResetPassword(phone.trim())}
        />
      )}
      <AccountLink
        disabled={busy}
        prompt={registration ? 'Already have an account?' : 'New here?'}
        label={registration ? 'Sign in' : 'Create an account'}
        onPress={onSwitchScreen}
      />
    </AccountLayout>
  );
}
