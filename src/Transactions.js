import React, { useCallback, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import {
  ArrowDown,
  ArrowLeftRight,
  Calendar,
  FileText,
  Filter,
  Pencil,
  Save,
  Search,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { Action, ErrorMessage, Field } from './AccountUI';
import { useSession } from './Session';
import { useBusiness, useData, useRequest } from './business';
import { amountInput, money, toPaise } from './money';
import {
  AmountText,
  ChoiceCards,
  Choices,
  useConfirmDelete,
  DataState,
  EmptyState,
  FAB,
  Label,
  Page,
  Panel,
  rejectInput,
  Row,
  useSave,
} from './LedgerUI';
import { BusinessSwitch } from './BusinessSwitch';
import { themedStyles, useAppearance } from './theme';

export const dateKey = (date = new Date()) =>
  new Date(new Date(date).getTime() + 19800000).toISOString().slice(0, 10);
const label = type => type[0].toUpperCase() + type.slice(1);
const entryIcons = {
  income: TrendingUp,
  expense: TrendingDown,
  transfer: ArrowLeftRight,
};
const types = ['income', 'expense', 'transfer'].map(type => ({
  value: type,
  label: label(type),
  icon: entryIcons[type],
  tone: type,
}));
const filters = [
  { value: 'all', label: 'All', icon: Filter },
  ...types,
  { value: 'month', label: 'This month' },
  { value: 'dates', label: 'Date range', icon: Calendar },
];
const formatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
export const displayDate = date => formatter.format(new Date(date));
export function DateField({
  label: title,
  value,
  onChange,
  minimumDate,
  maximumDate,
}) {
  const { isDark } = useAppearance();
  const [open, setOpen] = useState(false);
  const today = dateKey();
  const fallback =
    minimumDate && today < minimumDate
      ? minimumDate
      : maximumDate && today > maximumDate
      ? maximumDate
      : today;
  const selected = new Date((value || fallback) + 'T12:00:00');
  const bounds = {
    minimumDate: minimumDate ? new Date(minimumDate + 'T12:00:00') : undefined,
    maximumDate: maximumDate ? new Date(maximumDate + 'T12:00:00') : undefined,
  };
  const onValueChange = (_event, picked) => {
    setOpen(false);
    if (picked) {
      const year = String(picked.getFullYear()).padStart(4, '0');
      const month = String(picked.getMonth() + 1).padStart(2, '0');
      const day = String(picked.getDate()).padStart(2, '0');
      onChange([year, month, day].join('-'));
    }
  };
  return (
    <>
      <Row
        title={title}
        icon={Calendar}
        value={value ? displayDate(value) : 'Any date'}
        onPress={() => {
          if (Platform.OS === 'android')
            DateTimePickerAndroid.open({
              value: selected,
              mode: 'date',
              onValueChange,
              ...bounds,
            });
          else setOpen(current => !current);
        }}
      />
      {open && (
        <DateTimePicker
          value={selected}
          mode="date"
          themeVariant={isDark ? 'dark' : 'light'}
          onValueChange={onValueChange}
          {...bounds}
        />
      )}
    </>
  );
}

const yesterday = () => dateKey(Date.now() - 86400000);
const groupTitle = date =>
  date === dateKey()
    ? 'Today'
    : date === yesterday()
    ? 'Yesterday'
    : displayDate(date);
function withArchived(items, retained, archivedLabel) {
  const choices = items.map(item => ({
    value: item._id,
    label: item.name,
    ...(item.balance != null
      ? { description: money(item.balance), icon: Wallet }
      : {}),
    ...(item.type === 'income' || item.type === 'expense'
      ? { icon: Tag, tone: item.type }
      : {}),
  }));
  if (retained && !items.some(item => item._id === retained)) {
    choices.push({ value: retained, label: archivedLabel });
  }
  return choices;
}

export function EntryRow({ entry, navigation, businessId }) {
  const amount = money(entry.amount);
  const prefix = { income: '+', expense: '−', transfer: '' }[entry.type];
  return (
    <Row
      title={entry.note || label(entry.type)}
      description={entry.note ? label(entry.type) : undefined}
      icon={entryIcons[entry.type]}
      tone={entry.type}
      value={prefix + amount}
      onPress={() =>
        navigation.navigate('EntryDetail', { id: entry._id, businessId })
      }
    />
  );
}

export function Transactions({ navigation }) {
  const { base, business, openBusinesses } = useBusiness();
  const [selection, setSelection] = useState({ filter: 'all', page: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { filter, page } = selection;
  const month = dateKey().slice(0, 7);
  const filterQuery =
    filter === 'all'
      ? ''
      : filter === 'month'
      ? '&from=' + month + '-01&to=' + dateKey()
      : filter === 'dates'
      ? (from ? '&from=' + from : '') + (to ? '&to=' + to : '')
      : '&type=' + filter;
  const loadMatches = useCallback(
    async (request, path, signal) => {
      const items = [];
      const limit = 25;
      let incoming = 1;
      let total;
      do {
        const result = await request(
          path + '&page=' + incoming,
          'GET',
          undefined,
          signal,
        );
        total = result.total;
        incoming += 1;
        items.push(
          ...result.items.filter(entry =>
            [
              entry.note,
              entry.type,
              money(entry.amount),
              displayDate(entry.date),
            ].some(value => value?.toLowerCase().includes(search)),
          ),
        );
      } while (!signal.aborted && (incoming - 1) * 100 < total);
      return {
        items: items.slice((page - 1) * limit, page * limit),
        total: items.length,
        limit,
      };
    },
    [page, search],
  );
  const state = useData(
    base &&
      base +
        '/transactions?' +
        (search ? 'limit=100' : 'page=' + page) +
        filterQuery,
    search ? loadMatches : undefined,
  );
  const add = () =>
    navigation.navigate('EntryForm', { businessId: business._id });
  const applySearch = () => {
    setSearch(searchInput.trim().toLowerCase());
    setSelection({ filter, page: 1 });
  };

  return (
    <Page
      title="Transactions"
      onRefresh={business ? state.refresh : undefined}
      refreshing={state.refreshing}
      floating={business ? <FAB label="Add entry" onPress={add} /> : null}
    >
      <BusinessSwitch />
      {!business && (
        <EmptyState
          message="Select a business to see its transactions."
          action={{ label: 'Choose business', onPress: openBusinesses }}
        />
      )}
      {business && (
        <>
          <Field
            label="Search transactions"
            icon={Search}
            value={searchInput}
            onChangeText={text => {
              setSearchInput(text);
              if (!text.trim()) {
                setSearch('');
                setSelection({ filter, page: 1 });
              }
            }}
            placeholder="Note, type, amount or date"
            returnKeyType="search"
            onSubmitEditing={applySearch}
          />
          {!!searchInput && (
            <Action
              secondary
              icon={Search}
              label="Search"
              onPress={applySearch}
            />
          )}
          <Choices
            items={
              business.role === 'staff'
                ? filters.filter(item => item.value !== 'transfer')
                : filters
            }
            horizontal
            value={filter}
            onChange={value => setSelection({ filter: value, page: 1 })}
          />
          {filter === 'dates' && (
            <Panel>
              <DateField
                label="From"
                value={from}
                maximumDate={to}
                onChange={value => {
                  setFrom(value);
                  setSelection({ filter, page: 1 });
                }}
              />
              <DateField
                label="To"
                value={to}
                minimumDate={from}
                onChange={value => {
                  setTo(value);
                  setSelection({ filter, page: 1 });
                }}
              />
              <Action
                label="Clear dates"
                secondary
                disabled={!from && !to}
                onPress={() => {
                  setFrom('');
                  setTo('');
                  setSelection({ filter, page: 1 });
                }}
              />
            </Panel>
          )}
          <DataState state={state} empty="No entries yet.">
            {({ items, total, limit }) => {
              const groups = {};
              for (const entry of items)
                (groups[dateKey(entry.date)] ??= []).push(entry);
              return (
                <>
                  {!items.length && (
                    <EmptyState
                      message={
                        search || filter !== 'all'
                          ? 'No matching transactions.'
                          : 'No transactions yet.'
                      }
                      action={
                        search || filter !== 'all'
                          ? {
                              label: 'Clear filters',
                              onPress: () => {
                                setSearch('');
                                setSearchInput('');
                                setFrom('');
                                setTo('');
                                setSelection({ filter: 'all', page: 1 });
                              },
                            }
                          : { label: 'Add your first entry', onPress: add }
                      }
                    />
                  )}
                  {Object.entries(groups).map(([date, entries]) => (
                    <Panel key={date}>
                      <Label muted>{groupTitle(date)}</Label>
                      {entries.map(entry => (
                        <EntryRow
                          key={entry._id}
                          entry={entry}
                          navigation={navigation}
                          businessId={business._id}
                        />
                      ))}
                    </Panel>
                  ))}
                  {page > 1 && (
                    <Action
                      secondary
                      label="Previous page"
                      onPress={() => setSelection({ filter, page: page - 1 })}
                    />
                  )}
                  {page * limit < total && (
                    <Action
                      secondary
                      label="Next page"
                      onPress={() => setSelection({ filter, page: page + 1 })}
                    />
                  )}
                </>
              );
            }}
          </DataState>
        </>
      )}
    </Page>
  );
}

export function EntryForm({ navigation, route }) {
  const styles = useStyles();
  const { theme } = useAppearance();
  const { business, base, businesses, notify } = useBusiness();
  const scoped = business?._id === route.params?.businessId ? base : null;
  const request = useRequest();
  const entry = route.params?.entry;
  const [type, setType] = useState(
    entry?.type ??
      (route.params?.type === 'transfer' && business?.role === 'staff'
        ? 'income'
        : route.params?.type ?? 'income'),
  );
  const [drawerId, setDrawer] = useState(entry?.drawerId);
  const [toDrawerId, setDestination] = useState(entry?.toDrawerId);
  const [categoryId, setCategory] = useState(entry?.categoryId);
  const [amount, setAmount] = useState(entry ? amountInput(entry.amount) : '');
  const [date, setDate] = useState(entry ? dateKey(entry.date) : dateKey());
  const [note, setNote] = useState(entry?.note ?? '');
  const drawers = useData(scoped && scoped + '/drawers');
  const categories = useData(
    scoped && type !== 'transfer' ? scoped + '/categories?type=' + type : null,
  );
  const { busy, error, save } = useSave();
  if (!scoped)
    return (
      <Page hasHeader title="Entry unavailable">
        <Panel>
          <Label muted>Select the business again.</Label>
        </Panel>
      </Page>
    );

  const submit = () =>
    save(async () => {
      const paise = toPaise(amount);
      if (!paise || paise < 0)
        rejectInput('Enter a positive amount with up to two decimal places.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
        rejectInput('Select a valid date.');
      if (
        !drawerId ||
        (type === 'transfer'
          ? !toDrawerId || toDrawerId === drawerId
          : !categoryId)
      ) {
        rejectInput(
          type === 'transfer'
            ? 'Select two different drawers.'
            : 'Select a drawer and category.',
        );
      }
      const fields = {
        type,
        amount: paise,
        drawerId,
        date,
        note,
        ...(type === 'transfer' ? { toDrawerId } : { categoryId }),
      };
      const path =
        scoped +
        (entry
          ? '/transactions/' + entry._id
          : type === 'transfer'
          ? '/transfers'
          : '/transactions');
      await request(path, entry ? 'PUT' : 'POST', fields);
      businesses.refresh();
      notify(entry ? 'Entry updated' : 'Entry recorded');
      navigation.goBack();
    });
  return (
    <Page
      hasHeader
      title={
        entry ? 'Edit entry' : type === 'transfer' ? 'Transfer' : 'Add entry'
      }
      footer={
        <>
          <ErrorMessage message={error} />
          <Action
            icon={Save}
            label={
              entry
                ? 'Save changes'
                : type === 'transfer'
                ? 'Confirm transfer'
                : 'Save entry'
            }
            loading={busy}
            onPress={submit}
          />
        </>
      }
    >
      <Panel>
        <Choices
          items={business.role === 'staff' ? types.slice(0, 2) : types}
          value={type}
          onChange={value => {
            setType(value);
            setCategory(undefined);
          }}
        />
        <Field
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          style={styles.amount}
        />
        <DataState
          state={drawers}
          empty="Add a drawer before creating an entry."
        >
          {items => (
            <>
              <Row
                icon={Wallet}
                title={type === 'transfer' ? 'From drawer' : 'Drawer'}
              />
              <ChoiceCards
                items={withArchived(
                  items,
                  entry?.drawerId,
                  'Previous drawer (archived)',
                )}
                value={drawerId}
                onChange={setDrawer}
              />
              {type === 'transfer' && (
                <>
                  <Row icon={ArrowDown} title="To drawer" tone="transfer" />
                  <ChoiceCards
                    items={withArchived(
                      items.filter(item => item._id !== drawerId),
                      entry?.toDrawerId === drawerId ? null : entry?.toDrawerId,
                      'Previous destination (archived)',
                    )}
                    value={toDrawerId}
                    onChange={setDestination}
                  />
                </>
              )}
            </>
          )}
        </DataState>
        {type !== 'transfer' && (
          <DataState
            state={categories}
            empty="There are no categories for this entry type."
          >
            {items => (
              <>
                <Row icon={Tag} title="Category" />
                <Choices
                  items={withArchived(
                    items,
                    entry?.type === type ? entry?.categoryId : null,
                    'Previous category (archived)',
                  )}
                  value={categoryId}
                  onChange={setCategory}
                />
              </>
            )}
          </DataState>
        )}
        <DateField label="Date" value={date} onChange={setDate} />
        {type === 'transfer' &&
          drawerId &&
          toDrawerId &&
          drawerId !== toDrawerId && (
            <Panel style={{ backgroundColor: theme.tint }}>
              <Label>Transfer summary</Label>
              <Label muted>
                {drawers.data?.find(item => item._id === drawerId)?.name ??
                  'Archived drawer'}{' '}
                {'→ '}
                {drawers.data?.find(item => item._id === toDrawerId)?.name ??
                  'Archived drawer'}
              </Label>
              {!!toPaise(amount) && (
                <AmountText tone="transfer">
                  {money(toPaise(amount))}
                </AmountText>
              )}
            </Panel>
          )}
        <Field
          label="Note (optional)"
          icon={FileText}
          value={note}
          onChangeText={setNote}
          maxLength={500}
        />
      </Panel>
    </Page>
  );
}

export function EntryDetail({ navigation, route }) {
  const confirmDelete = useConfirmDelete();
  const styles = useStyles();
  const { user } = useSession();
  const { business, base, businesses, notify } = useBusiness();
  const request = useRequest();
  const scoped = business?._id === route.params.businessId ? base : null;
  const path = scoped && scoped + '/transactions/' + route.params.id;
  const entry = useData(path);
  const drawers = useData(scoped && scoped + '/drawers');
  const categories = useData(scoped && scoped + '/categories');
  const { busy, error, save } = useSave();
  const names = (state, id, fallback) =>
    state.data?.find(item => item._id === id)?.name ?? fallback;
  return (
    <Page hasHeader title="Entry details">
      <DataState state={entry} empty="Entry unavailable.">
        {item => (
          <Panel>
            <Panel style={styles.detailHero}>
              <Row
                title={label(item.type)}
                description="Recorded"
                icon={entryIcons[item.type]}
                tone={item.type}
              />
              <AmountText large tone={item.type}>
                {{ income: '+', expense: '\u2212', transfer: '' }[item.type] +
                  money(item.amount)}
              </AmountText>
            </Panel>
            <Row title="Date" icon={Calendar} value={displayDate(item.date)} />
            <Row
              title={item.type === 'transfer' ? 'From' : 'Drawer'}
              icon={Wallet}
              value={names(drawers, item.drawerId, 'Unavailable drawer')}
            />
            {item.toDrawerId && (
              <Row
                title="To"
                value={names(drawers, item.toDrawerId, 'Unavailable drawer')}
              />
            )}
            {item.categoryId && (
              <Row
                title="Category"
                icon={Tag}
                value={names(
                  categories,
                  item.categoryId,
                  'Unavailable category',
                )}
              />
            )}
            {item.createdBy === user._id && (
              <Row title="Recorded by" value={user.name} />
            )}
            {!!item.note && (
              <>
                <Label muted>Note</Label>
                <Label>{item.note}</Label>
              </>
            )}
            <ErrorMessage message={error} />
            {item.workPaymentId && <Label muted>Linked to a work payment.</Label>}
            {business?.role !== 'staff' && !item.workPaymentId && (
              <>
                <Action
                  icon={Pencil}
                  secondary
                  disabled={busy}
                  label="Edit entry"
                  onPress={() =>
                    navigation.navigate('EntryForm', {
                      entry: item,
                      businessId: business._id,
                    })
                  }
                />
                <Action
                  icon={Trash2}
                  destructive
                  label="Delete entry"
                  loading={busy}
                  onPress={() =>
                    confirmDelete('Delete this entry?', () =>
                      save(async () => {
                        await request(path, 'DELETE');
                        businesses.refresh();
                        notify('Entry deleted');
                        navigation.goBack();
                      }),
                    )
                  }
                />
              </>
            )}
          </Panel>
        )}
      </DataState>
    </Page>
  );
}

const useStyles = themedStyles(theme =>
  StyleSheet.create({
    detailHero: { backgroundColor: theme.elevated },
    amount: {
      fontFamily: theme.font.extraBold,
      fontSize: 36,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
      minHeight: 60,
      color: theme.text,
    },
  }),
);
