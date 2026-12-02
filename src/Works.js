import React, { useState } from 'react';
import { BriefcaseBusiness, Plus, Save } from 'lucide-react-native';
import { Action, ErrorMessage, Field } from './AccountUI';
import { useBusiness, useData, useRequest } from './business';
import {
  BottomSheet,
  Choices,
  DataState,
  EmptyState,
  Label,
  Page,
  Panel,
  Row,
  rejectInput,
  useSave,
} from './LedgerUI';
import { amountInput, money } from './money';
import { DateField, dateKey, displayDate } from './Transactions';
import {
  amountValue,
  choiceRecords,
  labelFor,
  newSubmissionId,
  statuses,
  useWorkPath,
} from './WorkForms';

const signedMoney = value => (value < 0 ? `−${money(-value)}` : money(value));
const statusOptions = [{ value: '', label: 'All' }, ...statuses];
const paymentLabels = {
  customer: 'Customer payment',
  commission: 'Agent commission',
  expense: 'Expense payment',
};
const financials = [
  ['amount', 'Work amount'],
  ['commission', 'Agent commission'],
  ['expenses', 'Other expenses'],
  ['costs', 'Total work costs'],
  ['earned', 'Net work earnings'],
  ['received', 'Customer payments received'],
  ['customerPending', 'Customer pending'],
  ['paid', 'Costs paid'],
  ['expensesPending', 'Costs pending'],
  ['cashFlow', 'Actual net cash flow'],
];

export function WorksList({ navigation, route }) {
  const path = useWorkPath(route);
  const { business } = useBusiness();
  const businessId = route.params?.businessId;
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const state = useData(
    path &&
      `${path}?page=${page}&q=${encodeURIComponent(query)}${
        status ? `&status=${status}` : ''
      }`,
  );
  const search = () => {
    setPage(1);
    setQuery(draft.trim());
  };
  const create = () => navigation.navigate('WorkForm', { businessId });
  return (
    <Page
      hasHeader
      title="Works"
      onRefresh={path ? state.refresh : undefined}
      refreshing={state.refreshing}
    >
      {!path ? (
        <EmptyState message="Works are unavailable for this business role." />
      ) : (
        <>
          {business.workManagement?.enabled && (
            <Action icon={Plus} label="Create work" onPress={create} />
          )}
          <Panel>
            <Field
              label="Search works"
              value={draft}
              maxLength={100}
              onChangeText={setDraft}
              returnKeyType="search"
              onSubmitEditing={search}
            />
            <Action secondary label="Search" onPress={search} />
            <Choices
              items={statusOptions}
              value={status}
              onChange={value => {
                setStatus(value);
                setPage(1);
              }}
            />
          </Panel>
          <DataState state={state} empty="No works found.">
            {data => (
              <>
                {!data.items.length && (
                  <EmptyState message="No works match these filters." />
                )}
                {data.items.map(work => (
                  <Panel key={work._id}>
                    <Row
                      icon={BriefcaseBusiness}
                      title={work.name}
                      description={work.customer}
                      value={labelFor(statuses, work.status)}
                      onPress={() =>
                        navigation.navigate('WorkDetails', {
                          businessId,
                          workId: work._id,
                        })
                      }
                    />
                    <Row
                      title="Work amount"
                      value={money(work.summary.amount)}
                    />
                    <Row
                      title="Customer pending"
                      value={money(work.summary.customerPending)}
                    />
                    <Row
                      title="Net work earnings"
                      value={signedMoney(work.summary.earned)}
                    />
                  </Panel>
                ))}
                {page > 1 && (
                  <Action
                    secondary
                    label="Previous page"
                    onPress={() => setPage(value => value - 1)}
                  />
                )}
                {page * data.limit < data.total && (
                  <Action
                    secondary
                    label="Next page"
                    onPress={() => setPage(value => value + 1)}
                  />
                )}
              </>
            )}
          </DataState>
        </>
      )}
    </Page>
  );
}

