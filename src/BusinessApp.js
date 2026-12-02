import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeft,
  ArrowLeftRight,
  Banknote,
  BarChart3,
  Building2,
  ChevronRight,
  Home,
  Landmark,
  Menu,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Action, ErrorMessage, Field } from './AccountUI';
import { BusinessContext, useBusiness, useData, useRequest } from './business';
import { amountInput, money, toPaise } from './money';
import {
  BottomSheet,
  AmountText,
  ChoiceCards,
  IconAvatar,
  Label,
  useConfirmDelete,
  DataState,
  EmptyState,
  FAB,
  Page,
  Panel,
  rejectInput,
  Row,
  Toast,
  useSave,
} from './LedgerUI';
import { themedStyles, useTheme } from './theme';
import { EntryDetail, EntryForm, Transactions } from './Transactions';
import { Dashboard, Reports } from './Reports';
import { MemberForm, Members, More } from './Members';
import { BusinessSwitch } from './BusinessSwitch';
import { WorkDetails, WorksList } from './Works';
import { WorkEntryForm, WorkForm } from './WorkForms';

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const drawerTypes = [
  { value: 'cash', label: 'Cash', icon: Banknote, tone: 'income' },
  { value: 'bank', label: 'Bank', icon: Landmark },
  { value: 'upi', label: 'UPI', icon: Smartphone, tone: 'teal' },
];
const tabIcons = {
  Home,
  Transactions: ArrowLeftRight,
  Drawers: Wallet,
  Reports: BarChart3,
  More: Menu,
};
const tabIcon =
  name =>
  ({ color, size, focused }) => {
    const Icon = tabIcons[name];
    return <TabIcon icon={Icon} size={size} color={color} focused={focused} />;
  };

function TabIcon({ icon: Icon, size, color, focused }) {
  const styles = useStyles();
  return (
    <View style={[styles.tabIcon, focused && styles.tabIconActive]}>
      <Icon size={Math.min(size, 21)} color={color} />
    </View>
  );
}

function TransactionTab(props) {
  const { business } = useBusiness();
  return <Transactions key={business?._id ?? 'unselected'} {...props} />;
}

function TabLabel({ name, color }) {
  const styles = useStyles();
  return (
    <Text numberOfLines={1} style={[styles.tabLabel, { color }]}>
      {name}
    </Text>
  );
}

const renderTabLabel =
  name =>
  ({ color }) =>
    <TabLabel name={name} color={color} />;
const renderBackButton = navigation => () =>
  <BackButton navigation={navigation} />;

function BackButton({ navigation }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={styles.back}
      onPress={() => navigation.goBack()}
    >
      <ArrowLeft size={22} color={theme.text} />
    </Pressable>
  );
}

function Businesses({ navigation, visible, onClose }) {
  const { businesses, business, select } = useBusiness();
  return (
    <BottomSheet title="Your businesses" visible={visible} onClose={onClose}>
      <DataState state={businesses} empty="You have no businesses yet.">
        {items => {
          const withBalance = items.filter(item => item.totalBalance != null);
          return (
            <Panel>
              {withBalance.length > 0 && (
                <Row
                  title="Combined drawer balance"
                  value={money(
                    withBalance.reduce(
                      (sum, item) => sum + item.totalBalance,
                      0,
                    ),
                  )}
                />
              )}
              {items.map(item => (
                <Row
                  key={item._id}
                  title={item.name}
                  icon={Building2}
                  selected={item._id === business?._id}
                  description={
                    item._id === business?._id ? 'Selected' : item.role
                  }
                  value={
                    item.totalBalance == null ? null : money(item.totalBalance)
                  }
                  onPress={() => {
                    select(item._id);
                    onClose();
                  }}
                />
              ))}
            </Panel>
          );
        }}
      </DataState>
      <Action
        icon={Plus}
        label="Add business"
        onPress={() => {
          onClose();
          navigation.navigate('BusinessForm');
        }}
      />
    </BottomSheet>
  );
}

function BusinessForm({ navigation, route }) {
  const { select, businesses, notify } = useBusiness();
  const request = useRequest();
  const editing = route.params?.editing;
  const [name, setName] = useState(editing?.name ?? '');
  const { busy, error, save } = useSave();
  return (
    <Page hasHeader title={editing ? 'Rename business' : 'Add business'}>
      <Panel>
        <Field
          label="Business name"
          icon={Building2}
          value={name}
          onChangeText={setName}
          maxLength={100}
        />
        <ErrorMessage message={error} />
        <Action
          icon={Save}
          label={editing ? 'Save name' : 'Create business'}
          loading={busy}
          onPress={() =>
            save(async () => {
              if (!name.trim()) rejectInput('Enter a business name.');
              const saved = await request(
                editing ? '/businesses/' + editing._id : '/businesses',
                editing ? 'PUT' : 'POST',
                { name },
              );
              select(saved._id);
              businesses.refresh();
              notify(editing ? 'Business updated' : 'Business created');
              navigation.popToTop();
            })
          }
        />
      </Panel>
    </Page>
  );
}

