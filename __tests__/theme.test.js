import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { ThemeProvider, useAppearance } from '../src/theme';

jest.mock('react-native', () =>
  Object.create(jest.requireActual('react-native'), {
    Appearance: { value: { setColorScheme: jest.fn() } },
    useColorScheme: { value: () => 'light' },
  }),
);

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

test('restores appearance and persists an explicit override', async () => {
  AsyncStorage.getItem.mockResolvedValue('dark');
  AsyncStorage.setItem.mockResolvedValue();
  let appearance;
  let tree;

  function ReadAppearance() {
    appearance = useAppearance();
    return null;
  }

  await act(async () => {
    tree = create(
      <ThemeProvider>
        <ReadAppearance />
      </ThemeProvider>,
    );
  });

  expect(appearance.preference).toBe('dark');
  expect(appearance.isDark).toBe(true);
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');

  await act(async () => appearance.choose('light'));

  expect(appearance.isDark).toBe(false);
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'appearance.preference',
    'light',
  );
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('light');
  await act(async () => appearance.choose('system'));
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('auto');
  await act(async () => tree.unmount());
}, 20000);
