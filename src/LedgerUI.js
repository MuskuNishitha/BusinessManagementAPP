import React, { createContext, useContext, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  ChevronRight,
  CircleCheck,
  Inbox,
  Plus,
  Wallet,
} from 'lucide-react-native';
import { Action, ErrorMessage } from './AccountUI';
import { requestError } from './Session';
import {
  appearances,
  dark,
  light,
  themedStyles,
  useAppearance,
  useTheme,
} from './theme';

export function ScreenHeader({ title }) {
  const styles = useStyles();
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
  );
}

export function Page({
  title,
  children,
  floating,
  footer,
  onRefresh,
  refreshing = false,
  hasHeader = false,
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <SafeAreaView
      edges={hasHeader ? ['left', 'right'] : ['top', 'left', 'right']}
      style={styles.screen}
    >
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, floating && styles.withFab]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                colors={[theme.primary]}
                tintColor={theme.primary}
                onRefresh={onRefresh}
              />
            ) : undefined
          }
        >
          <View style={styles.column}>
            {!!title && <ScreenHeader title={title} />}
            {children}
          </View>
        </ScrollView>
        {footer ? (
          <SafeAreaView edges={['bottom']} style={styles.footer}>
            {footer}
          </SafeAreaView>
        ) : null}
        {floating}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }) {
  const styles = useStyles();
  return <View style={[styles.panel, style]}>{children}</View>;
}
export const Panel = Card;

export function Label({ children, muted, style }) {
  const styles = useStyles();
  return (
    <Text style={[styles.label, muted && styles.muted, style]}>{children}</Text>
  );
}

export function AmountText({ children, tone, large }) {
  const styles = useStyles();
  return (
    <Text
      style={[
        styles.amount,
        large && styles.amountLarge,
        tone === 'transfer' && styles.transfer,
        tone === 'income' && styles.income,
        tone === 'expense' && styles.expense,
      ]}
    >
      {children}
    </Text>
  );
}

export function IconAvatar({ icon: Icon = Wallet, tone }) {
  const theme = useTheme();
  const styles = useStyles();
  const color =
    tone === 'teal'
      ? theme.teal
      : tone === 'warning'
      ? theme.warning
      : tone === 'neutral'
      ? theme.muted
      : tone === 'income'
      ? theme.income
      : tone === 'expense'
      ? theme.expense
      : theme.primary;
  const backgroundColor =
    tone === 'teal'
      ? theme.tealTint
      : tone === 'warning'
      ? theme.warningTint
      : tone === 'neutral'
      ? theme.elevated
      : tone === 'income'
      ? theme.incomeTint
      : tone === 'expense'
      ? theme.expenseTint
      : theme.tint;
  return (
    <View style={[styles.avatar, { backgroundColor }]}>
      <Icon color={color} size={19} />
    </View>
  );
}

export function ListRow({
  title,
  description,
  value,
  icon,
  tone,
  selected,
  onPress,
}) {
  const theme = useTheme();
  const styles = useStyles();
  const content = (
    <>
      <IconAvatar icon={icon} tone={tone} />
      <View style={styles.rowText}>
        <Text numberOfLines={2} style={styles.rowTitle}>
          {title}
        </Text>
        {description ? (
          <Text numberOfLines={2} style={styles.subtitle}>
            {description}
          </Text>
        ) : null}
      </View>
      {value != null ? <AmountText tone={tone}>{value}</AmountText> : null}
      {selected ? (
        <Check color={theme.primary} size={19} />
      ) : (
        onPress && <ChevronRight color={theme.muted} size={16} />
      )}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}
export const Row = ListRow;

export function Chip({ item, selected, onChange }) {
  const theme = useTheme();
  const styles = useStyles();
  const Icon = item.icon;
  const toneColor =
    item.tone === 'income'
      ? theme.income
      : item.tone === 'expense'
      ? theme.expense
      : theme.primary;
  const color = selected || item.tone ? toneColor : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onChange(item.value)}
      style={[
        styles.chip,
        selected && {
          backgroundColor: theme[item.tone + 'Tint'] ?? theme.tint,
          borderColor: color,
        },
      ]}
    >
      {Icon && <Icon size={16} color={color} />}
      <Text style={[styles.chipText, { color }]}>{item.label}</Text>
    </Pressable>
  );
}

