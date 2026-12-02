import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Action, Field } from '../src/AccountUI';
import { useBusiness, useData } from '../src/business';
import { Row } from '../src/LedgerUI';
import { ThemeProvider, useAppearance } from '../src/theme';
import { WorksList } from '../src/Works';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
}));
jest.mock('../src/business', () => ({
  useBusiness: jest.fn(),
  useData: jest.fn(),
}));
jest.mock('../src/Transactions', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: () => null,
  Defs: () => null,
  LinearGradient: () => null,
  Rect: () => null,
  Stop: () => null,
}));
jest.mock('lucide-react-native', () => ({
  BriefcaseBusiness: () => null,
  ChevronRight: () => null,
  Plus: () => null,
  Wallet: () => null,
}));

test.each(['light', 'dark'])(
  'shows works and opens details in %s mode',
  async appearance => {
    const businessId = 'business-1';
    const navigation = { navigate: jest.fn() };
    const summary = {
      amount: 3000000,
      customerPending: 2000000,
      earned: 2250000,
    };
    AsyncStorage.getItem.mockResolvedValue(appearance);
    useBusiness.mockReturnValue({
      business: {
        _id: businessId,
        role: 'owner',
        workManagement: { enabled: true },
      },
      base: '/businesses/' + businessId,
    });
    useData.mockReturnValue({
      data: {
        items: [
          {
            _id: 'work-1',
            name: 'Delivery',
            customer: 'Customer',
            status: 'ongoing',
            summary,
          },
        ],
        limit: 25,
        total: 1,
      },
    });
    let tree;
    let isDark;
    function ReadAppearance() {
      isDark = useAppearance().isDark;
      return null;
    }
    await act(async () => {
      tree = create(
        <ThemeProvider>
          <ReadAppearance />
          <WorksList
            navigation={navigation}
            route={{ params: { businessId } }}
          />
        </ThemeProvider>,
      );
    });
    expect(isDark).toBe(appearance === 'dark');
    const row = tree.root
      .findAllByType(Row)
      .find(item => item.props.title === 'Delivery');
    expect(row.props.description).toBe('Customer');
    expect(
      tree.root
        .findAllByType(Row)
        .find(item => item.props.title === 'Net work earnings').props.value,
    ).toContain('22,500');
    await act(async () => row.props.onPress());
    expect(navigation.navigate).toHaveBeenCalledWith('WorkDetails', {
      businessId,
      workId: 'work-1',
    });
    await act(async () =>
      tree.root.findByType(Field).props.onChangeText('delivery'),
    );
    await act(async () =>
      tree.root
        .findAllByType(Action)
        .find(item => item.props.label === 'Search')
        .props.onPress(),
    );
    expect(useData).toHaveBeenLastCalledWith(
      '/businesses/business-1/works?page=1&q=delivery',
    );
    await act(async () => tree.unmount());
  },
);
