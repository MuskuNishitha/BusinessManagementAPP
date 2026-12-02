import React, { useState } from 'react';
import { ActivityIndicator, StatusBar } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { requestError, SessionProvider, useSession } from './src/Session';
import { AccountLayout, Action, ErrorMessage, Field } from './src/AccountUI';
import { ConfirmationProvider, ThemeSelector } from './src/LedgerUI';
import { LogIn, LogOut, UserPlus } from 'lucide-react-native';
import { ThemeProvider, useAppearance } from './src/theme';
import BusinessApp from './src/BusinessApp';

const Stack = createNativeStackNavigator();

function Credentials({ navigation, registration = false }) {
  const { authenticate } = useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = registration ? 'Create account' : 'Sign in';

  async function submit() {
    if (busy) return;
    const normalizedPhone = phone.trim();
    if (registration && !name.trim()) return setError('Enter your name.');
    if (!/^\+?[1-9]\d{9,14}$/.test(normalizedPhone))
      return setError('Enter 10 to 15 digits, optionally starting with +.');
    if (registration && password.length < 8)
      return setError('Enter a password with at least 8 characters.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    setError('');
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
      welcome
      title={title}
      description={
        registration
          ? 'Set up your Business Manager account.'
          : 'Welcome back. Sign in to manage your businesses.'
      }
    >
      {registration && (
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          maxLength={100}
          autoComplete="name"
          editable={!busy}
        />
      )}
      <Field
        label="Phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        editable={!busy}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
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
      <Action
        secondary
        disabled={busy}
        label={registration ? 'Back to sign in' : 'Create an account'}
        onPress={() =>
          registration ? navigation.goBack() : navigation.navigate('Register')
        }
      />
    </AccountLayout>
  );
}

function LoginScreen(props) {
  return <Credentials {...props} />;
}

function RegisterScreen(props) {
  return <Credentials {...props} registration />;
}

function AccountScreen() {
  const { user, logout } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    setBusy(true);
    setError('');
    try {
      await logout();
    } catch (failure) {
      setError(requestError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout
      hasHeader
      title={user.name}
      description={'Signed in with ' + user.phone}
    >
      <ThemeSelector />
      <ErrorMessage message={error} />
      <Action
        icon={LogOut}
        label="Sign out"
        secondary
        loading={busy}
        onPress={signOut}
      />
    </AccountLayout>
  );
}

function SignedIn() {
  return <BusinessApp AccountScreen={AccountScreen} />;
}

function Routes() {
  const { theme, isDark } = useAppearance();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      notification: theme.expense,
    },
  };
  const { status, message, restore } = useSession();
  if (status === 'loading') {
    return (
      <AccountLayout title="Loading your account">
        <ActivityIndicator accessibilityLabel="Loading" color={theme.primary} />
      </AccountLayout>
    );
  }
  if (status === 'error') {
    return (
      <AccountLayout title="Session unavailable">
        <ErrorMessage message={message} />
        <Action label="Try again" onPress={restore} />
      </AccountLayout>
    );
  }
  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {status === 'signedIn' ? (
          <Stack.Screen name="Account" component={SignedIn} />
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { isDark } = useAppearance();
  return (
    <SessionProvider>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ConfirmationProvider>
        <Routes />
      </ConfirmationProvider>
    </SessionProvider>
  );
}