export function Choices({ items, value, onChange, horizontal = false }) {
  const styles = useStyles();
  const chips = items.map(item => (
    <Chip
      key={item.value}
      item={item}
      selected={value === item.value}
      onChange={onChange}
    />
  ));
  return horizontal ? (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.horizontalChoices}
      keyboardShouldPersistTaps="handled"
    >
      {chips}
    </ScrollView>
  ) : (
    <View style={styles.choices}>{chips}</View>
  );
}

export function EmptyState({ message, action }) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <IconAvatar icon={Inbox} />
      <Label muted style={styles.center}>
        {message}
      </Label>
      {action && <Action secondary icon={Plus} {...action} />}
    </View>
  );
}

export function DataState({ state, empty, action, children }) {
  const theme = useTheme();
  const styles = useStyles();
  if (state.loading)
    return (
      <Card>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading"
          style={styles.loading}
        >
          <ActivityIndicator color={theme.primary} />
          <View style={styles.skeleton} />
        </View>
      </Card>
    );
  if (state.error)
    return (
      <Card>
        <ErrorMessage message={state.error} />
        <Action secondary label="Try again" onPress={state.refresh} />
      </Card>
    );
  if (!state.data || (Array.isArray(state.data) && !state.data.length))
    return <EmptyState message={empty} action={action} />;
  return children(state.data);
}

export function FAB({ label, onPress }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.fab}
    >
      <Plus color={theme.onStrong} size={26} />
    </Pressable>
  );
}

export function BottomSheet({
  visible,
  title,
  onClose,
  children,
  closeLabel = 'Close',
  adjustKeyboardInsets = false,
}) {
  const styles = useStyles();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.handle} />
          <ScreenHeader title={title} />
          <ScrollView
            automaticallyAdjustKeyboardInsets={adjustKeyboardInsets}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetBody}
          >
            {children}
          </ScrollView>
          <Action secondary label={closeLabel} onPress={onClose} />
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function Toast({ message }) {
  const theme = useTheme();
  const styles = useStyles();
  if (!message) return null;
  return (
    <SafeAreaView
      edges={['top']}
      pointerEvents="none"
      style={styles.toastPosition}
    >
      <View style={styles.toast} accessibilityRole="alert">
        <CircleCheck size={19} color={theme.surface} />
        <Text style={styles.toastText}>{message}</Text>
      </View>
    </SafeAreaView>
  );
}

const ConfirmationContext = createContext(null);

export function ConfirmationProvider({ children }) {
  const [prompt, setPrompt] = useState(null);
  const close = () => setPrompt(null);
  const confirm = (title, onConfirm, action = 'Delete') =>
    setPrompt({ title, onConfirm, action });
  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {prompt && (
        <BottomSheet
          visible
          title={prompt.title}
          onClose={close}
          closeLabel="Cancel"
        >
          <Label muted>This removes the item from your active list.</Label>
          <Action
            destructive
            label={prompt.action}
            onPress={() => {
              close();
              prompt.onConfirm();
            }}
          />
        </BottomSheet>
      )}
    </ConfirmationContext.Provider>
  );
}

export const useConfirmDelete = () => useContext(ConfirmationContext);

export function useSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(task) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (failure) {
      setError(failure.userMessage ?? requestError(failure));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, save };
}

export function rejectInput(userMessage) {
  throw Object.assign(new Error(userMessage), { userMessage });
}

