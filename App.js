import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { requestError, SessionProvider, useSession } from './src/Session';
import { AccountLayout, Action, ErrorMessage } from './src/AccountUI';
import { ConfirmationProvider, ThemeSelector } from './src/LedgerUI';
import { LogOut } from 'lucide-react-native';
import { ThemeProvider, useAppearance } from './src/theme';
import BusinessApp from './src/BusinessApp';
import SplashScreen from './src/SplashScreen';
import LoginScreen from './src/LoginScreen';
import RegisterScreen from './src/RegisterScreen';
import ResetPasswordScreen from './src/ResetPasswordScreen';

const Stack = createNativeStackNavigator();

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
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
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
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SessionProvider>
      <StatusBar
        hidden={showSplash}
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      <ConfirmationProvider>
        {showSplash ? <SplashScreen /> : <Routes />}
      </ConfirmationProvider>
    </SessionProvider>
  );
}