function PaymentSheet({ target, paymentPath, onClose, onSaved }) {
  const { base } = useBusiness();
  const request = useRequest();
  const { busy, error, save } = useSave();
  const [amount, setAmount] = useState(() => amountInput(target.pending));
  const [drawerId, setDrawerId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(dateKey);
  const [note, setNote] = useState('');
  const [requestId] = useState(newSubmissionId);
  const drawers = useData(base + '/drawers');
  const categories = useData(
    target.kind === 'expense'
      ? null
      : `${base}/categories?type=${
          target.kind === 'customer' ? 'income' : 'expense'
        }`,
  );
  return (
    <BottomSheet
      visible
      adjustKeyboardInsets
      title={target.label}
      onClose={busy ? () => {} : onClose}
    >
      <Row title="Outstanding" value={money(target.pending)} />
      <Field
        label="Payment amount (₹)"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        editable={!busy}
      />
      <Label>Payment drawer</Label>
      <DataState state={drawers} empty="No payment drawers are available.">
        {items => (
          <Choices
            horizontal
            items={choiceRecords(items)}
            value={drawerId}
            onChange={setDrawerId}
          />
        )}
      </DataState>
      {target.kind !== 'expense' && (
        <>
          <Label>Ledger category</Label>
          <DataState
            state={categories}
            empty="Create a matching ledger category first."
          >
            {items => (
              <Choices
                horizontal
                items={choiceRecords(items)}
                value={categoryId}
                onChange={setCategoryId}
              />
            )}
          </DataState>
        </>
      )}
      <DateField label="Payment date" value={date} onChange={setDate} />
      <Field
        label="Note (optional)"
        value={note}
        onChangeText={setNote}
        maxLength={500}
        editable={!busy}
      />
      <ErrorMessage message={error} />
      <Action
        icon={Save}
        label="Record payment"
        loading={busy}
        onPress={() =>
          save(async () => {
            const paid = amountValue(amount, 'payment amount', 1);
            if (paid > target.pending)
              rejectInput('Payment exceeds the outstanding amount.');
            if (!drawerId || (target.kind !== 'expense' && !categoryId))
              rejectInput('Select a drawer and the required category.');
            await request(paymentPath, 'POST', {
              kind: target.kind,
              entryId: target.entryId,
              expenseId: target.expenseId,
              requestId,
              amount: paid,
              drawerId,
              categoryId,
              date,
              note,
            });
            onSaved('Payment recorded');
          })
        }
      />
    </BottomSheet>
  );
}

function CorrectionSheet({ path, payment, onClose, onSaved }) {
  const request = useRequest();
  const { busy, error, save } = useSave();
  const [reason, setReason] = useState('');
  return (
    <BottomSheet
      visible
      adjustKeyboardInsets
      title="Reverse payment"
      onClose={busy ? () => {} : onClose}
    >
      <Label muted>
        The payment stays in history. Its ledger entry is reversed and the
        outstanding balance is restored.
      </Label>
      <Field
        label="Correction reason"
        value={reason}
        onChangeText={setReason}
        maxLength={500}
        editable={!busy}
      />
      <ErrorMessage message={error} />
      <Action
        destructive
        label="Reverse payment"
        loading={busy}
        onPress={() =>
          save(async () => {
            if (!reason.trim()) rejectInput('Enter a correction reason.');
            await request(`${path}/${payment._id}/reverse`, 'POST', { reason });
            onSaved('Payment reversed');
          })
        }
      />
    </BottomSheet>
  );
}

function WorkHistory({ work, editable, onEntry, onPayment }) {
  const { paidByTarget, lockedEntries } = work;
  return (
    <>
      <Label>Daily entries</Label>
      {!work.entries.length && <EmptyState message="No daily entries yet." />}
      {work.entries.map(entry => {
        const commissionPending =
          entry.commission - (paidByTarget[entry._id] ?? 0);
        return (
          <Panel key={entry._id}>
            <Row
              title={displayDate(entry.date)}
              description={entry.notes}
              value={money(entry.amount)}
            />
            {work.calculationType !== 'fixed' && (
              <Row
                title="Units × rate"
                value={`${entry.units / 10000} × ${money(entry.rate)}`}
              />
            )}
            {entry.commission > 0 && (
              <Row
                title="Agent commission"
                description={`${money(commissionPending)} pending`}
                value={money(entry.commission)}
                onPress={
                  commissionPending > 0
                    ? () =>
                        onPayment({
                          kind: 'commission',
                          label: 'Pay agent commission',
                          entryId: entry._id,
                          pending: commissionPending,
                        })
                    : undefined
                }
              />
            )}
            {entry.expenses.map(expense => {
              const pending = expense.amount - (paidByTarget[expense._id] ?? 0);
              return (
                <Row
                  key={expense._id}
                  title={expense.categoryName}
                  description={`${money(pending)} pending${
                    expense.note ? ` · ${expense.note}` : ''
                  }`}
                  value={money(expense.amount)}
                  onPress={
                    pending > 0
                      ? () =>
                          onPayment({
                            kind: 'expense',
                            label: `Pay ${expense.categoryName}`,
                            entryId: entry._id,
                            expenseId: expense._id,
                            pending,
                          })
                      : undefined
                  }
                />
              );
            })}
            {editable && !lockedEntries.includes(entry._id) && (
              <Action
                secondary
                label="Edit entry"
                onPress={() => onEntry(entry)}
              />
            )}
          </Panel>
        );
      })}
    </>
  );
}

function HistoryPages({ label, page, total, limit, onPage }) {
  return (
    <>
      {page > 1 && (
        <Action
          secondary
          label={`Previous ${label}`}
          onPress={() => onPage(page - 1)}
        />
      )}
      {page * limit < total && (
        <Action
          secondary
          label={`More ${label}`}
          onPress={() => onPage(page + 1)}
        />
      )}
    </>
  );
}

export function WorkDetails({ navigation, route }) {
  const root = useWorkPath(route);
  const { business, businesses, notify } = useBusiness();
  const { businessId, workId } = route.params;
  const path = root && `${root}/${workId}`;
  const [entryPage, setEntryPage] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);
  const state = useData(
    path && `${path}?entryPage=${entryPage}&paymentPage=${paymentPage}`,
  );
  const [target, setTarget] = useState(null);
  const [correction, setCorrection] = useState(null);
  const onSaved = message => {
    setTarget(null);
    setCorrection(null);
    state.refresh();
    businesses.refresh();
    notify(message);
  };
  return (
    <Page
      hasHeader
      title="Work details"
      onRefresh={path ? state.refresh : undefined}
      refreshing={state.refreshing}
    >
      <DataState state={state} empty="Work unavailable.">
        {work => {
          const enabled = business.workManagement?.enabled;
          const editable = enabled && work.status === 'ongoing';
          const {
            entries,
            payments,
            paidByTarget,
            lockedEntries,
            ...workFields
          } = work;
          const onEntry = entry =>
            navigation.navigate('WorkEntryForm', {
              businessId,
              work: workFields,
              entry,
            });
          return (
            <>
              <Panel>
                <Row
                  icon={BriefcaseBusiness}
                  title={work.name}
                  description={work.customer}
                  value={labelFor(statuses, work.status)}
                />
                <Row title="Start date" value={displayDate(work.startDate)} />
                {!!work.mobile && (
                  <Row title="Customer mobile" value={work.mobile} />
                )}
                {!!work.location && (
                  <Row title="Location" value={work.location} />
                )}
                {!!work.agent && <Row title="Agent" value={work.agent} />}
                {!!work.notes && <Label muted>{work.notes}</Label>}
                {enabled && (
                  <Action
                    secondary
                    label="Edit work"
                    onPress={() =>
                      navigation.navigate('WorkForm', {
                        businessId,
                        work: workFields,
                      })
                    }
                  />
                )}
              </Panel>
              <Panel>
                {work.calculationType !== 'fixed' && (
                  <Row
                    title="Total working units"
                    value={String(work.summary.units)}
                  />
                )}
                {financials.map(([key, title]) => (
                  <Row
                    key={key}
                    title={title}
                    value={signedMoney(work.summary[key])}
                  />
                ))}
                {work.summary.customerPending > 0 && (
                  <Action
                    label="Record customer payment"
                    onPress={() =>
                      setTarget({
                        kind: 'customer',
                        label: 'Customer payment',
                        pending: work.summary.customerPending,
                      })
                    }
                  />
                )}
              </Panel>
              {editable && (
                <Action
                  icon={Plus}
                  label="Add daily entry"
                  onPress={() => onEntry()}
                />
              )}
              <WorkHistory
                work={{ ...workFields, entries, paidByTarget, lockedEntries }}
                editable={editable}
                onEntry={onEntry}
                onPayment={setTarget}
              />
              <HistoryPages
                label="entries"
                page={entryPage}
                total={work.entryTotal}
                limit={work.historyLimit}
                onPage={setEntryPage}
              />
              <Label>Payment history</Label>
              {!payments.length && (
                <EmptyState message="No payments recorded yet." />
              )}
              {payments.map(payment => (
                <Panel key={payment._id}>
                  <Row
                    title={paymentLabels[payment.kind]}
                    description={`${displayDate(payment.date)}${
                      payment.reversedAt
                        ? ' · Reversed'
                        : ' · View ledger entry'
                    }`}
                    value={money(payment.amount)}
                    onPress={
                      !payment.reversedAt
                        ? () =>
                            navigation.navigate('EntryDetail', {
                              businessId,
                              id: payment.transactionId,
                            })
                        : undefined
                    }
                  />
                  {!!payment.reversalReason && (
                    <Label muted>{payment.reversalReason}</Label>
                  )}
                  {business.role === 'owner' && !payment.reversedAt && (
                    <Action
                      secondary
                      label="Reverse payment"
                      onPress={() => setCorrection(payment)}
                    />
                  )}
                </Panel>
              ))}
              <HistoryPages
                label="payments"
                page={paymentPage}
                total={work.paymentTotal}
                limit={work.historyLimit}
                onPage={setPaymentPage}
              />
            </>
          );
        }}
      </DataState>
      {target && path && (
        <PaymentSheet
          target={target}
          paymentPath={path + '/payments'}
          onClose={() => setTarget(null)}
          onSaved={onSaved}
        />
      )}
      {correction && path && (
        <CorrectionSheet
          payment={correction}
          path={path + '/payments'}
          onClose={() => setCorrection(null)}
          onSaved={onSaved}
        />
      )}
    </Page>
  );
}
