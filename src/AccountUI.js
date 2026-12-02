import React, { useState } from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Eye, EyeOff, Lock, Phone, User, Wallet } from 'lucide-react-native';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themedStyles, useTheme } from './theme';

const brandLogo = require('../assets/logo (1).png');

export function AccountLayout({
  title,
  description,
  children,
  illustration,
  hasHeader = false,
}) {
  const theme = useTheme();
  const styles = useStyles();
  const credentials = !!illustration;
  return (
    <SafeAreaView
      edges={hasHeader ? ['left', 'right', 'bottom'] : undefined}
      style={[styles.screen, credentials && styles.credentialsScreen]}
    >
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, credentials && styles.credentialsScroll]}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[styles.content, credentials && styles.credentialsContent]}
          >
            <View style={[styles.brand, credentials && styles.credentialsBrand]}>
              {credentials ? (
                <Image source={brandLogo} style={styles.brandLogo} />
              ) : (
                <View style={styles.brandTile}>
                  <Wallet size={28} color={theme.onStrong} />
                </View>
              )}
              <Text style={styles.brandText}>Business Manager</Text>
            </View>
            {illustration && (
              <Image
                accessible={false}
                source={illustration}
                resizeMode="contain"
                style={styles.credentialsIllustration}
              />
            )}
            <View style={[styles.card, credentials && styles.credentialsCard]}>
              <View style={styles.intro}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                {description ? (
                  <Text style={styles.description}>{description}</Text>
                ) : null}
              </View>
              {children}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({
  label,
  icon,
  secureTextEntry,
  style,
  error,
  onFocus,
  onBlur,
  ...props
}) {
  const theme = useTheme();
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const Icon =
    icon ||
    (secureTextEntry
      ? Lock
      : /phone/i.test(label)
      ? Phone
      : label === 'Name'
      ? User
      : null);
  const Visibility = visible ? EyeOff : Eye;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[styles.inputShell, focused && styles.inputFocused, error && styles.inputError]}
      >
        {Icon && <Icon size={19} color={theme.muted} />}
        <TextInput
          accessibilityLabel={label}
          style={[styles.input, style]}
          secureTextEntry={!!secureTextEntry && !visible}
          placeholderTextColor={theme.muted}
          selectionColor={theme.primary}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible(value => !value)}
          >
            <Visibility size={20} color={theme.muted} />
          </Pressable>
        )}
      </View>
      <ErrorMessage message={error} />
    </View>
  );
}

export function AccountLink({ prompt, label, onPress, disabled }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.accountLink,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.description}>
        {prompt}{' '}
        <Text style={styles.linkLabel}>{label}</Text>
      </Text>
    </Pressable>
  );
}

export function Action({
  label,
  icon: Icon,
  trailingIcon: TrailingIcon,
  onPress,
  loading = false,
  secondary = false,
  destructive = false,
  pill = false,
  disabled = false,
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        destructive && styles.destructive,
        pill && styles.pill,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {!secondary && !destructive && <Gradient colors={theme.action} />}
      {loading ? (
        <ActivityIndicator
          color={
            destructive
              ? theme.expense
              : secondary
              ? theme.primary
              : theme.onStrong
          }
        />
      ) : (
        <>
          {Icon && (
            <Icon
              size={19}
              color={
                destructive
                  ? theme.expense
                  : secondary
                  ? theme.primary
                  : theme.onStrong
              }
            />
          )}
          <Text
            style={[
              styles.buttonText,
              secondary && styles.secondaryText,
              destructive && styles.destructiveText,
            ]}
          >
            {label}
          </Text>
          {TrailingIcon && (
            <TrailingIcon
              size={18}
              color={
                destructive
                  ? theme.expense
                  : secondary
                  ? theme.primary
                  : theme.onStrong
              }
            />
          )}
        </>
      )}
    </Pressable>
  );
}

export const Button = Action;
export const Input = Field;

export function ErrorMessage({ message }) {
  const styles = useStyles();
  return message ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={styles.error}
    >
      {message}
    </Text>
  ) : null;
}

const useStyles = themedStyles(theme =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.background },
    keyboard: { flex: 1 },
    credentialsScreen: { backgroundColor: theme.welcome[0] },
    scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
    credentialsScroll: { paddingHorizontal: 20, paddingVertical: 16 },
    content: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 24 },
    credentialsContent: { gap: 12 },
    brand: { alignItems: 'center', gap: 12 },
    credentialsBrand: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
    brandTile: {
      width: 60,
      height: 60,
      borderRadius: 20,
      backgroundColor: theme.strong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandText: { fontFamily: theme.font.bold, fontSize: 18, color: theme.text },
    brandLogo: { width: 36, height: 36, borderRadius: 10 },
    credentialsIllustration: {
      width: '100%',
      height: 160,
      alignSelf: 'center',
    },
    card: {
      padding: 24,
      gap: 16,
      backgroundColor: theme.surface,
      borderRadius: theme.radius,
      borderWidth: 1,
      borderColor: theme.border,
      ...theme.shadow,
    },
    intro: { gap: 6 },
    credentialsCard: { padding: 18, borderRadius: 20 },
    title: {
      fontFamily: theme.font.extraBold,
      fontSize: 30,
      color: theme.text,
    },
    description: {
      fontFamily: theme.font.regular,
      color: theme.muted,
      fontSize: 15,
      lineHeight: 22,
    },
    field: { gap: 8 },
    label: { fontFamily: theme.font.semibold, color: theme.text, fontSize: 14 },
    inputShell: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: theme.controlHeight,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      backgroundColor: theme.background,
    },
    inputFocused: { borderColor: theme.primary },
    inputError: { borderColor: theme.expense },
    accountLink: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    linkLabel: { fontFamily: theme.font.bold, color: theme.primary },
    eye: {
      minHeight: 44,
      minWidth: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    input: {
      fontFamily: theme.font.regular,
      flex: 1,
      minHeight: 48,
      color: theme.text,
      fontSize: 16,
    },
    button: {
      minHeight: theme.controlHeight,
      overflow: 'hidden',
      borderRadius: 14,
      flexDirection: 'row',
      gap: 8,
      backgroundColor: theme.strong,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 10,
    },
    destructive: { backgroundColor: theme.expenseTint },
    destructiveText: { color: theme.expense },
    secondary: { backgroundColor: theme.tint },
    pill: { borderRadius: 26, alignSelf: 'flex-start', paddingHorizontal: 16 },
    pressed: { opacity: 0.8 },
    disabled: { opacity: 0.5 },
    buttonText: {
      flexShrink: 1,
      fontFamily: theme.font.bold,
      fontSize: 15,
      color: theme.onStrong,
    },
    secondaryText: { color: theme.primary },
    error: {
      fontFamily: theme.font.regular,
      color: theme.expense,
      fontSize: 14,
      lineHeight: 20,
    },
  }),
);

export function Gradient({ colors }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fill" x1="0%" y1="0%" x2="100%" y2="100%">
            {colors.map((color, index) => (
              <Stop
                key={color}
                offset={index / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fill)" />
      </Svg>
    </View>
  );
}