const useStyles = themedStyles(theme =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.background },
    scroll: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 30 },
    withFab: { paddingBottom: 96 },
    column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 14 },
    title: {
      fontFamily: theme.font.extraBold,
      color: theme.text,
      fontSize: 28,
      letterSpacing: -0.9,
    },
    panel: {
      backgroundColor: theme.surface,
      borderRadius: theme.radius,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 14,
      gap: 10,
      ...theme.shadow,
    },
    label: { fontFamily: theme.font.semibold, color: theme.text, fontSize: 15 },
    muted: { fontFamily: theme.font.regular, color: theme.muted },
    amount: {
      fontFamily: theme.font.bold,
      fontSize: 14,
      color: theme.text,
      textAlign: 'right',
      flexShrink: 1,
      fontVariant: ['tabular-nums'],
    },
    amountLarge: { fontSize: 34 },
    transfer: { color: theme.primary },
    income: { color: theme.income },
    expense: { color: theme.expense },
    subtitle: {
      fontFamily: theme.font.regular,
      color: theme.muted,
      fontSize: 12,
      lineHeight: 17,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 56,
      paddingVertical: 4,
    },
    rowPressed: { opacity: 0.65 },
    rowText: { flex: 1, gap: 3 },
    rowTitle: { fontFamily: theme.font.bold, fontSize: 14, color: theme.text },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      borderWidth: 1,
      borderColor: theme.border,
      minHeight: 44,
      flexDirection: 'row',
      gap: 5,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
      backgroundColor: theme.tint,
      borderRadius: 22,
    },
    horizontalChoices: { gap: 8 },
    roleChoice: {
      flexGrow: 1,
      flexBasis: 83,
      gap: 6,
      minHeight: 96,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      backgroundColor: theme.elevated,
    },
    appearancePreview: {
      height: 28,
      width: '100%',
      borderRadius: 6,
      borderWidth: 1,
      padding: 5,
    },
    appearanceLine: { height: 5, width: '65%', borderRadius: 3 },
    choiceSelected: { borderColor: theme.primary, backgroundColor: theme.tint },
    chipText: { fontFamily: theme.font.semibold, fontSize: 13 },
    empty: { alignItems: 'center', gap: 10, padding: 16 },
    center: { textAlign: 'center' },
    skeleton: {
      height: 9,
      width: '54%',
      borderRadius: 5,
      backgroundColor: theme.border,
    },
    loading: { padding: 24 },
    fab: {
      position: 'absolute',
      bottom: 16,
      right: 18,
      width: 56,
      height: 56,
      borderRadius: 19,
      backgroundColor: theme.strong,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 6,
    },
    footer: {
      backgroundColor: theme.surface,
      paddingHorizontal: 18,
      paddingTop: 10,
      paddingBottom: 8,
      borderTopWidth: 1,
      borderColor: theme.border,
    },
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: theme.overlay,
    },
    sheet: {
      maxHeight: '80%',
      alignSelf: 'center',
      width: '100%',
      maxWidth: 640,
      backgroundColor: theme.background,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      padding: 18,
    },
    handle: {
      width: 34,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.border,
      alignSelf: 'center',
      marginBottom: 14,
    },
    sheetBody: { gap: 12, paddingVertical: 12 },
    toastPosition: {
      position: 'absolute',
      top: 4,
      right: 12,
      left: 12,
      alignItems: 'center',
    },
    toast: {
      flexDirection: 'row',
      gap: 8,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: theme.incomeTint,
      paddingHorizontal: 14,
      paddingVertical: 12,
      elevation: 6,
    },
    toastText: {
      fontFamily: theme.font.semibold,
      fontSize: 14,
      color: theme.income,
    },
  }),
);

export function ChoiceCards({ items, value, onChange }) {
  const styles = useStyles();
  return (
    <View style={styles.choices} accessibilityRole="radiogroup">
      {items.map(item => (
        <Pressable
          key={item.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === item.value }}
          style={[
            styles.roleChoice,
            value === item.value && styles.choiceSelected,
          ]}
          onPress={() => onChange(item.value)}
        >
          {item.preview && (
            <View
              style={[
                styles.appearancePreview,
                {
                  backgroundColor: item.preview.surface,
                  borderColor: item.preview.border,
                },
              ]}
            >
              <View
                style={[
                  styles.appearanceLine,
                  { backgroundColor: item.preview.primary },
                ]}
              />
            </View>
          )}
          {item.icon && <IconAvatar icon={item.icon} tone={item.tone} />}
          <Label>{item.label}</Label>
          {!!item.description && <Label muted>{item.description}</Label>}
        </Pressable>
      ))}
    </View>
  );
}

export function ThemeSelector() {
  const { preference, choose, theme } = useAppearance();
  const previews = { light, dark, system: theme };
  return (
    <>
      <Label>Appearance</Label>
      <ChoiceCards
        items={appearances.map(item => ({
          ...item,
          preview: previews[item.value],
        }))}
        value={preference}
        onChange={choose}
      />
    </>
  );
}