function Drawers({ navigation }) {
  const { business, base, openBusinesses } = useBusiness();
  const state = useData(base && base + '/drawers');
  const canEdit = !!business && business.role !== 'staff';
  const add = () => navigation.navigate('DrawerForm');
  return (
    <Page
      title="Drawers"
      onRefresh={business ? state.refresh : undefined}
      refreshing={state.refreshing}
      floating={canEdit ? <FAB label="Add drawer" onPress={add} /> : null}
    >
      <BusinessSwitch />
      {!business && (
        <EmptyState
          message="Select a business to see its drawers."
          action={{ label: 'Choose business', onPress: openBusinesses }}
        />
      )}
      {business && (
        <DataState
          state={state}
          empty="This business has no drawers."
          action={canEdit ? { label: 'Add drawer', onPress: add } : undefined}
        >
          {items => (
            <>
              {items.every(drawer => drawer.balance != null) && (
                <Panel>
                  <Label muted>Total drawer balance</Label>
                  <AmountText large>
                    {money(
                      items.reduce(
                        (total, drawer) => total + drawer.balance,
                        0,
                      ),
                    )}
                  </AmountText>
                </Panel>
              )}
              {items.map(drawer => (
                <DrawerCard
                  key={drawer._id}
                  drawer={drawer}
                  onPress={
                    canEdit
                      ? () => navigation.navigate('DrawerForm', { drawer })
                      : undefined
                  }
                />
              ))}
            </>
          )}
        </DataState>
      )}
    </Page>
  );
}

