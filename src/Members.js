import React, { useState } from 'react';
import {
  Building2,
  BriefcaseBusiness,
  Pencil,
  Save,
  Settings,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { Action, ErrorMessage, Field } from './AccountUI';
import { useBusiness, useData, useRequest } from './business';
import {
  ChoiceCards,
  useConfirmDelete,
  DataState,
  Label,
  Page,
  Panel,
  rejectInput,
  Row,
  useSave,
} from './LedgerUI';
import { WorkSettings } from './WorkForms';

const roles = [
  {
    value: 'staff',
    label: 'Staff',
    icon: User,
    description: 'Record income and expenses. View their own entries.',
  },
  {
    value: 'manager',
    label: 'Manager',
    icon: Users,
    tone: 'teal',
    description: 'Manage entries and drawers. View reports.',
  },
];
const roleLabel = { owner: 'Owner', manager: 'Manager', staff: 'Staff' };

export function More({ navigation }) {
  const { business, openBusinesses } = useBusiness();
  const [settingsBusinessId, setSettingsBusinessId] = useState(null);
  return (
    <Page title="More">
      <Panel>
        <Row
          title="Profile and settings"
          icon={Settings}
          onPress={() => navigation.navigate('Profile')}
        />
        <Row
          title="Switch business"
          icon={Building2}
          description={business?.name}
          onPress={openBusinesses}
        />
        {business?.workManagement?.enabled && business.role !== 'staff' && (
          <Row title="Works" icon={BriefcaseBusiness} onPress={() => navigation.navigate('Works', { businessId: business._id })} />
        )}
      </Panel>
      {business?.role === 'owner' && (
        <Panel>
          <Row
            title="Members"
            icon={Users}
            onPress={() =>
              navigation.navigate('Members', { businessId: business._id })
            }
          />
          <Row
            title="Rename business"
            icon={Pencil}
            onPress={() =>
              navigation.navigate('BusinessForm', { editing: business })
            }
          />
          <Row title="Work Management settings" icon={Settings} onPress={() => setSettingsBusinessId(business._id)} />
        </Panel>
      )}
      {business?.role === 'owner' && business._id === settingsBusinessId && <WorkSettings onClose={() => setSettingsBusinessId(null)} />}
    </Page>
  );
}

export function Members({ navigation, route }) {
  const { business, base } = useBusiness();
  const businessId = route.params?.businessId;
  const allowed = business?._id === businessId && business?.role === 'owner';
  const state = useData(allowed ? base + '/members' : null);
  return (
    <Page
      hasHeader
      title="Members"
      onRefresh={allowed ? state.refresh : undefined}
      refreshing={state.refreshing}
    >
      {!allowed ? (
        <Panel>
          <Label muted>
            Membership management is available to the business owner.
          </Label>
        </Panel>
      ) : (
        <>
          <Action
            icon={UserPlus}
            label="Add member"
            onPress={() => navigation.navigate('MemberForm', { businessId })}
          />
          <DataState state={state} empty="There are no members.">
            {items => (
              <Panel>
                {items.map(member => (
                  <Row
                    key={member._id}
                    title={member.user.name}
                    icon={User}
                    description={
                      member.user.phone +
                      (member.user.isActive ? '' : ' · Blocked')
                    }
                    value={roleLabel[member.role]}
                    tone={
                      { owner: 'warning', manager: 'teal', staff: 'neutral' }[
                        member.role
                      ]
                    }
                    onPress={
                      member.role === 'owner'
                        ? undefined
                        : () =>
                            navigation.navigate('MemberForm', {
                              businessId,
                              member,
                            })
                    }
                  />
                ))}
              </Panel>
            )}
          </DataState>
        </>
      )}
    </Page>
  );
}

export function MemberForm({ navigation, route }) {
  const confirmDelete = useConfirmDelete();
  const { business, base, notify } = useBusiness();
  const request = useRequest();
  const { businessId, member } = route.params;
  const [role, setRole] = useState(member?.role ?? 'staff');
  const [phone, setPhone] = useState('');
  const { busy, error, save } = useSave();
  if (business?._id !== businessId || business?.role !== 'owner') {
    return (
      <Page hasHeader title="Member unavailable">
        <Panel>
          <Label muted>Select a business you own.</Label>
        </Panel>
      </Page>
    );
  }
  const path = base + '/members' + (member ? '/' + member._id : '');
  return (
    <Page hasHeader title={member ? 'Edit member' : 'Add member'}>
      <Panel>
        {member ? (
          <Row
            title={member.user.name}
            icon={User}
            description={member.user.phone}
          />
        ) : (
          <>
            <Label muted>
              Use the phone number on the member’s Business Manager account.
            </Label>
            <Field
              label="Phone number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          </>
        )}
        <Label>Role</Label>
        <ChoiceCards items={roles} value={role} onChange={setRole} />
        <ErrorMessage message={error} />
        <Action
          icon={member ? Save : UserPlus}
          label={member ? 'Save role' : 'Add member'}
          loading={busy}
          onPress={() =>
            save(async () => {
              if (!member && !/^\+?[1-9]\d{9,14}$/.test(phone.trim()))
                rejectInput('Enter the member’s 10 to 15 digit phone number.');
              await request(
                path,
                member ? 'PUT' : 'POST',
                member ? { role } : { phone, role },
              );
              notify(member ? 'Member updated' : 'Member added');
              navigation.goBack();
            })
          }
        />
        {member && (
          <Action
            icon={Trash2}
            destructive
            disabled={busy}
            label="Remove member"
            onPress={() =>
              confirmDelete('Remove this member?', () =>
                save(async () => {
                  await request(path, 'DELETE');
                  notify('Member removed');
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
