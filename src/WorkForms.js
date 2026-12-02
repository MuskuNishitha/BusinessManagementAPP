import React, { useState } from 'react';
import { Plus, Save } from 'lucide-react-native';
import { Action, ErrorMessage, Field } from './AccountUI';
import { useBusiness, useData, useRequest } from './business';
import {
  BottomSheet,
  Choices,
  DataState,
  Label,
  Page,
  Panel,
  Row,
  rejectInput,
  useSave,
} from './LedgerUI';
import { amountInput, money, toPaise } from './money';
import { DateField, dateKey } from './Transactions';

export const options = entries =>
  entries.map(([value, label]) => ({ value, label }));
export const calculationTypes = options([
  ['hourly', 'Hourly'],
  ['daily', 'Daily'],
  ['quantity', 'Quantity'],
  ['fixed', 'Fixed amount'],
]);
export const statuses = options([
  ['ongoing', 'Ongoing'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
]);
const sources = options([
  ['direct', 'Direct work'],
  ['agent', 'Through agent'],
]);
const commissionTypes = options([
  ['perUnit', 'Per unit'],
  ['fixed', 'Fixed amount'],
  ['percentage', 'Percentage'],
]);
const toggles = options([
  ['off', 'Disabled'],
  ['on', 'Enabled'],
]);
const commissionModes = options([
  ['default', 'Work default'],
  ['override', 'Override'],
  ['none', 'No commission'],
]);
const unitLabels = {
  hourly: 'Working hours',
  daily: 'Working days',
  quantity: 'Quantity',
};
export const labelFor = (items, value) =>
  items.find(item => item.value === value)?.label ?? value;
export const choiceRecords = records =>
  (records ?? []).map(item => ({ value: item._id, label: item.name }));
export const newSubmissionId = () =>
  `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2)}-${Math.random().toString(36).slice(2)}`;

export function amountValue(text, label, minimum = 0) {
  const value = toPaise(text);
  if (value == null || value < minimum)
    rejectInput(`Enter a valid ${label.toLowerCase()}.`);
  return value;
}

export function WorkSettings({ onClose }) {
  const { business, base, businesses, notify } = useBusiness();
  const request = useRequest();
  const { busy, error, save } = useSave();
  const [enabled, setEnabled] = useState(
    business.workManagement?.enabled ? 'on' : 'off',
  );
  const [defaultType, setDefaultType] = useState(
    business.workManagement?.defaultCalculationType ?? 'hourly',
  );
  return (
    <BottomSheet
      visible
      title="Work Management"
      onClose={busy ? () => {} : onClose}
    >
      <Label>Enable Work Management</Label>
      <Choices items={toggles} value={enabled} onChange={setEnabled} />
      <Label>Default calculation type</Label>
      <Choices
        items={calculationTypes}
        value={defaultType}
        onChange={setDefaultType}
      />
      <ErrorMessage message={error} />
      <Action
        icon={Save}
        label="Save settings"
        loading={busy}
        onPress={() =>
          save(async () => {
            await request(base + '/work-settings', 'PUT', {
              enabled: enabled === 'on',
              defaultCalculationType: defaultType,
            });
            businesses.refresh();
            notify('Work settings saved');
            onClose();
          })
        }
      />
    </BottomSheet>
  );
}

export function useWorkPath(route) {
  const { base, business } = useBusiness();
  const allowed =
    route.params?.businessId === business?._id &&
    ['owner', 'manager'].includes(business?.role);
  return allowed ? base + '/works' : null;
}

export function WorkForm({ navigation, route }) {
  const path = useWorkPath(route);
  const { business, notify } = useBusiness();
  const request = useRequest();
  const { busy, error, save } = useSave();
  const work = route.params?.work;
  const [draft, setDraft] = useState(() => ({
    name: work?.name ?? '',
    customer: work?.customer ?? '',
    mobile: work?.mobile ?? '',
    location: work?.location ?? '',
    startDate: work ? dateKey(new Date(work.startDate)) : dateKey(),
    calculationType:
      work?.calculationType ??
      business?.workManagement?.defaultCalculationType ??
      'hourly',
    rate: work ? amountInput(work.rate) : '',
    source: work?.source ?? 'direct',
    agent: work?.agent ?? '',
    commissionType: work?.commissionType ?? 'perUnit',
    commissionRate:
      work?.commissionRate == null
        ? ''
        : String(
            work.commissionRate /
              (work.commissionType === 'percentage' ? 10000 : 100),
          ),
    notes: work?.notes ?? '',
    status: work?.status ?? 'ongoing',
  }));
  const change = key => value =>
    setDraft(previous => ({ ...previous, [key]: value }));
  const textField = (key, label, props = {}) => (
    <Field
      label={label}
      value={draft[key]}
      editable={!busy}
      onChangeText={change(key)}
      {...props}
    />
  );
  const inUse = work?.entryTotal > 0;

  return (
    <Page hasHeader title={work ? 'Edit work' : 'Create work'}>
      {path && business.workManagement?.enabled ? (
        <Panel>
          {textField('name', 'Work name', { maxLength: 100 })}
          {textField('customer', 'Customer name', { maxLength: 100 })}
          {textField('mobile', 'Customer mobile (optional)', {
            keyboardType: 'phone-pad',
            maxLength: 16,
          })}
          {textField('location', 'Location (optional)', { maxLength: 200 })}
          <DateField
            label="Start date"
            value={draft.startDate}
            onChange={change('startDate')}
          />
          <Label>Calculation type</Label>
          <Choices
            items={
              inUse
                ? calculationTypes.filter(
                    item => item.value === draft.calculationType,
                  )
                : calculationTypes
            }
            value={draft.calculationType}
            onChange={change('calculationType')}
          />
          {textField(
            'rate',
            draft.calculationType === 'fixed'
              ? 'Default fixed amount (₹)'
              : 'Default rate (₹)',
            { keyboardType: 'decimal-pad' },
          )}
          <Label>Work source</Label>
          <Choices
            items={
              inUse
                ? sources.filter(item => item.value === draft.source)
                : sources
            }
            value={draft.source}
            onChange={change('source')}
          />
          {draft.source === 'agent' && (
            <>
              {textField('agent', 'Agent name', { maxLength: 100 })}
              <Label>Commission type</Label>
              <Choices
                items={commissionTypes}
                value={draft.commissionType}
                onChange={value => {
                  setDraft(previous => ({
                    ...previous,
                    commissionType: value,
                    commissionRate: '',
                  }));
                }}
              />
              {textField(
                'commissionRate',
                draft.commissionType === 'percentage'
                  ? 'Commission (%)'
                  : 'Commission rate (₹)',
                { keyboardType: 'decimal-pad' },
              )}
            </>
          )}
          {work && (
            <>
              <Label>Status</Label>
              <Choices
                items={
                  work.status === 'cancelled'
                    ? statuses.filter(item => item.value === 'cancelled')
                    : statuses
                }
                value={draft.status}
                onChange={change('status')}
              />
              {draft.status === 'cancelled' && (
                <Label muted>
                  Daily entries stop. Payment history and outstanding balances
                  stay available.
                </Label>
              )}
            </>
          )}
          {textField('notes', 'Notes (optional)', {
            multiline: true,
            maxLength: 500,
          })}
          <ErrorMessage message={error} />
          <Action
            icon={Save}
            label="Save work"
            loading={busy}
            onPress={() =>
              save(async () => {
                if (!draft.name.trim() || !draft.customer.trim())
                  rejectInput('Enter the work and customer names.');
                const fields = {
                  ...draft,
                  rate: amountValue(draft.rate, 'rate'),
                  revision: work?.revision,
                };
                if (
                  draft.source === 'agent' &&
                  draft.commissionType !== 'percentage'
                ) {
                  fields.commissionRate = amountValue(
                    draft.commissionRate,
                    'commission rate',
                  );
                }
                const result = await request(
                  work ? `${path}/${work._id}` : path,
                  work ? 'PUT' : 'POST',
                  fields,
                );
                notify(work ? 'Work updated' : 'Work created');
                if (work) navigation.goBack();
                else
                  navigation.replace('WorkDetails', {
                    businessId: business._id,
                    workId: result._id,
                  });
              })
            }
          />
        </Panel>
      ) : (
        <Panel>
          <Label muted>Work Management is unavailable for this business.</Label>
        </Panel>
      )}
    </Page>
  );
}

function ExpenseSheet({ initial, categories, drawers, onClose, onSave }) {
  const [draft, setDraft] = useState(initial);
  const { busy, error, save } = useSave();
  const change = key => value =>
    setDraft(previous => ({ ...previous, [key]: value }));
  const categoryOptions = choiceRecords(categories.data);
  if (
    draft.categoryId &&
    !categoryOptions.some(item => item.value === draft.categoryId)
  ) {
    categoryOptions.push({
      value: draft.categoryId,
      label: draft.categoryName,
    });
  }
  return (
    <BottomSheet
      visible
      adjustKeyboardInsets
      title="Work expense"
      onClose={onClose}
    >
      <Label>Expense category</Label>
      <DataState
        state={categories}
        empty="Create an expense category before adding this expense."
      >
        {() => (
          <Choices
            horizontal
            items={categoryOptions}
            value={draft.categoryId}
            onChange={change('categoryId')}
          />
        )}
      </DataState>
      <Field
        label="Amount (₹)"
        keyboardType="decimal-pad"
        value={draft.amount}
        onChangeText={change('amount')}
      />
      <Field
        label="Paid now (₹)"
        keyboardType="decimal-pad"
        value={draft.paidAmount}
        onChangeText={change('paidAmount')}
      />
      {Number(draft.paidAmount) > 0 && (
        <>
          <Label>Payment drawer</Label>
          <DataState state={drawers} empty="No payment drawers are available.">
            {items => (
              <Choices
                horizontal
                items={choiceRecords(items)}
                value={draft.drawerId}
                onChange={change('drawerId')}
              />
            )}
          </DataState>
        </>
      )}
      <Field
        label="Note (optional)"
        value={draft.note}
        onChangeText={change('note')}
        maxLength={500}
      />
      <ErrorMessage message={error} />
      <Action
        label="Save expense"
        loading={busy}
        onPress={() =>
          save(async () => {
            if (!draft.categoryId) rejectInput('Select an expense category.');
            const amount = amountValue(draft.amount, 'expense amount', 1);
            const paid = amountValue(draft.paidAmount || '0', 'paid amount');
            if (paid > amount)
              rejectInput('Paid amount exceeds the expense amount.');
            if (paid && !draft.drawerId)
              rejectInput('Select a payment drawer.');
            onSave({
              ...draft,
              categoryName: labelFor(categoryOptions, draft.categoryId),
            });
          })
        }
      />
    </BottomSheet>
  );
}

export function WorkEntryForm({ navigation, route }) {
  const path = useWorkPath(route);
  const { base, business, businesses, notify } = useBusiness();
  const request = useRequest();
  const { busy, error, save } = useSave();
  const work = route.params?.work;
  const entry = route.params?.entry;
  const fixed = work?.calculationType === 'fixed';
  const firstDay = work ? dateKey(new Date(work.startDate)) : dateKey();
  const [date, setDate] = useState(() =>
    entry ? dateKey(new Date(entry.date)) : [dateKey(), firstDay].sort()[1],
  );
  const [units, setUnits] = useState(entry ? String(entry.units / 10000) : '');
  const [rate, setRate] = useState(() =>
    amountInput(entry?.rate ?? work?.rate ?? 0),
  );
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [commissionMode, setCommissionMode] = useState(
    entry ? 'override' : 'default',
  );
  const [commission, setCommission] = useState(() =>
    amountInput(entry?.commission ?? 0),
  );
  const [expenses, setExpenses] = useState(() =>
    (entry?.expenses ?? []).map(expense => ({
      key: expense._id,
      categoryId: expense.categoryId,
      categoryName: expense.categoryName,
      amount: amountInput(expense.amount),
      paidAmount: '0',
      note: expense.note ?? '',
    })),
  );
  const [editing, setEditing] = useState(null);
  const [submissionId] = useState(newSubmissionId);
  const categories = useData(path && base + '/categories?type=expense');
  const drawers = useData(path && base + '/drawers');
  const parsedRate = toPaise(rate);
  const estimate =
    parsedRate != null && (fixed || (units && Number.isFinite(Number(units))))
      ? Math.round((fixed ? 1 : Number(units)) * parsedRate)
      : null;

  return (
    <Page hasHeader title={entry ? 'Edit daily entry' : 'Add daily entry'}>
      {path && work && business.workManagement?.enabled ? (
        <>
          <Panel>
            <DateField
              label="Work date"
              value={date}
              onChange={setDate}
              minimumDate={firstDay}
            />
            {!fixed && (
              <Field
                label={unitLabels[work.calculationType]}
                keyboardType="decimal-pad"
                value={units}
                onChangeText={setUnits}
                editable={!busy}
              />
            )}
            <Field
              label={fixed ? 'Fixed amount (₹)' : 'Rate (₹)'}
              keyboardType="decimal-pad"
              value={rate}
              onChangeText={setRate}
              editable={!busy}
            />
            <Row
              title="Work amount"
              value={Number.isSafeInteger(estimate) ? money(estimate) : '—'}
            />
            {work.source === 'agent' && (
              <>
                <Label>Agent commission</Label>
                <Choices
                  items={commissionModes}
                  value={commissionMode}
                  onChange={setCommissionMode}
                />
                {commissionMode === 'override' && (
                  <Field
                    label="Commission amount (₹)"
                    keyboardType="decimal-pad"
                    value={commission}
                    onChangeText={setCommission}
                    editable={!busy}
                  />
                )}
              </>
            )}
            <Field
              label="Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              maxLength={500}
              multiline
              editable={!busy}
            />
          </Panel>
          <Panel>
            <Label>Expenses</Label>
            {expenses.map(expense => (
              <React.Fragment key={expense.key}>
                <Row
                  title={expense.categoryName}
                  description={
                    Number(expense.paidAmount) > 0
                      ? `Pay ₹${expense.paidAmount} on save`
                      : expense.note
                  }
                  value={money(toPaise(expense.amount))}
                  onPress={() => setEditing(expense)}
                />
                <Action
                  secondary
                  label={`Remove ${expense.categoryName}`}
                  disabled={busy}
                  onPress={() =>
                    setExpenses(items =>
                      items.filter(item => item.key !== expense.key),
                    )
                  }
                />
              </React.Fragment>
            ))}
            <Action
              icon={Plus}
              secondary
              label="Add expense"
              disabled={busy || expenses.length >= 30}
              onPress={() =>
                setEditing({
                  key: newSubmissionId(),
                  categoryId: '',
                  amount: '',
                  paidAmount: '0',
                  note: '',
                })
              }
            />
          </Panel>
          <ErrorMessage message={error} />
          <Action
            icon={Save}
            label="Save daily entry"
            loading={busy}
            onPress={() =>
              save(async () => {
                if (
                  !fixed &&
                  (!/^\d+(\.\d{1,4})?$/.test(units.trim()) ||
                    Number(units) <= 0)
                )
                  rejectInput('Enter working units greater than zero.');
                const fields = {
                  requestId: submissionId,
                  updatedAt: entry?.updatedAt,
                  date,
                  units: units.trim(),
                  rate: amountValue(rate, 'rate'),
                  notes,
                  commissionOverride:
                    commissionMode === 'none'
                      ? 0
                      : commissionMode === 'override'
                      ? amountValue(commission, 'commission')
                      : undefined,
                  expenses: expenses.map(item => ({
                    categoryId: item.categoryId,
                    amount: amountValue(item.amount, 'expense amount', 1),
                    paidAmount: amountValue(
                      item.paidAmount || '0',
                      'paid amount',
                    ),
                    drawerId: item.drawerId,
                    note: item.note,
                  })),
                };
                await request(
                  `${path}/${work._id}/entries${entry ? `/${entry._id}` : ''}`,
                  entry ? 'PUT' : 'POST',
                  fields,
                );
                if (fields.expenses.some(item => item.paidAmount))
                  businesses.refresh();
                notify('Daily entry saved');
                navigation.goBack();
              })
            }
          />
          {editing && (
            <ExpenseSheet
              initial={editing}
              categories={categories}
              drawers={drawers}
              onClose={() => setEditing(null)}
              onSave={expense => {
                setExpenses(items =>
                  items.some(item => item.key === expense.key)
                    ? items.map(item =>
                        item.key === expense.key ? expense : item,
                      )
                    : [...items, expense],
                );
                setEditing(null);
              }}
            />
          )}
        </>
      ) : (
        <Panel>
          <Label muted>Daily entries are unavailable for this business.</Label>
        </Panel>
      )}
    </Page>
  );
}