function DrawerCard({ drawer, onPress }) {
  const theme = useTheme();
  const styles = useStyles();
  const type = drawerTypes.find(item => item.value === drawer.type);
  const content = (
    <Panel
      style={[
        styles.wallet,
        {
          backgroundColor:
            theme[type?.tone + 'Tint'] ?? (type ? theme.tint : theme.elevated),
        },
      ]}
    >
      <View style={styles.walletHeader}>
        <IconAvatar icon={type?.icon} tone={type?.tone} />
        <View style={styles.walletName}>
          <Label>{drawer.name}</Label>
          <Label muted>{type?.label ?? drawer.type}</Label>
        </View>
        {onPress && <ChevronRight size={18} color={theme.muted} />}
      </View>
      {drawer.balance != null && (
        <AmountText large>{money(drawer.balance)}</AmountText>
      )}
    </Panel>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

function DrawerForm({ route, navigation }) {
  const confirmDelete = useConfirmDelete();
  const { base, business, businesses, notify } = useBusiness();
  const request = useRequest();
  const drawer = route.params?.drawer;
  const [name, setName] = useState(drawer?.name ?? '');
  const [type, setType] = useState(drawer?.type ?? 'cash');
  const [opening, setOpening] = useState(
    amountInput(drawer?.openingBalance ?? 0),
  );
  const { busy, error, save } = useSave();
  const path = base + '/drawers' + (drawer ? '/' + drawer._id : '');
  return (
    <Page hasHeader title={drawer ? 'Edit drawer' : 'Add drawer'}>
      <Panel>
        <Field
          label="Drawer name"
          icon={Wallet}
          value={name}
          onChangeText={setName}
          maxLength={100}
        />
        <ChoiceCards items={drawerTypes} value={type} onChange={setType} />
        <Field
          label="Opening balance in rupees"
          value={opening}
          onChangeText={setOpening}
          keyboardType="numbers-and-punctuation"
        />
        <ErrorMessage message={error} />
        <Action
          icon={Save}
          label="Save drawer"
          loading={busy}
          onPress={() =>
            save(async () => {
              const openingBalance = toPaise(opening);
              if (!name.trim() || openingBalance == null)
                rejectInput('Enter a drawer name and a valid opening balance.');
              await request(path, drawer ? 'PUT' : 'POST', {
                name,
                type,
                openingBalance,
              });
              businesses.refresh();
              notify('Drawer saved');
              navigation.goBack();
            })
          }
        />
        {drawer && business?.role === 'owner' && (
          <Action
            icon={Trash2}
            secondary
            disabled={busy}
            label="Delete drawer"
            onPress={() =>
              confirmDelete('Delete this drawer?', () =>
                save(async () => {
                  await request(path, 'DELETE');
                  businesses.refresh();
                  notify('Drawer deleted');
                  navigation.goBack();
                }),
              )
            }
          />
        )}
      </Panel>
    </Page>
  );
}

export default function BusinessApp({ AccountScreen }) {
  const theme = useTheme();
  const styles = useStyles();
  const [selectedId, select] = useState(null);
  const [switching, setSwitching] = useState(false);
  const [message, setMessage] = useState('');
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  function notify(text) {
    clearTimeout(toastTimer.current);
    setMessage(text);
    toastTimer.current = setTimeout(() => setMessage(''), 2600);
  }
  const businesses = useData('/businesses');
  const business =
    businesses.data?.find(item => item._id === selectedId) ??
    businesses.data?.[0];
  const base = business ? '/businesses/' + business._id : null;
  return (
    <BusinessContext.Provider
      value={{
        businesses,
        business,
        base,
        select,
        notify,
        openBusinesses: () => setSwitching(true),
      }}
    >
      <View style={styles.root}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Ledger">
            {({ navigation }) => (
              <>
                <Tabs.Navigator
                  screenOptions={({ route }) => ({
                    headerShown: false,
                    tabBarActiveTintColor: theme.primary,
                    tabBarInactiveTintColor: theme.muted,
                    tabBarIcon: tabIcon(route.name),
                    tabBarLabel: renderTabLabel(route.name),
                    tabBarItemStyle:
                      route.name === 'Transactions'
                        ? styles.transactionsTab
                        : styles.tabItem,
                    tabBarStyle: styles.tabBar,
                  })}
                >
                  <Tabs.Screen name="Home" component={Dashboard} />
                  <Tabs.Screen name="Transactions" component={TransactionTab} />
                  <Tabs.Screen name="Drawers" component={Drawers} />
                  {business?.role !== 'staff' && (
                    <Tabs.Screen name="Reports" component={Reports} />
                  )}
                  <Tabs.Screen name="More" component={More} />
                </Tabs.Navigator>
                <Businesses
                  navigation={navigation}
                  visible={switching}
                  onClose={() => setSwitching(false)}
                />
              </>
            )}
          </Stack.Screen>
          <Stack.Group
            screenOptions={({ navigation }) => ({
              headerShown: true,
              title: '',
              headerShadowVisible: false,
              headerTitleStyle: styles.headerTitle,
              headerLeft: renderBackButton(navigation),
              headerStyle: { backgroundColor: theme.background },
            })}
          >
            <Stack.Screen name="BusinessForm" component={BusinessForm} />
            <Stack.Screen name="DrawerForm" component={DrawerForm} />
            <Stack.Screen name="EntryForm" component={EntryForm} />
            <Stack.Screen name="EntryDetail" component={EntryDetail} />
            <Stack.Screen name="Members" component={Members} />
            <Stack.Screen name="MemberForm" component={MemberForm} />
            <Stack.Screen name="Works" component={WorksList} />
            <Stack.Screen name="WorkForm" component={WorkForm} />
            <Stack.Screen name="WorkDetails" component={WorkDetails} />
            <Stack.Screen name="WorkEntryForm" component={WorkEntryForm} />
            <Stack.Screen
              name="Profile"
              component={AccountScreen}
              options={{ title: 'Profile and settings' }}
            />
          </Stack.Group>
        </Stack.Navigator>
        <Toast message={message} />
      </View>
    </BusinessContext.Provider>
  );
}

const useStyles = themedStyles(theme =>
  StyleSheet.create({
    root: { flex: 1 },
    wallet: { gap: 12 },
    walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    walletName: { flex: 1, gap: 3 },
    tabIcon: {
      minWidth: 42,
      height: 27,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabIconActive: { backgroundColor: theme.tint },
    tabLabel: {
      fontFamily: theme.font.semibold,
      fontSize: 12,
      letterSpacing: -0.4,
      textAlign: 'center',
    },
    tabItem: { minHeight: 48 },
    transactionsTab: { minHeight: 48, flex: 1.22 },
    tabBar: { borderTopColor: theme.border, backgroundColor: theme.surface },
    back: {
      minHeight: 44,
      minWidth: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontFamily: theme.font.bold,
      color: theme.text,
      fontSize: 16,
    },
  }),
);
