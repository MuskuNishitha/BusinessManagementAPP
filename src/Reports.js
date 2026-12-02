import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import {
  ArrowLeftRight,
  BarChart3,
  Tag,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { Gradient } from './AccountUI';
import { useSession } from './Session';
import { useBusiness, useData } from './business';
import { money } from './money';
import {
  AmountText,
  Choices,
  Chip,
  DataState,
  EmptyState,
  FAB,
  IconAvatar,
  Label,
  Page,
  Panel,
  Row,
} from './LedgerUI';
import { displayDate, EntryRow } from './Transactions';
import { BusinessSwitch } from './BusinessSwitch';
import { themedStyles, useTheme } from './theme';

const periods = ['week', 'month', 'year'].map(value => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));

const quickActions = [
  { value: 'income', label: 'Add income', icon: TrendingUp, tone: 'income' },
  {
    value: 'expense',
    label: 'Add expense',
    icon: TrendingDown,
    tone: 'expense',
  },
  { value: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
];

const monthLabel = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  timeZone: 'UTC',
});

function ComparisonChart({ buckets }) {
  const theme = useTheme();
  const styles = useStyles();
  const byMonth = buckets.length > 31;
  const points = byMonth ? summarizeMonths(buckets) : buckets;
  const max = Math.max(
    0,
    ...points.flatMap(bucket => [bucket.income, bucket.expense]),
  );
  if (!max) return <Label muted>No income or expenses for this period.</Label>;
  const spacing = 300 / points.length;
  const width = Math.min(12, spacing * 0.33);
  const labels = Math.ceil(points.length / 8);
  return (
    <>
      <View style={styles.legend}>
        <Label style={styles.income}>Income</Label>
        <Label style={styles.expense}>Expense</Label>
      </View>
      <Svg
        width="100%"
        height={150}
        viewBox="0 0 300 120"
        accessible
        accessibilityRole="image"
        accessibilityLabel="Bar chart comparing income and expenses in this period"
      >
        <Line x1={0} y1={100} x2={300} y2={100} stroke={theme.border} />
        {points.map((bucket, index) => {
          const x = index * spacing + spacing / 2;
          const income = (bucket.income / max) * 92;
          const expense = (bucket.expense / max) * 92;
          return (
            <React.Fragment key={bucket.date}>
              <Rect
                x={x - width - 1}
                y={100 - income}
                height={income}
                width={width}
                rx={2}
                fill={theme.income}
              />
              <Rect
                x={x + 1}
                y={100 - expense}
                height={expense}
                width={width}
                rx={2}
                fill={theme.expense}
              />
              {index % labels === 0 && (
                <SvgText
                  x={x}
                  y={114}
                  textAnchor="middle"
                  fontSize={9}
                  fill={theme.muted}
                >
                  {byMonth
                    ? monthLabel.format(new Date(bucket.date))
                    : bucket.date.slice(8) + '/' + bucket.date.slice(5, 7)}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>
    </>
  );
}

function summarizeMonths(buckets) {
  const months = new Map();
  for (const bucket of buckets) {
    const date = bucket.date.slice(0, 7) + '-01';
    const month = months.get(date) ?? { date, income: 0, expense: 0 };
    month.income += bucket.income;
    month.expense += bucket.expense;
    months.set(date, month);
  }
  return [...months.values()];
}

function Totals({ data, caption }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <>
      <View style={styles.hero}>
        <Gradient colors={theme.hero} />
        <View style={styles.heroHeading}>
          <Label style={styles.heroText}>{caption}</Label>
          <BarChart3 size={20} color={theme.onStrong} />
        </View>
        <Label style={styles.profit}>{money(data.profit)}</Label>
        <Label style={styles.heroDates}>
          {displayDate(data.from)} – {displayDate(data.to)}
        </Label>
      </View>
      <View style={styles.metrics}>
        <View style={styles.metric}>
          <Panel>
            <IconAvatar icon={TrendingUp} tone="income" />
            <Label muted>Income</Label>
            <AmountText tone="income">{money(data.income)}</AmountText>
          </Panel>
        </View>
        <View style={styles.metric}>
          <Panel>
            <IconAvatar icon={TrendingDown} tone="expense" />
            <Label muted>Expense</Label>
            <AmountText tone="expense">{money(data.expense)}</AmountText>
          </Panel>
        </View>
      </View>
    </>
  );
}

export function Dashboard({ navigation }) {
  const styles = useStyles();
  const { user } = useSession();
  const { business, base, businesses, openBusinesses } = useBusiness();
  const [period, setPeriod] = useState('month');
  const report =
    business?.role !== 'staff' ? base && base + '/reports/summary' : null;
  const overview = useData(report && report + '?period=' + period);
  const week = useData(report && report + '?period=week&rolling=true');
  const recent = useData(base && base + '/transactions?limit=5');
  const add = type =>
    navigation.navigate('EntryForm', { businessId: business._id, type });
  return (
    <Page
      floating={
        business ? <FAB label="Add entry" onPress={() => add()} /> : null
      }
      refreshing={
        overview.refreshing ||
        week.refreshing ||
        recent.refreshing ||
        businesses.refreshing
      }
      onRefresh={
        business
          ? () => {
              overview.refresh();
              businesses.refresh();
              week.refresh();
              recent.refresh();
            }
          : undefined
      }
    >
      <View style={styles.dashboardHeader}>
        <View style={styles.greeting}>
          <Label muted>Overview</Label>
          <Text style={styles.greetingName} accessibilityRole="header">
            Hello, {user.name}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile and settings"
          onPress={() => navigation.navigate('Profile')}
          style={styles.profile}
        >
          <Label style={styles.profileText}>
            {user.name.trim().slice(0, 2).toUpperCase()}
          </Label>
        </Pressable>
      </View>
      <BusinessSwitch />
      {!business && (
        <EmptyState
          message="Create or select a business to get started."
          action={{ label: 'Choose business', onPress: openBusinesses }}
        />
      )}
      {business && (
        <>
          {report && (
            <>
              <Choices items={periods} value={period} onChange={setPeriod} />
              <DataState state={overview} empty="No totals available.">
                {data => <Totals data={data} caption="Net profit" />}
              </DataState>
            </>
          )}
          <View style={styles.quickActions}>
            {quickActions
              .filter(
                item => item.value !== 'transfer' || business.role !== 'staff',
              )
              .map(item => (
                <Chip key={item.value} item={item} onChange={add} />
              ))}
          </View>
          {report && (
            <>
              <DataState state={week} empty="No recent figures available.">
                {data => (
                  <Panel>
                    <Label>Last 7 days</Label>
                    <ComparisonChart buckets={data.buckets} />
                  </Panel>
                )}
              </DataState>
            </>
          )}
          {business.totalBalance != null && (
            <Panel>
              <Row
                title="Drawer balance"
                icon={Wallet}
                value={money(business.totalBalance)}
                onPress={() => navigation.navigate('Drawers')}
              />
            </Panel>
          )}
          <Panel>
            <View style={styles.dashboardHeader}>
              <Label>Recent transactions</Label>
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('Transactions')}
                style={styles.viewAll}
              >
                <Label style={styles.profileText}>View all</Label>
              </Pressable>
            </View>
            <DataState state={recent} empty="No recent entries.">
              {({ items }) =>
                items.length ? (
                  items.map(entry => (
                    <EntryRow
                      key={entry._id}
                      entry={entry}
                      navigation={navigation}
                      businessId={business._id}
                    />
                  ))
                ) : (
                  <EmptyState
                    message="No transactions yet."
                    action={{
                      label: 'Add your first entry',
                      onPress: () => add(),
                    }}
                  />
                )
              }
            </DataState>
          </Panel>
        </>
      )}
    </Page>
  );
}

export function Reports() {
  const { business, base } = useBusiness();
  const [period, setPeriod] = useState('month');
  const path = base && business?.role !== 'staff' ? base + '/reports/' : null;
  const summary = useData(path && path + 'summary?period=' + period);
  const categories = useData(path && path + 'by-category?period=' + period);
  return (
    <Page
      title="Reports"
      refreshing={summary.refreshing || categories.refreshing}
      onRefresh={
        path
          ? () => {
              summary.refresh();
              categories.refresh();
            }
          : undefined
      }
    >
      <BusinessSwitch />
      {!path ? (
        <Panel>
          <Label muted>
            {business
              ? 'Reports are available to owners and managers.'
              : 'Select a business to view its reports.'}
          </Label>
        </Panel>
      ) : (
        <>
          <Choices items={periods} value={period} onChange={setPeriod} />
          <DataState state={summary} empty="No report available.">
            {data => (
              <>
                <Totals data={data} caption="Profit" />
                <Panel>
                  <Label>Income vs. expense</Label>
                  <ComparisonChart buckets={data.buckets} />
                </Panel>
              </>
            )}
          </DataState>
          <DataState state={categories} empty="No category totals available.">
            {({ items }) => (
              <Panel>
                <Label>Category breakdown</Label>
                {!items.length && (
                  <Label muted>No categories for this period.</Label>
                )}
                {['income', 'expense'].map(type => {
                  const ranked = items.filter(item => item.type === type);
                  if (!ranked.length) return null;
                  return (
                    <React.Fragment key={type}>
                      <Label muted>
                        {type === 'income'
                          ? 'Top income categories'
                          : 'Top expense categories'}
                      </Label>
                      {ranked.slice(0, 5).map(item => (
                        <Row
                          key={item.categoryId}
                          title={item.name}
                          icon={Tag}
                          tone={type}
                          value={money(item.amount)}
                        />
                      ))}
                    </React.Fragment>
                  );
                })}
              </Panel>
            )}
          </DataState>
        </>
      )}
    </Page>
  );
}

const useStyles = themedStyles(theme =>
  StyleSheet.create({
    dashboardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    greeting: { flex: 1, gap: 4 },
    greetingName: {
      fontFamily: theme.font.bold,
      fontSize: 24,
      color: theme.text,
    },
    profile: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.tint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileText: { color: theme.primary },
    viewAll: { minHeight: 44, justifyContent: 'center' },
    quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    hero: {
      position: 'relative',
      overflow: 'hidden',
      borderRadius: theme.radius,
      padding: 18,
      gap: 10,
      backgroundColor: theme.primary,
    },
    heroHeading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroText: { color: theme.onStrong },
    heroDates: { color: theme.onStrong, fontSize: 12 },
    profit: {
      fontFamily: theme.font.extraBold,
      fontSize: 34,
      color: theme.onStrong,
      fontVariant: ['tabular-nums'],
    },
    metrics: { flexDirection: 'row', gap: 10 },
    metric: { flex: 1 },
    legend: { flexDirection: 'row', gap: 16 },
    income: { color: theme.income },
    expense: { color: theme.expense },
  }),
);
