import React from 'react';
import { act, create } from 'react-test-renderer';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionProvider, useSession } from '../src/Session';

jest.mock('axios', () => {
  const api = { get: jest.fn(), post: jest.fn() };
  return { create: () => api, api };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

test('saves login, restores it when remounted, and clears it on logout', async () => {
  const user = { name: 'Asha' };
  let stored = null;
  let session;
  AsyncStorage.getItem.mockImplementation(async () => stored);
  AsyncStorage.setItem.mockImplementation(async (key, value) => {
    stored = value;
  });
  AsyncStorage.removeItem.mockImplementation(async () => {
    stored = null;
  });
  axios.api.post.mockResolvedValue({
    data: { data: { user, token: 'saved-token' } },
  });
  axios.api.get.mockResolvedValue({ data: { data: user } });

  function ObserveSession() {
    session = useSession();
    return null;
  }

  let app;
  const mount = async () => {
    await act(async () => {
      app = create(
        <SessionProvider>
          <ObserveSession />
        </SessionProvider>,
      );
    });
  };

  await mount();
  expect(session.status).toBe('signedOut');
  await act(async () => session.authenticate('login', {}));
  expect(stored).toBe('saved-token');
  expect(session.user).toEqual(user);
  await act(async () => app.unmount());
  await mount();
  expect(axios.api.get).toHaveBeenCalledWith('/auth/me', {
    headers: { Authorization: 'Bearer saved-token' },
  });
  expect(session.status).toBe('signedIn');
  await act(async () => session.logout());
  expect(stored).toBeNull();
  expect(session.status).toBe('signedOut');
  await act(async () => app.unmount());
});
